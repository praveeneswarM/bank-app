import winston from 'winston';
import { v4 as uuidv4 } from 'uuid';
import { SERVICE_NAME } from './constants.js';

const { combine, timestamp, json, printf } = winston.format;

// Custom format to ensure requestId is always included
const requestIdFormat = winston.format((info) => {
  info.requestId = info.requestId || uuidv4();
  info.service = SERVICE_NAME;
  return info;
})();

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    requestIdFormat,
    timestamp(),
    json(),
    printf(({ timestamp, level, message, requestId, service, ...meta }) => {
      return JSON.stringify({
        timestamp,
        level,
        service,
        requestId,
        message,
        ...meta
      });
    })
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

export default logger;