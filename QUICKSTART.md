# Quick Start Guide

## Prerequisites Check
- ✅ Node.js >= 18.0.0
- ✅ MongoDB running locally or connection string ready
- ✅ Redis running locally (for background jobs)

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Configure Environment Variables

Create a `.env` file in the root directory:

```bash
# Copy from example
Copy-Item .env.example .env
```

Edit `.env` with your configuration (minimum required):

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/lms_db
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters-long-12345
JWT_REFRESH_SECRET=your-super-secret-refresh-key-minimum-32-characters-long-12345
```

## Step 3: Start Services

### Option A: Using Docker (Recommended)
This starts MongoDB, Redis, API, and Workers automatically:

```bash
docker-compose up
```

### Option B: Manual Setup
Make sure MongoDB and Redis are running, then:

**Terminal 1 - API Server:**
```bash
npm run dev
```

**Terminal 2 - Background Workers (Optional):**
```bash
npm run start:worker
```

## Step 4: Verify Installation

Once running, check:
- 🌐 API: http://localhost:5000/health
- 📚 API Docs: http://localhost:5000/api-docs

## Quick Test

Create a test user:

```bash
curl -X POST http://localhost:5000/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test@1234",
    "firstName": "Test",
    "lastName": "User"
  }'
```

## Common Issues

### "Cannot connect to MongoDB"
- Ensure MongoDB is running: `mongod` or use Docker
- Check MONGODB_URI in .env

### "Cannot connect to Redis"
- Ensure Redis is running: `redis-server` or use Docker
- Check REDIS_HOST and REDIS_PORT in .env

### TypeScript errors
- Run: `npm run typecheck` to see all type errors
- Run: `npm run lint:fix` to auto-fix linting issues

## Development Commands

```bash
# Run in development mode with hot reload
npm run dev

# Build for production
npm run build

# Run production build
npm start

# Run tests
npm test

# Run with Docker
npm run docker:dev
```

## Next Steps

1. Explore API documentation at http://localhost:5000/api-docs
2. Read the full README.md for detailed information
3. Check out example API calls in API_EXAMPLES.md (if created)

Happy coding! 🚀
