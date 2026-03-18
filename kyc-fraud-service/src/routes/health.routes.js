import { Router } from 'express';
import os from 'os';

const router = Router();

router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'kyc-fraud-service',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    memory: process.memoryUsage(),
    cpu: os.loadavg()
  });
});

export default router;