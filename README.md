# Redis Cache Service

A modular, Redis-based backend caching system for the cost estimator application. This service provides a clean API for caching operations and is designed to be reusable for future integration with ChatGPT components.

## 🏗️ Architecture

```
/cache-service
├── /src
│   ├── /routes          → API endpoint definitions
│   ├── /controllers     → Business logic for each route
│   ├── /services        → Redis caching functions
│   ├── /config          → Redis connection setup
│   ├── /utils           → Helper functions (logging, error handling)
│   └── app.js           → Main Express application
├── package.json
├── config.env           → Environment configuration
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- Node.js (v16 or higher)
- Redis server running on localhost:6379

### Installation

1. **Install dependencies:**
   ```bash
   cd cache-service
   npm install
   ```

2. **Start Redis server:**
   ```bash
   # Windows (if installed via Chocolatey)
   redis-server
   
   # macOS (if installed via Homebrew)
   brew services start redis
   
   # Linux
   sudo systemctl start redis
   ```

3. **Configure environment:**
   ```bash
   # Copy and edit the configuration file
   cp config.env .env
   ```

4. **Start the service:**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

The service will start on `http://localhost:3001`

## 📚 API Endpoints

### Health & Status

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Service health check |
| GET | `/cache/health` | Cache service health check |
| GET | `/cache/stats` | Cache statistics |

### Basic Cache Operations

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/cache/check/:key` | Check if key exists |
| GET | `/cache/get/:key` | Get value by key |
| POST | `/cache/set` | Set value in cache |
| DELETE | `/cache/delete/:key` | Delete key from cache |

### Advanced Operations

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/cache/keys/:pattern` | Get keys matching pattern |
| GET | `/cache/ttl/:key` | Get TTL for a key |
| POST | `/cache/mget` | Get multiple values |
| POST | `/cache/mset` | Set multiple values |
| DELETE | `/cache/clear` | Clear all cache data |

## 🧪 Testing with Postman

### Import Postman Collection

1. **Download the collection:**
   ```bash
   # The collection is included in the repository
   # Import: cache-service/postman/Cache_Service_API.postman_collection.json
   ```

2. **Set up environment variables:**
   - `base_url`: `http://localhost:3001`
   - `test_key`: `test_key_123`
   - `test_value`: `{"message": "Hello Cache!"}`

### Manual Testing with cURL

#### 1. Health Check
```bash
curl -X GET http://localhost:3001/health
```

#### 2. Check if Key Exists
```bash
curl -X GET http://localhost:3001/cache/check/test_key_123
```

#### 3. Set Value in Cache
```bash
curl -X POST http://localhost:3001/cache/set \
  -H "Content-Type: application/json" \
  -d '{
    "key": "test_key_123",
    "value": {"message": "Hello Cache!", "timestamp": "2024-01-01T00:00:00Z"},
    "ttl": 600
  }'
```

#### 4. Get Value from Cache
```bash
curl -X GET http://localhost:3001/cache/get/test_key_123
```

#### 5. Get Cache Statistics
```bash
curl -X GET http://localhost:3001/cache/stats
```

#### 6. Set Multiple Values
```bash
curl -X POST http://localhost:3001/cache/mset \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "user:1": {"name": "John Doe", "email": "john@example.com"},
      "user:2": {"name": "Jane Smith", "email": "jane@example.com"}
    },
    "ttl": 300
  }'
```

#### 7. Get Multiple Values
```bash
curl -X POST http://localhost:3001/cache/mget \
  -H "Content-Type: application/json" \
  -d '{
    "keys": ["user:1", "user:2", "user:3"]
  }'
```

#### 8. Get Keys by Pattern
```bash
curl -X GET http://localhost:3001/cache/keys/user:*
```

#### 9. Get TTL for Key
```bash
curl -X GET http://localhost:3001/cache/ttl/test_key_123
```

#### 10. Delete Key
```bash
curl -X DELETE http://localhost:3001/cache/delete/test_key_123
```

#### 11. Clear All Cache
```bash
curl -X DELETE http://localhost:3001/cache/clear
```

## 📋 Request/Response Examples

### Set Value Request
```json
POST /cache/set
{
  "key": "cost_estimate:user123:project456",
  "value": {
    "totalCost": 150000,
    "breakdown": {
      "materials": 80000,
      "labor": 50000,
      "overhead": 20000
    },
    "timestamp": "2024-01-01T12:00:00Z"
  },
  "ttl": 600
}
```

