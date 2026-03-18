import { Router } from 'express';
import { healthCheck, readiness } from '../controllers/health.controller.js';
import { checkDatabase, createTestData } from '../controllers/debug.controller.js';

const router = Router();

router.get('/', healthCheck);
router.get('/ready', readiness);
router.get('/db-check', checkDatabase);
router.post('/db-test-data', createTestData);  // For creating test data

export default router;