
import amqp from 'amqplib';
import logger from './logger.js';

class RabbitMQClient {
  constructor() {
    this.connection = null;
    this.channel = null;
    this.exchange = process.env.RABBITMQ_EXCHANGE;
    this.queue = process.env.RABBITMQ_QUEUE;
    this.isConnecting = false; // 🔥 prevent multiple connections
  }

  async connect() {
    if (this.isConnecting) return;
    this.isConnecting = true;

    try {
      this.connection = await amqp.connect(process.env.RABBITMQ_URL, {
        heartbeat: 60,
        timeout: 10000,
      });

      this.channel = await this.connection.createChannel();

      await this.channel.assertExchange(this.exchange, 'topic', { durable: true });
      await this.channel.assertQueue(this.queue, { durable: true });

      logger.info('✅ RabbitMQ connected successfully');

      this.connection.on('error', (error) => {
        logger.error('RabbitMQ connection error:', error);
      });

      this.connection.on('close', () => {
        logger.warn('RabbitMQ connection closed. Reconnecting...');
        this.connection = null;
        this.channel = null;
        this.isConnecting = false;
        setTimeout(() => this.connect(), 5000);
      });

      this.isConnecting = false;
      return this.channel;

    } catch (error) {
      logger.error('❌ RabbitMQ connection failed. Retrying...', error);

      this.connection = null;
      this.channel = null;
      this.isConnecting = false;

      // 🔥 RETRY AFTER 5 SEC
      setTimeout(() => this.connect(), 5000);
      return null;
    }
  }

  async bindQueue(routingKeys) {
    if (!this.channel) {
      logger.warn('RabbitMQ not ready, retrying bindQueue...');
      setTimeout(() => this.bindQueue(routingKeys), 5000);
      return;
    }

    for (const key of routingKeys) {
      await this.channel.bindQueue(this.queue, this.exchange, key);
      logger.info(`Bound queue to routing key: ${key}`);
    }
  }

  async consume(callback) {
    if (!this.channel) {
      logger.warn('RabbitMQ not ready, retrying consume...');
      setTimeout(() => this.consume(callback), 5000);
      return;
    }

    await this.channel.consume(this.queue, async (msg) => {
      if (!msg) return;

      try {
        const content = JSON.parse(msg.content.toString());
        const routingKey = msg.fields.routingKey;

        logger.info('Received message', { routingKey, content });

        await callback(routingKey, content);

        this.channel.ack(msg);
      } catch (error) {
        logger.error('Error processing message:', error);
        this.channel.nack(msg, false, true);
      }
    });

    logger.info('Started consuming messages');
  }

  async close() {
    await this.channel?.close();
    await this.connection?.close();
  }
}

export default new RabbitMQClient();
