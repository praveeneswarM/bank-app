import { getChannel } from '../config/rabbitmq.js';
import logger from '../config/logger.js';

export const publishEvent = async (routingKey, message) => {
  const channel = getChannel();
  
  if (!channel) {
    logger.error('Cannot publish event: No RabbitMQ channel', { routingKey });
    return false;
  }

  try {
    const published = channel.publish(
      'payment.events',
      routingKey,
      Buffer.from(JSON.stringify(message)),
      {
        persistent: true,
        contentType: 'application/json',
        timestamp: Date.now(),
        messageId: message.paymentId || `evt-${Date.now()}`
      }
    );

    logger.info('Event published successfully', {
      routingKey,
      paymentId: message.paymentId,
      published
    });

    return published;
  } catch (error) {
    logger.error('Failed to publish event', {
      routingKey,
      error: error.message,
      message
    });
    return false;
  }
};