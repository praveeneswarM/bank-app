import pool from '../config/database.js';

class AuditModel {
  async create(auditEntry) {
    const query = `
      INSERT INTO audit_logs (
        event_type, actor_id, actor_type, target_id, target_type, payload, ip_address
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    
    const values = [
      auditEntry.event_type,
      auditEntry.actor_id,
      auditEntry.actor_type || 'system',
      auditEntry.target_id,
      auditEntry.target_type,
      JSON.stringify(auditEntry.payload),
      auditEntry.ip_address
    ];
    
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  async findById(id) {
    const query = 'SELECT * FROM audit_logs WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  async findAll(filters = {}, pagination = {}) {
    let query = 'SELECT * FROM audit_logs WHERE 1=1';
    const values = [];
    let paramIndex = 1;

    // Build WHERE clauses
    if (filters.userId) {
      query += ` AND actor_id = $${paramIndex}`;
      values.push(filters.userId);
      paramIndex++;
    }

    if (filters.action) {
      query += ` AND event_type = $${paramIndex}`;
      values.push(filters.action);
      paramIndex++;
    }

    if (filters.from) {
      query += ` AND created_at >= $${paramIndex}`;
      values.push(filters.from);
      paramIndex++;
    }

    if (filters.to) {
      query += ` AND created_at <= $${paramIndex}`;
      values.push(filters.to);
      paramIndex++;
    }

    if (filters.search) {
      query += ` AND payload::text ILIKE $${paramIndex}`;
      values.push(`%${filters.search}%`);
      paramIndex++;
    }

    // Get total count
    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*)');
    const countResult = await pool.query(countQuery, values);
    const total = parseInt(countResult.rows[0].count);

    // Add pagination
    const page = parseInt(pagination.page) || 1;
    const limit = parseInt(pagination.limit) || 50;
    const offset = (page - 1) * limit;

    query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);

    return {
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  async getTransactionReport(month) {
    const query = `
      SELECT * FROM audit_logs 
      WHERE event_type LIKE 'payment.%' 
      AND DATE_TRUNC('month', created_at) = DATE_TRUNC('month', $1::date)
      ORDER BY created_at DESC
    `;
    
    const result = await pool.query(query, [month]);
    return result.rows;
  }

  async getLoginReport(failed = false) {
    const query = `
      SELECT * FROM audit_logs 
      WHERE event_type = ${failed ? "'auth.failed'" : "'auth.success'"}
      ORDER BY created_at DESC
      LIMIT 1000
    `;
    
    const result = await pool.query(query);
    return result.rows;
  }
}

export default new AuditModel();