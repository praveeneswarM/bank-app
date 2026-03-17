import { successResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../config/constants.js';
import pkg from 'pg';
const { Pool } = pkg;
import { getChannel } from '../config/rabbitmq.js';
import logger from '../config/logger.js';

export const healthCheck = async (req, res) => {
  const health = {
    status: 'ok',
    service: process.env.SERVICE_NAME || 'user-service',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    dependencies: {}
  };

  // Check database connection
  try {
    const pool = new Pool({
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectionTimeoutMillis: 2000
    });
    
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    await pool.end();
    
    health.dependencies.database = 'up';
  } catch (error) {
    health.dependencies.database = 'down';
    health.status = 'degraded';
    logger.error('Health check - database down', { error: error.message });
  }

  // Check RabbitMQ connection
  try {
    const channel = getChannel();
    if (channel && channel.connection) {
      health.dependencies.rabbitmq = 'up';
    } else {
      health.dependencies.rabbitmq = 'down';
      health.status = 'degraded';
    }
  } catch (error) {
    health.dependencies.rabbitmq = 'down';
    health.status = 'degraded';
    logger.error('Health check - rabbitmq down', { error: error.message });
  }

  const statusCode = health.status === 'ok' ? HTTP_STATUS.OK : HTTP_STATUS.INTERNAL_SERVER;
  
  return res.status(statusCode)
    .json(successResponse(health, 'Health check completed'));
};