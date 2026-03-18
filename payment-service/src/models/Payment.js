import { query, getClient } from '../config/database.js';
import { PAYMENT_STATUS, PAYMENT_TYPE } from '../config/constants.js';
import logger from '../config/logger.js';

class Payment {
  static async create(paymentData) {
    const {
      idempotencyKey,
      userId,
      fromAccountId,
      toAccountNo,
      ifsc,
      amount,
      remarks,
      biller,
      billerId,
      type,
      status = PAYMENT_STATUS.PENDING,
      metadata = {}
    } = paymentData;

    const client = await getClient();
    
    try {
      await client.query('BEGIN');
      
      // Check for duplicate idempotency key
      if (idempotencyKey) {
        const existing = await client.query(
          'SELECT * FROM payments WHERE idempotency_key = $1',
          [idempotencyKey]
        );
        
        if (existing.rows.length > 0) {
          await client.query('ROLLBACK');
          return existing.rows[0];
        }
      }

      const result = await client.query(
        `INSERT INTO payments (
          idempotency_key, user_id, from_account_id, to_account_no, ifsc,
          amount, remarks, biller, biller_id, type, status, metadata, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
        RETURNING *`,
        [
          idempotencyKey,
          userId,
          fromAccountId,
          toAccountNo,
          ifsc,
          amount,
          remarks,
          biller,
          billerId,
          type,
          status,
          metadata
        ]
      );

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Error creating payment', { error: error.message, paymentData });
      throw error;
    } finally {
      client.release();
    }
  }

  static async findById(id) {
    const result = await query('SELECT * FROM payments WHERE id = $1', [id]);
    return result.rows[0];
  }

  static async findByUser(userId, filters = {}, pagination = {}) {
    const { limit = 10, offset = 0 } = pagination;
    const { status, type, fromDate, toDate } = filters;
    
    let sql = 'SELECT * FROM payments WHERE user_id = $1';
    const params = [userId];
    let paramIndex = 2;

    if (status) {
      sql += ` AND status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (type) {
      sql += ` AND type = $${paramIndex}`;
      params.push(type);
      paramIndex++;
    }

    if (fromDate) {
      sql += ` AND created_at >= $${paramIndex}`;
      params.push(fromDate);
      paramIndex++;
    }

    if (toDate) {
      sql += ` AND created_at <= $${paramIndex}`;
      params.push(toDate);
      paramIndex++;
    }

    sql += ' ORDER BY created_at DESC LIMIT $' + paramIndex + ' OFFSET $' + (paramIndex + 1);
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async updateStatus(id, status, errorMessage = null) {
    const result = await query(
      `UPDATE payments 
       SET status = $1, error_message = $2, updated_at = NOW() 
       WHERE id = $3 
       RETURNING *`,
      [status, errorMessage, id]
    );
    return result.rows[0];
  }

  static async cancel(id, userId) {
    const result = await query(
      `UPDATE payments 
       SET status = $1, updated_at = NOW() 
       WHERE id = $2 AND user_id = $3 AND status = $4
       RETURNING *`,
      [PAYMENT_STATUS.CANCELLED, id, userId, PAYMENT_STATUS.PENDING]
    );
    return result.rows[0];
  }
}

export default Payment;