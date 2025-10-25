/**
 * Cache Routes
 * Defines all cache-related API endpoints
 */

import express from 'express';
import {
  checkKey,
  getValue,
  setValue,
  deleteKey,
  getMultiple,
  setMultiple,
  getStats,
  getKeys,
  getTTL,
  clearAll,
  healthCheck
} from '../controllers/cacheController.js';

const router = express.Router();

/**
 * Health check endpoint
 * GET /cache/health
 */
router.get('/health', healthCheck);

/**
 * Cache statistics
 * GET /cache/stats
 */
router.get('/stats', getStats);

/**
 * Check if key exists
 * GET /cache/check/:key
 */
router.get('/check/:key', checkKey);

/**
 * Get value by key
 * GET /cache/get/:key
 */
router.get('/get/:key', getValue);

/**
 * Get TTL for a key
 * GET /cache/ttl/:key
 */
router.get('/ttl/:key', getTTL);

/**
 * Get keys matching pattern
 * GET /cache/keys/:pattern
 */
router.get('/keys/:pattern', getKeys);

/**
 * Set value in cache
 * POST /cache/set
 * Body: { key: string, value: any, ttl?: number }
 */
router.post('/set', setValue);

/**
 * Get multiple values
 * POST /cache/mget
 * Body: { keys: string[] }
 */
router.post('/mget', getMultiple);

/**
 * Set multiple values
 * POST /cache/mset
 * Body: { data: object, ttl?: number }
 */
router.post('/mset', setMultiple);

/**
 * Delete key from cache
 * DELETE /cache/delete/:key
 */
router.delete('/delete/:key', deleteKey);

/**
 * Clear all cache data
 * DELETE /cache/clear
 */
router.delete('/clear', clearAll);

export default router;
