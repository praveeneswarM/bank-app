import { Router } from 'express';
import { healthCheck, readinessCheck, livenessCheck } from '../controllers/healthController.js';

const router = Router();

router.get('/health', healthCheck);
router.get('/health/ready', readinessCheck);
router.get('/health/live', livenessCheck);

export default router;