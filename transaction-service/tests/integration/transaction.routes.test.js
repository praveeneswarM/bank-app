import request from 'supertest';
import { jest } from '@jest/globals';
import app from '../../src/app.js';
import db from '../../src/models/transaction.model.js';
import accountClient from '../../src/services/account.client.js';

jest.mock('../../src/models/transaction.model.js');
jest.mock('../../src/services/account.client.js');

describe('Transaction Routes', () => {
  const validToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /health', () => {
    test('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'ok');
      expect(response.body).toHaveProperty('service', 'transaction-service');
      expect(response.body).toHaveProperty('uptime');
    });
  });

  describe('POST /api/transactions/internal-transfer', () => {
    const transferData = {
      fromAccountId: '123e4567-e89b-12d3-a456-426614174000',
      toAccountId: '123e4567-e89b-12d3-a456-426614174001',
      amount: 100.50,
      currency: 'USD',
      description: 'Test transfer',
      metadata: { purpose: 'testing' }
    };

    const mockTransaction = {
      id: 'txn-123',
      reference_no: 'TXN20231201123456',
      ...transferData,
      status: 'completed',
      created_at: new Date().toISOString()
    };

    test('should create internal transfer successfully', async () => {
      db.getTransactionByIdempotencyKey.mockResolvedValue(null);
      accountClient.validateAccounts.mockResolvedValue({
        valid: true,
        fromAccount: { balance: 500 },
        toAccount: { balance: 200 }
      });
      db.createTransaction.mockResolvedValue({ ...mockTransaction, status: 'pending' });
      accountClient.debitAccount.mockResolvedValue({ success: true });
      accountClient.creditAccount.mockResolvedValue({ success: true });
      db.updateTransactionStatus.mockResolvedValue(mockTransaction);

      const response = await request(app)
        .post('/api/transactions/internal-transfer')
        .set('Authorization', `Bearer ${validToken}`)
        .set('idempotency-key', 'test-key-123')
        .send(transferData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.status).toBe('completed');
    });

    test('should return 400 for invalid transfer data', async () => {
      const invalidData = {
        ...transferData,
        amount: -100 // Invalid negative amount
      };

      const response = await request(app)
        .post('/api/transactions/internal-transfer')
        .set('Authorization', `Bearer ${validToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    test('should return 401 without auth token', async () => {
      const response = await request(app)
        .post('/api/transactions/internal-transfer')
        .send(transferData)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('GET /api/transactions', () => {
    const mockTransactions = {
      data: [
        { id: 'txn-1', amount: 100 },
        { id: 'txn-2', amount: 200 }
      ],
      pagination: {
        page: 1,
        limit: 20,
        total: 2,
        pages: 1
      }
    };

    test('should return paginated transactions', async () => {
      db.getTransactions.mockResolvedValue(mockTransactions);

      const response = await request(app)
        .get('/api/transactions?accountId=123&page=1&limit=10')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockTransactions);
    });

    test('should return 400 for invalid query parameters', async () => {
      const response = await request(app)
        .get('/api/transactions?page=invalid')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/transactions/statement', () => {
    const mockStatement = {
      summary: {
        accountId: '123',
        month: '2023-12',
        transactionCount: 2,
        totalCredits: 500,
        totalDebits: 300
      },
      transactions: []
    };

    test('should return statement in JSON format', async () => {
      db.getAccountStatement.mockResolvedValue([]);

      const response = await request(app)
        .get('/api/transactions/statement?accountId=123&month=2023-12')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('summary');
      expect(response.body.data).toHaveProperty('transactions');
    });

    test('should return 400 for missing parameters', async () => {
      const response = await request(app)
        .get('/api/transactions/statement')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_PARAMETERS');
    });
  });

  describe('GET /api/transactions/:id', () => {
    const transactionId = '123e4567-e89b-12d3-a456-426614174000';
    const mockTransaction = { id: transactionId, amount: 100 };

    test('should return transaction by id', async () => {
      db.getTransactionById.mockResolvedValue(mockTransaction);

      const response = await request(app)
        .get(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${validToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockTransaction);
    });

    test('should return 404 for non-existent transaction', async () => {
      db.getTransactionById.mockResolvedValue(null);

      const response = await request(app)
        .get(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${validToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });
  });
});