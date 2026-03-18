import amqp from 'amqplib';
import logger from './logger.js';

class RabbitMQClient {
  constructor() {
    this.connection = null;
    this.channel = null;
    this.exchange = process.env.RABBITMQ_EXCHANGE;
    this.queue = process.env.RABBITMQ_QUEUE;
  }

  async connect() {
    try {
      this.connection = await amqp.connect(process.env.RABBITMQ_URL);
      this.channel = await this.connection.createChannel();
      
      await this.channel.assertExchange(this.exchange, 'topic', { durable: true });
      await this.channel.assertQueue(this.queue, { durable: true });
      
      logger.info('Connected to RabbitMQ');
      
      this.connection.on('error', (error) => {
        logger.error('RabbitMQ connection error:', error);
      });
      
      this.connection.on('close', () => {
        logger.warn('RabbitMQ connection closed');
        setTimeout(() => this.connect(), 5000);
      });
      
      return this.channel;
    } catch (error) {
      logger.error('Failed to connect to RabbitMQ:', error);
      throw error;
    }
  }

  async bindQueue(routingKeys) {
    if (!this.channel) await this.connect();
    
    for (const key of routingKeys) {
      await this.channel.bindQueue(this.queue, this.exchange, key);
      logger.info(`Bound queue to routing key: ${key}`);
    }
  }

  async consume(callback) {
    if (!this.channel) await this.connect();
    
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