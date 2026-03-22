import { Router } from 'express';
import 'express-async-errors';

import * as authController from '../controllers/auth.controller.js';
import { authenticate,optionalAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validation.middleware.js';
import * as validation from '../validations/auth.validation.js';

const router = Router();

// Public routes
router.get('/health', authController.health);
router.post('/register', validate(validation.registerSchema), authController.register);
router.post('/login', validate(validation.loginSchema), authController.login);
router.post('/refresh', validate(validation.refreshTokenSchema), authController.refresh);
router.post('/forgot-password', validate(validation.forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(validation.resetPasswordSchema), authController.resetPassword);
router.get('/verify', authController.verify);

// Protected routes
router.post('/logout', optionalAuth, validate(validation.logoutSchema), authController.logout);
router.post('/change-password', authenticate, validate(validation.changePasswordSchema), authController.changePassword);

export default router;