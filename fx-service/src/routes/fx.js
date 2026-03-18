import { Router } from 'express';
import fxController from '../controllers/fxController.js';
import { validate } from '../middleware/validator.js';
import { 
  ratesQuerySchema, 
  convertQuerySchema, 
  historyQuerySchema 
} from '../validations/fxValidation.js';

const router = Router();

router.get('/rates', validate(ratesQuerySchema), fxController.getRates);
router.get('/convert', validate(convertQuerySchema), fxController.convert);
router.get('/history', validate(historyQuerySchema), fxController.getHistory);
router.get('/supported-currencies', fxController.getSupportedCurrencies);

export default router;