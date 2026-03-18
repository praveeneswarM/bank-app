import paymentService from '../services/payment.service.js';
import logger from '../config/logger.js';

class PaymentController {
  async transfer(req, res, next) {
    try {
      const userId = req.user?.id || 'system'; // In real app, get from auth middleware
      const payment = await paymentService.initiateTransfer(req.body, userId);

      res.status(202).json({
        success: true,
        data: {
          paymentId: payment.id,
          status: payment.status,
          message: 'Transfer initiated successfully'
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async billPay(req, res, next) {
    try {
      const userId = req.user?.id || 'system';
      const payment = await paymentService.initiateBillPayment(req.body, userId);

      res.status(202).json({
        success: true,
        data: {
          paymentId: payment.id,
          status: payment.status,
          message: 'Bill payment initiated successfully'
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async getPayment(req, res, next) {
    try {
      const userId = req.user?.id || 'system';
      const payment = await paymentService.getPaymentById(req.params.id, userId);

      res.json({
        success: true,
        data: payment
      });
    } catch (error) {
      next(error);
    }
  }

  async getHistory(req, res, next) {
    try {
      const userId = req.user?.id || 'system';
      const { page, limit, ...filters } = req.query;
      
      const payments = await paymentService.getPaymentHistory(
        userId,
        filters,
        { limit, offset: (page - 1) * limit }
      );

      res.json({
        success: true,
        data: {
          payments,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total: payments.length // In real app, get total count
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async cancelPayment(req, res, next) {
    try {
      const userId = req.user?.id || 'system';
      const payment = await paymentService.cancelPayment(req.params.id, userId);

      res.json({
        success: true,
        data: {
          paymentId: payment.id,
          status: payment.status,
          message: 'Payment cancelled successfully'
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new PaymentController();