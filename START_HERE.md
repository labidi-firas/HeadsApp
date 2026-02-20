# 🚀 HeadsApp - Quick Start Guide

**Welcome to HeadsApp!** This guide will get you up and running quickly.

## 📚 Documentation Overview

The project has been professionally reorganized. Here's where to find what you need:

### Essential Reading
1. **[README.md](README.md)** - Start here for installation and basic setup
2. **[ARCHITECTURE.md](ARCHITECTURE.md)** - Complete architecture documentation
3. **[BEST_PRACTICES.md](BEST_PRACTICES.md)** - Coding standards and design decisions
4. **[PROJECT_REORGANIZATION.md](PROJECT_REORGANIZATION.md)** - Recent changes summary

### Feature Documentation
- **[AUTH_FLOWS_DOCUMENTATION.md](AUTH_FLOWS_DOCUMENTATION.md)** - Authentication flows
- **[GOOGLE_OAUTH_SETUP.md](GOOGLE_OAUTH_SETUP.md)** - OAuth configuration
- **[EVENT_REGISTRATION_IMPLEMENTATION.md](EVENT_REGISTRATION_IMPLEMENTATION.md)** - Event system

### Backend
- **[backend/README.md](backend/README.md)** - Backend documentation
- **[backend/scripts/README.md](backend/scripts/README.md)** - Utility scripts guide
- **[backend/docs/MONGODB_REPLICA_SET_SETUP.md](backend/docs/MONGODB_REPLICA_SET_SETUP.md)** - MongoDB setup

## ⚡ Quick Start (5 Minutes)

### 1. Prerequisites
```bash
# Verify installations
node --version    # Should be v24.8.0 or higher
mongod --version  # MongoDB should be installed
```

### 2. Backend Setup
```bash
cd backend
npm install
npx prisma generate

# Configure MongoDB replica set (Windows PowerShell as Admin)
cd scripts/mongodb
.\setup-mongodb-replicaset-simple.ps1

# Start backend
cd ../..
npm start    # Runs on http://localhost:5001
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev  # Runs on http://localhost:8080
```

### 4. Create .env Files

**backend/.env:**
```env
PORT=5001
NODE_ENV=development
DATABASE_URL="mongodb://localhost:27017/headsapp?replicaSet=rs0"
JWT_SECRET=your_secret_key_here
JWT_EXPIRES_IN=7d
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
FRONTEND_URL=http://localhost:8080
```

## 🏗️ Project Structure

```
HeadsApp/
├── backend/          # Node.js + Express API
│   ├── src/         # Application code (controllers, routes, middleware)
│   ├── prisma/      # Database schema
│   ├── scripts/     # Utility scripts (organized by purpose)
│   └── docs/        # Backend documentation
│
├── frontend/        # React + TypeScript SPA
│   ├── src/
│   │   ├── components/  # UI components
│   │   ├── pages/       # Page components
│   │   ├── lib/api/     # API functions (no service layer!)
│   │   └── contexts/    # React contexts
│   └── public/
│
└── docs/            # Root-level documentation
```

## 🎯 Key Architecture Decisions

### ✅ No Service Layer
- **Backend**: Controllers handle business logic directly
- **Frontend**: Functional API layer in `lib/api/` instead of services
- **Why**: Simpler architecture, easier to maintain

### ✅ Organized Scripts
- **database/**: DB migrations and fixes
- **dev/**: Development tools (check labs, create lab, etc.)
- **mongodb/**: MongoDB configuration scripts
- **test/**: Test scripts

### ✅ Clean Codebase
- All `.old` and `.new` files removed
- Debug artifacts deleted
- Clear folder structure by purpose

## 🔐 User Roles

- **ADMINISTRATEUR**: Full system access
- **LABORATOIRE**: Manage sponsorship requests, view events
- **PARTICIPANT**: Register for events, view registrations

## 🛠️ Common Tasks

### Database Scripts
```bash
cd backend/scripts/database

# Migrate database
node migrate_db.js

# Fix email verification
node fix-emailverified.js
```

### Development Tools
```bash
cd backend/scripts/dev

# Check labs
node check_labs.js

# Check roles
node check_roles.js

# Activate labs
node activate_labs.js

# Create new lab
node create-lab.js
```

### Testing
```bash
cd backend/scripts/test

# Test server
node test-server.js

# Test API (PowerShell)
.\test-api.ps1
```

## 📖 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/verify-email` - Email verification
- `GET /api/auth/me` - Get current user

### Events
- `GET /api/events` - List events
- `POST /api/events` - Create event (Admin only)
- `PUT /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event

### Users
- `GET /api/users` - List users (Admin only)
- `GET /api/users/:id` - Get user details
- `PUT /api/users/:id` - Update user

## 🐛 Troubleshooting

### MongoDB Replica Set Error
```
Error: Transaction failed
```
**Solution:** Run MongoDB setup script
```powershell
cd backend/scripts/mongodb
.\setup-mongodb-replicaset-simple.ps1
```

### Port Already in Use
```
Error: Port 5001 already in use
```
**Solution:** Kill the process or change port in `.env`

### CORS Error
```
Access blocked by CORS policy
```
**Solution:** Verify `FRONTEND_URL` in backend `.env` matches frontend URL

## 📚 Learn More

### Architecture
- [ARCHITECTURE.md](ARCHITECTURE.md) - Complete technical documentation
- [BEST_PRACTICES.md](BEST_PRACTICES.md) - Coding standards

### Features
- [AUTH_FLOWS_DOCUMENTATION.md](AUTH_FLOWS_DOCUMENTATION.md) - Auth implementation
- [EVENT_REGISTRATION_IMPLEMENTATION.md](EVENT_REGISTRATION_IMPLEMENTATION.md) - Event system

### Migration Guides
- [GUIDE_MIGRATION_AUTH.md](GUIDE_MIGRATION_AUTH.md) - Authentication migration
- [PROJECT_REORGANIZATION.md](PROJECT_REORGANIZATION.md) - Recent reorganization

## 🎓 New Developer Checklist

- [ ] Read [README.md](README.md) for installation
- [ ] Review [ARCHITECTURE.md](ARCHITECTURE.md) for structure
- [ ] Check [BEST_PRACTICES.md](BEST_PRACTICES.md) for coding standards
- [ ] Set up local environment (backend + frontend)
- [ ] Configure MongoDB replica set
- [ ] Test API with Postman collection ([backend/docs/](backend/docs/))
- [ ] Run a dev script from [backend/scripts/](backend/scripts/)
- [ ] Review code style in existing files

## 🤝 Contributing

1. Follow naming conventions in [BEST_PRACTICES.md](BEST_PRACTICES.md)
2. No service layer - put logic in controllers
3. Organize scripts by purpose in `backend/scripts/`
4. Update documentation when adding features
5. Write self-documenting code with clear names

## ✅ Project Status

- ✅ Architecture: Clean & Professional
- ✅ Documentation: Comprehensive
- ✅ Backend: Organized and simplified
- ✅ Frontend: Functional API layer
- ✅ Scripts: Categorized by purpose
- ✅ Tests: Organized in scripts/test/

## 📞 Getting Help

1. **Documentation**: Check relevant .md files above
2. **Scripts**: See [backend/scripts/README.md](backend/scripts/README.md)
3. **API**: Import Postman collection from [backend/docs/](backend/docs/)
4. **Architecture**: Review [ARCHITECTURE.md](ARCHITECTURE.md)

---

**Ready to code?** Start with [README.md](README.md) for detailed installation steps!

**Last Updated:** January 2025  
**Project Version:** 2.0 (Post-Reorganization)
