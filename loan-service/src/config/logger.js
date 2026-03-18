import winston from 'winston';
import { env } from './env.js';

const { combine, timestamp, json, errors } = winston.format;

const logger = winston.createLogger({
  level: env.logLevel,
  format: combine(
    errors({ stack: true }),
    timestamp(),
    json(),
    winston.format((info) => {
      info.service = env.serviceName;
      return info;
    })()
  ),
  defaultMeta: { service: env.serviceName },
  transports: [
    new winston.transports.Console({
      handleExceptions: true,
    }),
  ],
  exitOnError: false,
});

export const createRequestLogger = (req) => {
  return logger.child({ requestId: req.id });
};

export default logger;