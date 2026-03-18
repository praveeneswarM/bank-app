import amqp from 'amqplib';
import logger from './logger.js';

let connection = null;
let channel = null;

export const connectRabbitMQ = async () => {
  try {
    const url = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
    connection = await amqp.connect(url);
    channel = await connection.createChannel();
    
    // Assert exchanges
    await channel.assertExchange('payment.events', 'topic', { durable: true });
    
    logger.info('Connected to RabbitMQ');
    
    connection.on('close', () => {
      logger.error('RabbitMQ connection closed');
      setTimeout(connectRabbitMQ, 5000);
    });
    
    return channel;
  } catch (error) {
    logger.error('Failed to connect to RabbitMQ', { error: error.message });
    setTimeout(connectRabbitMQ, 5000);
  }
};

export const getChannel = () => channel;

export const publishEvent = async (routingKey, message) => {
  if (!channel) {
    logger.error('No RabbitMQ channel available');
    return false;
  }
  
  try {
    const published = channel.publish(
      'payment.events',
      routingKey,
      Buffer.from(JSON.stringify(message)),
      { persistent: true, timestamp: Date.now() }
    );
    
    logger.info('Event published', { routingKey, messageId: message.paymentId });
    return published;
  } catch (error) {
    logger.error('Failed to publish event', { routingKey, error: error.message });
    return false;
  }
};