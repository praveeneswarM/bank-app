import authService from '../services/auth.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import logger from '../config/logger.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  
  const result = await authService.register({ name, email, password, phone });
  
  logger.info('User registered successfully', { userId: result.user._id });
  
  res.status(201).json({
    success: true,
    data: {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  
  const result = await authService.login(email, password);
  
  logger.info('User logged in successfully', { userId: result.user._id });
  
  res.status(200).json({
    success: true,
    data: {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  
  const result = await authService.refreshTokens(refreshToken);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

export const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const accessToken = req.headers.authorization?.split(' ')[1];
  
  await authService.logout(refreshToken, accessToken);
  
  res.status(204).send();
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  
  await authService.forgotPassword(email);
  
  res.status(202).json({
    success: true,
    data: {
      message: 'If your email is registered, you will receive a password reset link',
    },
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  
  await authService.resetPassword(token, newPassword);
  
  res.status(200).json({
    success: true,
    data: {
      message: 'Password reset successful',
    },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user.userId;
  
  await authService.changePassword(userId, currentPassword, newPassword);
  
  res.status(200).json({
    success: true,
    data: {
      message: 'Password changed successfully',
    },
  });
});

export const verify = asyncHandler(async (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader.split(' ')[1];
  
  const userData = await authService.verifyToken(token);
  
  res.status(200).json({
    success: true,
    data: userData,
  });
});

export const health = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: process.env.SERVICE_NAME || 'auth-service',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    },
  });
});