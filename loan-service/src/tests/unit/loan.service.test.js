import loanService from '../../src/services/loan.service.js';
import { Loan, Schedule } from '../../src/models/index.js';
import transactionClient from '../../src/services/transaction.client.js';
import { BusinessError, NotFoundError } from '../../src/utils/errors.js';

jest.mock('../../src/models/index.js');
jest.mock('../../src/services/transaction.client.js');

describe('Loan Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('applyLoan', () => {
    it('should create loan application successfully', async () => {
      const loanData = {
        accountId: 'acc-1',
        type: 'personal',
        amount: 100000,
        tenure_months: 12,
        purpose: 'Home renovation',
        interest_rate: 10
      };

      const userId = 'user-1';
      const mockLoan = { id: 'loan-1', ...loanData, status: 'pending' };

      transactionClient.getAccountBalance.mockResolvedValue(50000);
      Loan.create.mockResolvedValue(mockLoan);

      const result = await loanService.applyLoan(loanData, userId);

      expect(result).toEqual(mockLoan);
      expect(Loan.create).toHaveBeenCalledWith({
        user_id: userId,
        account_id: 'acc-1',
        type: 'personal',
        principal: 100000,
        interest_rate: 10,
        tenure_months: 12,
        emi_amount: expect.any(Number),
        status: 'pending'
      });
    });

    it('should throw error for invalid account', async () => {
      const loanData = {
        accountId: 'invalid-acc',
        type: 'personal',
        amount: 100000,
        tenure_months: 12,
        purpose: 'Test',
        interest_rate: 10
      };

      transactionClient.getAccountBalance.mockRejectedValue(new Error('Account not found'));

      await expect(loanService.applyLoan(loanData, 'user-1'))
        .rejects
        .toThrow(BusinessError);
    });
  });

  describe('approveLoan', () => {
    it('should approve and disburse loan successfully', async () => {
      const mockLoan = {
        id: 'loan-1',
        account_id: 'acc-1',
        principal: 100000,
        interest_rate: 10,
        tenure_months: 12,
        status: 'pending'
      };

      Loan.findById.mockResolvedValue(mockLoan);
      transactionClient.createTransaction.mockResolvedValue({ id: 'tx-1' });
      Schedule.createMany.mockResolvedValue([{ id: 'schedule-1' }]);
      Loan.updateStatus.mockResolvedValue({ ...mockLoan, status: 'active' });

      const result = await loanService.approveLoan('loan-1', 'admin-1', 'approved');

      expect(result.approved).toBe(true);
      expect(transactionClient.createTransaction).toHaveBeenCalled();
      expect(Schedule.createMany).toHaveBeenCalled();
    });

    it('should reject loan when decision is rejected', async () => {
      const mockLoan = {
        id: 'loan-1',
        status: 'pending'
      };

      Loan.findById.mockResolvedValue(mockLoan);
      Loan.updateStatus.mockResolvedValue({ ...mockLoan, status: 'rejected' });

      const result = await loanService.approveLoan('loan-1', 'admin-1', 'rejected', 'Not eligible');

      expect(result.approved).toBe(false);
      expect(result.status).toBe('rejected');
      expect(transactionClient.createTransaction).not.toHaveBeenCalled();
    });

    it('should throw error for non-pending loan', async () => {
      const mockLoan = {
        id: 'loan-1',
        status: 'active'
      };

      Loan.findById.mockResolvedValue(mockLoan);

      await expect(loanService.approveLoan('loan-1', 'admin-1', 'approved'))
        .rejects
        .toThrow('Loan is not in pending state');
    });
  });

  describe('getLoanDetails', () => {
    it('should return loan details for owner', async () => {
      const mockLoan = {
        id: 'loan-1',
        user_id: 'user-1'
      };
      const mockSummary = {
        total_installments: 12,
        paid_installments: 3,
        outstanding_principal: 75000
      };

      Loan.findById.mockResolvedValue(mockLoan);
      Schedule.getLoanSummary.mockResolvedValue(mockSummary);

      const result = await loanService.getLoanDetails('loan-1', 'user-1', false);

      expect(result).toMatchObject({
        ...mockLoan,
        summary: mockSummary
      });
    });

    it('should throw error for unauthorized user', async () => {
      const mockLoan = {
        id: 'loan-1',
        user_id: 'user-2'
      };

      Loan.findById.mockResolvedValue(mockLoan);

      await expect(loanService.getLoanDetails('loan-1', 'user-1', false))
        .rejects
        .toThrow('Unauthorized');
    });

    it('should allow admin to view any loan', async () => {
      const mockLoan = {
        id: 'loan-1',
        user_id: 'user-2'
      };
      const mockSummary = {};

      Loan.findById.mockResolvedValue(mockLoan);
      Schedule.getLoanSummary.mockResolvedValue(mockSummary);

      const result = await loanService.getLoanDetails('loan-1', 'admin-1', true);

      expect(result).toBeDefined();
    });
  });
});