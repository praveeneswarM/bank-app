import { query } from '../config/database.js';
import logger from '../config/logger.js';
import { CARD_STATUS, CARD_TYPE } from '../utils/constants.js';

class Card {
  constructor(data = {}) {
    this.id = data.id;
    this.userId = data.user_id || data.userId;
    this.accountId = data.account_id || data.accountId;
    this.encryptedPan = data.encrypted_pan || data.encryptedPan;
    this.lastFour = data.last_four || data.lastFour;
    this.type = data.type;
    this.status = data.status || CARD_STATUS.ACTIVE;
    this.expiryDate = data.expiry_date || data.expiryDate;
    this.dailyLimit = parseFloat(data.daily_limit || data.dailyLimit || 0);
    this.monthlyLimit = parseFloat(data.monthly_limit || data.monthlyLimit || 0);
    this.dailySpent = parseFloat(data.daily_spent || data.dailySpent || 0);
    this.monthlySpent = parseFloat(data.monthly_spent || data.monthlySpent || 0);
    this.metadata = data.metadata || {};
    this.createdAt = data.created_at || data.createdAt || new Date();
    this.updatedAt = data.updated_at || data.updatedAt || new Date();
  }

  /**
   * Create a new card
   */
  static async create(cardData) {
    const {
      userId,
      accountId,
      encryptedPan,
      lastFour,
      type,
      expiryDate,
      dailyLimit,
      monthlyLimit,
      metadata = {}
    } = cardData;

    const queryText = `
      INSERT INTO cards (
        user_id, account_id, encrypted_pan, last_four, type,
        status, expiry_date, daily_limit, monthly_limit,
        daily_spent, monthly_spent, metadata, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 0, 0, $10, NOW(), NOW())
      RETURNING *
    `;

    const values = [
      userId,
      accountId,
      encryptedPan,
      lastFour,
      type,
      CARD_STATUS.ACTIVE,
      expiryDate,
      dailyLimit,
      monthlyLimit,
      JSON.stringify(metadata)
    ];

    try {
      const result = await query(queryText, values);
      return new Card(result.rows[0]);
    } catch (error) {
      logger.error('Error creating card', { error: error.message, userId, accountId });
      throw error;
    }
  }

  /**
   * Find card by ID
   */
  static async findById(id) {
    const queryText = 'SELECT * FROM cards WHERE id = $1';
    
    try {
      const result = await query(queryText, [id]);
      if (result.rows.length === 0) return null;
      return new Card(result.rows[0]);
    } catch (error) {
      logger.error('Error finding card by ID', { error: error.message, id });
      throw error;
    }
  }

  /**
   * Find card by ID and user ID
   */
  static async findByIdAndUser(id, userId) {
    const queryText = 'SELECT * FROM cards WHERE id = $1 AND user_id = $2';
    
    try {
      const result = await query(queryText, [id, userId]);
      if (result.rows.length === 0) return null;
      return new Card(result.rows[0]);
    } catch (error) {
      logger.error('Error finding card by ID and user', { error: error.message, id, userId });
      throw error;
    }
  }

