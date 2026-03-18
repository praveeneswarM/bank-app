import { query, getClient } from '../config/database.js';
import logger from '../config/logger.js';
import encryptionService from './encryptionService.js';
import accountClient from './accountClient.js';
import Transaction from '../models/Transaction.js';
import { maskPAN } from '../utils/validators.js';
import { 
  CARD_STATUS, 
  CARD_TYPE, 
  TRANSACTION_STATUS, 
  ERROR_CODES 
} from '../utils/constants.js';

class CardService {
  /**
   * Issue a new card
   */
  async issueCard(userId, accountId, type, limits = null) {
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
      const lastFour = cardNumber.slice(-4);
      
      // Set limits
      const dailyLimit = limits?.daily || parseFloat(process.env.DEFAULT_DAILY_LIMIT) || 1000;
      const monthlyLimit = limits?.monthly || parseFloat(process.env.DEFAULT_MONTHLY_LIMIT) || 10000;
      
      // Create card in database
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
        cvv
      };
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Failed to issue card', { accountId, type, error: error.message });
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Get user's cards with pagination
   */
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

  /**
   * Get single card details
   */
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
      error.code = ERROR_CODES.CARD_NOT_FOUND;
      error.statusCode = 404;
      throw error;
    }
    
    const card = result.rows[0];
    
    // Decrypt PAN for internal use only
    const fullPAN = encryptionService.decryptPAN(card.encrypted_pan);
    
    return {
      ...card,
      encrypted_pan: undefined,
      maskedPan: maskPAN(fullPAN)
    };
  }

  /**
   * Toggle card freeze status
   */
  async toggleFreeze(cardId, userId) {
    const client = await getClient();
    
    try {
      await client.query('BEGIN');
      
      // Get current status
      const cardQuery = 'SELECT status FROM cards WHERE id = $1 AND user_id = $2';
      const cardResult = await client.query(cardQuery, [cardId, userId]);
      
      if (cardResult.rows.length === 0) {
        const error = new Error('Card not found');
        error.statusCode = 404;
        throw error;
      }
      
      const currentStatus = cardResult.rows[0].status;
      const newStatus = currentStatus === CARD_STATUS.ACTIVE 
        ? CARD_STATUS.FROZEN 
        : CARD_STATUS.ACTIVE;
      
      const updateQuery = `
        UPDATE cards
        SET status = $1, updated_at = NOW()
        WHERE id = $2 AND user_id = $3
        RETURNING id, status
      `;
      
      const result = await client.query(updateQuery, [newStatus, cardId, userId]);
      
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

  /**
   * Update card spending limits
   */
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
        const error = new Error('Card not found');
        error.statusCode = 404;
        throw error;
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

  /**
   * Authorize a transaction
   */
  async authorizeTransaction(cardId, userId, amount, merchant, merchantCategory) {
    const client = await getClient();
    
    try {
      await client.query('BEGIN');
      
      // Get card details with lock
      const cardQuery = `
        SELECT * FROM cards 
        WHERE id = $1 AND user_id = $2
        FOR UPDATE
      `;
      const cardResult = await client.query(cardQuery, [cardId, userId]);
      
      if (cardResult.rows.length === 0) {
        const error = new Error('Card not found');
        error.statusCode = 404;
        throw error;
      }
      
      const card = cardResult.rows[0];
      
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
      if (parseFloat(card.daily_spent) + amount > parseFloat(card.daily_limit)) {
        throw this._createDeclineError('Daily spending limit exceeded', ERROR_CODES.LIMIT_EXCEEDED);
      }
      
      // Check monthly limit
      if (parseFloat(card.monthly_spent) + amount > parseFloat(card.monthly_limit)) {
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

  /**
   * Get card transactions
   */
  async getCardTransactions(cardId, userId, page = 1, limit = 20, startDate, endDate) {
    // Verify card exists and belongs to user
    await this.getCard(cardId, userId);
    
    const offset = (page - 1) * limit;
    
    let countQuery = 'SELECT COUNT(*) FROM transactions WHERE card_id = $1';
    let transactionsQuery = `
      SELECT id, amount, merchant, merchant_category, status, 
             decline_reason, created_at
      FROM transactions
      WHERE card_id = $1
    `;
    
    const queryParams = [cardId];
    let paramIndex = 2;
    
    if (startDate) {
      countQuery += ` AND created_at >= $${paramIndex}`;
      transactionsQuery += ` AND created_at >= $${paramIndex}`;
      queryParams.push(startDate);
      paramIndex++;
    }
    
    if (endDate) {
      countQuery += ` AND created_at <= $${paramIndex}`;
      transactionsQuery += ` AND created_at <= $${paramIndex}`;
      queryParams.push(endDate);
      paramIndex++;
    }
    
    const countResult = await query(countQuery, queryParams);
    const total = parseInt(countResult.rows[0].count);
    
    transactionsQuery += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(limit, offset);
    
    const transactionsResult = await query(transactionsQuery, queryParams);
    
    return {
      transactions: transactionsResult.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Record a declined transaction
   */
  async _recordDeclinedTransaction(client, cardId, amount, merchant, merchantCategory, reason) {
    try {
      await client.query(`
        INSERT INTO transactions (
          card_id, amount, merchant, merchant_category, 
          status, decline_reason, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, NOW())
      `, [cardId, amount, merchant, merchantCategory, TRANSACTION_STATUS.DECLINED, reason]);
    } catch (error) {
      logger.error('Failed to record declined transaction', { cardId, error: error.message });
    }
  }

  /**
   * Create a decline error
   */
  _createDeclineError(message, code) {
    const error = new Error(message);
    error.code = code;
    error.statusCode = 400;
    return error;
  }
}

export default new CardService();