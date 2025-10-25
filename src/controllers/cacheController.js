/**
 * Cache Controller
 * Handles all cache-related API endpoints
 */

import cacheService from '../services/cacheService.js';
import { 
  sendSuccess, 
  sendError, 
  sendValidationError, 
  sendNotFound,
  sendCacheHit,
  sendCacheMiss,
  sendCacheSet,
  sendCacheCheck
} from '../utils/response.js';
import { 
  validateKey, 
  validateValue, 
  validateTTL,
  asyncHandler 
} from '../utils/errorHandler.js';
import { logger } from '../utils/logger.js';

/**
 * Check if a key exists in cache
 * GET /cache/check/:key
 */
export const checkKey = asyncHandler(async (req, res) => {
  const { key } = req.params;

  try {
    // Validate key
    validateKey(key);

    // Check if key exists
    const exists = await cacheService.exists(key);
    
    sendCacheCheck(res, key, exists);
  } catch (error) {
    if (error.name === 'ValidationError') {
      sendValidationError(res, error.message, error.field);
    } else {
      logger.error('Error checking key:', error);
      sendError(res, error.message, error.statusCode || 500, error.code);
    }
  }
});

/**
 * Get value from cache
 * GET /cache/get/:key
 */
export const getValue = asyncHandler(async (req, res) => {
  const { key } = req.params;

  try {
    // Validate key
    validateKey(key);

    // Get value from cache
    const value = await cacheService.get(key);
    
    if (value === null) {
      sendNotFound(res, `Key '${key}' not found in cache`);
    } else {
      sendCacheHit(res, value, key);
    }
  } catch (error) {
    if (error.name === 'ValidationError') {
      sendValidationError(res, error.message, error.field);
    } else {
      logger.error('Error getting value:', error);
      sendError(res, error.message, error.statusCode || 500, error.code);
    }
  }
});

/**
 * Set value in cache
 * POST /cache/set
 */
export const setValue = asyncHandler(async (req, res) => {
  const { key, value, ttl } = req.body;

  try {
    // Validate input
    validateKey(key);
    validateValue(value);
    validateTTL(ttl);

    // Set value in cache
    const success = await cacheService.set(key, value, ttl);
    
    if (success) {
      sendCacheSet(res, key, ttl);
    } else {
      sendError(res, 'Failed to set value in cache', 500, 'SET_FAILED');
    }
  } catch (error) {
    if (error.name === 'ValidationError') {
      sendValidationError(res, error.message, error.field);
    } else {
      logger.error('Error setting value:', error);
      sendError(res, error.message, error.statusCode || 500, error.code);
    }
  }
});

/**
 * Delete key from cache
 * DELETE /cache/delete/:key
 */
export const deleteKey = asyncHandler(async (req, res) => {
  const { key } = req.params;

  try {
    // Validate key
    validateKey(key);

    // Delete key from cache
    const deleted = await cacheService.delete(key);
    
    if (deleted) {
      sendSuccess(res, null, `Key '${key}' deleted successfully`);
    } else {
      sendNotFound(res, `Key '${key}' not found in cache`);
    }
  } catch (error) {
    if (error.name === 'ValidationError') {
      sendValidationError(res, error.message, error.field);
    } else {
      logger.error('Error deleting key:', error);
      sendError(res, error.message, error.statusCode || 500, error.code);
    }
  }
});

/**
 * Get multiple values from cache
 * POST /cache/mget
 */
export const getMultiple = asyncHandler(async (req, res) => {
  const { keys } = req.body;

  try {
    // Validate keys array
    if (!Array.isArray(keys) || keys.length === 0) {
      throw new ValidationError('Keys must be a non-empty array', 'keys');
    }

    // Validate each key
    keys.forEach(key => validateKey(key));

    // Get values from cache
    const values = await cacheService.mget(keys);
    
    sendSuccess(res, {
      keys: keys,
      values: values,
      found: Object.keys(values).length,
      total: keys.length
    }, 'Multiple values retrieved');
  } catch (error) {
    if (error.name === 'ValidationError') {
      sendValidationError(res, error.message, error.field);
    } else {
      logger.error('Error getting multiple values:', error);
      sendError(res, error.message, error.statusCode || 500, error.code);
    }
  }
});

/**
 * Set multiple values in cache
 * POST /cache/mset
 */
