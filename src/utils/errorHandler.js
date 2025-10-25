/**
 * Error handling utilities for the cache service
 */

import { logger } from './logger.js';

export class CacheError extends Error {
  constructor(message, code = 'CACHE_ERROR', statusCode = 500) {
    super(message);
    this.name = 'CacheError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export class ValidationError extends Error {
  constructor(message, field = null) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
    this.statusCode = 400;
  }
}

export class NotFoundError extends Error {
  constructor(message = 'Resource not found') {
    super(message);
    this.name = 'NotFoundError';
    this.statusCode = 404;
  }
}

export class RedisConnectionError extends Error {
  constructor(message = 'Redis connection failed') {
    super(message);
    this.name = 'RedisConnectionError';
    this.statusCode = 503;
  }
}

/**
 * Global error handler middleware
 */
export const errorHandler = (err, req, res, next) => {
  logger.error('Error occurred:', {
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    body: req.body
  });

  // Default error response
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let code = err.code || 'INTERNAL_ERROR';

  // Handle specific error types
  if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
  } else if (err.name === 'NotFoundError') {
    statusCode = 404;
    code = 'NOT_FOUND';
  } else if (err.name === 'RedisConnectionError') {
    statusCode = 503;
    code = 'REDIS_CONNECTION_ERROR';
  } else if (err.name === 'CacheError') {
    statusCode = err.statusCode || 500;
    code = err.code || 'CACHE_ERROR';
  }

  // Don't expose internal errors in production
  if (process.env.NODE_ENV === 'production' && statusCode === 500) {
    message = 'Internal Server Error';
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    },
    timestamp: new Date().toISOString()
  });
};

/**
 * Async error wrapper for route handlers
 */
export const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Validation helper functions
 */
export const validateKey = (key) => {
  if (!key || typeof key !== 'string') {
    throw new ValidationError('Key must be a non-empty string', 'key');
  }
  
  if (key.length > 250) {
    throw new ValidationError('Key must be less than 250 characters', 'key');
  }
  
  // Check for invalid characters
  if (!/^[a-zA-Z0-9:_-]+$/.test(key)) {
    throw new ValidationError('Key can only contain alphanumeric characters, colons, underscores, and hyphens', 'key');
  }
};

export const validateValue = (value) => {
  if (value === undefined || value === null) {
    throw new ValidationError('Value cannot be undefined or null', 'value');
  }
  
  // Check if value can be serialized
  try {
    JSON.stringify(value);
  } catch (error) {
    throw new ValidationError('Value must be JSON serializable', 'value');
  }
};

export const validateTTL = (ttl) => {
  if (ttl !== undefined && ttl !== null) {
    if (typeof ttl !== 'number' || ttl < 0) {
      throw new ValidationError('TTL must be a non-negative number', 'ttl');
    }
    
    if (ttl > 86400) { // 24 hours
      throw new ValidationError('TTL cannot exceed 24 hours (86400 seconds)', 'ttl');
    }
  }
};
