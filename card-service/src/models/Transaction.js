import { query } from '../config/database.js';
import logger from '../config/logger.js';
import { TRANSACTION_STATUS, TRANSACTION_TYPE } from '../utils/constants.js';

class Transaction {
  constructor(data = {}) {
    this.id = data.id;
    this.cardId = data.card_id || data.cardId;
    this.amount = parseFloat(data.amount || 0);
    this.merchant = data.merchant;
    this.merchantCategory = data.merchant_category || data.merchantCategory;
    this.merchantCity = data.merchant_city || data.merchantCity;
    this.merchantCountry = data.merchant_country || data.merchantCountry;
    this.transactionType = data.transaction_type || data.transactionType || TRANSACTION_TYPE.PURCHASE;
    this.status = data.status || TRANSACTION_STATUS.PENDING;
    this.declineReason = data.decline_reason || data.declineReason;
    this.authorizationCode = data.authorization_code || data.authorizationCode;
    this.retrievalReferenceNumber = data.retrieval_reference_number || data.retrievalReferenceNumber;
    this.metadata = data.metadata || {};
    this.createdAt = data.created_at || data.createdAt || new Date();
    this.settledAt = data.settled_at || data.settledAt;
  }

  /**
   * Create a new transaction
   */
  static async create(transactionData) {
    const {
      cardId,
      amount,
      merchant,
      merchantCategory,
      merchantCity,
      merchantCountry,
      transactionType = TRANSACTION_TYPE.PURCHASE,
      status = TRANSACTION_STATUS.PENDING,
      declineReason,
      authorizationCode,
      retrievalReferenceNumber,
      metadata = {}
    } = transactionData;

    const queryText = `
      INSERT INTO transactions (
        card_id, amount, merchant, merchant_category, merchant_city,
        merchant_country, transaction_type, status, decline_reason,
        authorization_code, retrieval_reference_number, metadata,
        created_at, settled_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), 
        CASE WHEN $8 = 'approved' THEN NOW() ELSE NULL END)
      RETURNING *
    `;

    const values = [
      cardId,
      amount,
      merchant,
      merchantCategory,
      merchantCity || null,
      merchantCountry || null,
      transactionType,
      status,
      declineReason || null,
      authorizationCode || null,
      retrievalReferenceNumber || null,
      JSON.stringify(metadata)
    ];

    try {
      const result = await query(queryText, values);
      return new Transaction(result.rows[0]);
    } catch (error) {
      logger.error('Error creating transaction', { error: error.message, cardId, amount });
      throw error;
    }
  }

  /**
   * Find transaction by ID
   */
  static async findById(id) {
    const queryText = 'SELECT * FROM transactions WHERE id = $1';
    
    try {
      const result = await query(queryText, [id]);
      if (result.rows.length === 0) return null;
      return new Transaction(result.rows[0]);
    } catch (error) {
      logger.error('Error finding transaction by ID', { error: error.message, id });
      throw error;
    }
  }

