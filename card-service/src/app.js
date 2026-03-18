import express from 'express';
import 'express-async-errors';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import path from 'path';
import { fileURLToPath } from 'url';

import requestContext from './middleware/requestContext.js';
import errorHandler from './middleware/errorHandler.js';
import healthRoutes from './routes/healthRoutes.js';
import cardRoutes from './routes/cardRoutes.js';
import logger from './config/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Security middleware - Helmet with customized CSP for API
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

// Compression middleware
app.use(compression());

// CORS configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:3000', 'http://localhost:3001'],
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id', 'X-Request-ID'],
  exposedHeaders: ['x-request-id', 'X-Request-ID'],
  credentials: true,
  maxAge: 86400 // 24 hours
}));

// Body parsing middleware with increased limits for card data
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf.toString();
  }
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request context middleware (adds requestId and logging)
app.use(requestContext);

// Static files (if needed for documentation)
app.use('/api-docs', express.static(path.join(__dirname, '../public')));

// Health check endpoint (unauthenticated)
app.use('/health', healthRoutes);

// API routes
app.use('/cards', cardRoutes);

// Root endpoint for API information
app.get('/', (req, res) => {
  res.json({
    success: true,
    data: {
      service: process.env.SERVICE_NAME || 'card-service',
      version: '1.0.0',
      endpoints: {
        health: '/health',
        cards: {
          list: 'GET /cards',
          issue: 'POST /cards/issue',
          freeze: 'PATCH /cards/:id/freeze',
          updateLimit: 'PATCH /cards/:id/limit',
          authorize: 'POST /cards/:id/authorize',
          transactions: 'GET /cards/:id/transactions'
        }
      },
      documentation: '/api-docs'
    }
  });
});

// 404 handler for undefined routes
app.use((req, res) => {
  logger.warn('Route not found', {
    method: req.method,
    path: req.path,
    ip: req.ip,
    requestId: req.id
  });
  
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Cannot ${req.method} ${req.path}`,
      requestId: req.id
    }
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

// Export for testing and server startup
export default app;