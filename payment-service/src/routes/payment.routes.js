import { Router } from 'express';
import paymentController from '../controllers/payment.controller.js';
import { validate, validateParams, validateQuery } from '../middlewares/validate.js';
import { idempotency } from '../middlewares/idempotency.js';
import {
  transferSchema,
  billPaySchema,
  historyQuerySchema,
  paymentIdSchema
} from '../validations/payment.validation.js';
import { SERVICE_NAME } from '../config/constants.js';

const router = Router();

// Health check (unauthenticated)
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: SERVICE_NAME,
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Payment endpoints
router.post(
  '/transfer',
  idempotency(),
  validate(transferSchema),
  paymentController.transfer
);

router.post(
  '/bill-pay',
  idempotency(),
  validate(billPaySchema),
  paymentController.billPay
);

router.get(
  '/history',
  validateQuery(historyQuerySchema),
  paymentController.getHistory
);

router.get(
  '/:id',
  validateParams(paymentIdSchema),
  paymentController.getPayment
);

router.post(
  '/:id/cancel',
  validateParams(paymentIdSchema),
  paymentController.cancelPayment
);

export default router;