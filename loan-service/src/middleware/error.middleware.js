import logger from '../config/logger.js';
import { AppError } from '../utils/errors.js';

export const errorHandler = (err, req, res, next) => {
  const requestLogger = logger.child({ requestId: req.id });
  
  // Default error
  let statusCode = 500;
  let errorCode = 'INTERNAL_SERVER_ERROR';
  let message = 'Internal server error';
  
  // If it's our custom error
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    errorCode = err.code;
    message = err.message;
  } else if (err.isJoi) {
    // Joi validation error
    statusCode = 400;
    errorCode = 'VALIDATION_ERROR';
    message = err.details.map(d => d.message).join(', ');
  }
  
  // Log error
  requestLogger.error('Request error', {
    statusCode,
    errorCode,
    message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });
  
  // Send response
  res.status(statusCode).json({
    success: false,
    error: {
      code: errorCode,
      message
    }
  });
};

export const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Cannot ${req.method} ${req.path}`
    }
  });
};