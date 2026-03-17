import { errorResponse } from '../utils/response.js';
import { HTTP_STATUS, ERROR_CODES } from '../config/constants.js';
import logger from '../config/logger.js';

export const requireAdmin = (req, res, next) => {
  // Check for admin API key in headers (simpler approach for internal services)
  const adminKey = req.headers['x-admin-api-key'];
  
  if (adminKey && adminKey === process.env.ADMIN_API_KEY) {
    req.isAdmin = true;
    return next();
  }

  // Alternative: Check JWT role claim
  if (req.user && req.user.role === 'admin') {
    req.isAdmin = true;
    return next();
  }

  logger.warn('Unauthorized admin access attempt', { 
    userId: req.user?.id,
    path: req.path 
  });

  return res.status(HTTP_STATUS.FORBIDDEN)
    .json(errorResponse(ERROR_CODES.FORBIDDEN, 'Admin access required'));
};