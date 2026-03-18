import emiService from '../../src/services/emi.service.js';
import { Schedule, Loan } from '../../src/models/index.js';
import transactionClient from '../../src/services/transaction.client.js';
import { BusinessError, NotFoundError } from '../../src/utils/errors.js';

// Mock dependencies
jest.mock('../../src/models/index.js');
jest.mock('../../src/services/transaction.client.js');

describe('EMI Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('processDueEmis', () => {
    it('should process due EMIs successfully', async () => {
      const mockEmis = [
        {
          id: 'emi-1',
          loan_id: 'loan-1',
          account_id: 'acc-1',
          emi_amount: 1000,
          installment_no: 1
        },
        {
          id: 'emi-2',
          loan_id: 'loan-1',
          account_id: 'acc-1',
          emi_amount: 1000,
          installment_no: 2
        }
      ];

      Schedule.findDueEmis.mockResolvedValue(mockEmis);
      transactionClient.createTransaction.mockResolvedValue({ id: 'tx-1' });
      Schedule.markAsPaid.mockResolvedValue({});
      Schedule.getLoanSummary.mockResolvedValue({ outstanding_principal: 5000 });

      const result = await emiService.processDueEmis();

      expect(result.processed).toBe(2);
      expect(result.succeeded).toBe(2);
      expect(transactionClient.createTransaction).toHaveBeenCalledTimes(2);
    });

    it('should handle failed EMIs and mark as overdue', async () => {
      const mockEmis = [
        {
          id: 'emi-1',
          loan_id: 'loan-1',
          account_id: 'acc-1',
          emi_amount: 1000,
          installment_no: 1
        }
      ];

      Schedule.findDueEmis.mockResolvedValue(mockEmis);
      transactionClient.createTransaction.mockRejectedValue(new Error('Insufficient funds'));
      Schedule.markAsOverdue.mockResolvedValue({});

      const result = await emiService.processDueEmis();

      expect(result.processed).toBe(1);
      expect(result.failed).toBe(1);
      expect(Schedule.markAsOverdue).toHaveBeenCalledWith('emi-1');
    });
  });

  describe('prepayLoan', () => {
    it('should process full prepayment successfully', async () => {
      const mockLoan = {
        id: 'loan-1',
        user_id: 'user-1',
        account_id: 'acc-1',
        principal: 100000,
        interest_rate: '10',
        status: 'active'
      };

      const mockSchedule = [
        { id: 'emi-1', status: 'pending' },
        { id: 'emi-2', status: 'pending' }
      ];

      const mockSummary = {
        outstanding_principal: 80000
      };

      Loan.findById.mockResolvedValue(mockLoan);
      Schedule.findByLoanId.mockResolvedValue(mockSchedule);
      Schedule.getLoanSummary.mockResolvedValue(mockSummary);
      transactionClient.createTransaction.mockResolvedValue({ id: 'tx-1' });
      Schedule.markAsPaid.mockResolvedValue({});
      Loan.updateStatus.mockResolvedValue({ ...mockLoan, status: 'closed' });

      const result = await emiService.prepayLoan('loan-1', 80000, 'user-1');

      expect(result.isClosed).toBe(true);
      expect(Loan.updateStatus).toHaveBeenCalledWith('loan-1', 'closed', expect.any(Object));
    });

    it('should throw error for unauthorized user', async () => {
      const mockLoan = {
        id: 'loan-1',
        user_id: 'user-2',
        account_id: 'acc-1',
        status: 'active'
      };

      Loan.findById.mockResolvedValue(mockLoan);

      await expect(emiService.prepayLoan('loan-1', 5000, 'user-1'))
        .rejects
        .toThrow(BusinessError);
    });

    it('should throw error for inactive loan', async () => {
      const mockLoan = {
        id: 'loan-1',
        user_id: 'user-1',
        status: 'pending'
      };

      Loan.findById.mockResolvedValue(mockLoan);

      await expect(emiService.prepayLoan('loan-1', 5000, 'user-1'))
        .rejects
        .toThrow('Loan is not active');
    });
  });
});