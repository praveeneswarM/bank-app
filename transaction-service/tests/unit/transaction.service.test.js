import { jest } from '@jest/globals';
import transactionService from '../../src/services/transaction.service.js';
import db from '../../src/models/transaction.model.js';
import accountClient from '../../src/services/account.client.js';
import { generateUTR } from '../../src/utils/reference-generator.js';

jest.mock('../../src/models/transaction.model.js');
jest.mock('../../src/services/account.client.js');
jest.mock('../../src/utils/reference-generator.js');

describe('Transaction Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createInternalTransfer', () => {
    const transferData = {
      fromAccountId: '123e4567-e89b-12d3-a456-426614174000',
      toAccountId: '123e4567-e89b-12d3-a456-426614174001',
      amount: 100.50,
      currency: 'USD',
      description: 'Test transfer',
      metadata: { purpose: 'testing' },
      idempotencyKey: 'test-key-123'
    };

    const mockTransaction = {
      id: 'txn-123',
      reference_no: 'TXN20231201123456',
      ...transferData,
      status: 'pending',
      created_at: new Date().toISOString()
    };

    const mockCompletedTransaction = {
      ...mockTransaction,
      status: 'completed'
    };

    test('should successfully create internal transfer', async () => {
      // Mock idempotency check
      db.getTransactionByIdempotencyKey.mockResolvedValue(null);

      // Mock account validation
      accountClient.validateAccounts.mockResolvedValue({
        valid: true,
        fromAccount: { id: transferData.fromAccountId, balance: 500 },
        toAccount: { id: transferData.toAccountId, balance: 200 }
      });

      // Mock UTR generation
      generateUTR.mockReturnValue('TXN20231201123456');

      // Mock transaction creation
      db.createTransaction.mockResolvedValue(mockTransaction);

      // Mock debit operation
      accountClient.debitAccount.mockResolvedValue({ success: true });

      // Mock credit operation
      accountClient.creditAccount.mockResolvedValue({ success: true });

      // Mock status update
      db.updateTransactionStatus.mockResolvedValue(mockCompletedTransaction);

      const result = await transactionService.createInternalTransfer(transferData);

      expect(result).toEqual(mockCompletedTransaction);
      expect(db.getTransactionByIdempotencyKey).toHaveBeenCalledWith(transferData.idempotencyKey);
      expect(accountClient.validateAccounts).toHaveBeenCalledWith(
        transferData.fromAccountId,
        transferData.toAccountId
      );
      expect(db.createTransaction).toHaveBeenCalled();
      expect(accountClient.debitAccount).toHaveBeenCalled();
      expect(accountClient.creditAccount).toHaveBeenCalled();
      expect(db.updateTransactionStatus).toHaveBeenCalledWith(
        mockTransaction.id,
        'completed',
        expect.any(Object)
      );
    });

    test('should prevent duplicate transaction with same idempotency key', async () => {
      db.getTransactionByIdempotencyKey.mockResolvedValue(mockTransaction);

      const result = await transactionService.createInternalTransfer(transferData);

      expect(result).toEqual(mockTransaction);
      expect(db.createTransaction).not.toHaveBeenCalled();
      expect(accountClient.validateAccounts).not.toHaveBeenCalled();
    });

    test('should throw error if account validation fails', async () => {
      db.getTransactionByIdempotencyKey.mockResolvedValue(null);
      accountClient.validateAccounts.mockResolvedValue({
        valid: false,
        error: 'Account not found'
      });

      await expect(transactionService.createInternalTransfer(transferData))
        .rejects
        .toThrow('Account validation failed');
      
      expect(db.createTransaction).not.toHaveBeenCalled();
    });

    test('should throw error if insufficient balance', async () => {
      db.getTransactionByIdempotencyKey.mockResolvedValue(null);
      accountClient.validateAccounts.mockResolvedValue({
        valid: true,
        fromAccount: { id: transferData.fromAccountId, balance: 50 },
        toAccount: { id: transferData.toAccountId, balance: 200 }
      });

      await expect(transactionService.createInternalTransfer(transferData))
        .rejects
        .toThrow('Insufficient balance');
      
      expect(db.createTransaction).not.toHaveBeenCalled();
    });

    test('should handle credit failure and initiate reversal', async () => {
      db.getTransactionByIdempotencyKey.mockResolvedValue(null);
      accountClient.validateAccounts.mockResolvedValue({
        valid: true,
        fromAccount: { id: transferData.fromAccountId, balance: 500 },
        toAccount: { id: transferData.toAccountId, balance: 200 }
      });
      generateUTR.mockReturnValue('TXN20231201123456');
      db.createTransaction.mockResolvedValue(mockTransaction);
      accountClient.debitAccount.mockResolvedValue({ success: true });
      
      // Credit fails
      accountClient.creditAccount.mockRejectedValue(new Error('Credit service unavailable'));

      // Mock reversal
      accountClient.reverseDebit.mockResolvedValue({ success: true });
      db.createTransaction.mockResolvedValueOnce(mockTransaction) // First call for original
        .mockResolvedValueOnce({ // Second call for reversal
          ...mockTransaction,
          id: 'reversal-123',
          type: 'reversal'
        });
      db.updateTransactionStatus.mockResolvedValue({ ...mockTransaction, status: 'failed' });

      await expect(transactionService.createInternalTransfer(transferData))
        .rejects
        .toThrow('Transfer failed: credit operation failed, funds reversed');

      expect(accountClient.reverseDebit).toHaveBeenCalledWith(
        mockTransaction.reference_no,
        'Credit failed'
      );
      expect(db.updateTransactionStatus).toHaveBeenCalledWith(
        mockTransaction.id,
        'failed',
        expect.any(Object)
      );
    });

    test('should handle debit failure', async () => {
      db.getTransactionByIdempotencyKey.mockResolvedValue(null);
      accountClient.validateAccounts.mockResolvedValue({
        valid: true,
        fromAccount: { id: transferData.fromAccountId, balance: 500 },
        toAccount: { id: transferData.toAccountId, balance: 200 }
      });
      generateUTR.mockReturnValue('TXN20231201123456');
      db.createTransaction.mockResolvedValue(mockTransaction);
      
      // Debit fails
      accountClient.debitAccount.mockRejectedValue(new Error('Debit service unavailable'));

      await expect(transactionService.createInternalTransfer(transferData))
        .rejects
        .toThrow('Debit service unavailable');

      expect(db.updateTransactionStatus).toHaveBeenCalledWith(
        mockTransaction.id,
        'failed',
        expect.any(Object)
      );
      expect(accountClient.creditAccount).not.toHaveBeenCalled();
    });
  });

  describe('getTransactions', () => {
    const mockFilters = {
      accountId: '123e4567-e89b-12d3-a456-426614174000',
      page: 1,
      limit: 10
    };

    const mockResult = {
      data: [
        { id: 'txn-1', amount: 100 },
        { id: 'txn-2', amount: 200 }
      ],
      pagination: {
        page: 1,
        limit: 10,
        total: 2,
        pages: 1
      }
    };

    test('should return paginated transactions', async () => {
      db.getTransactions.mockResolvedValue(mockResult);

      const result = await transactionService.getTransactions(mockFilters);

      expect(result).toEqual(mockResult);
      expect(db.getTransactions).toHaveBeenCalledWith(mockFilters);
    });
  });

  describe('getTransaction', () => {
    const transactionId = '123e4567-e89b-12d3-a456-426614174000';
    const mockTransaction = { id: transactionId, amount: 100 };

    test('should return transaction when found', async () => {
      db.getTransactionById.mockResolvedValue(mockTransaction);

      const result = await transactionService.getTransaction(transactionId);

      expect(result).toEqual(mockTransaction);
      expect(db.getTransactionById).toHaveBeenCalledWith(transactionId);
    });

    test('should throw error when transaction not found', async () => {
      db.getTransactionById.mockResolvedValue(null);

      await expect(transactionService.getTransaction(transactionId))
        .rejects
        .toThrow('Transaction not found');
    });
  });

  describe('getAccountStatement', () => {
    const accountId = '123e4567-e89b-12d3-a456-426614174000';
    const month = '2023-12';
    
    const mockTransactions = [
      {
        id: 'txn-1',
        from_account_id: accountId,
        to_account_id: 'other-account',
        amount: 100,
        status: 'completed',
        type: 'transfer'
      },
      {
        id: 'txn-2',
        from_account_id: 'other-account',
        to_account_id: accountId,
        amount: 50,
        status: 'completed',
        type: 'transfer'
      }
    ];

    test('should generate account statement with summary', async () => {
      db.getAccountStatement.mockResolvedValue(mockTransactions);

      const result = await transactionService.getAccountStatement(accountId, month);

      expect(result.summary).toEqual({
        accountId,
        month,
        generatedAt: expect.any(String),
        transactionCount: 2,
        totalCredits: 50,
        totalDebits: 100
      });
      expect(result.transactions).toEqual(mockTransactions);
      expect(db.getAccountStatement).toHaveBeenCalledWith(accountId, month);
    });

    test('should handle empty statement', async () => {
      db.getAccountStatement.mockResolvedValue([]);

      const result = await transactionService.getAccountStatement(accountId, month);

      expect(result.summary).toEqual({
        accountId,
        month,
        generatedAt: expect.any(String),
        transactionCount: 0,
        totalCredits: 0,
        totalDebits: 0
      });
      expect(result.transactions).toEqual([]);
    });
  });
});