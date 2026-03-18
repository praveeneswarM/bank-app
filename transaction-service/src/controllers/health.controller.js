import config from '../config/index.js';

export const healthCheck = async (req, res) => {
  res.json({
    status: 'ok',
    service: config.serviceName,
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
};