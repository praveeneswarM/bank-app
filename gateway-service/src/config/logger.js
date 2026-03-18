import winston from 'winston';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config();

const { combine, timestamp, json, errors } = winston.format;

// Add request ID to each log
const requestId = winston.format((info) => {
  info.requestId = info.requestId || uuidv4();
  return info;
});

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    errors({ stack: true }),
    requestId(),
    timestamp(),
    json()
  ),
  defaultMeta: { service: 'gateway-service' },
  transports: [
    new winston.transports.Console({
      handleExceptions: true
    })
  ],
  exitOnError: false
});

export const stream = {
  write: (message) => {
    logger.info(message.trim());
  }
};

export default logger;