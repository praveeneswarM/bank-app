import { v4 as uuidv4 } from 'uuid';
import logger from '../config/logger.js';

const requestContext = (req, res, next) => {
  const requestId = req.headers['x-request-id'] || uuidv4();
  global.requestId = requestId;
  
  // Add requestId to response headers
  res.setHeader('x-request-id', requestId);
  
  // Log incoming request
  logger.info('Incoming request', {
    method: req.method,
    path: req.path,
    query: req.query,
    ip: req.ip,
    userAgent: req.get('user-agent')
  });
  
  // Capture response finish to log
  res.on('finish', () => {
    logger.info('Request completed', {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      responseTime: Date.now() - req.startTime
    });
  });
  
  req.startTime = Date.now();
  next();
};

export default requestContext;