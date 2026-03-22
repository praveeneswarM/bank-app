import express from 'express';
import 'express-async-errors';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Config imports
import logger, { stream } from './config/logger.js';
import connectDB from './config/database.js';
import { getRedisClient } from './config/redis.js';
import { SERVICE_ROUTES } from './config/constants.js';

// Middleware imports
import requestId from './middleware/requestId.js';
import rateLimiter from './middleware/rateLimiter.js';
import { verifyJWT, injectHeaders } from './middleware/auth.js';
import { createServiceProxy } from './middleware/proxy.js';
import errorHandler, { notFoundHandler } from './middleware/errorHandler.js';

// Route imports
import healthRoutes from './routes/health.js';

const app = express();
const PORT = process.env.PORT || 4000;

// Initialize connections
await connectDB();
const redisClient = getRedisClient();

// Global middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5173'],
  credentials: true,
  optionsSuccessStatus: 200
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Add request ID
app.use(requestId);

// Structured logging
app.use(morgan('combined', { 
  stream,
  skip: (req) => req.path === '/health' // Skip health checks in logs
}));

// Rate limiting
app.use(rateLimiter);

// Health check endpoint (unauthenticated)
app.use('/health', healthRoutes);

// Proxy middleware setup
Object.entries(SERVICE_ROUTES).forEach(([route, config]) => {
  const proxyMiddleware = createServiceProxy(config.service);
  
  if (config.auth) {
    // Protected route with auth
    app.use(route, verifyJWT, injectHeaders, proxyMiddleware);
  } else {
    // Public route
    app.use(route, proxyMiddleware);
  }
  
  logger.info(`Registered route: ${route} -> ${config.service}`);
});

// 404 handler
app.use(notFoundHandler);

// Error handling middleware
app.use(errorHandler);

// Graceful shutdown
const gracefulShutdown = async () => {
  logger.info('Received shutdown signal, closing connections...');
  
  try {
    await redisClient.quit();
    await mongoose.connection.close();
    
    server.close(() => {
      logger.info('HTTP server closed');
      process.exit(0);
    });
  } catch (error) {
    logger.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Start server
const server = app.listen(PORT, () => {
  logger.info(`Gateway service listening on port ${PORT}`);
});

export default app;