import Notification from '../models/Notification.js';
import emailService from './email.service.js';
import smsService from './sms.service.js';
import logger from '../config/logger.js';

class NotificationService {
  async createInAppNotification(userId, type, title, message, data = {}) {
    try {
      const notification = await Notification.create({
        userId,
        type,
        title,
        message,
        data,
        readAt: null
      });

      logger.info('In-app notification created', { userId, type, notificationId: notification._id });
      return notification;
    } catch (error) {
      logger.error('Failed to create in-app notification:', error);
      throw error;
    }
  }

  async getUserNotifications(userId, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    
    const [notifications, total] = await Promise.all([
      Notification.find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments({ userId })
    ]);

    return {
      notifications,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  async markAsRead(notificationId, userId) {
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, userId, readAt: null },
      { readAt: new Date() },
      { new: true }
    );

    if (!notification) {
      throw new Error('Notification not found or already read');
    }

    return notification;
  }

  async markAllAsRead(userId) {
    const result = await Notification.updateMany(
      { userId, readAt: null },
      { readAt: new Date() }
    );

    return result.modifiedCount;
  }

  async getUnreadCount(userId) {
    return Notification.countDocuments({ userId, readAt: null });
  }

  // Event handlers
  async handleUserRegistered(event) {
    const { userId, email, firstName } = event.data;
    
    // Send welcome email
    await emailService.sendWelcomeEmail({ email, firstName });
    
    // Create in-app notification
    await this.createInAppNotification(
      userId,
      'WELCOME',
      'Welcome to NeoBank!',
      `Welcome ${firstName}! Thank you for joining NeoBank.`,
      { userId }
    );
  }

  async handlePasswordResetRequested(event) {
    const { userId, email, resetToken } = event.data;
    
    // Send password reset email
    await emailService.sendPasswordResetEmail({ email }, resetToken);
    
    // No in-app notification for security reasons
  }

  async handlePaymentCompleted(event) {
    const { userId, email, amount, recipient, transactionId } = event.data;
    
    // Send receipt email
    await emailService.sendPaymentReceiptEmail(
      { email },
      { amount, recipient, transactionId, completedAt: new Date() }
    );
    
    // Create in-app notification
    await this.createInAppNotification(
      userId,
      'PAYMENT',
      'Payment Completed',
      `Payment of $${amount} to ${recipient} completed`,
      { amount, recipient, transactionId }
    );
  }

  async handlePaymentFailed(event) {
    const { userId, email, amount, recipient } = event.data;
    
    // Send failure alert email
    await emailService.sendPaymentFailedEmail(
      { email },
      { amount, recipient }
    );
    
    // Create in-app notification
    await this.createInAppNotification(
      userId,
      'PAYMENT',
      'Payment Failed',
      `Payment of $${amount} to ${recipient} failed`,
      { amount, recipient }
    );
  }

  async handleLoanApproved(event) {
    const { userId, email, amount, loanId } = event.data;
    
    // Send approval email
    await emailService.sendLoanApprovedEmail(
      { email },
      { amount, loanId }
    );
    
    // Create in-app notification
    await this.createInAppNotification(
      userId,
      'LOAN',
      'Loan Approved',
      `Your loan of $${amount} has been approved!`,
      { amount, loanId }
    );
  }

  async handleKYCStatusChanged(event) {
    const { userId, email, status } = event.data;
    
    // Send KYC update email
    await emailService.sendKYCUpdatedEmail(
      { email },
      status
    );
    
    // Create in-app notification
    if (status === 'verified') {
      await this.createInAppNotification(
        userId,
        'KYC',
        'KYC Verified',
        'Your KYC has been verified. You now have full access to all features.',
        { status }
      );
    }
  }
}

export default new NotificationService();