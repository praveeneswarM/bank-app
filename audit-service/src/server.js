import app from './app.js';
import logger from './config/logger.js';
import { connectRabbitMQ } from './config/rabbitmq.js';
import { startConsumer } from './services/rabbitmq.consumer.js';
import pool from './config/database.js';

const PORT = process.env.PORT || 3009;

const startServer = async () => {
  try {
    // Test database connection
    await pool.query('SELECT NOW()');
    logger.info('Database connected successfully');

    // Connect to RabbitMQ
    await connectRabbitMQ();
    
    // Start consumer
    await startConsumer();

    // Start HTTP server
    const server = app.listen(PORT, () => {
      logger.info(`Audit service running on port ${PORT}`);
    });

    // Graceful shutdown
    const shutdown = async () => {
      logger.info('Shutting down gracefully...');
      
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

  } catch (error) {
    logger.error('Failed to start server', { error: error.message });
    process.exit(1);
  }
};

startServer();