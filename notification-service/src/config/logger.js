import winston from 'winston';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config();

const { combine, timestamp, json, errors } = winston.format;

// Add request ID to each log
const requestIdFormat = winston.format((info) => {
  info.requestId = info.requestId || uuidv4();
  info.service = process.env.SERVICE_NAME || 'notification-service';
  return info;
});

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    errors({ stack: true }),
    requestIdFormat(),
    timestamp(),
    json()
  ),
  defaultMeta: { service: process.env.SERVICE_NAME },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

export default logger;