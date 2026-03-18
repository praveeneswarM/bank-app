import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { v4 as uuidv4 } from 'uuid';

import paymentRoutes from './routes/payment.routes.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { connectRabbitMQ } from './config/rabbitmq.js';
import logger from './config/logger.js';
import { PORT, SERVICE_NAME } from './config/constants.js';

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request ID middleware
app.use((req, res, next) => {
  req.requestId = req.headers['x-request-id'] || uuidv4();
  res.setHeader('x-request-id', req.requestId);
  next();
});

// Routes
app.use('/payments', paymentRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Cannot ${req.method} ${req.path}`
    }
  });
});

// Error handler
app.use(errorHandler);

// Start server
const startServer = async () => {
  try {
    // Connect to RabbitMQ
    await connectRabbitMQ();

    // Create database tables if they don't exist
    await createTables();

    app.listen(PORT, () => {
      logger.info(`${SERVICE_NAME} started`, {
        port: PORT,
        environment: process.env.NODE_ENV
      });
    });
  } catch (error) {
    logger.error('Failed to start server', { error: error.message });
    process.exit(1);
  }
};

// Database table creation
// async function createTables() {
//   const { query } = await import('./config/database.js');
  
//   await query(`
//     CREATE TABLE IF NOT EXISTS payments (
//       id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
//       idempotency_key VARCHAR(255) UNIQUE,
//       user_id VARCHAR(255) NOT NULL,
//       from_account_id VARCHAR(255) NOT NULL,
//       to_account_no VARCHAR(50),
//       ifsc VARCHAR(20),
//       amount DECIMAL(10,2) NOT NULL,
//       remarks TEXT,
//       biller VARCHAR(100),
//       biller_id VARCHAR(50),
//       type VARCHAR(20) NOT NULL,
//       status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
//       error_message TEXT,
//       metadata JSONB DEFAULT '{}',
//       created_at TIMESTAMP NOT NULL DEFAULT NOW(),
//       updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
      
//       CONSTRAINT valid_transfer CHECK (
//         (type = 'TRANSFER' AND to_account_no IS NOT NULL AND ifsc IS NOT NULL) OR
//         (type = 'BILL_PAY' AND biller IS NOT NULL AND biller_id IS NOT NULL)
//       )
//     );
    
//     CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
//     CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
//     CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at);
//     CREATE INDEX IF NOT EXISTS idx_payments_idempotency_key ON payments(idempotency_key);
//   `);
  
//   logger.info('Database tables initialized');
// }

// Database table creation
async function createTables() {
  try {
    const { query, testConnection } = await import('./config/database.js');
    
    // Test connection first
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Could not connect to database');
    }
    
    await query(`
      CREATE TABLE IF NOT EXISTS payments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        idempotency_key VARCHAR(255) UNIQUE,
        user_id VARCHAR(255) NOT NULL,
        from_account_id VARCHAR(255) NOT NULL,
        to_account_no VARCHAR(50),
        ifsc VARCHAR(20),
        amount DECIMAL(10,2) NOT NULL,
        remarks TEXT,
        biller VARCHAR(100),
        biller_id VARCHAR(50),
        type VARCHAR(20) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
        error_message TEXT,
        metadata JSONB DEFAULT '{}',
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
        
        CONSTRAINT valid_transfer CHECK (
          (type = 'TRANSFER' AND to_account_no IS NOT NULL AND ifsc IS NOT NULL) OR
          (type = 'BILL_PAY' AND biller IS NOT NULL AND biller_id IS NOT NULL)
        )
      );
      
      CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
      CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
      CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at);
      CREATE INDEX IF NOT EXISTS idx_payments_idempotency_key ON payments(idempotency_key);
    `);
    
    logger.info('Database tables initialized');
  } catch (error) {
    logger.error('Failed to create database tables', { 
      error: error.message,
      code: error.code 
    });
    throw error;
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

startServer();