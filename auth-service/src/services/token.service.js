import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { getRedisClient } from '../config/redis.js';
import logger from '../config/logger.js';
import AppError from '../utils/AppError.js';

class TokenService {
  constructor() {
    this.privateKey = process.env.JWT_PRIVATE_KEY?.replace(/\\n/g, '\n');
    this.publicKey = process.env.JWT_PUBLIC_KEY?.replace(/\\n/g, '\n');
    this.accessExpiration = process.env.JWT_ACCESS_EXPIRATION || '15m';
    this.refreshExpiration = parseInt(process.env.JWT_REFRESH_EXPIRATION) || 7 * 24 * 60 * 60; // 7 days in seconds
  }

  generateAccessToken(payload) {
    try {
      const token = jwt.sign(payload, this.privateKey, {
        algorithm: 'HS256',
        expiresIn: this.accessExpiration,
        issuer: 'auth-service',
      });
      return token;
    } catch (error) {
      logger.error('Error generating access token:', error);
      throw AppError.internal('Failed to generate access token');
    }
  }

  verifyAccessToken(token) {
    try {
      const decoded = jwt.verify(token, this.publicKey, {
        algorithms: ['RS256'],
        issuer: 'auth-service',
      });
      return decoded;
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw AppError.unauthorized('Access token expired', 'TOKEN_EXPIRED');
      }
      if (error.name === 'JsonWebTokenError') {
        throw AppError.unauthorized('Invalid access token', 'INVALID_TOKEN');
      }
      throw AppError.unauthorized('Token verification failed', 'TOKEN_VERIFICATION_FAILED');
    }
  }

  generateRefreshToken() {
    return crypto.randomBytes(40).toString('hex');
  }

  async storeRefreshToken(userId, refreshToken) {
    try {
      const redisClient = getRedisClient();
      const key = `refresh:${refreshToken}`;
      
      await redisClient.setEx(
        key,
        this.refreshExpiration,
        JSON.stringify({
          userId,
          createdAt: new Date().toISOString(),
        })
      );
      
      logger.debug('Refresh token stored:', { userId });
    } catch (error) {
      logger.error('Error storing refresh token:', error);
      throw AppError.internal('Failed to store refresh token');
    }
  }

  async verifyRefreshToken(refreshToken) {
    try {
      const redisClient = getRedisClient();
      const key = `refresh:${refreshToken}`;
      
      const data = await redisClient.get(key);
      if (!data) {
        throw AppError.unauthorized('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
      }
      
      return JSON.parse(data);
    } catch (error) {
      if (error instanceof AppError) throw error;
      logger.error('Error verifying refresh token:', error);
      throw AppError.internal('Failed to verify refresh token');
    }
  }

  async deleteRefreshToken(refreshToken) {
    try {
      const redisClient = getRedisClient();
      const key = `refresh:${refreshToken}`;
      
      await redisClient.del(key);
      logger.debug('Refresh token deleted:', { refreshToken });
    } catch (error) {
      logger.error('Error deleting refresh token:', error);
      throw AppError.internal('Failed to delete refresh token');
    }
  }

  async blacklistAccessToken(token, expiresIn) {
    try {
      const redisClient = getRedisClient();
      const decoded = this.verifyAccessToken(token);
      
      if (decoded && decoded.exp) {
        const ttl = decoded.exp - Math.floor(Date.now() / 1000);
        if (ttl > 0) {
          await redisClient.setEx(`blacklist:${token}`, ttl, 'true');
        }
      }
    } catch (error) {
      logger.error('Error blacklisting access token:', error);
      // Don't throw - this is not critical
    }
  }

  async isTokenBlacklisted(token) {
    try {
      const redisClient = getRedisClient();
      const result = await redisClient.get(`blacklist:${token}`);
      return !!result;
    } catch (error) {
      logger.error('Error checking token blacklist:', error);
      return false;
    }
  }

  generatePasswordResetToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  async storePasswordResetToken(userId, token) {
    try {
      const redisClient = getRedisClient();
      const key = `password_reset:${token}`;
      const expiry = parseInt(process.env.PASSWORD_RESET_TOKEN_EXPIRY) || 3600000; // 1 hour default
      
      await redisClient.setEx(
        key,
        Math.floor(expiry / 1000),
        userId
      );
      
      return token;
    } catch (error) {
      logger.error('Error storing password reset token:', error);
      throw AppError.internal('Failed to generate password reset token');
    }
  }

  async verifyPasswordResetToken(token) {
    try {
      const redisClient = getRedisClient();
      const key = `password_reset:${token}`;
      
      const userId = await redisClient.get(key);
      if (!userId) {
        throw AppError.badRequest('Invalid or expired reset token', 'INVALID_RESET_TOKEN');
      }
      
      return userId;
    } catch (error) {
      if (error instanceof AppError) throw error;
      logger.error('Error verifying password reset token:', error);
      throw AppError.internal('Failed to verify reset token');
    }
  }

  async deletePasswordResetToken(token) {
    try {
      const redisClient = getRedisClient();
      const key = `password_reset:${token}`;
      await redisClient.del(key);
    } catch (error) {
      logger.error('Error deleting password reset token:', error);
      // Don't throw - not critical
    }
  }
}

export default new TokenService();