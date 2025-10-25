/**
 * Mock Cache Service for Development
 * In-memory cache when Redis is not available
 */

import { logger } from '../utils/logger.js';

class MockCacheService {
  constructor() {
    this.cache = new Map();
    this.isConnected = true;
    this.defaultTTL = 600; // 10 minutes
  }

  async initialize() {
    logger.info('Mock cache service initialized (Redis not available)');
    return true;
  }

  isReady() {
    return this.isConnected;
  }

  async get(key) {
    const item = this.cache.get(key);
    
    if (!item) {
      logger.cacheMiss(key);
      return null;
    }

    // Check if expired
    if (item.expiry && Date.now() > item.expiry) {
      this.cache.delete(key);
      logger.cacheMiss(key);
      return null;
    }

    logger.cacheHit(key);
    return item.value;
  }

  async set(key, value, ttl = null) {
    const expiryTime = ttl || this.defaultTTL;
    const expiry = expiryTime > 0 ? Date.now() + (expiryTime * 1000) : null;
    
    this.cache.set(key, {
      value: value,
      expiry: expiry
    });

    logger.cacheSet(key, expiryTime);
    return true;
  }

  async exists(key) {
    const item = this.cache.get(key);
    
    if (!item) {
      return false;
    }

    // Check if expired
    if (item.expiry && Date.now() > item.expiry) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  async delete(key) {
    const deleted = this.cache.delete(key);
    logger.cacheDelete(key);
    return deleted;
  }

  async mget(keys) {
    const result = {};
    
    for (const key of keys) {
      const value = await this.get(key);
      if (value !== null) {
        result[key] = value;
      }
    }

    return result;
  }

  async mset(data, ttl = null) {
    for (const [key, value] of Object.entries(data)) {
      await this.set(key, value, ttl);
    }
    return true;
  }

  async getStats() {
    return {
      connected: this.isConnected,
      dbSize: this.cache.size,
      memory: {
        used_memory_human: `${this.cache.size} keys`,
        maxmemory_human: 'unlimited'
      },
      defaultTTL: this.defaultTTL,
      mode: 'mock'
    };
  }

  async clearAll() {
    this.cache.clear();
    logger.warn('All mock cache data cleared');
    return true;
  }

  async getKeys(pattern = '*') {
    const keys = Array.from(this.cache.keys());
    
    if (pattern === '*') {
      return keys;
    }

    // Simple pattern matching
    const regex = new RegExp(pattern.replace(/\*/g, '.*'));
    return keys.filter(key => regex.test(key));
  }

  async getTTL(key) {
    const item = this.cache.get(key);
    
    if (!item) {
      return -2; // Key doesn't exist
    }

    if (!item.expiry) {
      return -1; // No expiry
    }

    const remaining = Math.ceil((item.expiry - Date.now()) / 1000);
    return remaining > 0 ? remaining : -2; // Expired
  }
}

export default MockCacheService;
