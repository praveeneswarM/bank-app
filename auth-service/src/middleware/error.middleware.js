import logger from '../config/logger.js';
import AppError from '../utils/AppError.js';

export const errorHandler = (err, req, res, next) => {
  // Add request context to error log
  const errorContext = {
    requestId: req.id,
    path: req.path,
    method: req.method,
    ip: req.ip,
    user: req.user?.userId,
  };

  if (err instanceof AppError) {
    logger.error('Operational error:', {
      ...errorContext,
      error: {
        message: err.message,
        code: err.code,
        statusCode: err.statusCode,
        stack: err.stack,
      },
    });

    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
      },
    });
  }

  // Unexpected errors
  logger.error('Unexpected error:', {
    ...errorContext,
    error: {
      message: err.message,
      stack: err.stack,
    },
  });

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    },
  });
};

export const notFound = (req, res, next) => {
  const error = AppError.notFound(`Route ${req.method} ${req.path} not found`);
  next(error);
};