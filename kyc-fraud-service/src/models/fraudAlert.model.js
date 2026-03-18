import { query } from '../config/database.js';

export const createFraudAlert = async (data) => {
  const result = await query(
    `INSERT INTO fraud_alerts (
      user_id, transaction_id, rule_id, severity, amount, currency, metadata, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *`,
    [
      data.userId,
      data.transactionId,
      data.ruleId,
      data.severity,
      data.amount,
      data.currency,
      JSON.stringify(data.metadata),
      'open'
    ]
  );
  return result.rows[0];
};

export const getFraudAlerts = async (page, limit, filters = {}) => {
  const offset = (page - 1) * limit;
  let queryText = 'SELECT * FROM fraud_alerts WHERE 1=1';
  const params = [];
  let paramIndex = 1;

  if (filters.severity) {
    queryText += ` AND severity = $${paramIndex++}`;
    params.push(filters.severity);
  }

  if (filters.status) {
    queryText += ` AND status = $${paramIndex++}`;
    params.push(filters.status);
  }

  queryText += ' ORDER BY created_at DESC LIMIT $' + paramIndex++ + ' OFFSET $' + paramIndex++;
  params.push(limit, offset);

  const result = await query(queryText, params);

  const total = await query(
    'SELECT COUNT(*) FROM fraud_alerts WHERE ($1::text IS NULL OR severity = $1) AND ($2::text IS NULL OR status = $2)',
    [filters.severity || null, filters.status || null]
  );

  return {
    data: result.rows,
    pagination: {
      page,
      limit,
      total: parseInt(total.rows[0].count),
      pages: Math.ceil(parseInt(total.rows[0].count) / limit)
    }
  };
};

export const updateAlertStatus = async (id, resolution, notes, resolvedBy) => {
  const result = await query(
    `UPDATE fraud_alerts 
     SET status = 'resolved', resolution = $1, resolution_notes = $2, 
         resolved_by = $3, resolved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
     WHERE id = $4
     RETURNING *`,
    [resolution, notes, resolvedBy, id]
  );
  return result.rows[0];
};

export const getUserTransactionCount = async (userId, hours) => {
  const result = await query(
    `SELECT COUNT(*) as count
     FROM fraud_alerts
     WHERE user_id = $1 
       AND created_at > NOW() - INTERVAL '${hours} hours'
       AND rule_id = 'TRANSACTION'`,
    [userId]
  );
  return parseInt(result.rows[0].count);
};