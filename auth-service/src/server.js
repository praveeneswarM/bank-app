import express from 'express';
import 'express-async-errors';
import dotenv from 'dotenv';

import connectDB from './config/database.js';
import { connectRedis } from './config/redis.js';
import { connectRabbitMQ } from './config/rabbitmq.js';
import logger from './config/logger.js';
import authRoutes from './routes/auth.routes.js';
import { errorHandler, notFound } from './middleware/error.middleware.js';
import generateRequestId from './utils/generateRequestId.js';

dotenv.config({ path: './.env' });

const app = express();
const PORT = process.env.PORT || 3001;

// Request ID middleware
app.use((req, res, next) => {
  req.id = generateRequestId();
  res.setHeader('X-Request-ID', req.id);
  next();
});

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
app.use((req, res, next) => {
  logger.info('Incoming request', {
    requestId: req.id,
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });
  next();
});

// Routes
app.use('/auth', authRoutes);

// Health check (additional simple endpoint)
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: process.env.SERVICE_NAME || 'auth-service',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    },
  });
});

// 404 handler
app.use(notFound);

// Error handler
app.use(errorHandler);

// Graceful shutdown
const gracefulShutdown = async () => {
  logger.info('Received shutdown signal, closing connections...');
  
  try {
    // Close server
    if (server) {
      await new Promise((resolve) => {
        server.close(resolve);
      });
    }
    
    logger.info('Server closed');
    process.exit(0);
  } catch (error) {
    logger.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Start server
const startServer = async () => {
  try {
    // Connect to databases
    await connectDB();
    await connectRedis();
    await connectRabbitMQ();

    const server = app.listen(PORT, () => {
      logger.info(`Auth service running on port ${PORT}`);
    });

    server.timeout = 30000; // 30 seconds

    return server;
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

const server = await startServer();

export default app;