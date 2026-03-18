import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validation.middleware.js';
import {
  applyLoanSchema,
  approveLoanSchema,
  prepayLoanSchema,
  loanIdParamSchema,
  listLoansQuerySchema
} from '../validations/loan.validation.js';
import {
  applyLoan,
  getUserLoans,
  getLoanDetails,
  getLoanSchedule,
  approveLoan,
  prepayLoan,
  manualCronTrigger
} from '../controllers/loan.controller.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', validate(listLoansQuerySchema, 'query'), getUserLoans);
router.post('/apply', validate(applyLoanSchema), applyLoan);
router.get('/:id', validate(loanIdParamSchema, 'params'), getLoanDetails);
router.get('/:id/schedule', validate(loanIdParamSchema, 'params'), getLoanSchedule);
router.post('/:id/repay', validate(loanIdParamSchema, 'params'), validate(prepayLoanSchema), prepayLoan);

// Admin only routes
router.patch(
  '/:id/approve',
  validate(loanIdParamSchema, 'params'),
  validate(approveLoanSchema),
  requireAdmin,
  approveLoan
);

// Cron trigger (protected by secret)
router.post('/cron/process-emis', manualCronTrigger);

export default router;