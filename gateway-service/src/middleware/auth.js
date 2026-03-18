import jwt from 'jsonwebtoken';
import { HTTP_STATUS, ERROR_CODES } from '../config/constants.js';
import logger from '../config/logger.js';
import { getRouteConfig } from '../config/routes.js';

export const verifyJWT = async (req, res, next) => {
  try {
    const routeConfig = getRouteConfig(req.path);
    
    // Skip auth for routes that don't require it
    if (!routeConfig || !routeConfig.auth) {
      return next();
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: {
          code: ERROR_CODES.UNAUTHORIZED,
          message: 'No token provided'
        }
      });
    }

    const token = authHeader.split(' ')[1];
    
    // Verify token with RS256
    const decoded = jwt.verify(token, process.env.JWT_PUBLIC_KEY, {
      algorithms: [process.env.JWT_ALGORITHM || 'RS256']
    });

    // Check role-based access
    if (routeConfig.roles && routeConfig.roles.length > 0) {
      const userRole = decoded.role || 'user';
      if (!routeConfig.roles.includes(userRole)) {
        return res.status(HTTP_STATUS.FORBIDDEN).json({
          success: false,
          error: {
            code: ERROR_CODES.FORBIDDEN,
            message: 'Insufficient permissions'
          }
        });
      }
      req.userRole = userRole;
    }

    // Attach user info to request
    req.userId = decoded.sub || decoded.userId;
    req.user = decoded;
    
    next();
  } catch (error) {
    logger.error('JWT verification error:', error);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: {
          code: ERROR_CODES.UNAUTHORIZED,
          message: 'Token expired'
        }
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        error: {
          code: ERROR_CODES.UNAUTHORIZED,
          message: 'Invalid token'
        }
      });
    }

    return res.status(HTTP_STATUS.UNAUTHORIZED).json({
      success: false,
      error: {
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Authentication failed'
      }
    });
  }
};

export const injectHeaders = (req, res, next) => {
  // Add headers before proxying
  if (req.userId) {
    req.headers['x-user-id'] = req.userId;
  }
  if (req.userRole) {
    req.headers['x-user-role'] = req.userRole;
  }
  req.headers['x-request-id'] = req.id;
  
  next();
};