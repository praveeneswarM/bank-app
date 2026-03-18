import { env } from '../config/env.js';

export const healthCheck = (req, res) => {
  res.json({
    status: 'ok',
    service: env.serviceName,
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
};

export const readiness = (req, res) => {
  // Add database connection check here
  res.json({
    status: 'ready',
    service: env.serviceName,
    database: 'connected'
  });
};