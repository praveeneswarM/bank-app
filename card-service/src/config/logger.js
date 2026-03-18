import winston from 'winston';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config();

const { combine, timestamp, json, errors } = winston.format;

// Add request ID to each log entry
const requestIdFormat = winston.format((info) => {
  info.requestId = global.requestId || uuidv4();
  info.service = process.env.SERVICE_NAME || 'card-service';
  return info;
});

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    errors({ stack: true }),
    timestamp(),
    requestIdFormat(),
    json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

export default logger;