import pkg from 'pg';
const { Pool } = pkg;
import logger from './logger.js';

// Log database configuration (without password)
logger.info('Initializing database pool with config:', {
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  ssl: process.env.DB_SSL === 'true' ? 'enabled' : 'disabled'
});

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'audit_service',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000, // Increased timeout
});

pool.on('connect', () => {
  logger.info('Database client connected');
});

pool.on('acquire', () => {
  logger.debug('Database client acquired');
});

pool.on('remove', () => {
  logger.debug('Database client removed');
});

pool.on('error', (err) => {
  logger.error('Unexpected database error', { 
    error: err.message,
    code: err.code
  });
});

// Test the connection
pool.connect((err, client, release) => {
  if (err) {
    logger.error('Error acquiring client', { 
      error: err.message,
      code: err.code
    });
  } else {
    release();
  }
});

export default pool;