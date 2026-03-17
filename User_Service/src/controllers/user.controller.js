import UserService from '../services/user.service.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { 
  validateUserUpdate, 
  validateUserId, 
  validatePagination,
  validateStatusUpdate 
} from '../utils/validation.js';
import { HTTP_STATUS, ERROR_CODES } from '../config/constants.js';
import logger from '../config/logger.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export class UserController {
  static async getOwnProfile(req, res) {
    try {
      const user = await UserService.getProfile(req.user.authId);
      
      if (!user) {
        return res.status(HTTP_STATUS.NOT_FOUND)
          .json(errorResponse(ERROR_CODES.USER_NOT_FOUND, 'User profile not found'));
      }

      return res.status(HTTP_STATUS.OK)
        .json(successResponse(user, 'Profile retrieved successfully'));
    } catch (error) {
      logger.error('Get own profile error', { error: error.message, userId: req.user.authId });
      throw error;
    }
  }

  static async updateOwnProfile(req, res) {
    try {
      const { error, value } = validateUserUpdate.validate(req.body);
      
      if (error) {
        return res.status(HTTP_STATUS.BAD_REQUEST)
          .json(errorResponse(ERROR_CODES.VALIDATION_ERROR, error.details[0].message));
      }

      const updatedUser = await UserService.updateProfile(req.user.authId, value);
      
      if (!updatedUser) {
        return res.status(HTTP_STATUS.NOT_FOUND)
          .json(errorResponse(ERROR_CODES.USER_NOT_FOUND, 'User profile not found'));
      }

      return res.status(HTTP_STATUS.OK)
        .json(successResponse(updatedUser, 'Profile updated successfully'));
    } catch (error) {
      logger.error('Update own profile error', { error: error.message, userId: req.user.authId });
      throw error;
    }
  }

  static async getUserById(req, res) {
    try {
      const { error, value } = validateUserId.validate({ id: req.params.id });
      
      if (error) {
        return res.status(HTTP_STATUS.BAD_REQUEST)
          .json(errorResponse(ERROR_CODES.VALIDATION_ERROR, 'Invalid user ID format'));
      }

      const user = await UserService.getUserById(value.id, req.user?.role || 'user');
      
      if (!user) {
        return res.status(HTTP_STATUS.NOT_FOUND)
          .json(errorResponse(ERROR_CODES.USER_NOT_FOUND, 'User not found'));
      }

      return res.status(HTTP_STATUS.OK)
        .json(successResponse(user, 'User retrieved successfully'));
    } catch (error) {
      logger.error('Get user by ID error', { error: error.message, userId: req.params.id });
      throw error;
    }
  }

  static async getAllUsers(req, res) {
    try {
      const { error, value } = validatePagination.validate({
        page: req.query.page,
        limit: req.query.limit,
        kycStatus: req.query.kycStatus
      });
      
      if (error) {
        return res.status(HTTP_STATUS.BAD_REQUEST)
          .json(errorResponse(ERROR_CODES.VALIDATION_ERROR, error.details[0].message));
      }

      const result = await UserService.getAllUsers(value, req.user?.role || 'user');
      
      return res.status(HTTP_STATUS.OK)
        .json(successResponse(result, 'Users retrieved successfully'));
    } catch (error) {
      if (error.message === 'Unauthorized') {
        return res.status(HTTP_STATUS.FORBIDDEN)
          .json(errorResponse(ERROR_CODES.FORBIDDEN, 'Admin access required'));
      }
      
      logger.error('Get all users error', { error: error.message });
      throw error;
    }
  }

  static async updateUserStatus(req, res) {
    try {
      const { error: idError, value: idValue } = validateUserId.validate({ id: req.params.id });
      
      if (idError) {
        return res.status(HTTP_STATUS.BAD_REQUEST)
          .json(errorResponse(ERROR_CODES.VALIDATION_ERROR, 'Invalid user ID format'));
      }

      const { error: statusError, value: statusValue } = validateStatusUpdate.validate(req.body);
      
      if (statusError) {
        return res.status(HTTP_STATUS.BAD_REQUEST)
          .json(errorResponse(ERROR_CODES.VALIDATION_ERROR, statusError.details[0].message));
      }

      const updatedUser = await UserService.updateUserStatus(
        idValue.id, 
        statusValue.is_active, 
        req.user?.role || 'user'
      );
      
      if (!updatedUser) {
        return res.status(HTTP_STATUS.NOT_FOUND)
          .json(errorResponse(ERROR_CODES.USER_NOT_FOUND, 'User not found'));
      }

      return res.status(HTTP_STATUS.OK)
        .json(successResponse(updatedUser, 'User status updated successfully'));
    } catch (error) {
      if (error.message === 'Unauthorized') {
        return res.status(HTTP_STATUS.FORBIDDEN)
          .json(errorResponse(ERROR_CODES.FORBIDDEN, 'Admin access required'));
      }
      
      logger.error('Update user status error', { error: error.message, userId: req.params.id });
      throw error;
    }
  }

  static async uploadAvatar(req, res) {
    try {
      if (!req.file) {
        return res.status(HTTP_STATUS.BAD_REQUEST)
          .json(errorResponse(ERROR_CODES.VALIDATION_ERROR, 'No file uploaded'));
      }

      const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT}`;
      const avatarUrl = `${baseUrl}/uploads/${req.file.filename}`;

      const updatedUser = await UserService.updateAvatar(req.user.authId, avatarUrl);
      
      if (!updatedUser) {
        return res.status(HTTP_STATUS.NOT_FOUND)
          .json(errorResponse(ERROR_CODES.USER_NOT_FOUND, 'User profile not found'));
      }

      return res.status(HTTP_STATUS.OK)
        .json(successResponse({ avatarUrl }, 'Avatar uploaded successfully'));
    } catch (error) {
      logger.error('Upload avatar error', { error: error.message, userId: req.user.authId });
      throw error;
    }
  }
}

export default UserController;