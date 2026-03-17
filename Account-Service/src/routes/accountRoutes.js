import { Router } from 'express';
import accountController from '../controllers/accountController.js';
import { validate } from '../middleware/validation.js';
import {
  createAccountSchema,
  debitSchema,
  creditSchema,
  statusUpdateSchema,
  accountIdParamSchema
} from '../validations/accountValidation.js';

const router = Router();

// Public routes
router.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'account-service', uptime: process.uptime() });
});

// Account management routes
router.post('/accounts', 
  validate(createAccountSchema), 
  accountController.createAccount.bind(accountController)
);

router.get('/accounts', 
  accountController.getUserAccounts.bind(accountController)
);

router.get('/accounts/summary', 
  accountController.getUserSummary.bind(accountController)
);

router.get('/accounts/:id', 
  accountController.getAccount.bind(accountController)
);

// Internal transaction routes
router.post('/accounts/:id/debit', 
  validate(debitSchema), 
  accountController.debitAccount.bind(accountController)
);

router.post('/accounts/:id/credit', 
  validate(creditSchema), 
  accountController.creditAccount.bind(accountController)
);

// Admin routes
router.patch('/accounts/:id/status', 
  validate(statusUpdateSchema), 
  accountController.updateAccountStatus.bind(accountController)
);

export default router;