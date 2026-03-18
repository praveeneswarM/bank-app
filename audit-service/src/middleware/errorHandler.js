import logger from '../config/logger.js';

export const errorHandler = (err, req, res, next) => {
  logger.error('Error handled', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    requestId: req.id
  });

  const status = err.status || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message = err.message || 'Internal server error';

  res.status(status).json({
    success: false,
    error: { code, message }
  });
};