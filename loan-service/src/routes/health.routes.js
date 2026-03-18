import { Router } from 'express';
import { healthCheck, readiness } from '../controllers/health.controller.js';

const router = Router();

router.get('/', healthCheck);
router.get('/ready', readiness);

export default router;