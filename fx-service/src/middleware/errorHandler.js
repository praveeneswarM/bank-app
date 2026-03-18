import logger from '../config/logger.js';

const errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message = err.message || 'An unexpected error occurred';

  logger.error('Request error', {
    requestId: req.id,
    path: req.path,
    method: req.method,
    status,
    code,
    message,
    stack: err.stack,
  });

  res.status(status).json({
    success: false,
    error: {
      code,
      message,
    },
  });
};

export default errorHandler;