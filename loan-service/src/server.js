import 'express-async-errors';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { v4 as uuidv4 } from 'uuid';

import { env } from './config/env.js';
import logger, { createRequestLogger } from './config/logger.js';
import db, { initializeDatabase } from './config/database.js';  // Updated import
import loanRoutes from './routes/loan.routes.js';
import healthRoutes from './routes/health.routes.js';
import { errorHandler, notFound } from './middleware/error.middleware.js';
import { requestId } from './middleware/request-id.middleware.js';
import startEMICron from './cron/emi.cron.js';

const app = express();

// Trust proxy if behind reverse proxy
app.set('trust proxy', 1);

// Middleware
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request ID and logging
app.use(requestId);
app.use((req, res, next) => {
  req.logger = createRequestLogger(req);
  next();
});

// Request logging
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    req.logger.info('Request completed', {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration
    });
  });
  
  next();
});

// Routes
app.use('/health', healthRoutes);
app.use('/loans', loanRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server with database initialization
const startServer = async () => {
  try {
    // Initialize database tables
    logger.info('Checking database connection and initializing tables...');
    await initializeDatabase();
    
    // Start server
    const server = app.listen(env.port, () => {
      logger.info(`Loan service started on port ${env.port}`);
      
      // Start cron jobs in production
      if (env.nodeEnv === 'production') {
        startEMICron();
      }
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      logger.info(`${signal} received, shutting down gracefully`);
      
      server.close(() => {
        logger.info('HTTP server closed');
        process.exit(0);
      });
      
      // Force close after 10 seconds
      setTimeout(() => {
        logger.error('Could not close connections in time, forcefully shutting down');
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

process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { error: error.message, stack: error.stack });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled rejection', { reason, promise });
});

// Start the server
startServer();

export default app;