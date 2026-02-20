# Backend Scripts Documentation

This folder contains utility scripts for development, database management, and testing.

## 📁 Folder Structure

### `database/` - Database Management Scripts
Scripts for database migrations, fixes, and data management.

- **`migrate_db.js`** - Database migration script
- **`migrate-users.js`** - User data migration
- **`hash_existing_passwords.js`** - Hash plain text passwords in database
- **`fix-emailverified.js`** - Fix email verification status
- **`fix-role-typo.js`** - Fix role field typos
- **`fix_lab_links.js`** - Fix laboratory links
- **`force-fix-users.js`** - Force fix user data issues
- **`seed-events.js`** - Seed sample events into database (for testing)

**Usage:**
```bash
node scripts/database/migrate_db.js
node scripts/database/hash_existing_passwords.js
node scripts/database/seed-events.js
```

### `dev/` - Development Tools
Utility scripts for checking data and debugging during development.

- **`check_labs.js`** - Check laboratory data
- **`check_roles.js`** - Check user roles
- **`check-emailverified.js`** - Check email verification status
- **`activate_labs.js`** - Activate laboratories
- **`create-lab.js`** - Create new laboratory
- **`debug-labs.js`** - Debug laboratory issues

**Usage:**
```bash
node scripts/dev/check_labs.js
node scripts/dev/create-lab.js
```

### `mongodb/` - MongoDB Setup Scripts
Scripts for setting up MongoDB replica sets and configuration.

- **`init-replica-set.js`** - Initialize MongoDB replica set
- **`configure-mongodb-replica.ps1`** - Configure MongoDB replica set (PowerShell)
- **`setup-mongodb-replica.ps1`** - Setup MongoDB replica set (PowerShell)
- **`setup-mongodb-replicaset-simple.ps1`** - Simplified setup script
- **`mongod.cfg.new`** - MongoDB configuration file

**Usage:**
```powershell
# Windows PowerShell
.\scripts\mongodb\setup-mongodb-replicaset-simple.ps1

# Or with Node.js
node scripts/mongodb/init-replica-set.js
```

### `test/` - Test Scripts
Scripts for testing API and server functionality.

- **`test-server.js`** - Test server startup
- **`test-api.ps1`** - API endpoint tests (PowerShell)

**Usage:**
```bash
node scripts/test/test-server.js
```

```powershell
.\scripts\test\test-api.ps1
```

## 🚀 Quick Commands

### Database Operations
```bash
# Migrate database
npm run prisma:migrate

# Hash passwords
node scripts/database/hash_existing_passwords.js

# Fix user data
node scripts/database/force-fix-users.js
```

### Development
```bash
# Check laboratories
node scripts/dev/check_labs.js

# Create new lab
node scripts/dev/create-lab.js

# Debug labs
node scripts/dev/debug-labs.js
```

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
