import logger from '../config/logger.js';

export const adminOnly = async (req, res, next) => {
  try {
    // In production, validate JWT token and check admin role
    const apiKey = req.headers['x-api-key'];
    
    if (!apiKey || apiKey !== process.env.ADMIN_API_KEY) {
      logger.warn('Unauthorized access attempt', { 
        path: req.path,
        ip: req.ip 
      });
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Admin access required'
        }
      });
    }
    
    // Mock user info - in production, decode from JWT
    req.user = {
      id: 'system',
      type: 'admin',
      role: 'admin'
    };
    
    next();
  } catch (error) {
    next(error);
  }
};