import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import logger from '../config/logger.js';
import bcrypt from 'bcrypt'; // add at top

class UserService {
  async createUser(userData) {
    try {
      const existingUser = await User.findByEmail(userData.email);
      if (existingUser) {
        throw AppError.conflict('Email already registered', 'EMAIL_EXISTS');
      }

      const hashedPassword = await bcrypt.hash(userData.password, 10);


      const user = new User({
        email: userData.email,
        passwordHash: userData.password,
        name: userData.name,
        phone: userData.phone,
      });

      await user.save();
      logger.info('User created successfully:', { userId: user._id, email: user.email });
      
      return user;
    } catch (error) {
      if (error instanceof AppError) throw error;
      logger.error('Error creating user:', error);
      throw AppError.internal('Failed to create user');
    }
  }

  async findByEmail(email) {
    try {
      const user = await User.findByEmail(email);
      return user;
    } catch (error) {
      logger.error('Error finding user by email:', error);
      throw AppError.internal('Failed to find user');
    }
  }

  async findById(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw AppError.notFound('User not found', 'USER_NOT_FOUND');
      }
      return user;
    } catch (error) {
      if (error instanceof AppError) throw error;
      logger.error('Error finding user by id:', error);
      throw AppError.internal('Failed to find user');
    }
  }

  async validateCredentials(email, password) {
    try {
      const user = await User.findByEmail(email);
      
      if (!user) {
        return null;
      }

      if (!user.isActive) {
        throw AppError.forbidden('Account is deactivated', 'ACCOUNT_DEACTIVATED');
      }

      if (user.isLocked()) {
        throw AppError.forbidden('Account is locked. Try again later', 'ACCOUNT_LOCKED');
      }

      const isValid = await user.comparePassword(password);
      
      if (!isValid) {
        await user.incrementFailedLogins();
        return null;
      }

      await user.resetFailedLogins();
      user.lastLoginAt = new Date();
      await user.save();

      return user;
    } catch (error) {
      if (error instanceof AppError) throw error;
      logger.error('Error validating credentials:', error);
      throw AppError.internal('Failed to validate credentials');
    }
  }

  async updatePassword(userId, newPassword) {
    try {
      const user = await this.findById(userId);
      
      // Check password history (prevent reuse of last 5 passwords)
      for (const historyEntry of user.passwordHistory.slice(-5)) {
        const isMatch = await bcrypt.compare(newPassword, historyEntry.passwordHash);
        if (isMatch) {
          throw AppError.badRequest('Cannot reuse recent passwords', 'PASSWORD_REUSE');
        }
      }

      // Store old password in history
      user.passwordHistory.push({
        passwordHash: user.passwordHash,
        changedAt: new Date(),
      });

      // Keep only last 10 passwords
      if (user.passwordHistory.length > 10) {
        user.passwordHistory = user.passwordHistory.slice(-10);
      }

      user.passwordHash = newPassword;
      await user.save();

      logger.info('Password updated successfully:', { userId });
      return user;
    } catch (error) {
      if (error instanceof AppError) throw error;
      logger.error('Error updating password:', error);
      throw AppError.internal('Failed to update password');
    }
  }

  async deactivateUser(userId) {
    try {
      const user = await this.findById(userId);
      user.isActive = false;
      await user.save();
      
      logger.info('User deactivated:', { userId });
      return user;
    } catch (error) {
      logger.error('Error deactivating user:', error);
      throw AppError.internal('Failed to deactivate user');
    }
  }

  async activateUser(userId) {
    try {
      const user = await this.findById(userId);
      user.isActive = true;
      user.failedLoginAttempts = 0;
      user.lockUntil = undefined;
      await user.save();
      
      logger.info('User activated:', { userId });
      return user;
    } catch (error) {
      logger.error('Error activating user:', error);
      throw AppError.internal('Failed to activate user');
    }
  }
}

export default new UserService();