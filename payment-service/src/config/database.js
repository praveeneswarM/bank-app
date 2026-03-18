import pkg from 'pg';
import logger from './logger.js';

const { Pool } = pkg;

// Define pool first
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME || 'payment_service',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD ? String(process.env.DB_PASSWORD) : 'Nimesh236',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Then use pool (these event handlers come after pool is defined)
pool.on('connect', () => {
  logger.info('Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  logger.error('Unexpected database error', { 
    error: err.message,
    code: err.code
  });
});

export const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    logger.debug('Executed query', { 
      text: text.substring(0, 100) + (text.length > 100 ? '...' : ''), 
      duration, 
      rows: res.rowCount 
    });
    return res;
  } catch (error) {
    logger.error('Query error', { 
      text: text.substring(0, 100) + (text.length > 100 ? '...' : ''), 
      error: error.message,
      code: error.code
    });
    throw error;
  }
};

export const getClient = async () => {
  const client = await pool.connect();
  const query = client.query;
  const release = client.release;

  const timeout = setTimeout(() => {
    logger.error('Client has been checked out for too long', {
      stack: new Error().stack
    });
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

export const testConnection = async () => {
  let client;
  try {
    client = await pool.connect();
    const result = await client.query('SELECT NOW() as time');
    logger.info('Database connection test successful', { time: result.rows[0].time });
    return true;
  } catch (error) {
    logger.error('Database connection test failed', { 
      error: error.message,
      code: error.code 
    });
    return false;
  } finally {
    if (client) client.release();
  }
};

export default {
  query,
  getClient,
  testConnection
};