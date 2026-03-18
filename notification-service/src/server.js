import 'express-async-errors';
import express from 'express';
import dotenv from 'dotenv';
import connectDB from './config/database.js';
import logger from './config/logger.js';
import routes from './routes/notification.routes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requestId } from './middleware/requestId.js';
import eventConsumer from './consumers/event.consumer.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3007;

// Middleware
app.use(express.json());
app.use(requestId);

// Request logging
app.use((req, res, next) => {
  logger.info('Incoming request', {
    method: req.method,
    path: req.path,
    requestId: req.requestId,
    ip: req.ip
  });
  next();
});

// Routes
app.use('/', routes);

// Error handling
app.use(errorHandler);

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

// Start server
const startServer = async () => {
  try {
    await connectDB();
    
    // Start event consumer (don't block server startup)
    eventConsumer.start().catch(error => {
      logger.error('Failed to start event consumer:', error);
    });

    const server = app.listen(PORT, () => {
      logger.info(`Notification service running on port ${PORT}`);
    });

    // Graceful shutdown
    const shutdown = async () => {
      logger.info('Received shutdown signal');
      
      server.close(async () => {
        logger.info('HTTP server closed');
        await eventConsumer.shutdown();
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();