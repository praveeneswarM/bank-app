import jwt from 'jsonwebtoken';
import { errorResponse } from '../utils/response.js';
import { HTTP_STATUS, ERROR_CODES } from '../config/constants.js';
import logger from '../config/logger.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(HTTP_STATUS.UNAUTHORIZED)
        .json(errorResponse(ERROR_CODES.UNAUTHORIZED, 'No token provided'));
    }

    const token = authHeader.split(' ')[1];
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: [process.env.JWT_ALGORITHM || 'HS256']
    });

    req.user = {
      id: decoded.sub || decoded.userId,
      authId: decoded.authId || decoded.sub,
      email: decoded.email,
      role: decoded.role || 'user'
    };

    logger.debug('User authenticated', { userId: req.user.id });
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(HTTP_STATUS.UNAUTHORIZED)
        .json(errorResponse(ERROR_CODES.UNAUTHORIZED, 'Invalid token'));
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(HTTP_STATUS.UNAUTHORIZED)
        .json(errorResponse(ERROR_CODES.UNAUTHORIZED, 'Token expired'));
    }
    
    logger.error('Authentication error', { error: error.message });
    return res.status(HTTP_STATUS.INTERNAL_SERVER)
      .json(errorResponse(ERROR_CODES.INTERNAL_ERROR, 'Authentication failed'));
  }
};