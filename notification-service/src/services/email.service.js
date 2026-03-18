import emailClient from '../config/email.js';
import logger from '../config/logger.js';

class EmailService {
  // Helper method to check if we're in mock mode
  isMockMode() {
    return process.env.EMAIL_MOCK === 'true' || 
           process.env.NODE_ENV === 'development' || 
           process.env.NODE_ENV === 'test';
  }

  // Mock email logger
  logMockEmail({ to, subject, text, html }) {
    logger.info('📧 MOCK EMAIL:', {
      to,
      subject,
      textPreview: text?.substring(0, 150) + (text?.length > 150 ? '...' : ''),
      htmlPreview: html ? 'HTML content available' : undefined,
      mock: true
    });

    // Also log to console for immediate visibility in development
    if (process.env.NODE_ENV === 'development') {
      console.log('\n' + '='.repeat(60));
      console.log('📧 MOCK EMAIL SENT');
      console.log('='.repeat(60));
      console.log(`To: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`Body: ${text || 'HTML content'}`);
      console.log('='.repeat(60) + '\n');
    }

    return {
      success: true,
      mock: true,
      messageId: `mock-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      to,
      subject,
      timestamp: new Date().toISOString()
    };
  }

  async sendWelcomeEmail(user) {
    const subject = 'Welcome to NeoBank!';
    const html = `
      <h1>Welcome ${user.firstName}!</h1>
      <p>Thank you for joining NeoBank. We're excited to have you on board!</p>
      <p>Start exploring our banking services and enjoy seamless transactions.</p>
    `;
    const text = `Welcome ${user.firstName}! Thank you for joining NeoBank.`;

    // Check mock mode first
    if (this.isMockMode()) {
      return this.logMockEmail({
        to: user.email,
        subject,
        text,
        html
      });
    }

    return this.sendEmail({
      to: user.email,
      subject,
      html,
      text
    });
  }

  async sendPasswordResetEmail(user, resetToken) {
    // For mock mode, we'll still generate the link but won't actually send
    const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
    const subject = 'Reset Your NeoBank Password';
    const html = `
      <h1>Password Reset Request</h1>
      <p>Click the link below to reset your password (valid for 1 hour):</p>
      <a href="${resetLink}">${resetLink}</a>
      <p>If you didn't request this, please ignore this email.</p>
    `;
    const text = `Reset your password here: ${resetLink}`;

    // Check mock mode first
    if (this.isMockMode()) {
      return this.logMockEmail({
        to: user.email,
        subject,
        text,
        html
      });
    }

    return this.sendEmail({
      to: user.email,
      subject,
      html,
      text
    });
  }

  async sendPaymentReceiptEmail(user, payment) {
    const subject = `Payment Receipt: $${payment.amount}`;
    const html = `
      <h1>Payment Completed</h1>
      <p>Your payment of $${payment.amount} to ${payment.recipient} has been completed.</p>
      <p>Transaction ID: ${payment.transactionId}</p>
      <p>Date: ${new Date(payment.completedAt || Date.now()).toLocaleString()}</p>
    `;
    const text = `Payment of $${payment.amount} to ${payment.recipient} completed. Transaction ID: ${payment.transactionId}`;

    // Check mock mode first
    if (this.isMockMode()) {
      return this.logMockEmail({
        to: user.email,
        subject,
        text,
        html
      });
    }

    return this.sendEmail({
      to: user.email,
      subject,
      html,
      text
    });
  }

  async sendPaymentFailedEmail(user, payment) {
    const subject = 'Payment Failed';
    const html = `
      <h1>Payment Failed</h1>
      <p>Your payment of $${payment.amount} to ${payment.recipient} failed.</p>
      <p>Please check your account balance and try again.</p>
    `;
    const text = `Payment of $${payment.amount} failed. Please try again.`;

    // Check mock mode first
    if (this.isMockMode()) {
      return this.logMockEmail({
        to: user.email,
        subject,
        text,
        html
      });
    }

    return this.sendEmail({
      to: user.email,
      subject,
      html,
      text
    });
  }

  async sendLoanApprovedEmail(user, loan) {
    const subject = 'Your Loan Has Been Approved!';
    const html = `
      <h1>Loan Approved</h1>
      <p>Congratulations! Your loan of $${loan.amount} has been approved.</p>
      <p>The funds will be credited to your account within 24 hours.</p>
    `;
    const text = `Your loan of $${loan.amount} has been approved.`;

    // Check mock mode first
    if (this.isMockMode()) {
      return this.logMockEmail({
        to: user.email,
        subject,
        text,
        html
      });
    }

    return this.sendEmail({
      to: user.email,
      subject,
      html,
      text
    });
  }

  async sendKYCUpdatedEmail(user, kycStatus) {
    const subject = 'KYC Status Updated';
    const html = `
      <h1>KYC Status Update</h1>
      <p>Your KYC verification status is now: <strong>${kycStatus}</strong></p>
      <p>${kycStatus === 'verified' ? 'You now have full access to all banking features.' : 'Please check your dashboard for more information.'}</p>
    `;
    const text = `Your KYC status is now: ${kycStatus}`;

    // Check mock mode first
    if (this.isMockMode()) {
      return this.logMockEmail({
        to: user.email,
        subject,
        text,
        html
      });
    }

    return this.sendEmail({
      to: user.email,
      subject,
      html,
      text
    });
  }

  async sendEmail({ to, subject, html, text }) {
    // This method is now only called when NOT in mock mode
    try {
      return await emailClient.sendEmail({ to, subject, html, text });
    } catch (error) {
      logger.error('Email service error:', error);
      throw error;
    }
  }
}

export default new EmailService();