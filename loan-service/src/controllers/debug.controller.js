// src/controllers/debug.controller.js
import { query } from '../config/database.js';
import logger from '../config/logger.js';

export const checkDatabase = async (req, res) => {
  try {
    // Try to query the database
    const dbInfo = await query('SELECT NOW() as current_time, current_database() as db_name, current_user as db_user');
    
    // Check if tables exist
    const tables = await query(`
      SELECT table_name, 
             (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    
    // Get table statistics
    let loanStats = null;
    let scheduleStats = null;
    
    if (tables.rows.some(t => t.table_name === 'loans')) {
      const stats = await query(`
        SELECT 
          COUNT(*) as total_loans,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_loans,
          COUNT(CASE WHEN status = 'active' THEN 1 END) as active_loans,
          COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_loans,
          COUNT(CASE WHEN status = 'closed' THEN 1 END) as closed_loans,
          COALESCE(SUM(principal), 0) as total_principal
        FROM loans
      `);
      loanStats = stats.rows[0];
    }
    
    if (tables.rows.some(t => t.table_name === 'loan_schedule')) {
      const stats = await query(`
        SELECT 
          COUNT(*) as total_emis,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_emis,
          COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_emis,
          COUNT(CASE WHEN status = 'overdue' THEN 1 END) as overdue_emis
        FROM loan_schedule
      `);
      scheduleStats = stats.rows[0];
    }
    
    // Get database size
    const dbSize = await query(`
      SELECT pg_database_size(current_database()) as size_bytes,
             pg_size_pretty(pg_database_size(current_database())) as size_pretty
    `);
    
    res.json({
      success: true,
      data: {
        connected: true,
        database: {
          name: dbInfo.rows[0].db_name,
          user: dbInfo.rows[0].db_user,
          current_time: dbInfo.rows[0].current_time,
          size: dbSize.rows[0].size_pretty,
          size_bytes: dbSize.rows[0].size_bytes
        },
        tables: tables.rows.map(t => ({
          name: t.table_name,
          columns: t.column_count
        })),
        statistics: {
          loans: loanStats,
          schedule: scheduleStats
        },
        connection_pool: {
          // These would need to be exposed from your pool
          total: global.poolTotal || 'N/A',
          idle: global.poolIdle || 'N/A',
          active: global.poolActive || 'N/A'
        }
      }
    });
  } catch (error) {
    logger.error('Database check failed', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      error: {
        code: 'DB_CONNECTION_ERROR',
        message: error.message
      }
    });
  }
};

export const createTestData = async (req, res) => {
  try {
    // Create a test loan
    const loanResult = await query(`
      INSERT INTO loans (user_id, account_id, type, principal, interest_rate, tenure_months, emi_amount)
      VALUES (
        '123e4567-e89b-12d3-a456-426614174000',
        '223e4567-e89b-12d3-a456-426614174111',
        'personal',
        100000.00,
        10.5,
        12,
        8791.59
      )
      RETURNING id, created_at
    `);
    
    const loanId = loanResult.rows[0].id;
    
    // Create test schedule entries
    await query(`
      INSERT INTO loan_schedule (loan_id, installment_no, due_date, emi_amount, principal, interest, balance)
      VALUES 
        ($1, 1, NOW() + INTERVAL '1 month', 8791.59, 7915.09, 876.50, 92084.91),
        ($1, 2, NOW() + INTERVAL '2 months', 8791.59, 7980.23, 811.36, 84104.68),
        ($1, 3, NOW() + INTERVAL '3 months', 8791.59, 8045.89, 745.70, 76058.79)
    `, [loanId]);
    
    res.json({
      success: true,
      data: {
        message: 'Test data created successfully',
        loan_id: loanId,
        created_at: loanResult.rows[0].created_at
      }
    });
  } catch (error) {
    logger.error('Failed to create test data', { error: error.message });
    res.status(500).json({
      success: false,
      error: {
        code: 'TEST_DATA_ERROR',
        message: error.message
      }
    });
  }
};