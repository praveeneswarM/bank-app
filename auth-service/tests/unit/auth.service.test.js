import { jest } from '@jest/globals';
import authService from '../../src/services/auth.service.js';
import userService from '../../src/services/user.service.js';
import tokenService from '../../src/services/token.service.js';
import { publishEvent } from '../../src/config/rabbitmq.js';
import User from '../../src/models/User.js';

// Mock dependencies
jest.mock('../../src/services/user.service.js');
jest.mock('../../src/services/token.service.js');
jest.mock('../../src/config/rabbitmq.js');

describe('Auth Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'Test123!@#',
        phone: '+1234567890',
      };

      const mockUser = {
        _id: 'user123',
        email: userData.email,
        name: userData.name,
        role: 'customer',
        toJSON: () => ({ ...mockUser }),
      };

      const mockTokens = {
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      };

      userService.createUser.mockResolvedValue(mockUser);
      tokenService.generateAccessToken.mockReturnValue(mockTokens.accessToken);
      tokenService.generateRefreshToken.mockReturnValue(mockTokens.refreshToken);
      tokenService.storeRefreshToken.mockResolvedValue();
      publishEvent.mockResolvedValue(true);

      const result = await authService.register(userData);

      expect(result).toEqual({
        user: mockUser,
        accessToken: mockTokens.accessToken,
        refreshToken: mockTokens.refreshToken,
      });
      expect(userService.createUser).toHaveBeenCalledWith(userData);
      expect(tokenService.generateAccessToken).toHaveBeenCalledWith({
        userId: mockUser._id,
        email: mockUser.email,
        role: mockUser.role,
      });
      expect(publishEvent).toHaveBeenCalledWith('user.registered', {
        userId: mockUser._id,
        email: mockUser.email,
        name: mockUser.name,
        timestamp: expect.any(String),
      });
    });

    it('should throw error if user creation fails', async () => {
      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'Test123!@#',
      };

      const error = new Error('Email already exists');
      userService.createUser.mockRejectedValue(error);

      await expect(authService.register(userData)).rejects.toThrow(error);
      expect(tokenService.generateAccessToken).not.toHaveBeenCalled();
      expect(publishEvent).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should login user successfully', async () => {
      const email = 'john@example.com';
      const password = 'Test123!@#';

      const mockUser = {
        _id: 'user123',
        email,
        name: 'John Doe',
        role: 'customer',
        isActive: true,
        toJSON: () => ({ ...mockUser }),
      };

      const mockTokens = {
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      };

      userService.validateCredentials.mockResolvedValue(mockUser);
      tokenService.generateAccessToken.mockReturnValue(mockTokens.accessToken);
      tokenService.generateRefreshToken.mockReturnValue(mockTokens.refreshToken);
      tokenService.storeRefreshToken.mockResolvedValue();

      const result = await authService.login(email, password);

      expect(result).toEqual({
        user: mockUser,
        accessToken: mockTokens.accessToken,
        refreshToken: mockTokens.refreshToken,
      });
      expect(userService.validateCredentials).toHaveBeenCalledWith(email, password);
    });

    it('should throw error for invalid credentials', async () => {
      const email = 'john@example.com';
      const password = 'wrongpassword';

      userService.validateCredentials.mockResolvedValue(null);

      await expect(authService.login(email, password)).rejects.toThrow('Invalid email or password');
    });
  });

  describe('refreshTokens', () => {
    it('should refresh tokens successfully', async () => {
      const oldRefreshToken = 'old-refresh-token';
      const userId = 'user123';

      const tokenData = { userId };
      const mockUser = {
        _id: userId,
        email: 'john@example.com',
        role: 'customer',
        isActive: true,
      };
      const newTokens = {
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
      };

      tokenService.verifyRefreshToken.mockResolvedValue(tokenData);
      tokenService.deleteRefreshToken.mockResolvedValue();
      userService.findById.mockResolvedValue(mockUser);
      tokenService.generateAccessToken.mockReturnValue(newTokens.accessToken);
      tokenService.generateRefreshToken.mockReturnValue(newTokens.refreshToken);
      tokenService.storeRefreshToken.mockResolvedValue();

      const result = await authService.refreshTokens(oldRefreshToken);

      expect(result).toEqual(newTokens);
      expect(tokenService.verifyRefreshToken).toHaveBeenCalledWith(oldRefreshToken);
      expect(tokenService.deleteRefreshToken).toHaveBeenCalledWith(oldRefreshToken);
      expect(userService.findById).toHaveBeenCalledWith(userId);
    });

    it('should throw error for invalid refresh token', async () => {
      const oldRefreshToken = 'invalid-token';

      tokenService.verifyRefreshToken.mockRejectedValue(new Error('Invalid refresh token'));

      await expect(authService.refreshTokens(oldRefreshToken)).rejects.toThrow('Invalid refresh token');
    });
  });

  describe('logout', () => {
    it('should logout user successfully', async () => {
      const refreshToken = 'refresh-token';
      const accessToken = 'access-token';

      tokenService.deleteRefreshToken.mockResolvedValue();
      tokenService.blacklistAccessToken.mockResolvedValue();

      await authService.logout(refreshToken, accessToken);

      expect(tokenService.deleteRefreshToken).toHaveBeenCalledWith(refreshToken);
      expect(tokenService.blacklistAccessToken).toHaveBeenCalledWith(accessToken, 900);
    });
  });

  describe('forgotPassword', () => {
    it('should process forgot password for existing user', async () => {
      const email = 'john@example.com';
      const mockUser = {
        _id: 'user123',
        email,
        isActive: true,
      };

      userService.findByEmail.mockResolvedValue(mockUser);
      tokenService.generatePasswordResetToken.mockReturnValue('reset-token');
      tokenService.storePasswordResetToken.mockResolvedValue();
      publishEvent.mockResolvedValue(true);

      const result = await authService.forgotPassword(email);

      expect(result).toBe(true);
      expect(userService.findByEmail).toHaveBeenCalledWith(email);
      expect(tokenService.generatePasswordResetToken).toHaveBeenCalled();
      expect(publishEvent).toHaveBeenCalledWith('user.password_reset_requested', {
        userId: mockUser._id,
        email: mockUser.email,
        resetToken: 'reset-token',
        expiresAt: expect.any(String),
      });
    });

    it('should return success even if user not found', async () => {
      const email = 'nonexistent@example.com';

      userService.findByEmail.mockResolvedValue(null);

      const result = await authService.forgotPassword(email);

      expect(result).toBe(true);
      expect(publishEvent).not.toHaveBeenCalled();
    });
  });

  describe('resetPassword', () => {
    it('should reset password successfully', async () => {
      const token = 'reset-token';
      const newPassword = 'NewPass123!@#';
      const userId = 'user123';

      tokenService.verifyPasswordResetToken.mockResolvedValue(userId);
      userService.updatePassword.mockResolvedValue();
      tokenService.deletePasswordResetToken.mockResolvedValue();

      const result = await authService.resetPassword(token, newPassword);

      expect(result).toBe(true);
      expect(tokenService.verifyPasswordResetToken).toHaveBeenCalledWith(token);
      expect(userService.updatePassword).toHaveBeenCalledWith(userId, newPassword);
      expect(tokenService.deletePasswordResetToken).toHaveBeenCalledWith(token);
    });

    it('should throw error for invalid reset token', async () => {
      const token = 'invalid-token';
      const newPassword = 'NewPass123!@#';

      tokenService.verifyPasswordResetToken.mockRejectedValue(new Error('Invalid reset token'));

      await expect(authService.resetPassword(token, newPassword)).rejects.toThrow('Invalid reset token');
    });
  });

  describe('changePassword', () => {
    it('should change password successfully', async () => {
      const userId = 'user123';
      const currentPassword = 'OldPass123!@#';
      const newPassword = 'NewPass123!@#';

      const mockUser = {
        _id: userId,
        comparePassword: jest.fn().mockResolvedValue(true),
      };

      userService.findById.mockResolvedValue(mockUser);
      userService.updatePassword.mockResolvedValue();

      const result = await authService.changePassword(userId, currentPassword, newPassword);

      expect(result).toBe(true);
      expect(mockUser.comparePassword).toHaveBeenCalledWith(currentPassword);
      expect(userService.updatePassword).toHaveBeenCalledWith(userId, newPassword);
    });

    it('should throw error if current password is incorrect', async () => {
      const userId = 'user123';
      const currentPassword = 'WrongPass123!@#';
      const newPassword = 'NewPass123!@#';

      const mockUser = {
        _id: userId,
        comparePassword: jest.fn().mockResolvedValue(false),
      };

      userService.findById.mockResolvedValue(mockUser);

      await expect(authService.changePassword(userId, currentPassword, newPassword))
        .rejects.toThrow('Current password is incorrect');
      expect(userService.updatePassword).not.toHaveBeenCalled();
    });
  });

  describe('verifyToken', () => {
    it('should verify token successfully', async () => {
      const accessToken = 'valid-token';
      const decoded = {
        userId: 'user123',
        email: 'john@example.com',
        role: 'customer',
      };
      const mockUser = {
        _id: 'user123',
        isActive: true,
      };

      tokenService.isTokenBlacklisted.mockResolvedValue(false);
      tokenService.verifyAccessToken.mockReturnValue(decoded);
      userService.findById.mockResolvedValue(mockUser);

      const result = await authService.verifyToken(accessToken);

      expect(result).toEqual({
        userId: mockUser._id,
        email: decoded.email,
        role: decoded.role,
      });
    });

    it('should throw error if token is blacklisted', async () => {
      const accessToken = 'blacklisted-token';

      tokenService.isTokenBlacklisted.mockResolvedValue(true);

      await expect(authService.verifyToken(accessToken))
        .rejects.toThrow('Token has been revoked');
    });

    it('should throw error if user is deactivated', async () => {
      const accessToken = 'valid-token';
      const decoded = {
        userId: 'user123',
        email: 'john@example.com',
        role: 'customer',
      };
      const mockUser = {
        _id: 'user123',
        isActive: false,
      };

      tokenService.isTokenBlacklisted.mockResolvedValue(false);
      tokenService.verifyAccessToken.mockReturnValue(decoded);
      userService.findById.mockResolvedValue(mockUser);

      await expect(authService.verifyToken(accessToken))
        .rejects.toThrow('Account is deactivated');
    });
  });
});