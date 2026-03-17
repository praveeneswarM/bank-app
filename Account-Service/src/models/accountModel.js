import db from '../config/database.js';
import logger from '../config/logger.js';
import { DEFAULT_IFSC, DEFAULT_CURRENCY, ACCOUNT_STATUS } from '../config/constants.js';
import { generateAccountNumber } from '../utils/generators.js';

class AccountModel {
  static async create(accountData) {
    const { userId, type, currency = DEFAULT_CURRENCY, interestRate, initialDeposit = 0 } = accountData;
    const accountNo = generateAccountNumber();
    
    const query = `
      INSERT INTO accounts (
        user_id, account_no, ifsc_code, type, balance, currency, status, interest_rate
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    
    const values = [
      userId,
      accountNo,
      DEFAULT_IFSC,
      type,
      initialDeposit,
      currency,
      ACCOUNT_STATUS.ACTIVE,
      interestRate || null
    ];
    
    try {
      const result = await db.query(query, values);
      return result.rows[0];
    } catch (error) {
      logger.error('Error creating account', { error: error.message, userId, type });
      throw error;
    }
  }

  static async findById(id) {
    const query = 'SELECT * FROM accounts WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async findByUserId(userId) {
    const query = 'SELECT * FROM accounts WHERE user_id = $1 ORDER BY created_at DESC';
    const result = await db.query(query, [userId]);
    return result.rows;
  }

  static async getUserSummary(userId) {
    const query = `
      SELECT 
        COUNT(*) as total_accounts,
        SUM(CASE WHEN status = 'active' THEN balance ELSE 0 END) as total_balance,
        SUM(CASE WHEN type = 'savings' AND status = 'active' THEN balance ELSE 0 END) as savings_balance,
        SUM(CASE WHEN type = 'current' AND status = 'active' THEN balance ELSE 0 END) as current_balance,
        SUM(CASE WHEN type = 'fd' AND status = 'active' THEN balance ELSE 0 END) as fd_balance,
        JSON_AGG(
          JSON_BUILD_OBJECT(
            'id', id,
            'account_no', account_no,
            'type', type,
            'balance', balance,
            'currency', currency,
            'status', status
          ) ORDER BY created_at DESC
        ) FILTER (WHERE status = 'active') as accounts
      FROM accounts
      WHERE user_id = $1
    `;
    
    const result = await db.query(query, [userId]);
    return result.rows[0];
  }

  static async debit(id, amount, version) {
    const query = `
      UPDATE accounts
      SET balance = balance - $1,
          version = version + 1,
          updated_at = NOW()
      WHERE id = $2
        AND version = $3
        AND balance >= $1
        AND status = 'active'
      RETURNING *
    `;
    
    const result = await db.query(query, [amount, id, version]);
    return result.rows[0];
  }

  static async credit(id, amount, version) {
    const query = `
      UPDATE accounts
      SET balance = balance + $1,
          version = version + 1,
          updated_at = NOW()
      WHERE id = $2
        AND version = $3
        AND status = 'active'
      RETURNING *
    `;
    
    const result = await db.query(query, [amount, id, version]);
    return result.rows[0];
  }

  static async updateStatus(id, status) {
    const query = `
      UPDATE accounts
      SET status = $1,
          version = version + 1,
          updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `;
    
    const result = await db.query(query, [status, id]);
    return result.rows[0];
  }

  static async checkBalance(id, amount) {
    const query = `
      SELECT balance >= $1 as has_sufficient_balance
      FROM accounts
      WHERE id = $2 AND status = 'active'
    `;
    
    const result = await db.query(query, [amount, id]);
    return result.rows[0]?.has_sufficient_balance || false;
  }
}

export default AccountModel;