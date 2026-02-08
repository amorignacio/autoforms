// Simple logger utility

const LEVELS = {
  INFO: 'INFO',
  WARN: 'WARN',
  ERROR: 'ERROR',
  DEBUG: 'DEBUG'
};

const log = (level, message, data = null) => {
  const timestamp = new Date().toISOString();
  const dataStr = data ? ` ${JSON.stringify(data)}` : '';
  console.log(`[${timestamp}] [${level}] ${message}${dataStr}`);
};

export const logger = {
  info: (message, data) => log(LEVELS.INFO, message, data),
  warn: (message, data) => log(LEVELS.WARN, message, data),
  error: (message, data) => log(LEVELS.ERROR, message, data),
  debug: (message, data) => process.env.DEBUG === 'true' && log(LEVELS.DEBUG, message, data)
};

export default logger;
