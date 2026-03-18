import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  checkTransaction,
  getFraudAlerts,
  resolveAlert
} from '../controllers/fraud.controller.js';

const router = Router();

// Internal service endpoint (can be called by payment service)
router.post('/check-transaction', checkTransaction);

// Admin routes
router.get('/alerts', authenticate, getFraudAlerts);
router.patch('/alerts/:id/resolve', authenticate, resolveAlert);

export default router;