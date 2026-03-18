import authService from '../services/auth.service.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import logger from '../config/logger.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw AppError.unauthorized('No token provided', 'NO_TOKEN');
  }

  const token = authHeader.split(' ')[1];
  
  try {
    const userData = await authService.verifyToken(token);
    req.user = userData;
    next();
  } catch (error) {
    throw AppError.unauthorized(error.message, error.code || 'INVALID_TOKEN');
  }
});

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      throw AppError.unauthorized('Authentication required', 'AUTH_REQUIRED');
    }

    if (!roles.includes(req.user.role)) {
      throw AppError.forbidden('Insufficient permissions', 'INSUFFICIENT_PERMISSIONS');
    }

    next();
  };
};

export const optionalAuth = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    
    try {
      const userData = await authService.verifyToken(token);
      req.user = userData;
    } catch (error) {
      // Ignore auth errors for optional auth
      logger.debug('Optional auth failed:', error.message);
    }
  }
  
  next();
});