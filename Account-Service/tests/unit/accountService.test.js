import { jest } from '@jest/globals';
import accountService from '../../src/services/accountService.js';
import AccountModel from '../../src/models/accountModel.js';
import { ERROR_CODES } from '../../src/config/constants.js';

// Mock the AccountModel
jest.mock('../../src/models/accountModel.js');

describe('AccountService', () => {
  const mockRequestId = 'test-request-id';
  
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createAccount', () => {
    const mockAccountData = {
      userId: '123e4567-e89b-12d3-a456-426614174000',
      type: 'savings',
      currency: 'USD',
      interestRate: 2.5,
      initialDeposit: 1000
    };

    const mockCreatedAccount = {
      id: '123e4567-e89b-12d3-a456-426614174001',
      ...mockAccountData,
      account_no: '1234567890123456',
      ifsc_code: 'NBNK0000001',
      balance: 1000,
      status: 'active',
      version: 0,
      created_at: new Date(),
      updated_at: new Date()
    };

    it('should create an account successfully', async () => {
      AccountModel.create.mockResolvedValue(mockCreatedAccount);

      const result = await accountService.createAccount(mockAccountData, mockRequestId);

      expect(result.success).toBe(true);
      expect(result.data.account).toBeDefined();
      expect(result.data.account.id).toBe(mockCreatedAccount.id);
      expect(AccountModel.create).toHaveBeenCalledWith(mockAccountData);
    });

    it('should handle duplicate account number error', async () => {
      const dbError = new Error('Duplicate key');
      dbError.code = '23505';
      AccountModel.create.mockRejectedValue(dbError);

      const result = await accountService.createAccount(mockAccountData, mockRequestId);

      expect(result.success).toBe(false);
      expect(result.error.code).toBe(ERROR_CODES.CONFLICT);
    });
  });

  describe('getAccount', () => {
    const mockAccountId = '123e4567-e89b-12d3-a456-426614174001';
    const mockAccount = {
      id: mockAccountId,
      user_id: '123e4567-e89b-12d3-a456-426614174000',
      account_no: '1234567890123456',
      type: 'savings',
      balance: 5000,
      status: 'active',
      version: 1
    };

    it('should return account when found', async () => {
      AccountModel.findById.mockResolvedValue(mockAccount);

      const result = await accountService.getAccount(mockAccountId, mockRequestId);

      expect(result.success).toBe(true);
      expect(result.data.account).toBeDefined();
      expect(result.data.account.id).toBe(mockAccountId);
    });

    it('should return not found when account does not exist', async () => {
      AccountModel.findById.mockResolvedValue(null);

      const result = await accountService.getAccount(mockAccountId, mockRequestId);

      expect(result.success).toBe(false);
      expect(result.error.code).toBe(ERROR_CODES.NOT_FOUND);
    });
  });

  describe('debitAccount', () => {
    const mockAccountId = '123e4567-e89b-12d3-a456-426614174001';
    const mockDebitData = {
      amount: 100,
      version: 1,
      transactionId: '123e4567-e89b-12d3-a456-426614174002',
      description: 'Test debit'
    };

    const mockAccount = {
      id: mockAccountId,
      user_id: '123e4567-e89b-12d3-a456-426614174000',
      balance: 5000,
      status: 'active',
      version: 1
    };

    it('should successfully debit an account', async () => {
      AccountModel.findById.mockResolvedValue(mockAccount);
      AccountModel.checkBalance.mockResolvedValue(true);
      
      const updatedAccount = { ...mockAccount, balance: 4900, version: 2 };
      AccountModel.debit.mockResolvedValue(updatedAccount);

      const result = await accountService.debitAccount(mockAccountId, mockDebitData, mockRequestId);

      expect(result.success).toBe(true);
      expect(result.data.account.balance).toBe(4900);
      expect(result.data.transaction).toBeDefined();
      expect(AccountModel.debit).toHaveBeenCalledWith(mockAccountId, mockDebitData.amount, mockDebitData.version);
    });

    it('should return insufficient balance error', async () => {
      AccountModel.findById.mockResolvedValue(mockAccount);
      AccountModel.checkBalance.mockResolvedValue(false);

      const result = await accountService.debitAccount(mockAccountId, mockDebitData, mockRequestId);

      expect(result.success).toBe(false);
      expect(result.error.code).toBe(ERROR_CODES.INSUFFICIENT_BALANCE);
      expect(AccountModel.debit).not.toHaveBeenCalled();
    });

    it('should handle optimistic lock failure', async () => {
      AccountModel.findById.mockResolvedValue(mockAccount);
      AccountModel.checkBalance.mockResolvedValue(true);
      AccountModel.debit.mockResolvedValue(null);

      const result = await accountService.debitAccount(mockAccountId, mockDebitData, mockRequestId);

      expect(result.success).toBe(false);
      expect(result.error.code).toBe(ERROR_CODES.OPTIMISTIC_LOCK_ERROR);
    });

    it('should return error for frozen account', async () => {
      const frozenAccount = { ...mockAccount, status: 'frozen' };
      AccountModel.findById.mockResolvedValue(frozenAccount);

      const result = await accountService.debitAccount(mockAccountId, mockDebitData, mockRequestId);

      expect(result.success).toBe(false);
      expect(result.error.code).toBe(ERROR_CODES.ACCOUNT_FROZEN);
      expect(AccountModel.debit).not.toHaveBeenCalled();
    });
  });

  describe('creditAccount', () => {
    const mockAccountId = '123e4567-e89b-12d3-a456-426614174001';
    const mockCreditData = {
      amount: 100,
      version: 1,
      transactionId: '123e4567-e89b-12d3-a456-426614174002',
      description: 'Test credit'
    };

    const mockAccount = {
      id: mockAccountId,
      user_id: '123e4567-e89b-12d3-a456-426614174000',
      balance: 5000,
      status: 'active',
      version: 1
    };

    it('should successfully credit an account', async () => {
      AccountModel.findById.mockResolvedValue(mockAccount);
      
      const updatedAccount = { ...mockAccount, balance: 5100, version: 2 };
      AccountModel.credit.mockResolvedValue(updatedAccount);

      const result = await accountService.creditAccount(mockAccountId, mockCreditData, mockRequestId);

      expect(result.success).toBe(true);
      expect(result.data.account.balance).toBe(5100);
      expect(AccountModel.credit).toHaveBeenCalledWith(mockAccountId, mockCreditData.amount, mockCreditData.version);
    });

    it('should handle optimistic lock failure', async () => {
      AccountModel.findById.mockResolvedValue(mockAccount);
      AccountModel.credit.mockResolvedValue(null);

      const result = await accountService.creditAccount(mockAccountId, mockCreditData, mockRequestId);

      expect(result.success).toBe(false);
      expect(result.error.code).toBe(ERROR_CODES.OPTIMISTIC_LOCK_ERROR);
    });
  });

  describe('getUserSummary', () => {
    const mockUserId = '123e4567-e89b-12d3-a456-426614174000';
    const mockSummary = {
      total_accounts: '3',
      total_balance: '15000',
      savings_balance: '10000',
      current_balance: '5000',
      fd_balance: '0',
      accounts: [
        { id: 'acc1', type: 'savings', balance: 10000 },
        { id: 'acc2', type: 'current', balance: 5000 }
      ]
    };

    it('should return user summary successfully', async () => {
      AccountModel.getUserSummary.mockResolvedValue(mockSummary);

      const result = await accountService.getUserSummary(mockUserId, mockRequestId);

      expect(result.success).toBe(true);
      expect(result.data.totalAccounts).toBe(3);
      expect(result.data.totalBalance).toBe(15000);
      expect(result.data.breakdown).toBeDefined();
    });

    it('should return empty summary when no accounts exist', async () => {
      AccountModel.getUserSummary.mockResolvedValue(null);

      const result = await accountService.getUserSummary(mockUserId, mockRequestId);

      expect(result.success).toBe(true);
      expect(result.data.totalAccounts).toBe(0);
      expect(result.data.totalBalance).toBe(0);
    });
  });

  describe('updateAccountStatus', () => {
    const mockAccountId = '123e4567-e89b-12d3-a456-426614174001';
    const mockStatusData = {
      status: 'frozen',
      reason: 'Account frozen due to suspicious activity'
    };

    const mockAccount = {
      id: mockAccountId,
      user_id: '123e4567-e89b-12d3-a456-426614174000',
      status: 'active',
      version: 1
    };

    it('should update account status successfully', async () => {
      AccountModel.findById.mockResolvedValue(mockAccount);
      
      const updatedAccount = { ...mockAccount, status: 'frozen', version: 2 };
      AccountModel.updateStatus.mockResolvedValue(updatedAccount);

      const result = await accountService.updateAccountStatus(mockAccountId, mockStatusData, mockRequestId);

      expect(result.success).toBe(true);
      expect(result.data.account.status).toBe('frozen');
      expect(AccountModel.updateStatus).toHaveBeenCalledWith(mockAccountId, mockStatusData.status);
    });

    it('should return not found when account does not exist', async () => {
      AccountModel.findById.mockResolvedValue(null);

      const result = await accountService.updateAccountStatus(mockAccountId, mockStatusData, mockRequestId);

      expect(result.success).toBe(false);
      expect(result.error.code).toBe(ERROR_CODES.NOT_FOUND);
      expect(AccountModel.updateStatus).not.toHaveBeenCalled();
    });

    it('should return success without update when status is the same', async () => {
      const sameStatusData = { ...mockStatusData, status: 'active' };
      AccountModel.findById.mockResolvedValue(mockAccount);

      const result = await accountService.updateAccountStatus(mockAccountId, sameStatusData, mockRequestId);

      expect(result.success).toBe(true);
      expect(AccountModel.updateStatus).not.toHaveBeenCalled();
    });
  });
});