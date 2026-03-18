import { logRequest, getRequestLogs } from '../../src/services/logService.js';
import RequestLog from '../../src/models/RequestLog.js';
import mongoose from 'mongoose';

describe('LogService', () => {
  describe('logRequest', () => {
    it('should create a request log entry', async () => {
      const mockReq = {
        id: 'test-request-id',
        method: 'GET',
        path: '/api/test',
        query: { test: 'value' },
        headers: {
          'user-agent': 'test-agent',
          'content-type': 'application/json'
        },
        body: { data: 'test' },
        userId: 'user123',
        userRole: 'user',
        ip: '127.0.0.1'
      };

      const responseData = {
        statusCode: 200,
        responseTime: 100,
        responseSize: 500,
        targetService: 'test-service',
        targetUrl: '/test'
      };

      await logRequest(mockReq, responseData);

      const logs = await RequestLog.find({ requestId: 'test-request-id' });
      expect(logs).toHaveLength(1);
      expect(logs[0].method).toBe('GET');
      expect(logs[0].statusCode).toBe(200);
      expect(logs[0].userId).toBe('user123');
    });

    it('should handle errors when logging fails', async () => {
      const mockReq = { id: 'test-id' };
      const responseData = { statusCode: 500 };

      // Should not throw
      await expect(logRequest(mockReq, responseData)).resolves.not.toThrow();
    });
  });

  describe('getRequestLogs', () => {
    beforeEach(async () => {
      // Create test logs
      const logs = [];
      for (let i = 0; i < 15; i++) {
        logs.push({
          requestId: `req-${i}`,
          method: 'GET',
          path: '/test',
          statusCode: 200,
          createdAt: new Date(Date.now() - i * 60000)
        });
      }
      await RequestLog.insertMany(logs);
    });

    it('should return paginated logs', async () => {
      const result = await getRequestLogs({}, { limit: 10, offset: 0 });

      expect(result.logs).toHaveLength(10);
      expect(result.pagination.total).toBe(15);
      expect(result.pagination.hasMore).toBe(true);
    });

    it('should filter by userId', async () => {
      // Add a log with specific userId
      await RequestLog.create({
        requestId: 'user-specific',
        method: 'GET',
        path: '/test',
        userId: 'specific-user',
        statusCode: 200
      });

      const result = await getRequestLogs({ userId: 'specific-user' });

      expect(result.logs).toHaveLength(1);
      expect(result.logs[0].userId).toBe('specific-user');
    });
  });
});