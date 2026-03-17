import { query, getClient } from '../config/database.js';
import logger from '../config/logger.js';
import encryptionService from './encryptionService.js';
import accountClient from './accountClient.js';
import { maskPAN } from '../utils/validators.js';
import { CARD_STATUS, CARD_TYPE, TRANSACTION_STATUS, ERROR_CODES } from '../utils/constants.js';
import crypto from 'crypto';

class CardService {
  async issueCard(userId, accountId, type, limit = null) {
    const client = await getClient();
    
    try {
      await client.query('BEGIN');
      
      // Verify account exists and belongs to user
      const account = await accountClient.getAccount(accountId);
      
      if (!account) {
        throw new Error('Account not found');
      }
      
      // Generate card details
      const cardNumber = encryptionService.generateCardNumber();
      const encryptedPAN = encryptionService.encryptPAN(cardNumber);
      const expiryDate = encryptionService.generateExpiryDate();
      
      // Insert card record
      const insertQuery = `
        INSERT INTO cards (
          user_id, account_id, encrypted_pan, last_four, type, 
          status, expiry_date, daily_limit, monthly_limit,
          daily_spent, monthly_spent, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 0, 0, NOW(), NOW())
        RETURNING id, user_id, account_id, type, status, 
                  expiry_date, daily_limit, monthly_limit,
                  daily_spent, monthly_spent, created_at
      `;
      
      const lastFour = cardNumber.slice(-4);
      const dailyLimit = limit?.daily || parseInt(process.env.DEFAULT_DAILY_LIMIT) || 1000;
      const monthlyLimit = limit?.monthly || parseInt(process.env.DEFAULT_MONTHLY_LIMIT) || 10000;
      
      const result = await client.query(insertQuery, [
        userId, accountId, encryptedPAN, lastFour, type,
        CARD_STATUS.ACTIVE, expiryDate, dailyLimit, monthlyLimit
      ]);
      
      const card = result.rows[0];
      
      // Generate CVV (not stored)
      const cvv = encryptionService.generateCardCVV(card.id, accountId, expiryDate);
      
      await client.query('COMMIT');
      
      logger.info('Card issued successfully', { 
        cardId: card.id, 
        accountId, 
        type 
      });
      
      return {
        ...card,
        maskedPan: maskPAN(cardNumber),
        cvv,
        // Don't return full PAN
      };
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Failed to issue card', { accountId, type, error: error.message });
      throw error;
    } finally {
      client.release();
    }
  }
  
