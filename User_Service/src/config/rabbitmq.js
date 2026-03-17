import amqp from 'amqplib';
import logger from './logger.js';
import { RABBITMQ_EXCHANGE } from './constants.js';

let connection = null;
let channel = null;

export const connectRabbitMQ = async () => {
  try {
    const url = process.env.RABBITMQ_URL;
    connection = await amqp.connect(url);
    channel = await connection.createChannel();
    
    await channel.assertExchange(RABBITMQ_EXCHANGE, 'topic', { durable: true });
    
    logger.info('Connected to RabbitMQ');
    
    connection.on('error', (err) => {
      logger.error('RabbitMQ connection error', { error: err.message });
    });
    
    connection.on('close', () => {
      logger.warn('RabbitMQ connection closed');
      setTimeout(connectRabbitMQ, 5000);
    });
    
    return channel;
  } catch (error) {
    logger.error('Failed to connect to RabbitMQ', { error: error.message });
    setTimeout(connectRabbitMQ, 5000);
    throw error;
  }
};

export const getChannel = () => channel;

export const publishEvent = async (routingKey, message) => {
  try {
    if (!channel) {
      await connectRabbitMQ();
    }
    
    const buffer = Buffer.from(JSON.stringify(message));
    channel.publish(RABBITMQ_EXCHANGE, routingKey, buffer);
    
    logger.info('Event published', { routingKey, messageId: message.id });
  } catch (error) {
    logger.error('Failed to publish event', { routingKey, error: error.message });
    throw error;
  }
};

export const closeConnection = async () => {
  try {
    if (channel) await channel.close();
    if (connection) await connection.close();
  } catch (error) {
    logger.error('Error closing RabbitMQ connection', { error: error.message });
  }
};