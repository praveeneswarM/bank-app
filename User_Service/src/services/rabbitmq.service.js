import { getChannel } from '../config/rabbitmq.js';
import logger from '../config/logger.js';
import { RABBITMQ_QUEUES, RABBITMQ_EXCHANGE } from '../config/constants.js';
import UserService from './user.service.js';
import { 
  validateUserRegisteredEvent, 
  validateKycEvent 
} from '../utils/validation.js';

export class RabbitMQService {
  static async initialize() {
    try {
      const channel = getChannel();
      
      // Create queues and bind to exchange
      for (const [key, routingKey] of Object.entries(RABBITMQ_QUEUES)) {
        const queueName = `user_service.${routingKey}`;
        await channel.assertQueue(queueName, { durable: true });
        await channel.bindQueue(queueName, RABBITMQ_EXCHANGE, routingKey);
        
        logger.info(`Queue bound: ${queueName} -> ${routingKey}`);
      }

      // Start consuming events
      await this.consumeUserRegistered();
      await this.consumeKycVerified();
      await this.consumeKycRejected();

      logger.info('RabbitMQ consumers initialized');
    } catch (error) {
      logger.error('Failed to initialize RabbitMQ consumers', { error: error.message });
      throw error;
    }
  }

  static async consumeUserRegistered() {
    const channel = getChannel();
    const queueName = `user_service.${RABBITMQ_QUEUES.USER_REGISTERED}`;

    await channel.consume(queueName, async (msg) => {
      if (!msg) return;

      try {
        const content = JSON.parse(msg.content.toString());
        logger.info('Received user.registered event', { content });

        // Validate event payload
        const { error, value } = validateUserRegisteredEvent.validate(content);
        if (error) {
          logger.error('Invalid user.registered event', { error: error.message, content });
          channel.nack(msg, false, false); // Don't requeue invalid messages
          return;
        }

        // Create user profile
        await UserService.createProfile(
          value.auth_id,
          value.email,
          value.full_name
        );

        channel.ack(msg);
      } catch (error) {
        logger.error('Error processing user.registered event', { error: error.message });
        channel.nack(msg, false, true); // Requeue for retry
      }
    });
  }

  static async consumeKycVerified() {
    const channel = getChannel();
    const queueName = `user_service.${RABBITMQ_QUEUES.KYC_VERIFIED}`;

    await channel.consume(queueName, async (msg) => {
      if (!msg) return;

      try {
        const content = JSON.parse(msg.content.toString());
        logger.info('Received kyc.verified event', { content });

        // Validate event payload
        const { error, value } = validateKycEvent.validate(content);
        if (error) {
          logger.error('Invalid kyc.verified event', { error: error.message, content });
          channel.nack(msg, false, false);
          return;
        }

        // Update KYC status
        await UserService.handleKycVerified(value.userId);

        channel.ack(msg);
      } catch (error) {
        logger.error('Error processing kyc.verified event', { error: error.message });
        channel.nack(msg, false, true);
      }
    });
  }

  static async consumeKycRejected() {
    const channel = getChannel();
    const queueName = `user_service.${RABBITMQ_QUEUES.KYC_REJECTED}`;

    await channel.consume(queueName, async (msg) => {
      if (!msg) return;

      try {
        const content = JSON.parse(msg.content.toString());
        logger.info('Received kyc.rejected event', { content });

        // Validate event payload
        const { error, value } = validateKycEvent.validate(content);
        if (error) {
          logger.error('Invalid kyc.rejected event', { error: error.message, content });
          channel.nack(msg, false, false);
          return;
        }

        // Update KYC status
        await UserService.handleKycRejected(value.userId);

        channel.ack(msg);
      } catch (error) {
        logger.error('Error processing kyc.rejected event', { error: error.message });
        channel.nack(msg, false, true);
      }
    });
  }
}

export default RabbitMQService;