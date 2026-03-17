import { Router } from 'express';
import { adminOnly } from '../middleware/auth.js';
import { validateQuery } from '../middleware/validator.js';
import { getTransactionReport, getLoginReport } from '../controllers/report.controller.js';
import { reportQuerySchema } from '../validations/report.validation.js';

const router = Router();

router.get('/audit/reports/transactions', adminOnly, validateQuery(reportQuerySchema), getTransactionReport);
router.get('/audit/reports/logins', adminOnly, getLoginReport);

export default router;