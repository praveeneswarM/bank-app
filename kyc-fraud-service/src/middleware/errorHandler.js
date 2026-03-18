import logger from '../config/logger.js';

export const errorHandler = (err, req, res, next) => {
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    requestId: req.id
  });

  // Handle specific error types
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: err.message }
    });
  }

  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' }
    });
  }

  if (err.code === '23505') { // PostgreSQL unique violation
    return res.status(409).json({
      success: false,
      error: { code: 'DUPLICATE_ERROR', message: 'Resource already exists' }
    });
  }

  // Default error
  res.status(500).json({
    success: false,
    error: { 
      code: 'INTERNAL_ERROR', 
      message: process.env.NODE_ENV === 'production' 
        ? 'An unexpected error occurred' 
        : err.message 
    }
  });
};