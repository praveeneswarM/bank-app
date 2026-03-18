import amqp from 'amqplib';
import logger from './logger.js';

let connection;
let channel;

const connectRabbitMQ = async () => {
  try {
    connection = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await connection.createChannel();

    await channel.assertExchange(process.env.RABBITMQ_EXCHANGE, 'topic', {
      durable: true,
    });

    logger.info('RabbitMQ connected successfully');

    connection.on('error', (error) => {
      logger.error('RabbitMQ connection error:', error);
    });

    connection.on('close', () => {
      logger.warn('RabbitMQ connection closed');
    });

    return channel;
  } catch (error) {
    logger.error('RabbitMQ connection error:', error);
    process.exit(1);
  }
};

const publishEvent = async (routingKey, payload) => {
  try {
    if (!channel) {
      await connectRabbitMQ();
    }

    const success = channel.publish(
      process.env.RABBITMQ_EXCHANGE,
      routingKey,
      Buffer.from(JSON.stringify(payload)),
      {
        persistent: true,
        timestamp: Date.now(),
        contentType: 'application/json',
      }
    );

    if (success) {
      logger.info('Event published:', { routingKey, payload });
    } else {
      logger.error('Failed to publish event:', { routingKey, payload });
    }

    return success;
  } catch (error) {
    logger.error('Error publishing event:', error);
    return false;
  }
};

const getChannel = () => channel;

export { connectRabbitMQ, publishEvent, getChannel };