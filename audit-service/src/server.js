import 'dotenv/config';
import app from './app.js';
import logger from './config/logger.js';
import { connectRabbitMQ } from './config/rabbitmq.js';
import { startConsumer } from './services/rabbitmq.consumer.js';
import pool from './config/database.js';

const PORT = process.env.PORT || 3009;

const validateEnvironment = () => {
  const required = ['DB_PASSWORD', 'DB_USER', 'DB_NAME', 'ADMIN_API_KEY'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
};

const startServer = async () => {
  try {
    // Validate environment variables
    validateEnvironment();
    
    logger.info('Starting server with config:', {
      nodeEnv: process.env.NODE_ENV,
      port: PORT,
      dbHost: process.env.DB_HOST,
      dbName: process.env.DB_NAME,
      dbUser: process.env.DB_USER
    });

    // Test database connection with proper error handling
    logger.info('Testing database connection...');
    const client = await pool.connect();
    try {
      const result = await client.query('SELECT NOW()');
      logger.info('Database connected successfully', { time: result.rows[0].now });
    } finally {
      client.release();
    }

    // Connect to RabbitMQ
    logger.info('Connecting to RabbitMQ...');
    await connectRabbitMQ();
    
    // Start consumer
    logger.info('Starting RabbitMQ consumer...');
    await startConsumer();

    // Start HTTP server
    const server = app.listen(PORT, () => {
      logger.info(`Audit service running on port ${PORT}`);
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      logger.info(`${signal} received. Shutting down gracefully...`);
      
      server.close(async () => {
        try {
          await pool.end();
          logger.info('Database pool closed');
          process.exit(0);
        } catch (error) {
          logger.error('Error during shutdown', { error: error.message });
          process.exit(1);
        }
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    logger.error('Failed to start server', { 
      error: error.message,
      stack: error.stack 
    });
    process.exit(1);
  }
};

startServer();