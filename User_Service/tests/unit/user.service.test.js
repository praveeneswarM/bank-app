import { jest } from '@jest/globals';
import UserService from '../../src/services/user.service.js';
import UserModel from '../../src/models/user.model.js';
import { publishEvent } from '../../src/config/rabbitmq.js';

// Mock dependencies
jest.mock('../../src/models/user.model.js');
jest.mock('../../src/config/rabbitmq.js');
jest.mock('../../src/config/logger.js');

describe('UserService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createProfile', () => {
    it('should create a new user profile successfully', async () => {
      const mockUser = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        auth_id: 'auth123',
        email: 'test@example.com',
        full_name: 'Test User'
      };

      UserModel.findByAuthId.mockResolvedValue(null);
      UserModel.create.mockResolvedValue(mockUser);

      const result = await UserService.createProfile('auth123', 'test@example.com', 'Test User');

      expect(UserModel.findByAuthId).toHaveBeenCalledWith('auth123');
      expect(UserModel.create).toHaveBeenCalledWith({
        auth_id: 'auth123',
        email: 'test@example.com',
        full_name: 'Test User'
      });
      expect(result).toEqual(mockUser);
    });

    it('should return existing user if profile already exists', async () => {
      const existingUser = { id: '123', auth_id: 'auth123' };
      UserModel.findByAuthId.mockResolvedValue(existingUser);

      const result = await UserService.createProfile('auth123', 'test@example.com', 'Test User');

      expect(UserModel.create).not.toHaveBeenCalled();
      expect(result).toEqual(existingUser);
    });

    it('should throw error when creation fails', async () => {
      UserModel.findByAuthId.mockResolvedValue(null);
      UserModel.create.mockRejectedValue(new Error('Database error'));

      await expect(UserService.createProfile('auth123', 'test@example.com', 'Test User'))
        .rejects.toThrow('Database error');
    });
  });

  describe('getProfile', () => {
    it('should return user profile when found', async () => {
      const mockUser = { id: '123', auth_id: 'auth123', email: 'test@example.com' };
      UserModel.findByAuthId.mockResolvedValue(mockUser);

      const result = await UserService.getProfile('auth123');

      expect(UserModel.findByAuthId).toHaveBeenCalledWith('auth123');
      expect(result).toEqual(mockUser);
    });

    it('should return null when user not found', async () => {
      UserModel.findByAuthId.mockResolvedValue(null);

      const result = await UserService.getProfile('auth123');

      expect(result).toBeNull();
    });
  });

  describe('updateProfile', () => {
    it('should update profile successfully and emit event', async () => {
      const mockUser = { id: '123', auth_id: 'auth123', email: 'test@example.com' };
      const updates = { full_name: 'New Name' };
      const updatedUser = { ...mockUser, ...updates };

      UserModel.findByAuthId.mockResolvedValue(mockUser);
      UserModel.update.mockResolvedValue(updatedUser);
      publishEvent.mockResolvedValue();

      const result = await UserService.updateProfile('auth123', updates);

      expect(UserModel.update).toHaveBeenCalledWith('auth123', updates);
      expect(publishEvent).toHaveBeenCalledWith('user.profile_updated', expect.objectContaining({
        id: updatedUser.id,
        authId: updatedUser.auth_id
      }));
      expect(result).toEqual(updatedUser);
    });

    it('should return null when user not found', async () => {
      UserModel.findByAuthId.mockResolvedValue(null);

      const result = await UserService.updateProfile('auth123', { full_name: 'New Name' });

      expect(result).toBeNull();
      expect(UserModel.update).not.toHaveBeenCalled();
    });
  });

  describe('handleKycVerified', () => {
    it('should update KYC status to verified', async () => {
      const mockUser = { id: '123', auth_id: 'auth123', kyc_status: 'pending' };
      const updatedUser = { ...mockUser, kyc_status: 'verified' };

      UserModel.findByAuthId.mockResolvedValue(mockUser);
      UserModel.updateKycStatus.mockResolvedValue(updatedUser);

      const result = await UserService.handleKycVerified('auth123');

      expect(UserModel.updateKycStatus).toHaveBeenCalledWith('auth123', 'verified');
      expect(result).toEqual(updatedUser);
    });

    it('should return null when user not found', async () => {
      UserModel.findByAuthId.mockResolvedValue(null);

      const result = await UserService.handleKycVerified('auth123');

      expect(result).toBeNull();
      expect(UserModel.updateKycStatus).not.toHaveBeenCalled();
    });
  });

  describe('getAllUsers', () => {
    it('should return paginated users for admin', async () => {
      const mockResult = {
        users: [{ id: '123' }, { id: '456' }],
        total: 2,
        page: 1,
        limit: 20
      };

      UserModel.findAll.mockResolvedValue(mockResult);

      const result = await UserService.getAllUsers({ page: 1, limit: 20 }, 'admin');

      expect(UserModel.findAll).toHaveBeenCalledWith({ page: 1, limit: 20, kycStatus: undefined });
      expect(result).toEqual(mockResult);
    });

    it('should throw error for non-admin users', async () => {
      await expect(UserService.getAllUsers({ page: 1 }, 'user'))
        .rejects.toThrow('Unauthorized');
      
      expect(UserModel.findAll).not.toHaveBeenCalled();
    });
  });

  describe('updateUserStatus', () => {
    it('should update user status for admin', async () => {
      const mockUser = { id: '123', is_active: true };
      const updatedUser = { ...mockUser, is_active: false };

      UserModel.findById.mockResolvedValue(mockUser);
      UserModel.updateStatus.mockResolvedValue(updatedUser);
      publishEvent.mockResolvedValue();

      const result = await UserService.updateUserStatus('123', false, 'admin');

      expect(UserModel.updateStatus).toHaveBeenCalledWith('123', false);
      expect(publishEvent).toHaveBeenCalledWith('user.status_changed', expect.objectContaining({
        id: '123',
        isActive: false
      }));
      expect(result).toEqual(updatedUser);
    });

    it('should return null when user not found', async () => {
      UserModel.findById.mockResolvedValue(null);

      const result = await UserService.updateUserStatus('123', false, 'admin');

      expect(result).toBeNull();
      expect(UserModel.updateStatus).not.toHaveBeenCalled();
    });

    it('should throw error for non-admin users', async () => {
      await expect(UserService.updateUserStatus('123', false, 'user'))
        .rejects.toThrow('Unauthorized');
    });
  });
});