  /**
   * Find transactions by card ID
   */
  static async findByCard(cardId, page = 1, limit = 20, filters = {}) {
    const offset = (page - 1) * limit;
    
    let countQuery = 'SELECT COUNT(*) FROM transactions WHERE card_id = $1';
    let dataQuery = `
      SELECT * FROM transactions 
      WHERE card_id = $1
    `;
    
    const queryParams = [cardId];
    let paramIndex = 2;
    
    // Add status filter
    if (filters.status) {
      countQuery += ` AND status = $${paramIndex}`;
      dataQuery += ` AND status = $${paramIndex}`;
      queryParams.push(filters.status);
      paramIndex++;
    }
    
    // Add date range filters
    if (filters.startDate) {
      countQuery += ` AND created_at >= $${paramIndex}`;
      dataQuery += ` AND created_at >= $${paramIndex}`;
      queryParams.push(filters.startDate);
      paramIndex++;
    }
    
    if (filters.endDate) {
      countQuery += ` AND created_at <= $${paramIndex}`;
      dataQuery += ` AND created_at <= $${paramIndex}`;
      queryParams.push(filters.endDate);
      paramIndex++;
    }
    
    // Add merchant filter
    if (filters.merchant) {
      countQuery += ` AND merchant ILIKE $${paramIndex}`;
      dataQuery += ` AND merchant ILIKE $${paramIndex}`;
      queryParams.push(`%${filters.merchant}%`);
      paramIndex++;
    }
    
    // Add amount range filters
    if (filters.minAmount) {
      countQuery += ` AND amount >= $${paramIndex}`;
      dataQuery += ` AND amount >= $${paramIndex}`;
      queryParams.push(filters.minAmount);
      paramIndex++;
    }
    
    if (filters.maxAmount) {
      countQuery += ` AND amount <= $${paramIndex}`;
      dataQuery += ` AND amount <= $${paramIndex}`;
      queryParams.push(filters.maxAmount);
      paramIndex++;
    }
    
    dataQuery += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(limit, offset);
    
    try {
      const countResult = await query(countQuery, queryParams.slice(0, -2));
      const total = parseInt(countResult.rows[0].count);
      
      const dataResult = await query(dataQuery, queryParams);
      const transactions = dataResult.rows.map(row => new Transaction(row));
      
      return {
        transactions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error('Error finding transactions by card', { error: error.message, cardId });
      throw error;
    }
  }

  /**
   * Find transactions by merchant
   */
  static async findByMerchant(merchant, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    
    const countQuery = 'SELECT COUNT(*) FROM transactions WHERE merchant ILIKE $1';
    const dataQuery = `
      SELECT * FROM transactions 
      WHERE merchant ILIKE $1 
      ORDER BY created_at DESC 
      LIMIT $2 OFFSET $3
    `;
    
    try {
      const countResult = await query(countQuery, [`%${merchant}%`]);
      const total = parseInt(countResult.rows[0].count);
      
      const dataResult = await query(dataQuery, [`%${merchant}%`, limit, offset]);
      const transactions = dataResult.rows.map(row => new Transaction(row));
      
      return {
        transactions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error('Error finding transactions by merchant', { error: error.message, merchant });
      throw error;
    }
  }

  /**
   * Update transaction status
   */
  async updateStatus(status, declineReason = null) {
    const queryText = `
      UPDATE transactions 
      SET status = $1, 
          decline_reason = $2,
          settled_at = CASE WHEN $1 = 'approved' THEN NOW() ELSE NULL END
      WHERE id = $3 
      RETURNING *
    `;
    
    try {
      const result = await query(queryText, [status, declineReason, this.id]);
      if (result.rows.length > 0) {
        Object.assign(this, new Transaction(result.rows[0]));
      }
      return this;
    } catch (error) {
      logger.error('Error updating transaction status', { error: error.message, id: this.id, status });
      throw error;
    }
  }

  /**
   * Settle transaction (mark as settled)
   */
  async settle() {
    if (this.status !== TRANSACTION_STATUS.APPROVED) {
      throw new Error('Cannot settle unapproved transaction');
    }
    
    return this.updateStatus(TRANSACTION_STATUS.APPROVED);
  }

  /**
   * Reverse transaction
   */
  async reverse(reason) {
    const queryText = `
      UPDATE transactions 
      SET status = $1, 
          metadata = jsonb_set(metadata, '{reversal_reason}', $2::jsonb)
      WHERE id = $3 
      RETURNING *
    `;
    
    try {
      const result = await query(queryText, [
        TRANSACTION_STATUS.REVERSED, 
        JSON.stringify(reason), 
        this.id
      ]);
      
      if (result.rows.length > 0) {
        Object.assign(this, new Transaction(result.rows[0]));
      }
      return this;
    } catch (error) {
      logger.error('Error reversing transaction', { error: error.message, id: this.id });
      throw error;
    }
  }

  /**
   * Get transaction summary
   */
  async getSummary() {
    return {
      id: this.id,
      amount: this.amount,
      merchant: this.merchant,
      status: this.status,
      createdAt: this.createdAt,
      formattedDate: this.createdAt.toLocaleString(),
      formattedAmount: `$${this.amount.toFixed(2)}`
    };
  }

  /**
   * Check if transaction is approved
   */
  isApproved() {
    return this.status === TRANSACTION_STATUS.APPROVED;
  }

  /**
   * Check if transaction is declined
   */
  isDeclined() {
    return this.status === TRANSACTION_STATUS.DECLINED;
  }

  /**
   * Check if transaction is pending
   */
  isPending() {
    return this.status === TRANSACTION_STATUS.PENDING;
  }

  /**
   * Get transaction stats for a card
   */
  static async getStats(cardId, days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const queryText = `
      SELECT 
        COUNT(*) as total_count,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_count,
        SUM(CASE WHEN status = 'declined' THEN 1 ELSE 0 END) as declined_count,
        SUM(CASE WHEN status = 'approved' THEN amount ELSE 0 END) as total_spent,
        AVG(CASE WHEN status = 'approved' THEN amount ELSE NULL END) as avg_transaction,
        MAX(CASE WHEN status = 'approved' THEN amount ELSE 0 END) as max_transaction
      FROM transactions
      WHERE card_id = $1 AND created_at >= $2
    `;
    
    try {
      const result = await query(queryText, [cardId, startDate]);
      return result.rows[0] || {
        total_count: 0,
        approved_count: 0,
        declined_count: 0,
        total_spent: 0,
        avg_transaction: 0,
        max_transaction: 0
      };
    } catch (error) {
      logger.error('Error getting transaction stats', { error: error.message, cardId });
      throw error;
    }
  }

  /**
   * Get daily transaction summary for a card
   */
  static async getDailySummary(cardId, date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    
    const queryText = `
      SELECT 
        COUNT(*) as transaction_count,
        SUM(amount) as total_amount,
        COUNT(DISTINCT merchant) as unique_merchants
      FROM transactions
      WHERE card_id = $1 
        AND created_at BETWEEN $2 AND $3
        AND status = 'approved'
    `;
    
    try {
      const result = await query(queryText, [cardId, startOfDay, endOfDay]);
      return {
        date: date.toISOString().split('T')[0],
        transactionCount: parseInt(result.rows[0].transaction_count || 0),
        totalAmount: parseFloat(result.rows[0].total_amount || 0),
        uniqueMerchants: parseInt(result.rows[0].unique_merchants || 0)
      };
    } catch (error) {
      logger.error('Error getting daily summary', { error: error.message, cardId });
      throw error;
    }
  }

  /**
   * Convert to JSON
   */
  toJSON() {
    return {
      id: this.id,
      cardId: this.cardId,
      amount: this.amount,
      merchant: this.merchant,
      merchantCategory: this.merchantCategory,
      merchantCity: this.merchantCity,
      merchantCountry: this.merchantCountry,
      transactionType: this.transactionType,
      status: this.status,
      declineReason: this.declineReason,
      authorizationCode: this.authorizationCode,
      retrievalReferenceNumber: this.retrievalReferenceNumber,
      metadata: this.metadata,
      createdAt: this.createdAt,
      settledAt: this.settledAt,
      formattedAmount: `$${this.amount.toFixed(2)}`,
      formattedDate: this.createdAt.toLocaleString()
    };
  }
}

export default Transaction;