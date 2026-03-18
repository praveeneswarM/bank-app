import winston from 'winston';
import { v4 as uuidv4 } from 'uuid';

const { combine, timestamp, json, errors } = winston.format;

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    errors({ stack: true }),
    timestamp(),
    json(),
    winston.format((info) => {
      info.service = 'kyc-fraud-service';
      info.requestId = info.requestId || uuidv4();
      return info;
    })()
  ),
  defaultMeta: { service: 'kyc-fraud-service' },
  transports: [
    new winston.transports.Console({
      handleExceptions: true,
    }),
  ],
  exitOnError: false,
});

export default logger;