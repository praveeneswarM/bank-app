import RabbitMQService from '../services/rabbitmq.service.js';
import logger from '../config/logger.js';

export const startConsumers = async () => {
  try {
    await RabbitMQService.initialize();
    logger.info('Event consumers started successfully');
  } catch (error) {
    logger.error('Failed to start event consumers', { error: error.message });
    // Don't throw - allow service to start without RabbitMQ
    // Consumers will retry connection internally
  }
};