import express from 'express';
import { HTTP_STATUS } from '../config/constants.js';
import proxyService from '../services/proxyService.js';
import fs from 'fs';

const pkg = JSON.parse(
  fs.readFileSync(new URL('../../package.json', import.meta.url))
);

const router = express.Router();

router.get('/', (req, res) => {
  res.status(HTTP_STATUS.OK).json({
    success: true,
    data: {
      status: 'ok',
      service: 'gateway-service',
      version: pkg.version,
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    }
  });
});

router.get('/detailed', async (req, res) => {
  const services = await proxyService.checkAllServices();
  
  res.status(HTTP_STATUS.OK).json({
    success: true,
    data: {
      status: 'ok',
      service: 'gateway-service',
      version: pkg.version,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      services,
      memory: process.memoryUsage(),
      cpu: process.cpuUsage()
    }
  });
});

export default router;