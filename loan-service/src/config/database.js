import pkg from 'pg';
import logger from './logger.js';
import { env } from './env.js';

const { Pool } = pkg;

const pool = new Pool({
  host: env.db.host,
  port: env.db.port,
  database: env.db.name,
  user: env.db.user,
  password: (env.db.password || 'postgres'),
  min: env.db.poolMin,
  max: env.db.poolMax,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('connect', () => {
  logger.info('Database connected');
});

pool.on('error', (err) => {
  logger.error('Unexpected database error', { error: err.message, stack: err.stack });
});

export const query = async (text, params) => {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    logger.debug('Executed query', { text, duration, rows: result.rowCount });
    return result;
  } catch (error) {
    logger.error('Query error', { text, error: error.message, stack: error.stack });
    throw error;
  }
};

export const getClient = async () => {
  const client = await pool.connect();
  const query = client.query;
  const release = client.release;

  const timeout = setTimeout(() => {
    logger.error('Client has been checked out for too long', { stack: new Error().stack });
  }, 5000);

  client.query = (...args) => {
    client.lastQuery = args;
    return query.apply(client, args);
  };

  client.release = () => {
    clearTimeout(timeout);
    client.query = query;
    client.release = release;
    return release.apply(client);
  };

  return client;
};

// ADD THIS FUNCTION - Initialize database tables
export const initializeDatabase = async () => {
  try {
    logger.info('Initializing database tables...');
    
    // Create loans table
    await query(`
      CREATE TABLE IF NOT EXISTS loans (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id       UUID NOT NULL,
        account_id    UUID NOT NULL,
        type          VARCHAR(20),
        principal     NUMERIC(15,2),
        interest_rate NUMERIC(5,2),
        tenure_months INTEGER,
        emi_amount    NUMERIC(10,2),
        status        VARCHAR(20) DEFAULT 'pending',
        disbursed_at  TIMESTAMPTZ,
        closed_at     TIMESTAMPTZ,
        created_at    TIMESTAMPTZ DEFAULT NOW(),
        updated_at    TIMESTAMPTZ DEFAULT NOW(),
        approved_by   UUID,
        remarks       TEXT
      )
    `);
    logger.info('✓ Loans table created/verified');

    // Create loan_schedule table
    await query(`
      CREATE TABLE IF NOT EXISTS loan_schedule (
        id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        loan_id         UUID REFERENCES loans(id) ON DELETE CASCADE,
        installment_no  INTEGER,
        due_date        DATE,
        emi_amount      NUMERIC(10,2),
        principal       NUMERIC(10,2),
        interest        NUMERIC(10,2),
        balance         NUMERIC(15,2),
        status          VARCHAR(20) DEFAULT 'pending',
        paid_at         TIMESTAMPTZ,
        created_at      TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    logger.info('✓ Loan schedule table created/verified');

    // Create indexes for better performance
    await query('CREATE INDEX IF NOT EXISTS idx_loans_user_id ON loans(user_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_loans_status ON loans(status)');
    await query('CREATE INDEX IF NOT EXISTS idx_loan_schedule_loan_id ON loan_schedule(loan_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_loan_schedule_due_date ON loan_schedule(due_date)');
    await query('CREATE INDEX IF NOT EXISTS idx_loan_schedule_status ON loan_schedule(status)');
    logger.info('✓ Indexes created/verified');

    // Create updated_at trigger function
    await query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
          NEW.updated_at = NOW();
          RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // Create trigger for loans table
    await query(`
      DROP TRIGGER IF EXISTS update_loans_updated_at ON loans;
      CREATE TRIGGER update_loans_updated_at
          BEFORE UPDATE ON loans
          FOR EACH ROW
          EXECUTE FUNCTION update_updated_at_column();
    `);
    logger.info('✓ Triggers created/verified');

    // Verify tables exist
    const tables = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('loans', 'loan_schedule')
    `);
    
    logger.info('Database initialization complete', { 
      tables: tables.rows.map(t => t.table_name) 
    });

  } catch (error) {
    logger.error('Failed to initialize database tables', { 
      error: error.message, 
      stack: error.stack 
    });
    throw error;
  }
};

export default {
  query,
  getClient,
  initializeDatabase,
};