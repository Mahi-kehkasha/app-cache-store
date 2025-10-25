/**
 * Response utility functions for consistent API responses
 */

/**
 * Send success response
 */
export const sendSuccess = (res, data = null, message = 'Success', statusCode = 200) => {
  const response = {
    success: true,
    message,
    timestamp: new Date().toISOString(),
    ...(data && { data })
  };

  res.status(statusCode).json(response);
};

/**
 * Send error response
 */
export const sendError = (res, message = 'Error', statusCode = 500, code = 'ERROR') => {
  const response = {
    success: false,
    error: {
      code,
      message
    },
    timestamp: new Date().toISOString()
  };

  res.status(statusCode).json(response);
};

/**
 * Send validation error response
 */
export const sendValidationError = (res, message = 'Validation failed', field = null) => {
  const response = {
    success: false,
    error: {
      code: 'VALIDATION_ERROR',
      message,
      ...(field && { field })
    },
    timestamp: new Date().toISOString()
  };

  res.status(400).json(response);
};

/**
 * Send not found response
 */
export const sendNotFound = (res, message = 'Resource not found') => {
  const response = {
    success: false,
    error: {
      code: 'NOT_FOUND',
      message
    },
    timestamp: new Date().toISOString()
  };

  res.status(404).json(response);
};

/**
 * Send cache hit response
 */
export const sendCacheHit = (res, data, key) => {
  const response = {
    success: true,
    message: 'Cache hit',
    data: {
      key,
      value: data,
      cached: true
    },
    timestamp: new Date().toISOString()
  };

  res.status(200).json(response);
};

/**
 * Send cache miss response
 */
export const sendCacheMiss = (res, data, key) => {
  const response = {
    success: true,
    message: 'Cache miss - data fetched and cached',
    data: {
      key,
      value: data,
      cached: false
    },
    timestamp: new Date().toISOString()
  };

  res.status(200).json(response);
};

/**
 * Send cache set response
 */
export const sendCacheSet = (res, key, ttl = null) => {
  const response = {
    success: true,
    message: 'Data cached successfully',
    data: {
      key,
      ttl,
      cached: true
    },
    timestamp: new Date().toISOString()
  };

  res.status(201).json(response);
};

/**
 * Send cache check response
 */
export const sendCacheCheck = (res, key, exists) => {
  const response = {
    success: true,
    message: exists ? 'Key exists in cache' : 'Key does not exist in cache',
    data: {
      key,
      exists
    },
    timestamp: new Date().toISOString()
  };

  res.status(200).json(response);
};
