/**
 * Redis Cache Service with Mock Fallback
 * Handles all Redis caching operations with in-memory fallback
 */

import redisConfig from '../config/redis.js';
import MockCacheService from './mockCacheService.js';
import { logger } from '../utils/logger.js';
import { CacheError, RedisConnectionError } from '../utils/errorHandler.js';

class CacheService {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.defaultTTL = parseInt(process.env.DEFAULT_CACHE_TTL) || 600; // 10 minutes
    this.mockService = new MockCacheService();
    this.useMock = false;
  }

  /**
   * Initialize the cache service
   */
  async initialize() {
    try {
      const connected = await redisConfig.connect();
      if (connected) {
        this.client = redisConfig.getClient();
        this.isConnected = true;
        this.useMock = false;
        logger.info('✅ Redis cache service initialized successfully');
        return true;
      } else {
        throw new RedisConnectionError('Failed to connect to Redis');
      }
    } catch (error) {
      logger.warn('⚠️ Redis not available, falling back to mock cache service');
      this.useMock = true;
      this.isConnected = true;
      await this.mockService.initialize();
      logger.info('✅ Mock cache service initialized successfully');
      return true;
    }
  }

  /**
   * Check if cache service is ready
   */
  isReady() {
    return this.isConnected && (this.useMock || this.client);
  }

  /**
   * Get value from cache
   * @param {string} key - Cache key
   * @returns {Promise<any>} - Cached value or null
   */
  async get(key) {
    if (!this.isReady()) {
      throw new RedisConnectionError('Cache service not ready');
    }

    if (this.useMock) {
      return await this.mockService.get(key);
    }

    try {
      const value = await this.client.get(key);
      
      if (value === null) {
        logger.cacheMiss(key);
        return null;
      }

      logger.cacheHit(key);
      return JSON.parse(value);
    } catch (error) {
      logger.error(`Error getting key ${key}:`, error);
      throw new CacheError(`Failed to get value for key: ${key}`, 'GET_ERROR');
    }
  }

  /**
   * Set value in cache
   * @param {string} key - Cache key
   * @param {any} value - Value to cache
   * @param {number} ttl - Time to live in seconds (optional)
   * @returns {Promise<boolean>} - Success status
   */
  async set(key, value, ttl = null) {
    if (!this.isReady()) {
      throw new RedisConnectionError('Cache service not ready');
    }

    if (this.useMock) {
      return await this.mockService.set(key, value, ttl);
    }

    try {
      const serializedValue = JSON.stringify(value);
      const expiryTime = ttl || this.defaultTTL;

      if (expiryTime > 0) {
        await this.client.setEx(key, expiryTime, serializedValue);
      } else {
        await this.client.set(key, serializedValue);
      }

      logger.cacheSet(key, expiryTime);
      return true;
    } catch (error) {
      logger.error(`Error setting key ${key}:`, error);
      throw new CacheError(`Failed to set value for key: ${key}`, 'SET_ERROR');
    }
  }

  /**
   * Check if key exists in cache
   * @param {string} key - Cache key
   * @returns {Promise<boolean>} - True if key exists
   */
  async exists(key) {
    if (!this.isReady()) {
      throw new RedisConnectionError('Cache service not ready');
    }

    if (this.useMock) {
      return await this.mockService.exists(key);
    }

    try {
      const exists = await this.client.exists(key);
      logger.debug(`Key ${key} exists: ${exists === 1}`);
      return exists === 1;
    } catch (error) {
      logger.error(`Error checking existence of key ${key}:`, error);
      throw new CacheError(`Failed to check existence of key: ${key}`, 'EXISTS_ERROR');
    }
  }

  /**
   * Delete key from cache
   * @param {string} key - Cache key
   * @returns {Promise<boolean>} - True if key was deleted
   */
  async delete(key) {
    if (!this.isReady()) {
      throw new RedisConnectionError('Cache service not ready');
    }

    if (this.useMock) {
      return await this.mockService.delete(key);
    }

    try {
      const deleted = await this.client.del(key);
      logger.cacheDelete(key);
      return deleted === 1;
    } catch (error) {
      logger.error(`Error deleting key ${key}:`, error);
      throw new CacheError(`Failed to delete key: ${key}`, 'DELETE_ERROR');
    }
  }

  /**
   * Get multiple keys from cache
   * @param {string[]} keys - Array of cache keys
   * @returns {Promise<Object>} - Object with key-value pairs
   */
  async mget(keys) {
    if (!this.isReady()) {
      throw new RedisConnectionError('Cache service not ready');
    }

    if (this.useMock) {
      return await this.mockService.mget(keys);
    }

    try {
      const values = await this.client.mGet(keys);
      const result = {};
      
      keys.forEach((key, index) => {
        if (values[index] !== null) {
          result[key] = JSON.parse(values[index]);
        }
      });

      logger.debug(`Retrieved ${Object.keys(result).length} values from ${keys.length} keys`);
      return result;
    } catch (error) {
      logger.error(`Error getting multiple keys:`, error);
      throw new CacheError('Failed to get multiple keys', 'MGET_ERROR');
    }
  }

  /**
   * Set multiple key-value pairs
   * @param {Object} data - Object with key-value pairs
   * @param {number} ttl - Time to live in seconds (optional)
   * @returns {Promise<boolean>} - Success status
   */
  async mset(data, ttl = null) {
    if (!this.isReady()) {
      throw new RedisConnectionError('Cache service not ready');
    }

    if (this.useMock) {
      return await this.mockService.mset(data, ttl);
    }

    try {
      const serializedData = {};
      Object.entries(data).forEach(([key, value]) => {
        serializedData[key] = JSON.stringify(value);
      });

      await this.client.mSet(serializedData);

      // Set TTL for all keys if specified
      if (ttl && ttl > 0) {
        const pipeline = this.client.multi();
        Object.keys(data).forEach(key => {
          pipeline.expire(key, ttl);
        });
        await pipeline.exec();
      }

      logger.info(`Set ${Object.keys(data).length} key-value pairs in cache`);
      return true;
    } catch (error) {
      logger.error(`Error setting multiple keys:`, error);
      throw new CacheError('Failed to set multiple keys', 'MSET_ERROR');
    }
  }

  /**
   * Get cache statistics
   * @returns {Promise<Object>} - Cache statistics
   */
  async getStats() {
    if (!this.isReady()) {
      throw new RedisConnectionError('Cache service not ready');
    }

    if (this.useMock) {
      return await this.mockService.getStats();
    }

    try {
      const info = await this.client.info('memory');
      const dbSize = await this.client.dbSize();
      
      // Parse Redis info
      const memoryInfo = {};
      info.split('\r\n').forEach(line => {
        if (line.includes(':')) {
          const [key, value] = line.split(':');
          memoryInfo[key] = value;
        }
      });

      return {
        connected: this.isConnected,
        dbSize,
        memory: memoryInfo,
        defaultTTL: this.defaultTTL,
        mode: 'redis'
      };
    } catch (error) {
      logger.error('Error getting cache stats:', error);
      throw new CacheError('Failed to get cache statistics', 'STATS_ERROR');
    }
  }

  /**
   * Clear all cache data (use with caution)
   * @returns {Promise<boolean>} - Success status
   */
  async clearAll() {
    if (!this.isReady()) {
      throw new RedisConnectionError('Cache service not ready');
    }

    if (this.useMock) {
      return await this.mockService.clearAll();
    }

    try {
      await this.client.flushDb();
      logger.warn('All cache data cleared');
      return true;
    } catch (error) {
      logger.error('Error clearing cache:', error);
      throw new CacheError('Failed to clear cache', 'CLEAR_ERROR');
    }
  }

  /**
   * Get keys matching a pattern
   * @param {string} pattern - Key pattern (e.g., 'user:*')
   * @returns {Promise<string[]>} - Array of matching keys
   */
  async getKeys(pattern = '*') {
    if (!this.isReady()) {
      throw new RedisConnectionError('Cache service not ready');
    }

    if (this.useMock) {
      return await this.mockService.getKeys(pattern);
    }

    try {
      const keys = await this.client.keys(pattern);
      logger.debug(`Found ${keys.length} keys matching pattern: ${pattern}`);
      return keys;
    } catch (error) {
      logger.error(`Error getting keys with pattern ${pattern}:`, error);
      throw new CacheError(`Failed to get keys with pattern: ${pattern}`, 'KEYS_ERROR');
    }
  }

  /**
   * Get TTL for a key
   * @param {string} key - Cache key
   * @returns {Promise<number>} - TTL in seconds (-1 if no expiry, -2 if key doesn't exist)
   */
  async getTTL(key) {
    if (!this.isReady()) {
      throw new RedisConnectionError('Cache service not ready');
    }

    if (this.useMock) {
      return await this.mockService.getTTL(key);
    }

    try {
      const ttl = await this.client.ttl(key);
      logger.debug(`TTL for key ${key}: ${ttl} seconds`);
      return ttl;
    } catch (error) {
      logger.error(`Error getting TTL for key ${key}:`, error);
      throw new CacheError(`Failed to get TTL for key: ${key}`, 'TTL_ERROR');
    }
  }
}

// Create singleton instance
const cacheService = new CacheService();

export default cacheService;