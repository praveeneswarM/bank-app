import amqp from 'amqplib';
import logger from './logger.js';

let connection = null;
let channel = null;

export const connectRabbitMQ = async () => {
  try {
    const url = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
    connection = await amqp.connect(url);
    channel = await connection.createChannel();
    
    // Assert exchange for events
    await channel.assertExchange('events', 'topic', { durable: true });
    
    // Assert queue for audit service
    const { queue } = await channel.assertQueue('audit_logs', { durable: true });
    
    // Bind to all events
    await channel.bindQueue(queue, 'events', '#');
    
    logger.info('Connected to RabbitMQ');
    
    connection.on('close', () => {
      logger.error('RabbitMQ connection closed');
      setTimeout(connectRabbitMQ, 5000);
    });
    
    return { connection, channel };
  } catch (error) {
    logger.error('Failed to connect to RabbitMQ', { error: error.message });
    setTimeout(connectRabbitMQ, 5000);
    throw error;
  }
};

export const getChannel = () => channel;