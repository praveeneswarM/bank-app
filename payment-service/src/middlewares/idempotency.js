import logger from '../config/logger.js';

// Simple in-memory store (use Redis in production)
const idempotencyStore = new Map();

export const idempotency = () => {
  return (req, res, next) => {
    const idempotencyKey = req.headers['idempotency-key'] || req.body.idempotencyKey;

    if (!idempotencyKey) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'IDEMPOTENCY_KEY_REQUIRED',
          message: 'Idempotency key is required for this operation'
        }
      });
    }

    // Check if we've seen this key before
    const existing = idempotencyStore.get(idempotencyKey);
    
    if (existing) {
      logger.info('Idempotency key hit', { idempotencyKey });
      
      // Return cached response if within time window (24 hours)
      if (Date.now() - existing.timestamp < 24 * 60 * 60 * 1000) {
        return res.status(existing.statusCode).json(existing.response);
      }
      
      // Remove expired key
      idempotencyStore.delete(idempotencyKey);
    }

    // Store original json method
    const originalJson = res.json;

    // Override json method to cache response
    res.json = function(data) {
      idempotencyStore.set(idempotencyKey, {
        statusCode: res.statusCode,
        response: data,
        timestamp: Date.now()
      });

      // Clean up old entries periodically
      if (idempotencyStore.size > 10000) {
        const expiry = Date.now() - 24 * 60 * 60 * 1000;
        for (const [key, value] of idempotencyStore) {
          if (value.timestamp < expiry) {
            idempotencyStore.delete(key);
          }
        }
      }

      originalJson.call(this, data);
    };

    next();
  };
};