import { createProxyMiddleware } from 'http-proxy-middleware';
import { HTTP_STATUS, ERROR_CODES } from '../config/constants.js';
import { getServiceUrl, getRouteConfig } from '../config/routes.js';
import logger from '../config/logger.js';
import { logRequest } from '../services/logService.js';

export const createServiceProxy = (serviceName) => {
  const targetUrl = getServiceUrl(serviceName);
  
  if (!targetUrl) {
    throw new Error(`No URL configured for service: ${serviceName}`);
  }

  return createProxyMiddleware({
    target: targetUrl,
    changeOrigin: true,
    secure: process.env.NODE_ENV === 'production',
    xfwd: true, // Add x-forwarded headers
    
    pathRewrite: (path, req) => {
  // 🔥 Explicit mapping for all services
  if (path.startsWith('/api/auth')) {
    return path.replace('/api/auth', '/auth');
  }

  if (path.startsWith('/api/users')) {
    return path.replace('/api/users', '/users');
  }

  if (path.startsWith('/api/accounts')) {
    return path.replace('/api/accounts', '/accounts');
  }

  if (path.startsWith('/api/transactions')) {
    return path.replace('/api/transactions', '/transactions');
  }

  if (path.startsWith('/api/payments')) {
    return path.replace('/api/payments', '/payments');
  }

  if (path.startsWith('/api/loans')) {
    return path.replace('/api/loans', '/loans');
  }

  if (path.startsWith('/api/notifications')) {
    return path.replace('/api/notifications', '/notifications');
  }

  if (path.startsWith('/api/cards')) {
    return path.replace('/api/cards', '/cards');
  }

  if (path.startsWith('/api/audit')) {
    return path.replace('/api/audit', '/audit');
  }

  if (path.startsWith('/api/kyc')) {
    return path.replace('/api/kyc', '/kyc');
  }

  if (path.startsWith('/api/fx')) {
    return path.replace('/api/fx', '/fx');
  }

  return path;
},
    
    onProxyReq: (proxyReq, req, res) => {
  logger.debug('Proxying request', {
    method: req.method,
    originalUrl: req.originalUrl,
    targetUrl: proxyReq.path,
    service: serviceName
  });

  // 🔥 FIX: Forward request body
  if (req.body && Object.keys(req.body).length) {
    const bodyData = JSON.stringify(req.body);

    proxyReq.setHeader('Content-Type', 'application/json');
    proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));

    proxyReq.write(bodyData); // ✅ THIS LINE FIXES EVERYTHING
  }
},
    
    onProxyRes: async (proxyRes, req, res) => {
      // Log response and store in MongoDB
      const responseTime = Date.now() - req.startTime;
      
      // Capture response body for logging
      const originalBody = [];
      proxyRes.on('data', (chunk) => {
        originalBody.push(chunk);
      });
      
      proxyRes.on('end', async () => {
        const body = Buffer.concat(originalBody).toString();
        
        await logRequest(req, {
          statusCode: proxyRes.statusCode,
          responseTime,
          responseSize: body.length,
          targetService: serviceName,
          targetUrl: req.originalUrl
        });
      });
      
      // Add response headers
      proxyRes.headers['x-service'] = serviceName;
    },
    
    onError: async (err, req, res) => {
      logger.error('Proxy error:', err);
      
      // Log the error
      await logRequest(req, {
        statusCode: HTTP_STATUS.SERVICE_UNAVAILABLE,
        error: {
          code: ERROR_CODES.SERVICE_UNAVAILABLE,
          message: `Service ${serviceName} is unavailable`,
          stack: err.stack
        },
        targetService: serviceName
      });
      
      res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json({
        success: false,
        error: {
          code: ERROR_CODES.SERVICE_UNAVAILABLE,
          message: `Service ${serviceName} is currently unavailable. Please try again later.`
        }
      });
    }
  });
};