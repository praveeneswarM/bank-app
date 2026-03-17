import UserModel from '../models/user.model.js';
import logger from '../config/logger.js';
import { publishEvent } from '../config/rabbitmq.js';
import { KYC_STATUS, ERROR_CODES } from '../config/constants.js';
import { errorResponse } from '../utils/response.js';

export class UserService {
  static async createProfile(authId, email, fullName) {
    try {
      // Check if user already exists
      const existingUser = await UserModel.findByAuthId(authId);
      if (existingUser) {
        logger.warn('User profile already exists', { authId, email });
        return existingUser;
      }

      // Create new user profile
      const user = await UserModel.create({
        auth_id: authId,
        email,
        full_name: fullName
      });

      logger.info('User profile created', { userId: user.id, authId });
      return user;
    } catch (error) {
      logger.error('Failed to create user profile', { authId, email, error: error.message });
      throw error;
    }
  }

  static async getProfile(authId) {
    try {
      const user = await UserModel.findByAuthId(authId);
      
      if (!user) {
        return null;
      }

      // Remove any sensitive fields if needed
      return user;
    } catch (error) {
      logger.error('Failed to get user profile', { authId, error: error.message });
      throw error;
    }
  }

  static async updateProfile(authId, updates) {
    try {
      const user = await UserModel.findByAuthId(authId);
      
      if (!user) {
        return null;
      }

      const updatedUser = await UserModel.update(authId, updates);

      // Emit profile updated event
      await publishEvent('user.profile_updated', {
        id: updatedUser.id,
        authId: updatedUser.auth_id,
        email: updatedUser.email,
        fullName: updatedUser.full_name,
        updatedFields: Object.keys(updates),
        timestamp: new Date().toISOString()
      });

      logger.info('User profile updated', { userId: updatedUser.id, authId });
      return updatedUser;
    } catch (error) {
      logger.error('Failed to update user profile', { authId, error: error.message });
      throw error;
    }
  }

  static async getUserById(id, requesterRole = 'user') {
    try {
      const user = await UserModel.findById(id);
      
      if (!user) {
        return null;
      }

      // For non-admin users, return limited data
      if (requesterRole !== 'admin') {
        const { ...safeUser } = user;
        return safeUser;
      }

      return user;
    } catch (error) {
      logger.error('Failed to get user by id', { id, error: error.message });
      throw error;
    }
  }

  static async getAllUsers(filters, requesterRole = 'user') {
    if (requesterRole !== 'admin') {
      throw new Error('Unauthorized');
    }

    try {
      const result = await UserModel.findAll(filters);
      return result;
    } catch (error) {
      logger.error('Failed to get all users', { filters, error: error.message });
      throw error;
    }
  }

  static async updateUserStatus(id, isActive, requesterRole = 'user') {
    if (requesterRole !== 'admin') {
      throw new Error('Unauthorized');
    }

    try {
      const user = await UserModel.findById(id);
      
      if (!user) {
        return null;
      }

      const updatedUser = await UserModel.updateStatus(id, isActive);

      // Emit status changed event
      await publishEvent('user.status_changed', {
        id: updatedUser.id,
        authId: updatedUser.auth_id,
        isActive: updatedUser.is_active,
        timestamp: new Date().toISOString()
      });

      logger.info('User status updated', { userId: id, isActive });
      return updatedUser;
    } catch (error) {
      logger.error('Failed to update user status', { id, isActive, error: error.message });
      throw error;
    }
  }

  static async updateAvatar(authId, avatarUrl) {
    try {
      const user = await UserModel.findByAuthId(authId);
      
      if (!user) {
        return null;
      }

      const updatedUser = await UserModel.updateAvatar(authId, avatarUrl);

      // Emit avatar updated event
      await publishEvent('user.avatar_updated', {
        id: updatedUser.id,
        authId: updatedUser.auth_id,
        avatarUrl: updatedUser.avatar_url,
        timestamp: new Date().toISOString()
      });

      logger.info('User avatar updated', { userId: updatedUser.id, authId });
      return updatedUser;
    } catch (error) {
      logger.error('Failed to update avatar', { authId, error: error.message });
      throw error;
    }
  }

  static async handleKycVerified(authId) {
    try {
      const user = await UserModel.findByAuthId(authId);
      
      if (!user) {
        logger.warn('User not found for KYC verification', { authId });
        return null;
      }

      const updatedUser = await UserModel.updateKycStatus(authId, KYC_STATUS.VERIFIED);

      logger.info('KYC status verified', { userId: updatedUser.id, authId });
      return updatedUser;
    } catch (error) {
      logger.error('Failed to handle KYC verified', { authId, error: error.message });
      throw error;
    }
  }

  static async handleKycRejected(authId) {
    try {
      const user = await UserModel.findByAuthId(authId);
      
      if (!user) {
        logger.warn('User not found for KYC rejection', { authId });
        return null;
      }

      const updatedUser = await UserModel.updateKycStatus(authId, KYC_STATUS.REJECTED);

      logger.info('KYC status rejected', { userId: updatedUser.id, authId });
      return updatedUser;
    } catch (error) {
      logger.error('Failed to handle KYC rejected', { authId, error: error.message });
      throw error;
    }
  }
}

export default UserService;