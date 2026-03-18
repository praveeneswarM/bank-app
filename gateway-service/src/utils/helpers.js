import crypto from 'crypto';

export const generateRequestId = () => {
  return crypto.randomUUID();
};

export const maskSensitiveData = (data, fields = ['password', 'token', 'secret']) => {
  if (!data || typeof data !== 'object') return data;

  const masked = { ...data };
  
  for (const field of fields) {
    if (masked[field]) {
      masked[field] = '***MASKED***';
    }
  }

  return masked;
};

export const parseAuthHeader = (header) => {
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.substring(7);
};

export const getClientIp = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.connection.remoteAddress || req.socket.remoteAddress;
};

export const calculateResponseTime = (start) => {
  const diff = process.hrtime(start);
  return Math.round((diff[0] * 1e9 + diff[1]) / 1e6); // Convert to milliseconds
};

export const sanitizeHeaders = (headers, sensitiveHeaders = ['authorization', 'cookie']) => {
  const sanitized = { ...headers };
  
  for (const header of sensitiveHeaders) {
    if (sanitized[header]) {
      sanitized[header] = '***MASKED***';
    }
  }
  
  return sanitized;
};

export const isHealthCheck = (path) => {
  return path === '/health' || path === '/healthz' || path === '/ready';
};

export const sleep = (ms) => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

export const retry = async (fn, maxRetries = 3, delay = 1000) => {
  let lastError;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (i < maxRetries - 1) {
        await sleep(delay * Math.pow(2, i));
      }
    }
  }
  
  throw lastError;
};