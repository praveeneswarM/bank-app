import { query, getClient } from '../config/database.js';
import logger from '../config/logger.js';

export const createTransaction = async (transactionData) => {
  const {
    reference_no,
    from_account_id,
    to_account_id,
    amount,
    currency = 'USD',
    type,
    status = 'pending',
    description,
    metadata = {},
    idempotency_key
  } = transactionData;

  const text = `
    INSERT INTO transactions (
      reference_no, from_account_id, to_account_id, amount, currency,
      type, status, description, metadata, idempotency_key
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING *
  `;

  const values = [
    reference_no, from_account_id, to_account_id, amount, currency,
    type, status, description, metadata, idempotency_key
  ];

  const result = await query(text, values);
  return result.rows[0];
};

export const getTransactionById = async (id) => {
  const text = 'SELECT * FROM transactions WHERE id = $1';
  const result = await query(text, [id]);
  return result.rows[0];
};

export const getTransactionByReference = async (referenceNo) => {
  const text = 'SELECT * FROM transactions WHERE reference_no = $1';
  const result = await query(text, [referenceNo]);
  return result.rows[0];
};

export const getTransactionByIdempotencyKey = async (key) => {
  const text = 'SELECT * FROM transactions WHERE idempotency_key = $1';
  const result = await query(text, [key]);
  return result.rows[0];
};

export const getTransactions = async (filters = {}) => {
  const {
    accountId,
    fromDate,
    toDate,
    type,
    status,
    page = 1,
    limit = 20
  } = filters;

  let whereClause = [];
  let values = [];
  let paramIndex = 1;

  if (accountId) {
    whereClause.push(`(from_account_id = $${paramIndex} OR to_account_id = $${paramIndex})`);
    values.push(accountId);
    paramIndex++;
  }

  if (fromDate) {
    whereClause.push(`created_at >= $${paramIndex}`);
    values.push(fromDate);
    paramIndex++;
  }

  if (toDate) {
    whereClause.push(`created_at <= $${paramIndex}`);
    values.push(toDate);
    paramIndex++;
  }

  if (type) {
    whereClause.push(`type = $${paramIndex}`);
    values.push(type);
    paramIndex++;
  }

  if (status) {
    whereClause.push(`status = $${paramIndex}`);
    values.push(status);
    paramIndex++;
  }

  const whereString = whereClause.length ? 'WHERE ' + whereClause.join(' AND ') : '';
  
  // Get total count
  const countQuery = `SELECT COUNT(*) FROM transactions ${whereString}`;
  const countResult = await query(countQuery, values);
  const total = parseInt(countResult.rows[0].count);

  // Get paginated results
  const offset = (page - 1) * limit;
  const dataQuery = `
    SELECT * FROM transactions 
    ${whereString} 
    ORDER BY created_at DESC 
    LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
  `;
  
  const dataResult = await query(dataQuery, [...values, limit, offset]);

  return {
    data: dataResult.rows,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};

export const updateTransactionStatus = async (id, status, metadata = {}) => {
  const text = `
    UPDATE transactions 
    SET status = $1, metadata = metadata || $2
    WHERE id = $3
    RETURNING *
  `;
  
  const result = await query(text, [status, metadata, id]);
  return result.rows[0];
};

export const getAccountStatement = async (accountId, month) => {
  const startDate = new Date(month);
  const endDate = new Date(startDate);
  endDate.setMonth(endDate.getMonth() + 1);

  const text = `
    SELECT * FROM transactions 
    WHERE (from_account_id = $1 OR to_account_id = $1)
      AND created_at >= $2 
      AND created_at < $3
    ORDER BY created_at ASC
  `;

  const result = await query(text, [accountId, startDate, endDate]);
  return result.rows;
};

export default {
  createTransaction,
  getTransactionById,
  getTransactionByReference,
  getTransactionByIdempotencyKey,
  getTransactions,
  updateTransactionStatus,
  getAccountStatement
};