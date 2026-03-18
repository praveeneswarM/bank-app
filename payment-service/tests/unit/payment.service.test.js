import { jest } from '@jest/globals';
import paymentService from '../../src/services/payment.service.js';
import Payment from '../../src/models/Payment.js';
import transactionService from '../../src/services/transaction.service.js';
import bankGateway from '../../src/services/bank-gateway.service.js';
import { publishEvent } from '../../src/events/publisher.js';

// Mock dependencies
jest.mock('../../src/models/Payment.js');
jest.mock('../../src/services/transaction.service.js');
jest.mock('../../src/services/bank-gateway.service.js');
jest.mock('../../src/events/publisher.js');

describe('Payment Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('initiateTransfer', () => {
    const mockPaymentData = {
      idempotencyKey: '123e4567-e89b-12d3-a456-426614174000',
      fromAccountId: 'acc-123',
      toAccountNo: '123456789',
      ifsc: 'SBIN0123456',
      amount: 1000.50,
      remarks: 'Test transfer'
    };

    const userId = 'user-123';

    it('should create a transfer payment successfully', async () => {
      const mockCreatedPayment = {
        id: 'pay-123',
        ...mockPaymentData,
        userId,
        status: 'PENDING'
      };

      Payment.create.mockResolvedValue(mockCreatedPayment);

      const result = await paymentService.initiateTransfer(mockPaymentData, userId);

      expect(Payment.create).toHaveBeenCalledWith({
        ...mockPaymentData,
        userId,
        type: 'TRANSFER',
        metadata: expect.any(Object)
      });
      expect(result).toEqual(mockCreatedPayment);
    });

    it('should handle duplicate idempotency key', async () => {
      const mockExistingPayment = {
        id: 'pay-123',
        ...mockPaymentData,
        userId
      };

      Payment.create.mockResolvedValue(mockExistingPayment);

      const result = await paymentService.initiateTransfer(mockPaymentData, userId);

      expect(result).toEqual(mockExistingPayment);
    });
  });

  describe('processTransferPayment', () => {
    const mockPayment = {
      id: 'pay-123',
      from_account_id: 'acc-123',
      amount: 1000.50,
      to_account_no: '123456789',
      ifsc: 'SBIN0123456',
      remarks: 'Test',
      idempotency_key: '123e4567-e89b-12d3-a456-426614174000',
      user_id: 'user-123'
    };

    it('should process transfer payment successfully', async () => {
      Payment.findById.mockResolvedValue(mockPayment);
      Payment.updateStatus.mockResolvedValue({ ...mockPayment, status: 'COMPLETED' });
      
      transactionService.debitAccount.mockResolvedValue({
        transactionId: 'txn-123'
      });

      bankGateway.processTransfer.mockResolvedValue({
        success: true,
        transactionId: 'bank-123',
        reference: 'ref-123'
      });

      publishEvent.mockResolvedValue(true);

      const result = await paymentService.processTransferPayment('pay-123');

      expect(Payment.updateStatus).toHaveBeenCalledWith('pay-123', 'PROCESSING');
      expect(transactionService.debitAccount).toHaveBeenCalled();
      expect(bankGateway.processTransfer).toHaveBeenCalled();
      expect(Payment.updateStatus).toHaveBeenCalledWith('pay-123', 'COMPLETED');
      expect(publishEvent).toHaveBeenCalledWith('payment.completed', expect.any(Object));
    });

    it('should handle payment not found', async () => {
      Payment.findById.mockResolvedValue(null);

      await expect(paymentService.processTransferPayment('pay-123'))
        .rejects.toThrow('Payment not found');
    });

    it('should handle transaction service failure', async () => {
      Payment.findById.mockResolvedValue(mockPayment);
      transactionService.debitAccount.mockRejectedValue(new Error('Insufficient funds'));

      Payment.updateStatus.mockResolvedValue({ ...mockPayment, status: 'FAILED' });

      await expect(paymentService.processTransferPayment('pay-123'))
        .rejects.toThrow('Insufficient funds');

      expect(Payment.updateStatus).toHaveBeenCalledWith('pay-123', 'FAILED', 'Insufficient funds');
      expect(publishEvent).toHaveBeenCalledWith('payment.failed', expect.any(Object));
    });

    it('should handle bank gateway failure', async () => {
      Payment.findById.mockResolvedValue(mockPayment);
      transactionService.debitAccount.mockResolvedValue({ transactionId: 'txn-123' });
      bankGateway.processTransfer.mockRejectedValue(new Error('Bank gateway timeout'));

      Payment.updateStatus.mockResolvedValue({ ...mockPayment, status: 'FAILED' });

      await expect(paymentService.processTransferPayment('pay-123'))
        .rejects.toThrow('Bank gateway timeout');

      expect(publishEvent).toHaveBeenCalledWith('payment.failed', expect.any(Object));
    });
  });

  describe('getPaymentById', () => {
    it('should return payment if user owns it', async () => {
      const mockPayment = {
        id: 'pay-123',
        user_id: 'user-123'
      };

      Payment.findById.mockResolvedValue(mockPayment);

      const result = await paymentService.getPaymentById('pay-123', 'user-123');

      expect(result).toEqual(mockPayment);
    });

    it('should throw 404 if payment not found', async () => {
      Payment.findById.mockResolvedValue(null);

      await expect(paymentService.getPaymentById('pay-123', 'user-123'))
        .rejects.toThrow('Payment not found');
    });

    it('should throw 403 if user does not own payment', async () => {
      const mockPayment = {
        id: 'pay-123',
        user_id: 'other-user'
      };

      Payment.findById.mockResolvedValue(mockPayment);

      await expect(paymentService.getPaymentById('pay-123', 'user-123'))
        .rejects.toThrow('Access denied');
    });
  });

  describe('cancelPayment', () => {
    it('should cancel pending payment successfully', async () => {
      const mockCancelledPayment = {
        id: 'pay-123',
        status: 'CANCELLED'
      };

      Payment.cancel.mockResolvedValue(mockCancelledPayment);

      const result = await paymentService.cancelPayment('pay-123', 'user-123');

      expect(result).toEqual(mockCancelledPayment);
    });

    it('should throw if payment cannot be cancelled', async () => {
      Payment.cancel.mockResolvedValue(null);

      await expect(paymentService.cancelPayment('pay-123', 'user-123'))
        .rejects.toThrow('Payment not found or cannot be cancelled');
    });
  });
});