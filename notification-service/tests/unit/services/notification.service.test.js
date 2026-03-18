import { jest } from '@jest/globals';
import notificationService from '../../../src/services/notification.service.js';
import Notification from '../../../src/models/Notification.js';
import emailService from '../../../src/services/email.service.js';

// Mock dependencies
jest.mock('../../../src/services/email.service.js');
jest.mock('../../../src/config/logger.js');

describe('Notification Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createInAppNotification', () => {
    it('should create a notification successfully', async () => {
      const notificationData = {
        userId: 'user123',
        type: 'WELCOME',
        title: 'Welcome!',
        message: 'Welcome to NeoBank',
        data: { test: true }
      };

      const notification = await notificationService.createInAppNotification(
        notificationData.userId,
        notificationData.type,
        notificationData.title,
        notificationData.message,
        notificationData.data
      );

      expect(notification).toBeDefined();
      expect(notification.userId).toBe(notificationData.userId);
      expect(notification.type).toBe(notificationData.type);
      expect(notification.readAt).toBeNull();
    });
  });

  describe('getUserNotifications', () => {
    it('should return paginated notifications', async () => {
      // Create test notifications
      await Notification.create([
        { userId: 'user123', type: 'WELCOME', title: 'Test 1', message: 'Message 1' },
        { userId: 'user123', type: 'PAYMENT', title: 'Test 2', message: 'Message 2' }
      ]);

      const result = await notificationService.getUserNotifications('user123', 1, 10);

      expect(result.notifications).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
      expect(result.pagination.pages).toBe(1);
    });

    it('should return empty array for user with no notifications', async () => {
      const result = await notificationService.getUserNotifications('nonexistent', 1, 10);

      expect(result.notifications).toHaveLength(0);
      expect(result.pagination.total).toBe(0);
    });
  });

  describe('markAsRead', () => {
    it('should mark notification as read', async () => {
      const notification = await Notification.create({
        userId: 'user123',
        type: 'WELCOME',
        title: 'Test',
        message: 'Message'
      });

      const updated = await notificationService.markAsRead(notification._id, 'user123');

      expect(updated.readAt).toBeDefined();
      expect(updated.readAt).not.toBeNull();
    });

    it('should throw error for already read notification', async () => {
      const notification = await Notification.create({
        userId: 'user123',
        type: 'WELCOME',
        title: 'Test',
        message: 'Message',
        readAt: new Date()
      });

      await expect(
        notificationService.markAsRead(notification._id, 'user123')
      ).rejects.toThrow('Notification not found or already read');
    });
  });

  describe('handleUserRegistered', () => {
    it('should send welcome email and create notification', async () => {
      const event = {
        data: {
          userId: 'user123',
          email: 'test@example.com',
          firstName: 'John'
        }
      };

      await notificationService.handleUserRegistered(event);

      expect(emailService.sendWelcomeEmail).toHaveBeenCalledWith({
        email: event.data.email,
        firstName: event.data.firstName
      });

      const notification = await Notification.findOne({ userId: 'user123' });
      expect(notification).toBeDefined();
      expect(notification.type).toBe('WELCOME');
    });
  });
});