export const setMultiple = asyncHandler(async (req, res) => {
  const { data, ttl } = req.body;

  try {
    // Validate data object
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new ValidationError('Data must be a non-empty object', 'data');
    }

    const keys = Object.keys(data);
    if (keys.length === 0) {
      throw new ValidationError('Data object cannot be empty', 'data');
    }

    // Validate each key and value
    keys.forEach(key => {
      validateKey(key);
      validateValue(data[key]);
    });
    validateTTL(ttl);

    // Set values in cache
    const success = await cacheService.mset(data, ttl);
    
    if (success) {
      sendSuccess(res, {
        keys: keys,
        count: keys.length,
        ttl: ttl
      }, 'Multiple values set successfully');
    } else {
      sendError(res, 'Failed to set multiple values in cache', 500, 'MSET_FAILED');
    }
  } catch (error) {
    if (error.name === 'ValidationError') {
      sendValidationError(res, error.message, error.field);
    } else {
      logger.error('Error setting multiple values:', error);
      sendError(res, error.message, error.statusCode || 500, error.code);
    }
  }
});

/**
 * Get cache statistics
 * GET /cache/stats
 */
export const getStats = asyncHandler(async (req, res) => {
  try {
    const stats = await cacheService.getStats();
    sendSuccess(res, stats, 'Cache statistics retrieved');
  } catch (error) {
    logger.error('Error getting cache stats:', error);
    sendError(res, error.message, error.statusCode || 500, error.code);
  }
});

/**
 * Get keys matching a pattern
 * GET /cache/keys/:pattern
 */
export const getKeys = asyncHandler(async (req, res) => {
  const { pattern } = req.params;

  try {
    // Validate pattern
    if (!pattern || typeof pattern !== 'string') {
      throw new ValidationError('Pattern must be a non-empty string', 'pattern');
    }

    // Get keys matching pattern
    const keys = await cacheService.getKeys(pattern);
    
    sendSuccess(res, {
      pattern: pattern,
      keys: keys,
      count: keys.length
    }, 'Keys retrieved');
  } catch (error) {
    if (error.name === 'ValidationError') {
      sendValidationError(res, error.message, error.field);
    } else {
      logger.error('Error getting keys:', error);
      sendError(res, error.message, error.statusCode || 500, error.code);
    }
  }
});

/**
 * Get TTL for a key
 * GET /cache/ttl/:key
 */
export const getTTL = asyncHandler(async (req, res) => {
  const { key } = req.params;

  try {
    // Validate key
    validateKey(key);

    // Get TTL for key
    const ttl = await cacheService.getTTL(key);
    
    if (ttl === -2) {
      sendNotFound(res, `Key '${key}' not found in cache`);
    } else {
      sendSuccess(res, {
        key: key,
        ttl: ttl,
        hasExpiry: ttl > 0,
        isPersistent: ttl === -1
      }, 'TTL retrieved');
    }
  } catch (error) {
    if (error.name === 'ValidationError') {
      sendValidationError(res, error.message, error.field);
    } else {
      logger.error('Error getting TTL:', error);
      sendError(res, error.message, error.statusCode || 500, error.code);
    }
  }
});

/**
 * Clear all cache data
 * DELETE /cache/clear
 */
export const clearAll = asyncHandler(async (req, res) => {
  try {
    const success = await cacheService.clearAll();
    
    if (success) {
      sendSuccess(res, null, 'All cache data cleared successfully');
    } else {
      sendError(res, 'Failed to clear cache', 500, 'CLEAR_FAILED');
    }
  } catch (error) {
    logger.error('Error clearing cache:', error);
    sendError(res, error.message, error.statusCode || 500, error.code);
  }
});

/**
 * Health check endpoint
 * GET /cache/health
 */
export const healthCheck = asyncHandler(async (req, res) => {
  try {
    const isReady = cacheService.isReady();
    const stats = isReady ? await cacheService.getStats() : null;
    
    const health = {
      status: isReady ? 'healthy' : 'unhealthy',
      redis: isReady,
      timestamp: new Date().toISOString(),
      ...(stats && { stats })
    };

    const statusCode = isReady ? 200 : 503;
    sendSuccess(res, health, 'Health check completed', statusCode);
  } catch (error) {
    logger.error('Error in health check:', error);
    sendError(res, 'Health check failed', 503, 'HEALTH_CHECK_FAILED');
  }
});
