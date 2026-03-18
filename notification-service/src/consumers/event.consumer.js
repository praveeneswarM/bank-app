import rabbitmq from '../config/rabbitmq.js';
import notificationService from '../services/notification.service.js';
import logger from '../config/logger.js';

const ROUTING_KEYS = [
  'user.registered',
  'user.password_reset_requested',
  'payment.completed',
  'payment.failed',
  'loan.approved',
  'kyc.status_changed'
];

const eventHandlers = {
  'user.registered': (event) => notificationService.handleUserRegistered(event),
  'user.password_reset_requested': (event) => notificationService.handlePasswordResetRequested(event),
  'payment.completed': (event) => notificationService.handlePaymentCompleted(event),
  'payment.failed': (event) => notificationService.handlePaymentFailed(event),
  'loan.approved': (event) => notificationService.handleLoanApproved(event),
  'kyc.status_changed': (event) => notificationService.handleKYCStatusChanged(event)
};

class EventConsumer {
  async start() {
    try {
      await rabbitmq.connect();
      await rabbitmq.bindQueue(ROUTING_KEYS);
      
      await rabbitmq.consume(async (routingKey, content) => {
        const handler = eventHandlers[routingKey];
        
        if (handler) {
          logger.info(`Processing event: ${routingKey}`, { eventId: content.eventId });
          
          try {
            await handler(content);
            logger.info(`Successfully processed event: ${routingKey}`, { eventId: content.eventId });
          } catch (error) {
            logger.error(`Error processing event ${routingKey}:`, error);
            throw error; // Re-throw to trigger nack
          }
        } else {
          logger.warn(`No handler for routing key: ${routingKey}`);
        }
      });
      
      logger.info('Event consumer started');
    } catch (error) {
      logger.error('Failed to start event consumer:', error);
      throw error;
    }
  }

  async shutdown() {
    await rabbitmq.close();
    logger.info('Event consumer shutdown');
  }
}

export default new EventConsumer();