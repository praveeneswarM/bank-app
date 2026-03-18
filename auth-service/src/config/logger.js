import winston from 'winston';
import dotenv from 'dotenv';

dotenv.config();

const { combine, timestamp, json, errors } = winston.format;

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    errors({ stack: true }),
    timestamp(),
    json(),
    winston.format((info) => {
      info.service = process.env.SERVICE_NAME || 'auth-service';
      return info;
    })()
  ),
  defaultMeta: { service: process.env.SERVICE_NAME || 'auth-service' },
  transports: [
    new winston.transports.Console({
      handleExceptions: true,
    }),
  ],
  exitOnError: false,
});

export default logger;