# Backend Scripts Documentation

This folder contains essential utility scripts for the HeadsApp backend.

## 📁 Clean Architecture Structure

### `database/` - Database Setup Scripts
Essential scripts for database initialization and testing.

- **`seed-events.js`** - Seed sample events into database for testing purposes

**Usage:**
```bash
node scripts/database/seed-events.js
```

## 🚀 Quick Commands

### Database Operations
```bash
# Seed sample events for testing
node scripts/database/seed-events.js

# Standard Prisma commands
npm run prisma:migrate
npm run prisma:generate
npm run prisma:studio
npm run prisma:seed
```

## 📝 Notes

This scripts folder has been cleaned to maintain a minimal, production-ready architecture. 
- Only essential scripts are kept
- One-time migration scripts have been removed
- Development debug tools have been removed
- MongoDB setup scripts have been removed (setup is complete)

For production deployment, ensure you run proper Prisma migrations instead of utility scripts.

### MongoDB Setup
```powershell
# Setup replica set (recommended)
.\scripts\mongodb\setup-mongodb-replicaset-simple.ps1
```

### Testing
```bash
# Test server
node scripts/test/test-server.js

# Start dev server
npm run dev
```

## ⚠️ Important Notes

- Always backup your database before running migration scripts
- MongoDB replica set is required for Prisma transactions
- Test scripts should be run in development environment only
- Some scripts may require admin/elevated privileges

## 📝 Adding New Scripts

When adding new scripts, place them in the appropriate folder:
- Database operations → `database/`
- Development tools → `dev/`
- MongoDB setup → `mongodb/`
- Tests → `test/`

Follow the naming convention: use kebab-case for script names.
