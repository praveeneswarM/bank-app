import nodemailer from 'nodemailer';
import logger from './logger.js';

class EmailClient {
  constructor() {
    this.transporter = null;
  }

  async createTransporter() {
    if (this.transporter) return this.transporter;

    const config = {
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === 'true',
    };

    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      config.auth = {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      };
    }

    this.transporter = nodemailer.createTransport(config);
    
    // Verify connection
    await this.transporter.verify();
    logger.info('SMTP connection established');
    
    return this.transporter;
  }

  async sendEmail({ to, subject, html, text }) {
    try {
      const transporter = await this.createTransporter();
      
      const mailOptions = {
        from: process.env.EMAIL_FROM,
        to,
        subject,
        html,
        text,
      };

      const info = await transporter.sendMail(mailOptions);
      logger.info('Email sent', { messageId: info.messageId, to });
      
      return info;
    } catch (error) {
      logger.error('Failed to send email:', error);
      throw error;
    }
  }
}

export default new EmailClient();