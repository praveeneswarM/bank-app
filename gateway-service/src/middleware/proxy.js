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
      // Remove the service prefix when forwarding
      const routeConfig = getRouteConfig(path);
      if (routeConfig) {
        // Find which prefix matched and remove it
        for (const prefix of Object.keys(routeConfig)) {
          if (path.startsWith(prefix)) {
            return path.replace(prefix, '') || '/';
          }
        }
      }
      return path;
    },
    
    onProxyReq: (proxyReq, req, res) => {
      // Log outgoing proxy request
      logger.debug('Proxying request', {
        method: req.method,
        originalUrl: req.originalUrl,
        targetUrl: proxyReq.path,
        service: serviceName
      });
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