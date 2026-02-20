# HeadsApp - VeriLab Platform

A comprehensive medical declaration management platform with authentication, email verification, and role-based access control.

## 🚀 Features

### Authentication & Security
- ✅ **User Registration** with email verification (6-digit code)
- ✅ **Secure Login** with JWT authentication
- ✅ **Password Reset** with email validation
- ✅ **Failed Login Tracking** - Security alerts after 3 failed attempts
- ✅ **Account Locking** - Automatic 30-minute lock after 5 failed attempts
- ✅ **Field-Level Validation** with real-time error display
- ✅ **Role-Based Navigation** (Laboratory, Participant, Administrator)

### User Interface
- ✅ Modern, responsive design with Tailwind CSS
- ✅ Professional form validation with inline error messages
- ✅ Compact, mobile-friendly layouts
- ✅ Visual feedback for user actions
- ✅ Password strength indicators

## 🛠️ Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development
- **Tailwind CSS** for styling
- **Shadcn/UI** components
- **React Router DOM** for navigation
- **Axios** for API calls

### Backend
- **Node.js** v24.8.0
- **Express.js** framework
- **Prisma ORM** with MongoDB
- **JWT** authentication
- **Bcrypt** password hashing
- **Nodemailer** for email notifications

### Database
- **MongoDB** with replica set configuration
- Prisma schema with role-based models

## 📋 Prerequisites

- Node.js v24.8.0 or higher
- MongoDB (with replica set enabled)
- Gmail account for email notifications (or other SMTP service)

## 🔧 Installation

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd HeadsApp
```

### 2. Backend Setup

```bash
cd backend
npm install

# Generate Prisma Client
npx prisma generate
```

### 3. Backend Environment Variables

Create `.env` file in the `backend` directory:

```env
# Server Configuration
PORT=5001
NODE_ENV=development

# Database
DATABASE_URL="mongodb://localhost:27017/headsapp?replicaSet=rs0"

# JWT
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRES_IN=7d

# Email Configuration (Gmail)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-specific-password
EMAIL_FROM=your-email@gmail.com

# Frontend URL
FRONTEND_URL=http://localhost:8080
```

### 4. Frontend Setup

```bash
cd frontend
npm install
```

### 5. MongoDB Replica Set Configuration

Run the PowerShell script to configure MongoDB:

```powershell
cd backend/scripts/mongodb
.\setup-mongodb-replicaset-simple.ps1
```

For detailed MongoDB setup instructions, see [backend/docs/MONGODB_REPLICA_SET_SETUP.md](backend/docs/MONGODB_REPLICA_SET_SETUP.md)

## 🚀 Running the Application

### Start Backend Server
```bash
cd backend
npm start
```
Backend will run on: http://localhost:5001

### Start Frontend Development Server
```bash
cd frontend
npm run dev
```
Frontend will run on: http://localhost:8080

## 📁 Project Structure

```
HeadsApp/
├── backend/                      # Node.js + Express API
│   ├── src/
│   │   ├── config/              # Configuration files
│   │   │   ├── database.js      # Prisma client
│   │   │   ├── jwt.js           # JWT utilities
│   │   │   ├── passport.js      # OAuth configuration
│   │   │   └── email.js         # Email templates
│   │   ├── controllers/         # Request handlers (business logic)
│   │   │   ├── authController.js
│   │   │   ├── eventController.js
│   │   │   ├── userController.js
│   │   │   ├── eventRegistrationController.js
│   │   │   └── sponsorshipController.js
│   │   ├── middleware/          # Express middleware
│   │   │   ├── auth.js          # JWT & role checks
│   │   │   ├── validation.js    # Input validation
│   │   │   └── errorHandler.js  # Error handling
│   │   ├── routes/              # API route definitions
│   │   │   ├── authRoutes.js
│   │   │   ├── oauthRoutes.js
│   │   │   ├── eventRoutes.js
│   │   │   ├── userRoutes.js
│   │   │   └── sponsorshipRoutes.js
│   │   └── app.js               # Express app entry
│   ├── prisma/
│   │   └── schema.prisma        # Database schema
│   ├── scripts/                 # Utility scripts
│   │   ├── database/            # DB migrations & fixes
│   │   ├── dev/                 # Development tools
│   │   ├── mongodb/             # MongoDB setup
│   │   └── test/                # Test scripts
│   ├── docs/                    # Documentation
│   ├── .env                     # Environment variables
│   └── package.json
│
├── frontend/                     # React + TypeScript SPA
│   ├── src/
│   │   ├── components/
│   │   │   └── ui/              # Shadcn UI components
│   │   ├── contexts/
│   │   │   └── AuthContext.tsx  # Auth state provider
│   │   ├── lib/
│   │   │   └── api/             # API functions (events, users, etc.)
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── ForgotPassword.tsx
│   │   │   ├── VerifyEmail.tsx
│   │   │   └── ...              # Other pages
│   │   └── main.tsx             # React app entry
│   ├── public/
│   └── package.json
│
├── docs/                         # Root-level documentation
│   ├── AUTH_FLOWS_DOCUMENTATION.md
│   ├── GOOGLE_OAUTH_SETUP.md
│   └── ...
│
└── README.md                     # This file
```

> **Architecture Note**: This project follows a clean MVC pattern without an additional service layer.
> Business logic resides in controllers for simplicity and maintainability.

## 🔐 User Roles

### LABORATOIRE (Laboratory)
- Access: `/dashboard`
- Manage medical declarations and reports

### PARTICIPANT
- Access: `/participant/events`
- View and manage participation in events

### ADMINISTRATEUR (Administrator)
- Access: `/admin/dashboard`
- Full system administration access

## 📧 Email Features

### Verification Code
- 6-digit code sent on registration
- 10-minute expiration time
- Required before first login

### Password Reset
- Validates email existence before sending
- Secure reset token with expiration

### Security Alerts
- Email sent after 3 failed login attempts
- Professional HTML template with security recommendations

## 🔒 Security Features

### Password Requirements
- Minimum 6 characters
- At least 1 lowercase letter
- At least 1 uppercase letter
- At least 1 number

### Failed Login Protection
- Tracks failed attempts in database
- Displays remaining attempts to user
- Sends security alert email after 3 attempts
- Locks account for 30 minutes after 5 attempts
- Auto-resets counter on successful login

### Field Validation
- Real-time validation on all forms
- Visual error indicators (red borders)
- Specific error messages for each field type
- Client-side and server-side validation

## 🎨 UI/UX Features

- Compact form designs (no scrolling required)
- Professional gradient backgrounds
- Responsive layouts for all devices
- Visual feedback for all user actions
- Loading states and animations
- Password visibility toggles
- "Remember me" functionality

## 🧪 Testing

Access the test endpoints:
- Backend health: http://localhost:5001/
- Frontend: http://localhost:8080/

## 📝 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/verify-email` - Email verification
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is private and proprietary.

## 👥 Authors

- **HeadsApp Team**

## 🙏 Acknowledgments

- Shadcn/UI for beautiful components
- Prisma for excellent ORM
- MongoDB for flexible database
- Tailwind CSS for utility-first styling

---

© 2025 HeadsApp - All rights reserved
