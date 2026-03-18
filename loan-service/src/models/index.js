import { query, getClient } from '../config/database.js';
import logger from '../config/logger.js';

export const Loan = {
  async create(data) {
    const { user_id, account_id, type, principal, interest_rate, tenure_months, emi_amount, status = 'pending' } = data;
    const result = await query(
      `INSERT INTO loans (user_id, account_id, type, principal, interest_rate, tenure_months, emi_amount, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [user_id, account_id, type, principal, interest_rate, tenure_months, emi_amount, status]
    );
    return result.rows[0];
  },

  async findById(id) {
    const result = await query('SELECT * FROM loans WHERE id = $1', [id]);
    return result.rows[0];
  },

  async findByUser(userId, limit = 20, offset = 0) {
    const result = await query(
      'SELECT * FROM loans WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
      [userId, limit, offset]
    );
    return result.rows;
  },

  async updateStatus(id, status, additionalFields = {}) {
    const setClause = Object.keys(additionalFields)
      .map((key, index) => `${key} = $${index + 3}`)
      .join(', ');
    
    const values = [id, status, ...Object.values(additionalFields)];
    
    const result = await query(
      `UPDATE loans SET status = $2, updated_at = NOW() ${setClause ? ', ' + setClause : ''}
       WHERE id = $1 RETURNING *`,
      values
    );
    return result.rows[0];
  },

  async update(id, data) {
    const fields = Object.keys(data)
      .map((key, index) => `${key} = $${index + 2}`)
      .join(', ');
    
    const values = [id, ...Object.values(data)];
    
    const result = await query(
      `UPDATE loans SET ${fields}, updated_at = NOW() WHERE id = $1 RETURNING *`,
      values
    );
    return result.rows[0];
  },

  async findPendingApproval(limit = 50) {
    const result = await query(
      "SELECT * FROM loans WHERE status = 'pending' ORDER BY created_at ASC LIMIT $1",
      [limit]
    );
    return result.rows;
  },

  async findActiveLoans() {
    const result = await query(
      "SELECT * FROM loans WHERE status = 'active' ORDER BY created_at ASC"
    );
    return result.rows;
  }
};

export const Schedule = {
  async createMany(scheduleEntries) {
    if (scheduleEntries.length === 0) return [];
    
    const values = [];
    const valueStrings = [];
    
    scheduleEntries.forEach((entry, index) => {
      const baseIndex = index * 8;
      valueStrings.push(
        `($${baseIndex + 1}, $${baseIndex + 2}, $${baseIndex + 3}, $${baseIndex + 4}, $${baseIndex + 5}, $${baseIndex + 6}, $${baseIndex + 7}, $${baseIndex + 8})`
      );
      values.push(
        entry.loan_id,
        entry.installment_no,
        entry.due_date,
        entry.emi_amount,
        entry.principal,
        entry.interest,
        entry.balance,
        entry.status
      );
    });
    
    const result = await query(
      `INSERT INTO loan_schedule 
       (loan_id, installment_no, due_date, emi_amount, principal, interest, balance, status)
       VALUES ${valueStrings.join(', ')} RETURNING *`,
      values
    );
    
    return result.rows;
  },

  async findByLoanId(loanId) {
    const result = await query(
      'SELECT * FROM loan_schedule WHERE loan_id = $1 ORDER BY installment_no ASC',
      [loanId]
    );
    return result.rows;
  },

  async findDueEmis(date) {
    const result = await query(
      `SELECT ls.*, l.principal as loan_principal, l.interest_rate, l.user_id, l.account_id
       FROM loan_schedule ls
       JOIN loans l ON ls.loan_id = l.id
       WHERE ls.due_date <= $1 
         AND ls.status = 'pending'
         AND l.status = 'active'`,
      [date]
    );
    return result.rows;
  },

  async markAsPaid(id, paidAt = new Date()) {
    const result = await query(
      "UPDATE loan_schedule SET status = 'paid', paid_at = $2 WHERE id = $1 RETURNING *",
      [id, paidAt]
    );
    return result.rows[0];
  },

  async markAsOverdue(id) {
    const result = await query(
      "UPDATE loan_schedule SET status = 'overdue' WHERE id = $1 RETURNING *",
      [id]
    );
    return result.rows[0];
  },

  async updateStatus(id, status) {
    const result = await query(
      "UPDATE loan_schedule SET status = $2 WHERE id = $1 RETURNING *",
      [id, status]
    );
    return result.rows[0];
  },

  async getLoanSummary(loanId) {
    const result = await query(
      `SELECT 
        COUNT(*) as total_installments,
        COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_installments,
        COUNT(CASE WHEN status = 'overdue' THEN 1 END) as overdue_installments,
        SUM(CASE WHEN status = 'paid' THEN principal ELSE 0 END) as total_principal_paid,
        SUM(CASE WHEN status = 'paid' THEN interest ELSE 0 END) as total_interest_paid,
        SUM(CASE WHEN status IN ('pending', 'overdue') THEN principal ELSE 0 END) as outstanding_principal
       FROM loan_schedule WHERE loan_id = $1`,
      [loanId]
    );
    return result.rows[0];
  }
};