  async getUserCards(userId, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    
    const countQuery = 'SELECT COUNT(*) FROM cards WHERE user_id = $1';
    const countResult = await query(countQuery, [userId]);
    const total = parseInt(countResult.rows[0].count);
    
    const cardsQuery = `
      SELECT id, user_id, account_id, type, status, last_four,
             expiry_date, daily_limit, monthly_limit,
             daily_spent, monthly_spent, created_at, updated_at
      FROM cards
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const cardsResult = await query(cardsQuery, [userId, limit, offset]);
    
    // Mask PANs
    const cards = cardsResult.rows.map(card => ({
      ...card,
      maskedPan: `************${card.last_four}`
    }));
    
    return {
      cards,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }
  
  async getCard(cardId, userId) {
    const cardQuery = `
      SELECT id, user_id, account_id, encrypted_pan, type, status,
             last_four, expiry_date, daily_limit, monthly_limit,
             daily_spent, monthly_spent, created_at, updated_at
      FROM cards
      WHERE id = $1 AND user_id = $2
    `;
    
    const result = await query(cardQuery, [cardId, userId]);
    
    if (result.rows.length === 0) {
      const error = new Error('Card not found');
      error.statusCode = 404;
      throw error;
    }
    
    const card = result.rows[0];
    
    // Decrypt PAN for internal use only
    const fullPAN = encryptionService.decryptPAN(card.encrypted_pan);
    
    return {
      ...card,
      encrypted_pan: undefined, // Remove encrypted PAN from response
      maskedPan: maskPAN(fullPAN),
      fullPAN // This should only be used internally
    };
  }
  
  async toggleFreeze(cardId, userId) {
    const client = await getClient();
    
    try {
      await client.query('BEGIN');
      
      // Get current status
      const card = await this.getCard(cardId, userId);
      
      const newStatus = card.status === CARD_STATUS.ACTIVE 
        ? CARD_STATUS.FROZEN 
        : CARD_STATUS.ACTIVE;
      
      const updateQuery = `
        UPDATE cards
        SET status = $1, updated_at = NOW()
        WHERE id = $2 AND user_id = $3
        RETURNING id, status
      `;
      
      const result = await client.query(updateQuery, [newStatus, cardId, userId]);
      
      if (result.rows.length === 0) {
        throw new Error('Card not found');
      }
      
      await client.query('COMMIT');
      
      logger.info('Card freeze toggled', { cardId, newStatus });
      
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Failed to toggle card freeze', { cardId, error: error.message });
      throw error;
    } finally {
      client.release();
    }
  }
  
  async updateLimits(cardId, userId, limits) {
    const client = await getClient();
    
    try {
      await client.query('BEGIN');
      
      const setClauses = [];
      const values = [];
      let paramIndex = 1;
      
      if (limits.dailyLimit !== undefined) {
        setClauses.push(`daily_limit = $${paramIndex++}`);
        values.push(limits.dailyLimit);
      }
      
      if (limits.monthlyLimit !== undefined) {
        setClauses.push(`monthly_limit = $${paramIndex++}`);
        values.push(limits.monthlyLimit);
      }
      
      setClauses.push(`updated_at = NOW()`);
      values.push(cardId, userId);
      
      const updateQuery = `
        UPDATE cards
        SET ${setClauses.join(', ')}
        WHERE id = $${paramIndex++} AND user_id = $${paramIndex}
        RETURNING id, daily_limit, monthly_limit
      `;
      
      const result = await client.query(updateQuery, values);
      
      if (result.rows.length === 0) {
        throw new Error('Card not found');
      }
      
      await client.query('COMMIT');
      
      logger.info('Card limits updated', { cardId, limits });
      
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Failed to update card limits', { cardId, limits, error: error.message });
      throw error;
    } finally {
      client.release();
    }
  }
  
  async authorizeTransaction(cardId, userId, amount, merchant, merchantCategory) {
    const client = await getClient();
    
    try {
      await client.query('BEGIN');
      
      // Get card details
      const card = await this.getCard(cardId, userId);
      
      // Validate card status
      if (card.status === CARD_STATUS.FROZEN) {
        throw this._createDeclineError('Card is frozen', ERROR_CODES.CARD_FROZEN);
      }
      
      if (card.status !== CARD_STATUS.ACTIVE) {
        throw this._createDeclineError('Card is not active', 'CARD_INACTIVE');
      }
      
      // Check expiry
      const [expMonth, expYear] = card.expiry_date.split('/');
      const now = new Date();
      const currentYear = now.getFullYear() % 100;
      const currentMonth = now.getMonth() + 1;
      
      if (parseInt(expYear) < currentYear || 
          (parseInt(expYear) === currentYear && parseInt(expMonth) < currentMonth)) {
        throw this._createDeclineError('Card has expired', ERROR_CODES.CARD_EXPIRED);
      }
      
      // Check daily limit
      const today = new Date().toISOString().split('T')[0];
      const dailySpentQuery = `
        SELECT COALESCE(SUM(amount), 0) as total
        FROM transactions
        WHERE card_id = $1 AND status = $2 
          AND DATE(created_at) = $3
      `;
      
      const dailyResult = await client.query(dailySpentQuery, [cardId, TRANSACTION_STATUS.APPROVED, today]);
      const dailySpent = parseFloat(dailyResult.rows[0].total);
      
      if (dailySpent + amount > card.daily_limit) {
        throw this._createDeclineError('Daily spending limit exceeded', ERROR_CODES.LIMIT_EXCEEDED);
      }
      
      // Check monthly limit
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const monthlySpentQuery = `
        SELECT COALESCE(SUM(amount), 0) as total
        FROM transactions
        WHERE card_id = $1 AND status = $2 
          AND created_at >= $3
      `;
      
      const monthlyResult = await client.query(monthlySpentQuery, [cardId, TRANSACTION_STATUS.APPROVED, firstDayOfMonth]);
      const monthlySpent = parseFloat(monthlyResult.rows[0].total);
      
      if (monthlySpent + amount > card.monthly_limit) {
        throw this._createDeclineError('Monthly spending limit exceeded', ERROR_CODES.LIMIT_EXCEEDED);
      }
      
      // Attempt to debit the account
      try {
        await accountClient.debitAccount(
          card.account_id, 
          amount, 
          `Card purchase at ${merchant}`,
          { cardId, merchant, merchantCategory }
        );
      } catch (error) {
        if (error.code === 'INSUFFICIENT_FUNDS') {
          throw this._createDeclineError('Insufficient funds', ERROR_CODES.INSUFFICIENT_FUNDS);
        }
        throw error;
      }
      
      // Record successful transaction
      const transactionQuery = `
        INSERT INTO transactions (
          card_id, amount, merchant, merchant_category, status,
          created_at
        ) VALUES ($1, $2, $3, $4, $5, NOW())
        RETURNING id, amount, merchant, status, created_at
      `;
      
      const transactionResult = await client.query(transactionQuery, [
        cardId, amount, merchant, merchantCategory, TRANSACTION_STATUS.APPROVED
      ]);
      
      // Update card spent amounts
      await client.query(`
        UPDATE cards
        SET daily_spent = daily_spent + $1,
            monthly_spent = monthly_spent + $1,
            updated_at = NOW()
        WHERE id = $2
      `, [amount, cardId]);
      
      await client.query('COMMIT');
      
      logger.info('Transaction authorized', { 
        cardId, 
        amount, 
        merchant,
        transactionId: transactionResult.rows[0].id 
      });
      
      return {
        authorized: true,
        transaction: transactionResult.rows[0]
      };
    } catch (error) {
      await client.query('ROLLBACK');
      
      // Record declined transaction if not a system error
      if (error.code && Object.values(ERROR_CODES).includes(error.code)) {
        await this._recordDeclinedTransaction(client, cardId, amount, merchant, merchantCategory, error.code);
      }
      
      logger.warn('Transaction declined', { 
        cardId, 
        amount, 
        merchant, 
        reason: error.code || error.message 
      });
      
      throw error;
    } finally {
      client.release();
    }
  }
  
  async getCardTransactions(cardId, userId, page = 1, limit = 20) {
    // Verify