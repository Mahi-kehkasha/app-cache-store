# 🚀 Quick Start Guide

## Prerequisites

1. **Install Redis Server:**
   ```bash
   # Windows (Chocolatey)
   choco install redis-64
   
   # macOS (Homebrew)
   brew install redis
   
   # Linux (Ubuntu/Debian)
   sudo apt-get install redis-server
   ```

2. **Start Redis Server:**
   ```bash
   # Windows
   redis-server
   
   # macOS
   brew services start redis
   
   # Linux
   sudo systemctl start redis
   ```

## Installation & Setup

1. **Install Dependencies:**
   ```bash
   cd cache-service
   npm install
   ```

2. **Start the Service:**
   ```bash
   # Development mode (with auto-reload)
   npm run dev
   
   # Production mode
   npm start
   
   # Or use the batch files (Windows)
   start-dev.bat  # Development
   start.bat      # Production
   ```

3. **Verify Service is Running:**
   - Open browser: `http://localhost:3001`
   - Health check: `http://localhost:3001/health`
   - Cache health: `http://localhost:3001/cache/health`

## Quick Test

```bash
# Test with cURL
curl -X GET http://localhost:3001/health

# Set a value
curl -X POST http://localhost:3001/cache/set \
  -H "Content-Type: application/json" \
  -d '{"key": "test", "value": {"message": "Hello!"}, "ttl": 600}'

# Get the value
curl -X GET http://localhost:3001/cache/get/test
```

## Postman Testing

1. **Import Collection:**
   - File: `postman/Cache_Service_API.postman_collection.json`
   - Environment: `postman/Cache_Service_Environment.postman_environment.json`

2. **Set Environment Variables:**
   - `base_url`: `http://localhost:3001`

3. **Run Tests:**
   - Start with "Health & Status" folder
   - Then "Basic Cache Operations"
   - Finally "Advanced Operations"

## Integration Example

```javascript
// Frontend integration
const cacheEstimation = async (projectData) => {
  const cacheKey = `cost_estimate:${JSON.stringify(projectData)}`;
  
  try {
    // Check cache first
    const response = await fetch(`http://localhost:3001/cache/get/${encodeURIComponent(cacheKey)}`);
    
    if (response.ok) {
      const { data } = await response.json();
      return data.value; // Return cached result
    }
  } catch (error) {
    console.log('Cache miss, calculating...');
  }
  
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
};
```

## Troubleshooting

### Redis Connection Issues
- Ensure Redis server is running: `redis-cli ping`
- Check Redis URL in `config.env`
- Verify port 6379 is not blocked

### Port Already in Use
- Change PORT in `config.env`
- Kill existing process: `lsof -ti:3001 | xargs kill`

### Module Import Errors
- Ensure Node.js version >= 16
- Run `npm install` to install dependencies
- Check file paths and imports

## Next Steps

1. **Test all endpoints** using Postman collection
2. **Integrate with your frontend** using the provided examples
3. **Configure production settings** in `config.env`
4. **Set up monitoring** using the health check endpoints
5. **Scale horizontally** by running multiple instances behind a load balancer

## Support

- Check logs in console for detailed error messages
- Use health check endpoints for monitoring
- Review README.md for complete documentation
- Test with Postman collection for API validation
