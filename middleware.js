// Express middleware setup

import { logger } from './logger.js';

// Request logger middleware
export const requestLogger = (req, res, next) => {
  logger.debug(`${req.method} ${req.path}`, { 
    ip: req.ip,
    userAgent: req.get('user-agent')
  });
  next();
};

// 404 handler
export const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Ruta no encontrada',
    path: req.path
  });
};

// Central error handler
export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const isDev = process.env.NODE_ENV !== 'production';

  logger.error('Error de aplicación', {
    message: err.message,
    statusCode,
    path: req.path,
    stack: isDev ? err.stack : undefined
  });

  res.status(statusCode).json({
    success: false,
    error: err.message || 'Error interno del servidor',
    ...(isDev && { stack: err.stack })
  });
};

// Async route wrapper to handle promise rejections
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
