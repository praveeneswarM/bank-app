import logger from '../config/logger.js';

export const errorHandler = (err, req, res, next) => {
  logger.error({
    err,
    requestId: req.id,
    method: req.method,
    url: req.url
  }, 'Unhandled error');

  // Handle specific error types
  if (err.message === 'Transaction not found') {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: err.message
      }
    });
  }

  if (err.message.includes('Insufficient balance')) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INSUFFICIENT_BALANCE',
        message: err.message
      }
    });
  }

  if (err.message.includes('Account validation failed')) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'ACCOUNT_VALIDATION_FAILED',
        message: err.message
      }
    });
  }

  if (err.message.includes('Transfer failed')) {
    return res.status(409).json({
      success: false,
      error: {
        code: 'TRANSFER_FAILED',
        message: err.message
      }
    });
  }

  // Default error response
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred'
    }
  });
};