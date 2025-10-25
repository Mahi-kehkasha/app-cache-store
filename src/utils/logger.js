/**
 * Logger utility for the cache service
 * Provides structured logging with different levels
 */

class Logger {
  constructor() {
    this.isDevelopment = process.env.NODE_ENV === 'development';
  }

  formatMessage(level, message, data = null) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level: level.toUpperCase(),
      message,
      ...(data && { data })
    };

    if (this.isDevelopment) {
      // Pretty print for development
      const colors = {
        info: '\x1b[36m',    // Cyan
        warn: '\x1b[33m',    // Yellow
        error: '\x1b[31m',   // Red
        debug: '\x1b[35m',   // Magenta
        reset: '\x1b[0m'     // Reset
      };
      
      const color = colors[level] || colors.reset;
      console.log(`${color}[${timestamp}] ${level.toUpperCase()}: ${message}${colors.reset}`);
      
      if (data) {
        console.log(`${color}Data:`, JSON.stringify(data, null, 2), colors.reset);
      }
    } else {
      // JSON format for production
      console.log(JSON.stringify(logEntry));
    }
  }

  info(message, data = null) {
    this.formatMessage('info', message, data);
  }

  warn(message, data = null) {
    this.formatMessage('warn', message, data);
  }

  error(message, data = null) {
    this.formatMessage('error', message, data);
  }

  debug(message, data = null) {
    if (this.isDevelopment) {
      this.formatMessage('debug', message, data);
    }
  }

  // Specialized logging methods
  cacheHit(key) {
    this.info(`Cache hit for key: ${key}`);
  }

  cacheMiss(key) {
    this.info(`Cache miss for key: ${key}`);
  }

  cacheSet(key, ttl = null) {
    const message = ttl ? `Cache set for key: ${key} (TTL: ${ttl}s)` : `Cache set for key: ${key}`;
    this.info(message);
  }

  cacheDelete(key) {
    this.info(`Cache deleted for key: ${key}`);
  }

  apiRequest(method, path, statusCode, responseTime = null) {
    const message = `${method} ${path} - ${statusCode}`;
    const data = responseTime ? { responseTime: `${responseTime}ms` } : null;
    this.info(message, data);
  }
}

// Create singleton instance
const logger = new Logger();

export { logger };
