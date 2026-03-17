import winston from 'winston';
import { SERVICE_NAME } from './constants.js';

const { combine, timestamp, json, errors } = winston.format;

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    errors({ stack: true }),
    timestamp(),
    json(),
    winston.format((info) => {
      info.service = SERVICE_NAME;
      return info;
    })()
  ),
  defaultMeta: { service: SERVICE_NAME },
  transports: [
    new winston.transports.Console({
      handleExceptions: true
    })
  ],
  exitOnError: false
});

export const createChildLogger = (meta) => {
  return logger.child(meta);
};

export default logger;