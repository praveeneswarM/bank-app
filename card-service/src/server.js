import dotenv from 'dotenv';
import app from './app.js';
import logger from './config/logger.js';

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 3008;
const SERVICE_NAME = process.env.SERVICE_NAME || 'card-service';

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', {
    error: error.message,
    stack: error.stack,
    service: SERVICE_NAME
  });
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', {
    reason: reason.message || reason,
    stack: reason.stack,
    service: SERVICE_NAME
  });
  process.exit(1);
});

// Start server
const server = app.listen(PORT, () => {
  logger.info(`${SERVICE_NAME} started successfully`, {
    port: PORT,
    environment: process.env.NODE_ENV,
    service: SERVICE_NAME
  });
});

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received. Starting graceful shutdown...`, {
    service: SERVICE_NAME
  });

  server.close(() => {
    logger.info('HTTP server closed', { service: SERVICE_NAME });
    
    // Close database connections
    import('./config/database.js').then(db => {
      // Add any cleanup logic here
      logger.info('Database connections closed', { service: SERVICE_NAME });
      process.exit(0);
    }).catch((err) => {
      logger.error('Error during shutdown', {
        error: err.message,
        service: SERVICE_NAME
      });
      process.exit(1);
    });
  });

  // Force shutdown after timeout
  setTimeout(() => {
    logger.error('Forced shutdown after timeout', { service: SERVICE_NAME });
    process.exit(1);
  }, 30000);
};

// Listen for shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export default server;