import request from 'supertest';
import { jest } from '@jest/globals';
import app from '../../src/server.js';
import UserModel from '../../src/models/user.model.js';
import { publishEvent } from '../../src/config/rabbitmq.js';

jest.mock('../../src/models/user.model.js');
jest.mock('../../src/config/rabbitmq.js');

describe('User Routes', () => {
  const mockToken = 'valid.jwt.token';
  const mockUser = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    auth_id: 'auth123',
    email: 'test@example.com',
    full_name: 'Test User',
    phone: null,
    kyc_status: 'pending',
    is_active: true
  };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = 'test-secret';
  });

  describe('GET /users/me', () => {
    it('should return user profile when authenticated', async () => {
      UserModel.findByAuthId.mockResolvedValue(mockUser);

      const response = await request(app)
        .get('/users/me')
        .set('Authorization', `Bearer ${mockToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockUser);
    });

    it('should return 401 when no token provided', async () => {
      const response = await request(app)
        .get('/users/me');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should return 404 when user not found', async () => {
      UserModel.findByAuthId.mockResolvedValue(null);

      const response = await request(app)
        .get('/users/me')
        .set('Authorization', `Bearer ${mockToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('USER_NOT_FOUND');
    });
  });

  describe('PUT /users/me', () => {
    it('should update user profile successfully', async () => {
      const updates = { full_name: 'Updated Name' };
      const updatedUser = { ...mockUser, ...updates };

      UserModel.findByAuthId.mockResolvedValue(mockUser);
      UserModel.update.mockResolvedValue(updatedUser);
      publishEvent.mockResolvedValue();

      const response = await request(app)
        .put('/users/me')
        .set('Authorization', `Bearer ${mockToken}`)
        .send(updates);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.full_name).toBe('Updated Name');
    });

    it('should return 400 for invalid data', async () => {
      const response = await request(app)
        .put('/users/me')
        .set('Authorization', `Bearer ${mockToken}`)
        .send({ full_name: '' }); // Empty name

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /users (admin)', () => {
    it('should return paginated users for admin', async () => {
      const mockResult = {
        users: [mockUser],
        total: 1,
        page: 1,
        limit: 20
      };

      UserModel.findAll.mockResolvedValue(mockResult);

      const response = await request(app)
        .get('/users')
        .set('Authorization', `Bearer ${mockToken}`)
        .set('x-admin-api-key', process.env.ADMIN_API_KEY || 'test-admin-key');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.users).toHaveLength(1);
    });

    it('should return 403 for non-admin users', async () => {
      const response = await request(app)
        .get('/users')
        .set('Authorization', `Bearer ${mockToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PATCH /users/:id/status (admin)', () => {
    it('should update user status for admin', async () => {
      const updatedUser = { ...mockUser, is_active: false };

      UserModel.findById.mockResolvedValue(mockUser);
      UserModel.updateStatus.mockResolvedValue(updatedUser);
      publishEvent.mockResolvedValue();

      const response = await request(app)
        .patch(`/users/${mockUser.id}/status`)
        .set('Authorization', `Bearer ${mockToken}`)
        .set('x-admin-api-key', process.env.ADMIN_API_KEY || 'test-admin-key')
        .send({ is_active: false });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.is_active).toBe(false);
    });

    it('should return 404 for non-existent user', async () => {
      UserModel.findById.mockResolvedValue(null);

      const response = await request(app)
        .patch(`/users/${mockUser.id}/status`)
        .set('Authorization', `Bearer ${mockToken}`)
        .set('x-admin-api-key', process.env.ADMIN_API_KEY || 'test-admin-key')
        .send({ is_active: false });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /health', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.service).toBe('user-service');
      expect(response.body.data.status).toBe('ok');
    });
  });
});