import { Router } from 'express';
import accountController from '../controllers/accountController.js';
import { validate } from '../middleware/validation.js';
import {
  createAccountSchema,
  debitSchema,
  creditSchema,
  statusUpdateSchema
} from '../validations/accountValidation.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

// Health
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'account-service',
    uptime: process.uptime()
  });
});

// ==========================
// ACCOUNT ROUTES (FIXED)
// ==========================

// 👉 Create account
router.post('/',
  validate(createAccountSchema),
  accountController.createAccount.bind(accountController)
);

// 👉 Get user accounts (AUTH REQUIRED)
router.get('/',
  accountController.getUserAccounts.bind(accountController)
);

// 👉 Get summary (AUTH REQUIRED)
router.get('/summary',
  accountController.getUserSummary.bind(accountController)
);

// 👉 Get single account
router.get('/:id',
  accountController.getAccount.bind(accountController)
);

// ==========================
// TRANSACTIONS
// ==========================

router.post('/:id/debit',
  validate(debitSchema),
  accountController.debitAccount.bind(accountController)
);

router.post('/:id/credit',
  validate(creditSchema),
  accountController.creditAccount.bind(accountController)
);

// ==========================
// ADMIN
// ==========================

router.patch('/:id/status',
  validate(statusUpdateSchema),
  accountController.updateAccountStatus.bind(accountController)
);

export default router;