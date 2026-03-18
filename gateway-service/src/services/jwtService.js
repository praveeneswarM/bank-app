import jwt from 'jsonwebtoken';
import logger from '../config/logger.js';

class JWTService {
  constructor() {
    this.publicKey = process.env.JWT_PUBLIC_KEY;
    this.algorithm = process.env.JWT_ALGORITHM || 'RS256';
  }

  verifyToken(token) {
    try {
      const decoded = jwt.verify(token, this.publicKey, {
        algorithms: [this.algorithm]
      });
      
      return {
        valid: true,
        decoded
      };
    } catch (error) {
      logger.error('JWT verification failed:', error);
      
      return {
        valid: false,
        error: error.name,
        message: error.message
      };
    }
  }

  decodeToken(token) {
    try {
      return jwt.decode(token, { complete: true });
    } catch (error) {
      logger.error('JWT decode failed:', error);
      return null;
    }
  }

  extractTokenFromHeader(authHeader) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    return authHeader.split(' ')[1];
  }

  getTokenExpiration(token) {
    const decoded = jwt.decode(token);
    return decoded ? decoded.exp : null;
  }

  isTokenExpired(token) {
    const exp = this.getTokenExpiration(token);
    if (!exp) return true;
    
    const now = Math.floor(Date.now() / 1000);
    return exp < now;
  }
}

export default new JWTService();