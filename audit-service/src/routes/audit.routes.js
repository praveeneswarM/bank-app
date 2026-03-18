import { Router } from 'express';
import { adminOnly } from '../middleware/auth.js';
import { validateQuery } from '../middleware/validator.js';
import { getAuditLogs, getAuditEntryById } from '../controllers/audit.controller.js';
import { auditLogsQuerySchema } from '../validations/audit.validation.js';

const router = Router();

// Health check (public)
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'audit-service',
    uptime: process.uptime()
  });
});

// Protected routes
router.get('/audit/logs', adminOnly, validateQuery(auditLogsQuerySchema), getAuditLogs);
router.get('/audit/logs/:id', adminOnly, getAuditEntryById);

export default router;