import { getRedisClient } from '../config/redis.js';

import logger from '../config/logger.js';

import { HTTP_STATUS, ERROR_CODES } from '../config/constants.js';
 
const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60000; // 1 minute

const MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100;
 
const rateLimiter = async (req, res, next) => {

  try {

    // Skip rate limiting for health checks

    if (req.path === '/health') {

      return next();

    }
 
    const client = getRedisClient();

    const key = `rate_limit:${req.ip}`;

    const pipeline = client.pipeline();

    const now = Date.now();

    // Remove old entries

    pipeline.zremrangebyscore(key, 0, now - WINDOW_MS);

    // Count requests in current window

    pipeline.zcard(key);

    // Add current request

    pipeline.zadd(key, now, `${now}-${Math.random()}`);

    // Set expiry

    pipeline.expire(key, Math.ceil(WINDOW_MS / 1000));

    const results = await pipeline.exec();

    const requestCount = results[1][1]; // zcard result

    // Calculate rate limit headers

    const remaining = Math.max(0, MAX_REQUESTS - requestCount);

    const reset = new Date(now + WINDOW_MS).getTime();

    res.setHeader('X-RateLimit-Limit', MAX_REQUESTS);

    res.setHeader('X-RateLimit-Remaining', remaining);

    res.setHeader('X-RateLimit-Reset', reset);

    if (requestCount > MAX_REQUESTS) {

      logger.warn('Rate limit exceeded', {

        ip: req.ip,

        path: req.path,

        requestCount

      });

      return res.status(HTTP_STATUS.TOO_MANY_REQUESTS || 429).json({

        success: false,

        error: {

          code: ERROR_CODES.RATE_LIMIT_EXCEEDED,

          message: 'Too many requests, please try again later.'

        }

      });

    }

    next();

  } catch (error) {

    logger.error('Rate limiter error:', error);

    // Fail open - allow request if rate limiter fails

    next();

  }

};
 
export default rateLimiter;
 