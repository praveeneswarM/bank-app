import 'express-async-errors';
import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import logger from './config/logger.js';
import { connectRabbitMQ } from './config/rabbitmq.js';
import userRoutes from './routes/user.routes.js';
import healthRoutes from './routes/health.routes.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { startConsumers } from './consumers/event.consumer.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3002;
const SERVICE_NAME = process.env.SERVICE_NAME || 'user-service';

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request ID middleware
app.use((req, res, next) => {
  req.id = req.headers['x-request-id'] || `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  res.setHeader('x-request-id', req.id);
  next();
});

// Static files for uploads
app.use('/uploads', express.static(path.join(process.cwd(), process.env.UPLOAD_DIR || 'uploads')));

// Routes
app.use('/', healthRoutes);
app.use('/users', userRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Server startup
const startServer = async () => {
  try {
    // Connect to RabbitMQ
    await connectRabbitMQ();
    
    // Start event consumers
    await startConsumers();

    app.listen(PORT, () => {
      logger.info(`${SERVICE_NAME} started on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start server', { error: error.message });
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

async function gracefulShutdown() {
  logger.info('Received shutdown signal, starting graceful shutdown');
  
  // Close server
  server.close(() => {
    logger.info('HTTP server closed');
  });

  // Close RabbitMQ connection
  try {
    await closeConnection();
    logger.info('RabbitMQ connection closed');
  } catch (error) {
    logger.error('Error closing RabbitMQ connection', { error: error.message });
  }

  // Exit process
  setTimeout(() => {
    logger.info('Shutdown complete');
    process.exit(0);
  }, 1000);
}

startServer();

export default app;