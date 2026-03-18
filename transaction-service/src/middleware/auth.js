// import jwt from 'jsonwebtoken';
// import config from '../config/index.js';
// import logger from '../config/logger.js';

// export const authenticate = async (req, res, next) => {
//   try {
//     const authHeader = req.headers.authorization;
    
//     if (!authHeader) {
//       return res.status(401).json({
//         success: false,
//         error: {
//           code: 'UNAUTHORIZED',
//           message: 'No authorization token provided'
//         }
//       });
//     }

//     const token = authHeader.split(' ')[1];
    
//     // Verify JWT token
//     const decoded = jwt.verify(token, config.jwtSecret);
    
//     // Add user info to request
//     req.user = decoded;
    
//     next();
//   } catch (error) {
//     logger.error({ error }, 'Authentication failed');
    
//     return res.status(401).json({
//       success: false,
//       error: {
//         code: 'INVALID_TOKEN',
//         message: 'Invalid or expired token'
//       }
//     });
//   }
// };

// export const requireApiKey = (req, res, next) => {
//   const apiKey = req.headers['x-api-key'];
  
//   if (!apiKey || apiKey !== config.apiKey) {
//     return res.status(401).json({
//       success: false,
//       error: {
//         code: 'INVALID_API_KEY',
//         message: 'Invalid API key'
//       }
//     });
//   }
  
//   next();
// };


import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import logger from '../config/logger.js';

export const authenticate = async (req, res, next) => {
  // Skip authentication in development mode if needed
  if (process.env.NODE_ENV === 'development' && process.env.SKIP_AUTH === 'true') {
    req.user = { id: 'dev-user', sub: 'dev-user' };
    return next();
  }

  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No authorization token provided'
        }
      });
    }

    const token = authHeader.split(' ')[1];
    
    // Verify JWT token
    const decoded = jwt.verify(token, config.jwtSecret);
    
    // Add user info to request
    req.user = decoded;
    
    next();
  } catch (error) {
    logger.error({ error }, 'Authentication failed');
    
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_TOKEN',
        message: 'Invalid or expired token'
      }
    });
  }
};