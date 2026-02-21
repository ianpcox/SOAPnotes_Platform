# Quick Start Guide

## 🚀 Get Running in 5 Minutes

### 1. Install Dependencies
```bash
npm install
cd client && npm install && cd ..
```

### 2. Start Database Services
```bash
# Using Docker (recommended)
docker-compose up -d postgres redis

# Or start manually:
# - PostgreSQL on port 5432
# - Redis on port 6379
```

### 3. Set Up Database
```bash
# Create database
createdb lifepact_db

# Run migrations
psql -U postgres -d lifepact_db -f database_migrations.sql
psql -U postgres -d lifepact_db -f src/database/migrations/001_create_notifications_table.sql

# Create test users (password: 'password' for all)
psql -U postgres -d lifepact_db -f scripts/create-test-users.sql
```

### 4. Configure Environment
```bash
cp .env.example .env
# Edit .env with your database credentials
```

### 5. Start Development Servers
```bash
npm run dev
```

This starts:
- Backend API on http://localhost:3000
- Frontend on http://localhost:3001

### 6. Test the Application

1. **Login as Provider**
   - Go to http://localhost:3001/login
   - Email: `provider@lifepact.com`
   - Password: `password`

2. **Create a SOAP Note**
   - Click "New SOAP Note"
   - Fill in the form
   - Create the note

3. **Login as Advisor**
   - Logout and login as `advisor@lifepact.com`
   - View shared notes
   - See filtered data

## 📁 Project Structure

```
.
├── src/              # Backend (Node.js/Express/TypeScript)
├── client/           # Frontend (React/TypeScript/Vite)
├── tests/            # Test files
└── scripts/          # Utility scripts
```

## 🧪 Test Credentials

- **Provider:** provider@lifepact.com / password
- **Advisor:** advisor@lifepact.com / password
- **Patient:** patient@example.com / password

## 🔧 Troubleshooting

**Database connection error?**
- Check PostgreSQL is running: `pg_isready`
- Verify DATABASE_URL in .env

**Port already in use?**
- Change PORT in .env
- Or: `lsof -ti:3000 | xargs kill`

**Module not found?**
- Run `npm install` again
- Delete node_modules and reinstall

## 📚 Next Steps

- Read [SETUP.md](./SETUP.md) for detailed setup
- Check [docs/implementation/IMPLEMENTATION_STATUS.md](./docs/implementation/IMPLEMENTATION_STATUS.md) for what's implemented
- Review [docs/implementation/BUILD_CHECKLIST.md](./docs/implementation/BUILD_CHECKLIST.md) before deployment
