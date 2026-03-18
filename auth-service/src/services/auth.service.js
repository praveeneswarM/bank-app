import userService from './user.service.js';
import tokenService from './token.service.js';
import { publishEvent } from '../config/rabbitmq.js';
import logger from '../config/logger.js';
import AppError from '../utils/AppError.js';

class AuthService {
  async register(userData) {
    try {
      // Create user
      const user = await userService.createUser(userData);

      // Generate tokens
      const accessToken = tokenService.generateAccessToken({
        userId: user._id,
        email: user.email,
        role: user.role,
      });

      const refreshToken = tokenService.generateRefreshToken();
      await tokenService.storeRefreshToken(user._id.toString(), refreshToken);

      // Publish event
      await publishEvent('user.registered', {
        userId: user._id,
        email: user.email,
        name: user.name,
        timestamp: new Date().toISOString(),
      });

      return {
        user,
        accessToken,
        refreshToken,
      };
    } catch (error) {
      logger.error('Registration error:', error);
      throw error;
    }
  }

  async login(email, password) {
    try {
      const user = await userService.validateCredentials(email, password);
      
      if (!user) {
        throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
      }

      // Generate tokens
      const accessToken = tokenService.generateAccessToken({
        userId: user._id,
        email: user.email,
        role: user.role,
      });

      const refreshToken = tokenService.generateRefreshToken();
      await tokenService.storeRefreshToken(user._id.toString(), refreshToken);

      return {
        user,
        accessToken,
        refreshToken,
      };
    } catch (error) {
      logger.error('Login error:', error);
      throw error;
    }
  }

  async refreshTokens(refreshToken) {
    try {
      const tokenData = await tokenService.verifyRefreshToken(refreshToken);
      
      // Delete old refresh token
      await tokenService.deleteRefreshToken(refreshToken);

      // Get user
      const user = await userService.findById(tokenData.userId);

      if (!user.isActive) {
        throw AppError.forbidden('Account is deactivated', 'ACCOUNT_DEACTIVATED');
      }

      // Generate new tokens
      const newAccessToken = tokenService.generateAccessToken({
        userId: user._id,
        email: user.email,
        role: user.role,
      });

      const newRefreshToken = tokenService.generateRefreshToken();
      await tokenService.storeRefreshToken(user._id.toString(), newRefreshToken);

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    } catch (error) {
      logger.error('Token refresh error:', error);
      throw error;
    }
  }

  async logout(refreshToken, accessToken) {
    try {
      // Delete refresh token
      await tokenService.deleteRefreshToken(refreshToken);

      // Blacklist access token
      if (accessToken) {
        await tokenService.blacklistAccessToken(accessToken, 900); // 15 minutes
      }

      logger.info('User logged out successfully');
    } catch (error) {
      logger.error('Logout error:', error);
      throw error;
    }
  }

  async forgotPassword(email) {
    try {
      const user = await userService.findByEmail(email);
      
      if (user && user.isActive) {
        // Generate reset token
        const resetToken = tokenService.generatePasswordResetToken();
        await tokenService.storePasswordResetToken(user._id.toString(), resetToken);

        // Publish event
        await publishEvent('user.password_reset_requested', {
          userId: user._id,
          email: user.email,
          resetToken,
          expiresAt: new Date(Date.now() + 3600000).toISOString(), // 1 hour
        });
      }

      // Always return success to prevent email enumeration
      return true;
    } catch (error) {
      logger.error('Forgot password error:', error);
      // Don't leak information about errors
      return true;
    }
  }

  async resetPassword(token, newPassword) {
    try {
      // Verify token
      const userId = await tokenService.verifyPasswordResetToken(token);

      // Update password
      await userService.updatePassword(userId, newPassword);

      // Delete reset token
      await tokenService.deletePasswordResetToken(token);

      // Invalidate all refresh tokens for this user
      // This would require storing user's tokens in Redis with pattern matching
      // For simplicity, we'll skip this in this implementation

      logger.info('Password reset successful:', { userId });
      return true;
    } catch (error) {
      logger.error('Reset password error:', error);
      throw error;
    }
  }

  async changePassword(userId, currentPassword, newPassword) {
    try {
      // Verify current password
      const user = await userService.findById(userId);
      
      const isValid = await user.comparePassword(currentPassword);
      if (!isValid) {
        throw AppError.unauthorized('Current password is incorrect', 'INVALID_PASSWORD');
      }

      // Update password
      await userService.updatePassword(userId, newPassword);

      // Invalidate all refresh tokens for this user
      // This would require storing user's tokens in Redis with pattern matching
      // For simplicity, we'll skip this in this implementation

      logger.info('Password changed successfully:', { userId });
      return true;
    } catch (error) {
      logger.error('Change password error:', error);
      throw error;
    }
  }

  async verifyToken(accessToken) {
    try {
      // Check if token is blacklisted
      const isBlacklisted = await tokenService.isTokenBlacklisted(accessToken);
      if (isBlacklisted) {
        throw AppError.unauthorized('Token has been revoked', 'TOKEN_REVOKED');
      }

      // Verify token
      const decoded = tokenService.verifyAccessToken(accessToken);

      // Check if user still exists and is active
      const user = await userService.findById(decoded.userId);
      if (!user.isActive) {
        throw AppError.forbidden('Account is deactivated', 'ACCOUNT_DEACTIVATED');
      }

      return {
        userId: user._id,
        email: user.email,
        role: user.role,
      };
    } catch (error) {
      logger.error('Token verification error:', error);
      throw error;
    }
  }
}

export default new AuthService();