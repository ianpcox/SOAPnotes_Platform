# Setup Instructions

## Initial Setup

### 1. Install Dependencies

```bash
# Backend dependencies
npm install

# Frontend dependencies
cd client
npm install
cd ..
```

### 2. Database Setup

```bash
# Create PostgreSQL database
createdb lifepact_db

# Run migrations
psql -U postgres -d lifepact_db -f database_migrations.sql

# Run additional migrations if needed
psql -U postgres -d lifepact_db -f src/database/migrations/001_create_notifications_table.sql
```

### 3. Environment Configuration

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your settings:
# - Database credentials
# - Redis connection
# - JWT secret (generate a strong secret)
# - Other configuration
```

### 4. Start Services

**Option A: Using Docker Compose**
```bash
docker-compose up -d postgres redis
npm run dev
```

**Option B: Manual**
```bash
# Start PostgreSQL
# Start Redis
npm run dev
```

### 5. Create Test Users

You'll need to create test users in the database:

```sql
-- Create test provider
INSERT INTO users (id, email, role, first_name, last_name, password_hash)
VALUES (
  'provider-123',
  'provider@lifepact.com',
  'medical_provider',
  'Test',
  'Provider',
  '$2a$10$...' -- Use bcrypt to hash 'password'
);

-- Create test advisor
INSERT INTO users (id, email, role, first_name, last_name, password_hash)
VALUES (
  'advisor-456',
  'advisor@lifepact.com',
  'wellness_advisor',
  'Test',
  'Advisor',
  '$2a$10$...' -- Use bcrypt to hash 'password'
);
```

## Development

### Backend Development
- Server runs on http://localhost:3000
- API endpoints: http://localhost:3000/api/v1
- Hot reload enabled with nodemon

### Frontend Development
- Client runs on http://localhost:3001
- Hot reload enabled with Vite
- Proxies API requests to backend

### Running Tests
```bash
npm test              # All tests
npm run test:unit     # Unit tests only
npm run test:integration  # Integration tests
npm run test:e2e      # E2E tests
```

## Production Build

```bash
npm run build
npm start
```

## Troubleshooting

### Database Connection Issues
- Verify PostgreSQL is running
- Check DATABASE_URL in .env
- Ensure database exists

### Redis Connection Issues
- Verify Redis is running
- Check REDIS_URL in .env

### Port Already in Use
- Change PORT in .env
- Or kill process using the port
