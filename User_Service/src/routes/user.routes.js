import { Router } from 'express';
import UserController from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireAdmin } from '../middleware/admin.middleware.js';
import { uploadAvatar, handleUploadError } from '../middleware/upload.middleware.js';

const router = Router();

// Protected routes
router.use(authenticate);

// User's own profile routes
router.get('/me', UserController.getOwnProfile);
router.put('/me', UserController.updateOwnProfile);
router.post('/me/avatar', uploadAvatar, handleUploadError, UserController.uploadAvatar);

// Admin routes
router.get('/:id', requireAdmin, UserController.getUserById);
router.get('/', requireAdmin, UserController.getAllUsers);
router.patch('/:id/status', requireAdmin, UserController.updateUserStatus);

export default router;