### Set Value Response
```json
{
  "success": true,
  "message": "Data cached successfully",
  "data": {
    "key": "cost_estimate:user123:project456",
    "ttl": 600,
    "cached": true
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

### Get Value Response (Cache Hit)
```json
{
  "success": true,
  "message": "Cache hit",
  "data": {
    "key": "cost_estimate:user123:project456",
    "value": {
      "totalCost": 150000,
      "breakdown": {
        "materials": 80000,
        "labor": 50000,
        "overhead": 20000
      },
      "timestamp": "2024-01-01T12:00:00Z"
    },
    "cached": true
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Key must be a non-empty string",
    "field": "key"
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

## ⚙️ Configuration

### Environment Variables

Create a `.env` file in the cache-service directory:

```env
# Redis Configuration
REDIS_URL=redis://localhost:6379

# Server Configuration
PORT=3001
NODE_ENV=development

# Cache Configuration
DEFAULT_CACHE_TTL=600
MAX_CACHE_SIZE=1000
```

### Redis Configuration

The service connects to Redis with the following default settings:
- **Host**: localhost
- **Port**: 6379
- **Reconnection Strategy**: Exponential backoff (max 10 retries)
- **Default TTL**: 600 seconds (10 minutes)

## 🔧 Integration with Cost Estimator

### Frontend Integration

```javascript
// Example: Cache cost estimation results
const cacheEstimation = async (projectData) => {
  const cacheKey = `cost_estimate:${JSON.stringify(projectData)}`;
  
  try {
    // Check if cached
    const checkResponse = await fetch(`http://localhost:3001/cache/check/${encodeURIComponent(cacheKey)}`);
    const { data: { exists } } = await checkResponse.json();
    
    if (exists) {
      // Get cached result
      const getResponse = await fetch(`http://localhost:3001/cache/get/${encodeURIComponent(cacheKey)}`);
      const { data: { value } } = await getResponse.json();
      return value;
    } else {
      // Calculate new result
      const result = await calculateEstimation(projectData);
      
      // Cache the result
      await fetch('http://localhost:3001/cache/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: cacheKey,
          value: result,
          ttl: 600 // 10 minutes
        })
      });
      
      return result;
    }
  } catch (error) {
    console.error('Cache error:', error);
    // Fallback to direct calculation
    return await calculateEstimation(projectData);
  }
};
```

### Backend Integration

```javascript
// Example: Express middleware for caching
const cacheMiddleware = (ttl = 600) => {
  return async (req, res, next) => {
    const cacheKey = `api:${req.method}:${req.originalUrl}:${JSON.stringify(req.body)}`;
    
    try {
      // Try to get from cache
      const response = await fetch(`http://localhost:3001/cache/get/${encodeURIComponent(cacheKey)}`);
      
      if (response.ok) {
        const { data: { value } } = await response.json();
        return res.json(value);
      }
    } catch (error) {
      // Continue to next middleware if cache fails
    }
    
    // Store original res.json
    const originalJson = res.json.bind(res);
    
    // Override res.json to cache the response
    res.json = (data) => {
      // Cache the response
      fetch('http://localhost:3001/cache/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: cacheKey,
          value: data,
          ttl: ttl
        })
      }).catch(console.error);
      
      // Send original response
      return originalJson(data);
    };
    
    next();
  };
};
```

## 🚨 Error Handling

The service provides comprehensive error handling with standardized error responses:

### Error Types

- **ValidationError** (400): Invalid input parameters
- **NotFoundError** (404): Resource not found
- **CacheError** (500): Cache operation failed
- **RedisConnectionError** (503): Redis connection issues

### Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "field": "field_name" // Only for validation errors
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

## 📊 Monitoring & Logging

### Logging

The service provides structured logging with different levels:
- **INFO**: General information and cache operations
- **WARN**: Warning messages
- **ERROR**: Error messages
- **DEBUG**: Debug information (development only)

### Health Monitoring

- **Service Health**: `GET /health`
- **Cache Health**: `GET /cache/health`
- **Cache Statistics**: `GET /cache/stats`

### Metrics

The cache statistics endpoint provides:
- Connection status
- Database size
- Memory usage
- Default TTL settings

## 🔒 Security

- **Helmet.js**: Security headers
- **CORS**: Configurable cross-origin requests
- **Input Validation**: Comprehensive parameter validation
- **Rate Limiting**: Can be added via middleware
- **Authentication**: Can be added for production use

## 🚀 Production Deployment

### Docker Support

```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
EXPOSE 3001

CMD ["npm", "start"]
```

### Environment Variables for Production

```env
NODE_ENV=production
PORT=3001
REDIS_URL=redis://your-redis-host:6379
DEFAULT_CACHE_TTL=3600
```

### Load Balancing

The service is stateless and can be horizontally scaled behind a load balancer.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.

## 🆘 Troubleshooting

### Common Issues

1. **Redis Connection Failed**
   - Ensure Redis server is running
   - Check Redis URL configuration
   - Verify network connectivity

2. **Port Already in Use**
   - Change PORT in environment variables
   - Kill existing process: `lsof -ti:3001 | xargs kill`

3. **Memory Issues**
   - Monitor Redis memory usage
   - Implement cache eviction policies
   - Set appropriate TTL values

### Debug Mode

Enable debug logging by setting:
```env
NODE_ENV=development
```

This will provide detailed logs for troubleshooting.
