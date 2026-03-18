import { Router } from 'express';
import {
  getTransactions,
  getTransactionById,
  createInternalTransfer,
  getAccountStatement
} from '../controllers/transaction.controller.js';
import { validate } from '../middleware/validation.js';
import {
  transferSchema,
  querySchema,
  statementSchema
} from '../validations/transaction.validation.js';

const router = Router();

router.get('/', validate(querySchema, 'query'), getTransactions);
router.get('/statement', validate(statementSchema, 'query'), getAccountStatement);
router.get('/:id', getTransactionById);
router.post('/internal-transfer', validate(transferSchema), createInternalTransfer);

export default router;