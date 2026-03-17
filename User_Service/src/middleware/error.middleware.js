import logger from '../config/logger.js';
import { errorResponse } from '../utils/response.js';
import { HTTP_STATUS, ERROR_CODES } from '../config/constants.js';

export const errorHandler = (err, req, res, next) => {
  const requestId = req.headers['x-request-id'] || req.id || 'unknown';
  
  logger.error('Unhandled error', {
    requestId,
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });

  // Handle specific error types
  if (err.name === 'ValidationError') {
    return res.status(HTTP_STATUS.BAD_REQUEST)
      .json(errorResponse(ERROR_CODES.VALIDATION_ERROR, err.message));
  }

  if (err.name === 'UnauthorizedError') {
    return res.status(HTTP_STATUS.UNAUTHORIZED)
      .json(errorResponse(ERROR_CODES.UNAUTHORIZED, err.message));
  }

  if (err.code === '23505') { // PostgreSQL unique violation
    return res.status(HTTP_STATUS.CONFLICT)
      .json(errorResponse(ERROR_CODES.USER_ALREADY_EXISTS, 'User already exists'));
  }

  // Default error
  return res.status(HTTP_STATUS.INTERNAL_SERVER)
    .json(errorResponse(ERROR_CODES.INTERNAL_ERROR, 'Internal server error'));
};

export const notFoundHandler = (req, res) => {
  logger.warn('Route not found', { path: req.path, method: req.method });
  
  res.status(HTTP_STATUS.NOT_FOUND)
    .json(errorResponse('NOT_FOUND', `Cannot ${req.method} ${req.path}`));
};