import proxyService from '../../src/services/proxyService.js';
import axios from 'axios';

jest.mock('axios');

describe('ProxyService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.TEST_SERVICE_URL = 'http://test-service:3000';
  });

  describe('forwardRequest', () => {
    it('should successfully forward request to service', async () => {
      const mockResponse = {
        status: 200,
        data: { success: true },
        headers: { 'content-type': 'application/json' }
      };

      axios.mockResolvedValue(mockResponse);

      const mockReq = {
        method: 'GET',
        path: '/api/test/users',
        query: { id: '123' },
        headers: {
          'content-type': 'application/json',
          'authorization': 'Bearer token'
        },
        body: {},
        id: 'req-123',
        userId: 'user-123',
        userRole: 'user'
      };

      const result = await proxyService.forwardRequest('test-service', mockReq);

      expect(result.status).toBe(200);
      expect(result.data).toEqual({ success: true });
      expect(axios).toHaveBeenCalledTimes(1);
    });

    it('should retry on connection refused', async () => {
      const error = new Error('ECONNREFUSED');
      error.code = 'ECONNREFUSED';

      axios
        .mockRejectedValueOnce(error)
        .mockRejectedValueOnce(error)
        .mockResolvedValueOnce({
          status: 200,
          data: { success: true }
        });

      const mockReq = {
        method: 'GET',
        path: '/api/test/users',
        query: {},
        headers: {},
        body: {}
      };

      const result = await proxyService.forwardRequest('test-service', mockReq);

      expect(result.status).toBe(200);
      expect(axios).toHaveBeenCalledTimes(3);
    });

    it('should throw after max retries', async () => {
      const error = new Error('ECONNREFUSED');
      error.code = 'ECONNREFUSED';

      axios.mockRejectedValue(error);

      const mockReq = {
        method: 'GET',
        path: '/api/test/users',
        query: {},
        headers: {},
        body: {}
      };

      await expect(proxyService.forwardRequest('test-service', mockReq))
        .rejects.toThrow();
      
      expect(axios).toHaveBeenCalledTimes(3);
    });
  });

  describe('healthCheck', () => {
    it('should return healthy status when service responds', async () => {
      axios.get.mockResolvedValue({
        status: 200,
        headers: { 'x-response-time': '100ms' }
      });

      const result = await proxyService.healthCheck('test-service');

      expect(result.status).toBe('healthy');
      expect(result.service).toBe('test-service');
    });

    it('should return unhealthy status when service fails', async () => {
      axios.get.mockRejectedValue(new Error('Connection failed'));

      const result = await proxyService.healthCheck('test-service');

      expect(result.status).toBe('unhealthy');
      expect(result.error).toBeDefined();
    });
  });
});