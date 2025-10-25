/**
 * Cache Service Main Application
 * Express server for Redis-based caching API
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

// Import routes
import cacheRoutes from './routes/cacheRoutes.js';

// Import services and utilities
import cacheService from './services/cacheService.js';
import { errorHandler } from './utils/errorHandler.js';
import { logger } from './utils/logger.js';

// Load environment variables
dotenv.config({ path: './config.env' });

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['http://localhost:5173/'] // Add your production domains
    : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5174'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Logging middleware
app.use(morgan('combined', {
  stream: {
    write: (message) => logger.info(message.trim())
  }
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.apiRequest(req.method, req.url, res.statusCode, duration);
  });
  
  next();
});

// Health check endpoint (before cache service initialization)
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Cache service is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API routes
app.use('/cache', cacheRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Redis Cache Service API',
    version: '1.0.0',
    endpoints: {
      health: 'GET /health',
      cache: {
        check: 'GET /cache/check/:key',
        get: 'GET /cache/get/:key',
        set: 'POST /cache/set',
        delete: 'DELETE /cache/delete/:key',
        stats: 'GET /cache/stats',
        keys: 'GET /cache/keys/:pattern',
        ttl: 'GET /cache/ttl/:key',
        mget: 'POST /cache/mget',
        mset: 'POST /cache/mset',
        clear: 'DELETE /cache/clear',
        health: 'GET /cache/health'
      }
    },
    documentation: 'See README.md for detailed API documentation'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`
    },
    timestamp: new Date().toISOString()
  });
});

// Global error handler
app.use(errorHandler);

// Graceful shutdown handler
const gracefulShutdown = async (signal) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  
  try {
    // Close cache service connection
    await cacheService.disconnect();
    logger.info('Cache service disconnected');
    
    // Close server
    server.close(() => {
      logger.info('Server closed');
      process.exit(0);
    });
  } catch (error) {
    logger.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Initialize cache service and start server
const startServer = async () => {
  try {
    // Initialize cache service
    logger.info('Initializing cache service...');
    await cacheService.initialize();
    
    // Start server
    const server = app.listen(PORT, () => {
      logger.info(`🚀 Cache service running on port ${PORT}`);
      logger.info(`📚 API Documentation: http://localhost:${PORT}`);
      logger.info(`🏥 Health Check: http://localhost:${PORT}/health`);
      logger.info(`🔍 Cache Health: http://localhost:${PORT}/cache/health`);
      logger.info(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    });

    // Store server reference for graceful shutdown
    global.server = server;
    
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Start the server
startServer();

export default app;