  /**
   * Find all cards for a user
   */
  static async findByUser(userId, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    
    const countQuery = 'SELECT COUNT(*) FROM cards WHERE user_id = $1';
    const dataQuery = `
      SELECT * FROM cards 
      WHERE user_id = $1 
      ORDER BY created_at DESC 
      LIMIT $2 OFFSET $3
    `;
    
    try {
      const countResult = await query(countQuery, [userId]);
      const total = parseInt(countResult.rows[0].count);
      
      const dataResult = await query(dataQuery, [userId, limit, offset]);
      const cards = dataResult.rows.map(row => new Card(row));
      
      return {
        cards,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error('Error finding cards by user', { error: error.message, userId });
      throw error;
    }
  }

  /**
   * Find cards by account ID
   */
  static async findByAccount(accountId) {
    const queryText = 'SELECT * FROM cards WHERE account_id = $1 ORDER BY created_at DESC';
    
    try {
      const result = await query(queryText, [accountId]);
      return result.rows.map(row => new Card(row));
    } catch (error) {
      logger.error('Error finding cards by account', { error: error.message, accountId });
      throw error;
    }
  }

  /**
   * Update card status
   */
  async updateStatus(status, reason = null) {
    const queryText = `
      UPDATE cards 
      SET status = $1, updated_at = NOW() 
      WHERE id = $2 
      RETURNING *
    `;
    
    try {
      const result = await query(queryText, [status, this.id]);
      if (result.rows.length > 0) {
        Object.assign(this, new Card(result.rows[0]));
        
        // Log status change if reason provided
        if (reason) {
          await this.logStatusChange(this.status, reason);
        }
      }
      return this;
    } catch (error) {
      logger.error('Error updating card status', { error: error.message, id: this.id, status });
      throw error;
    }
  }

  /**
   * Update spending limits
   */
  async updateLimits(dailyLimit, monthlyLimit) {
    const queryText = `
      UPDATE cards 
      SET daily_limit = $1, monthly_limit = $2, updated_at = NOW() 
      WHERE id = $3 
      RETURNING *
    `;
    
    try {
      const result = await query(queryText, [dailyLimit, monthlyLimit, this.id]);
      if (result.rows.length > 0) {
        const oldDaily = this.dailyLimit;
        const oldMonthly = this.monthlyLimit;
        Object.assign(this, new Card(result.rows[0]));
        
        // Log limit change
        await this.logLimitChange(oldDaily, oldMonthly, dailyLimit, monthlyLimit);
      }
      return this;
    } catch (error) {
      logger.error('Error updating card limits', { error: error.message, id: this.id });
      throw error;
    }
  }

  /**
   * Update spent amounts
   */
  async updateSpent(amount) {
    const queryText = `
      UPDATE cards 
      SET daily_spent = daily_spent + $1, 
          monthly_spent = monthly_spent + $1, 
          updated_at = NOW() 
      WHERE id = $2 
      RETURNING *
    `;
    
    try {
      const result = await query(queryText, [amount, this.id]);
      if (result.rows.length > 0) {
        Object.assign(this, new Card(result.rows[0]));
      }
      return this;
    } catch (error) {
      logger.error('Error updating card spent', { error: error.message, id: this.id, amount });
      throw error;
    }
  }

  /**
   * Check if card is active
   */
  isActive() {
    return this.status === CARD_STATUS.ACTIVE;
  }

  /**
   * Check if card is frozen
   */
  isFrozen() {
    return this.status === CARD_STATUS.FROZEN;
  }

  /**
   * Check if card is expired
   */
  isExpired() {
    const [expMonth, expYear] = this.expiryDate.split('/');
    const now = new Date();
    const currentYear = now.getFullYear() % 100;
    const currentMonth = now.getMonth() + 1;
    
    return (parseInt(expYear) < currentYear) || 
           (parseInt(expYear) === currentYear && parseInt(expMonth) < currentMonth);
  }

  /**
   * Get available daily limit
   */
  getAvailableDailyLimit() {
    return this.dailyLimit - this.dailySpent;
  }

  /**
   * Get available monthly limit
   */
  getAvailableMonthlyLimit() {
    return this.monthlyLimit - this.monthlySpent;
  }

  /**
   * Check if amount is within daily limit
   */
  canSpendDaily(amount) {
    return (this.dailySpent + amount) <= this.dailyLimit;
  }

  /**
   * Check if amount is within monthly limit
   */
  canSpendMonthly(amount) {
    return (this.monthlySpent + amount) <= this.monthlyLimit;
  }

  /**
   * Log status change
   */
  async logStatusChange(newStatus, reason) {
    const queryText = `
      INSERT INTO card_status_history (
        card_id, previous_status, new_status, reason, changed_at
      ) VALUES ($1, $2, $3, $4, NOW())
    `;
    
    try {
      await query(queryText, [this.id, this.status, newStatus, reason]);
    } catch (error) {
      logger.error('Error logging status change', { error: error.message, cardId: this.id });
    }
  }

  /**
   * Log limit change
   */
  async logLimitChange(oldDaily, oldMonthly, newDaily, newMonthly) {
    const queryText = `
      INSERT INTO spending_limit_history (
        card_id, previous_daily_limit, new_daily_limit,
        previous_monthly_limit, new_monthly_limit, changed_at
      ) VALUES ($1, $2, $3, $4, $5, NOW())
    `;
    
    try {
      await query(queryText, [this.id, oldDaily, newDaily, oldMonthly, newMonthly]);
    } catch (error) {
      logger.error('Error logging limit change', { error: error.message, cardId: this.id });
    }
  }

  /**
   * Reset daily spent (called by cron job)
   */
  static async resetDailySpent() {
    const queryText = 'UPDATE cards SET daily_spent = 0, updated_at = NOW() WHERE daily_spent > 0';
    
    try {
      const result = await query(queryText);
      logger.info('Reset daily spent', { count: result.rowCount });
      return result.rowCount;
    } catch (error) {
      logger.error('Error resetting daily spent', { error: error.message });
      throw error;
    }
  }

  /**
   * Reset monthly spent (called by cron job)
   */
  static async resetMonthlySpent() {
    const queryText = 'UPDATE cards SET monthly_spent = 0, updated_at = NOW() WHERE monthly_spent > 0';
    
    try {
      const result = await query(queryText);
      logger.info('Reset monthly spent', { count: result.rowCount });
      return result.rowCount;
    } catch (error) {
      logger.error('Error resetting monthly spent', { error: error.message });
      throw error;
    }
  }

  /**
   * Get card summary with recent transactions
   */
  async getSummary() {
    const queryText = 'SELECT * FROM get_card_summary($1)';
    
    try {
      const result = await query(queryText, [this.id]);
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error getting card summary', { error: error.message, cardId: this.id });
      throw error;
    }
  }

  /**
   * Convert to JSON (remove sensitive data)
   */
  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      accountId: this.accountId,
      lastFour: this.lastFour,
      type: this.type,
      status: this.status,
      expiryDate: this.expiryDate,
      dailyLimit: this.dailyLimit,
      monthlyLimit: this.monthlyLimit,
      dailySpent: this.dailySpent,
      monthlySpent: this.monthlySpent,
      metadata: this.metadata,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      maskedPan: `************${this.lastFour}`
    };
  }
}

export default Card;