# Build Checklist - Getting to MVP

## Pre-Build Setup

### Environment
- [ ] Node.js 18+ installed
- [ ] PostgreSQL 12+ installed and running
- [ ] Redis installed and running
- [ ] Environment variables configured (.env file)

### Database
- [ ] Database created (`lifepact_db`)
- [ ] Migrations run successfully
- [ ] Test users created
- [ ] Database connection tested

### Dependencies
- [ ] Backend dependencies installed (`npm install`)
- [ ] Frontend dependencies installed (`cd client && npm install`)
- [ ] No dependency conflicts

## Build Verification

### Backend
- [ ] TypeScript compiles without errors (`npm run build:server`)
- [ ] Server starts successfully (`npm run dev:server`)
- [ ] Health check endpoint responds (`GET /health`)
- [ ] Database connection works
- [ ] Redis connection works

### Frontend
- [ ] TypeScript compiles without errors (`cd client && npm run build`)
- [ ] Frontend starts successfully (`cd client && npm run dev`)
- [ ] No console errors
- [ ] Routes load correctly

### Integration
- [ ] Backend and frontend run simultaneously (`npm run dev`)
- [ ] API calls from frontend work
- [ ] Authentication flow works
- [ ] CORS configured correctly

## Core Functionality Tests

### Authentication
- [ ] Can log in as provider
- [ ] Can log in as advisor
- [ ] JWT token generated correctly
- [ ] Protected routes require authentication
- [ ] Logout works

### SOAP Notes (Provider)
- [ ] Can create SOAP note
- [ ] Can view own SOAP notes
- [ ] Can update SOAP note
- [ ] Can share note with advisor
- [ ] Can finalize note

### SOAP Notes (Advisor)
- [ ] Receives notification when note shared
- [ ] Can view shared note
- [ ] Sees filtered view (no exact lab values)
- [ ] Can add wellness advisor notes
- [ ] Cannot see unshared notes

### Tasks
- [ ] Tasks created when assigned in SOAP note
- [ ] Advisor sees assigned tasks
- [ ] Can update task status
- [ ] Provider notified when task completed

### Data Filtering
- [ ] Advisor sees status indicators, not exact values
- [ ] Advisor cannot see detailed diagnoses
- [ ] Provider sees full data
- [ ] Filtering works correctly

## Security Checks

- [ ] Authentication required for all endpoints
- [ ] Role-based access control enforced
- [ ] Data filtering applied correctly
- [ ] Audit logs created
- [ ] No sensitive data in error messages
- [ ] Passwords hashed (not plain text)

## Next Steps After Build

1. **Test the application**
   - Create a SOAP note as provider
   - Share with advisor
   - Verify advisor sees filtered view
   - Complete a task as advisor

2. **Fix any issues**
   - Check server logs
   - Check browser console
   - Verify database queries
   - Test API endpoints

3. **Enhance functionality**
   - Add more form fields
   - Improve UI/UX
   - Add error handling
   - Add loading states

4. **Prepare for deployment**
   - Set up production environment variables
   - Configure production database
   - Set up monitoring
   - Prepare deployment scripts

## Common Issues & Solutions

### Database Connection Failed
- Check PostgreSQL is running
- Verify DATABASE_URL in .env
- Check database exists
- Verify user permissions

### Redis Connection Failed
- Check Redis is running
- Verify REDIS_URL in .env
- Test connection: `redis-cli ping`

### Port Already in Use
- Change PORT in .env
- Or kill process: `lsof -ti:3000 | xargs kill`

### TypeScript Errors
- Run `npm run typecheck`
- Fix type errors
- Ensure all imports are correct

### Frontend Build Errors
- Check client/package.json
- Ensure Tailwind is installed
- Check Vite configuration

## Success Criteria

✅ All checklist items completed
✅ Application runs without errors
✅ Core workflows functional
✅ Security measures in place
✅ Ready for testing and refinement
