import notificationService from '../services/notification.service.js';
import logger from '../config/logger.js';

class NotificationController {
  async getNotifications(req, res) {
    const userId = req.headers['x-user-id'];
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || parseInt(process.env.PAGE_SIZE) || 20;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_USER_ID',
          message: 'User ID is required'
        }
      });
    }

    const result = await notificationService.getUserNotifications(userId, page, limit);
    
    res.json({
      success: true,
      data: result
    });
  }

  async markAsRead(req, res) {
    const userId = req.headers['x-user-id'];
    const { id } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_USER_ID',
          message: 'User ID is required'
        }
      });
    }

    try {
      const notification = await notificationService.markAsRead(id, userId);
      
      res.json({
        success: true,
        data: { notification }
      });
    } catch (error) {
      if (error.message === 'Notification not found or already read') {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOTIFICATION_NOT_FOUND',
            message: error.message
          }
        });
      }
      throw error;
    }
  }

  async markAllAsRead(req, res) {
    const userId = req.headers['x-user-id'];

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_USER_ID',
          message: 'User ID is required'
        }
      });
    }

    const count = await notificationService.markAllAsRead(userId);
    
    res.json({
      success: true,
      data: { markedAsRead: count }
    });
  }

  async getUnreadCount(req, res) {
    const userId = req.headers['x-user-id'];

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_USER_ID',
          message: 'User ID is required'
        }
      });
    }

    const count = await notificationService.getUnreadCount(userId);
    
    res.json({
      success: true,
      data: { unreadCount: count }
    });
  }
}

export default new NotificationController();