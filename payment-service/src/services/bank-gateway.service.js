import logger from '../config/logger.js';

// Mock external bank gateway
class BankGatewayService {
  async processTransfer(toAccountNo, ifsc, amount, reference) {
    logger.info('Processing bank transfer', { toAccountNo, ifsc, amount });
    
    // Simulate external API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Simulate random failures (10% chance)
    if (Math.random() < 0.1) {
      throw new Error('Bank gateway temporarily unavailable');
    }
    
    return {
      success: true,
      transactionId: `BANK${Date.now()}`,
      reference
    };
  }

  async processBillPayment(biller, billerId, amount, accountId) {
    logger.info('Processing bill payment', { biller, billerId, amount });
    
    // Simulate external API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Simulate random failures (5% chance)
    if (Math.random() < 0.05) {
      throw new Error('Biller service unavailable');
    }
    
    return {
      success: true,
      transactionId: `BILL${Date.now()}`,
      billerReference: `REF${Math.random().toString(36).substring(7)}`
    };
  }

  async processUPIPayment(vpa, amount, remarks) {
    logger.info('Processing UPI payment', { vpa, amount });
    
    // Simulate external API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Simulate random failures (3% chance)
    if (Math.random() < 0.03) {
      throw new Error('UPI gateway timeout');
    }
    
    return {
      success: true,
      transactionId: `UPI${Date.now()}`,
      reference: remarks
    };
  }

  async checkBankStatus(ifsc) {
    // Mock bank status check
    return {
      active: true,
      name: 'Sample Bank',
      supported: true
    };
  }
}

export default new BankGatewayService();