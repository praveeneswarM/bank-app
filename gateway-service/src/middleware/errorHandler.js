import { HTTP_STATUS, ERROR_CODES } from '../config/constants.js';
import logger from '../config/logger.js';

const errorHandler = (err, req, res, next) => {
  // Log error
  logger.error('Unhandled error:', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    requestId: req.id
  });

  // Default error response
  const response = {
    success: false,
    error: {
      code: ERROR_CODES.INTERNAL_ERROR,
      message: 'An unexpected error occurred'
    }
  };

  // Handle specific error types
  if (err.name === 'ValidationError') {
    response.error.code = ERROR_CODES.VALIDATION_ERROR;
    response.error.message = err.message;
    res.status(HTTP_STATUS.BAD_REQUEST);
  } else if (err.name === 'UnauthorizedError') {
    response.error.code = ERROR_CODES.UNAUTHORIZED;
    response.error.message = 'Authentication failed';
    res.status(HTTP_STATUS.UNAUTHORIZED);
  } else if (err.code === 'ECONNREFUSED') {
    response.error.code = ERROR_CODES.SERVICE_UNAVAILABLE;
    response.error.message = 'Downstream service unavailable';
    res.status(HTTP_STATUS.SERVICE_UNAVAILABLE);
  } else {
    res.status(HTTP_STATUS.INTERNAL_SERVER);
  }

  // Add request ID to response
  res.setHeader('X-Request-Id', req.id);
  
  res.json(response);
};

// 404 handler
export const notFoundHandler = (req, res) => {
  logger.warn('Route not found', {
    path: req.path,
    method: req.method,
    requestId: req.id
  });

  res.status(HTTP_STATUS.NOT_FOUND).json({
    success: false,
    error: {
      code: ERROR_CODES.NOT_FOUND,
      message: `Route ${req.method} ${req.path} not found`
    }
  });
};

export default errorHandler;