import RequestLog from '../models/RequestLog.js';
import logger from '../config/logger.js';
import { getRouteConfig } from '../config/routes.js';

export const logRequest = async (req, responseData) => {
  try {
    const routeConfig = getRouteConfig(req.path);
    
    // Create log entry
    const logEntry = new RequestLog({
      requestId: req.id,
      method: req.method,
      path: req.path,
      query: req.query,
      headers: {
        'user-agent': req.headers['user-agent'],
        'content-type': req.headers['content-type'],
        'accept': req.headers['accept'],
        'origin': req.headers['origin']
      },
      body: process.env.LOG_REQUESTS === 'true' ? req.body : undefined,
      userId: req.userId,
      userRole: req.userRole,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      
      statusCode: responseData.statusCode,
      responseTime: responseData.responseTime,
      responseSize: responseData.responseSize,
      
      targetService: responseData.targetService,
      targetUrl: responseData.targetUrl,
      
      error: responseData.error
    });

    // Limit body size if needed
    if (logEntry.body && process.env.LOG_BODY_MAX_SIZE) {
      const bodyStr = JSON.stringify(logEntry.body);
      if (bodyStr.length > parseInt(process.env.LOG_BODY_MAX_SIZE)) {
        logEntry.body = { truncated: true, size: bodyStr.length };
      }
    }

    await logEntry.save();
    
    logger.debug('Request logged', {
      requestId: req.id,
      statusCode: responseData.statusCode,
      responseTime: responseData.responseTime
    });

  } catch (error) {
    logger.error('Failed to log request:', error);
    // Don't throw - logging should not break the request
  }
};

export const getRequestLogs = async (filter = {}, options = {}) => {
  const {
    limit = 100,
    offset = 0,
    sortBy = 'createdAt',
    sortOrder = -1
  } = options;

  const query = RequestLog.find(filter)
    .sort({ [sortBy]: sortOrder })
    .skip(offset)
    .limit(limit);

  const [logs, total] = await Promise.all([
    query.exec(),
    RequestLog.countDocuments(filter)
  ]);

  return {
    logs,
    pagination: {
      total,
      limit,
      offset,
      hasMore: offset + logs.length < total
    }
  };
};

export const deleteOldLogs = async (daysOld = 30) => {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);

  const result = await RequestLog.deleteMany({
    createdAt: { $lt: cutoffDate }
  });

  logger.info('Deleted old request logs', {
    deletedCount: result.deletedCount,
    daysOld
  });

  return result;
};