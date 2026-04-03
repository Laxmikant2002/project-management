import pino from 'pino';
import { config } from '../config/app.config';

export const logger = pino({
  level: config.LOG_LEVEL,
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: ['req.headers.authorization', 'req.headers.cookie', 'password'],
    remove: true,
  },
});
