import Payment from '../models/Payment.js';
import transactionService from './transaction.service.js';
import bankGateway from './bank-gateway.service.js';
import { publishEvent } from '../events/publisher.js';
import { PAYMENT_STATUS, PAYMENT_TYPE } from '../config/constants.js';
import logger from '../config/logger.js';
import ApiError from '../utils/ApiError.js';

class PaymentService {
  async initiateTransfer(paymentData, userId) {
    const {
      idempotencyKey,
      fromAccountId,
      toAccountNo,
      ifsc,
      amount,
      remarks
    } = paymentData;

    // Create payment record
    const payment = await Payment.create({
      idempotencyKey,
      userId,
      fromAccountId,
      toAccountNo,
      ifsc,
      amount,
      remarks,
      type: PAYMENT_TYPE.TRANSFER,
      metadata: { initiatedAt: new Date().toISOString() }
    });

    // Process asynchronously
    this.processTransferPayment(payment.id).catch(error => {
      logger.error('Background payment processing failed', {
        paymentId: payment.id,
        error: error.message
      });
    });

    return payment;
  }

  async initiateBillPayment(paymentData, userId) {
    const {
      idempotencyKey,
      accountId,
      biller,
      billerId,
      amount
    } = paymentData;

    const payment = await Payment.create({
      idempotencyKey,
      userId,
      fromAccountId: accountId,
      biller,
      billerId,
      amount,
      type: PAYMENT_TYPE.BILL_PAY,
      metadata: { initiatedAt: new Date().toISOString() }
    });

    this.processBillPayment(payment.id).catch(error => {
      logger.error('Background bill payment processing failed', {
        paymentId: payment.id,
        error: error.message
      });
    });

    return payment;
  }

  async processTransferPayment(paymentId) {
    const payment = await Payment.findById(paymentId);
    
    if (!payment) {
      throw new ApiError(404, 'Payment not found');
    }

    try {
      // Update status to processing
      await Payment.updateStatus(paymentId, PAYMENT_STATUS.PROCESSING);

      // Debit from user's account
      const debitTransaction = await transactionService.debitAccount(
        payment.from_account_id,
        payment.amount,
        `Transfer to ${payment.to_account_no}`,
        `debit-${payment.idempotency_key}`
      );

      // Process external bank transfer
      const bankResponse = await bankGateway.processTransfer(
        payment.to_account_no,
        payment.ifsc,
        payment.amount,
        payment.remarks
      );

      // Update payment as completed
      const updatedPayment = await Payment.updateStatus(
        paymentId,
        PAYMENT_STATUS.COMPLETED
      );

      // Publish completed event
      await publishEvent('payment.completed', {
        paymentId: payment.id,
        userId: payment.user_id,
        amount: payment.amount,
        to: payment.to_account_no,
        reference: bankResponse.reference,
        transactionId: debitTransaction.transactionId,
        bankReference: bankResponse.transactionId,
        timestamp: new Date().toISOString()
      });

      logger.info('Transfer payment completed', { paymentId });
      return updatedPayment;
    } catch (error) {
      logger.error('Transfer payment failed', { paymentId, error: error.message });

      // Update payment as failed
      const failedPayment = await Payment.updateStatus(
        paymentId,
        PAYMENT_STATUS.FAILED,
        error.message
      );

      // Publish failed event
      await publishEvent('payment.failed', {
        paymentId: payment.id,
        userId: payment.user_id,
        reason: error.message,
        timestamp: new Date().toISOString()
      });

      throw error;
    }
  }

  async processBillPayment(paymentId) {
    const payment = await Payment.findById(paymentId);
    
    if (!payment) {
      throw new ApiError(404, 'Payment not found');
    }

    try {
      await Payment.updateStatus(paymentId, PAYMENT_STATUS.PROCESSING);

      // Debit from user's account
      const debitTransaction = await transactionService.debitAccount(
        payment.from_account_id,
        payment.amount,
        `Bill payment to ${payment.biller}`,
        `debit-${payment.idempotency_key}`
      );

      // Process bill payment
      const billResponse = await bankGateway.processBillPayment(
        payment.biller,
        payment.biller_id,
        payment.amount,
        payment.from_account_id
      );

      const updatedPayment = await Payment.updateStatus(
        paymentId,
        PAYMENT_STATUS.COMPLETED
      );

      await publishEvent('payment.completed', {
        paymentId: payment.id,
        userId: payment.user_id,
        amount: payment.amount,
        to: payment.biller,
        reference: billResponse.billerReference,
        transactionId: debitTransaction.transactionId,
        billerReference: billResponse.transactionId,
        timestamp: new Date().toISOString()
      });

      logger.info('Bill payment completed', { paymentId });
      return updatedPayment;
    } catch (error) {
      logger.error('Bill payment failed', { paymentId, error: error.message });

      const failedPayment = await Payment.updateStatus(
        paymentId,
        PAYMENT_STATUS.FAILED,
        error.message
      );

      await publishEvent('payment.failed', {
        paymentId: payment.id,
        userId: payment.user_id,
        reason: error.message,
        timestamp: new Date().toISOString()
      });

      throw error;
    }
  }

  async getPaymentById(paymentId, userId) {
    const payment = await Payment.findById(paymentId);
    
    if (!payment) {
      throw new ApiError(404, 'Payment not found');
    }

    // Ensure user owns this payment
    if (payment.user_id !== userId) {
      throw new ApiError(403, 'Access denied');
    }

    return payment;
  }

  async getPaymentHistory(userId, filters, pagination) {
    return Payment.findByUser(userId, filters, pagination);
  }

  async cancelPayment(paymentId, userId) {
    const payment = await Payment.cancel(paymentId, userId);
    
    if (!payment) {
      throw new ApiError(404, 'Payment not found or cannot be cancelled');
    }

    logger.info('Payment cancelled', { paymentId, userId });
    return payment;
  }
}

export default new PaymentService();