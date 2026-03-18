import { Router } from 'express';
import notificationController from '../controllers/notification.controller.js';
import { validate } from '../middleware/validation.js';
import { notificationValidation } from '../validation/notification.validation.js';

const router = Router();

// Define the params schema using the imported validation
const notificationParamsSchema = notificationValidation.notificationId;

// Health check (unauthenticated)
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: process.env.SERVICE_NAME || 'notification-service',
    uptime: process.uptime()
  });
});

// Notification routes (authenticated via x-user-id header)
router.get('/notifications', 
  validate(notificationValidation.pagination, 'query'),
  notificationController.getNotifications.bind(notificationController)
);

router.patch('/notifications/:id/read',
  validate(notificationParamsSchema, 'params'),
  notificationController.markAsRead.bind(notificationController)
);

router.patch('/notifications/read-all',
  notificationController.markAllAsRead.bind(notificationController)
);

router.get('/notifications/unread-count',
  notificationController.getUnreadCount.bind(notificationController)
);

export default router;