# Authorization System Guide

## Overview

This application uses a robust role-based authorization system with three main components:

1. **JWT Authentication** - Token generation and verification
2. **Role-Based Middleware** - Route-level access control
3. **Prisma Middleware** - Database-level data integrity

---

## Roles

The system supports three user roles:

- `ADMIN` - Full system access
- `LABORATORY` - Laboratory-specific features
- `PARTICIPANT` - Participant/attendee features

---

## 1. JWT Authentication

### Token Generation

```javascript
const { generateTokenAndSetCookie } = require('./config/jwt');

// In your login/register controller
const token = generateTokenAndSetCookie(res, user);
```

**Features:**
- Automatically sets HTTP-only cookie
- 7-day expiration
- Includes user ID and role in payload
- Algorithm: HS256

### Token Verification

```javascript
const { verifyToken } = require('./config/jwt');

// Manually verify a token
const decoded = verifyToken(token);
// Returns: { id: userId, role: userRole }
```

---

## 2. Role-Based Middleware

### Available Middleware Functions

#### `authenticate` / `verifyToken`
Verifies JWT token and attaches user to `req.user`

```javascript
const { authenticate, verifyToken } = require('./middleware/auth');

// Both are the same - use whichever name you prefer
router.get('/protected', authenticate, controller);
router.get('/protected', verifyToken, controller);
```

#### `authorizeRoles(roles)`
Modern role authorization - checks if user has one of the allowed roles

```javascript
const { authorizeRoles } = require('./middleware/roleCheck');

// Single role
router.get('/admin-only', verifyToken, authorizeRoles(['ADMIN']), controller);

// Multiple roles
router.get('/lab-or-admin', verifyToken, authorizeRoles(['ADMIN', 'LABORATORY']), controller);
```

#### `checkRole(...roles)`
Alternative syntax - same functionality as `authorizeRoles`

```javascript
const { checkRole } = require('./middleware/roleCheck');

router.get('/endpoint', authenticate, checkRole('ADMIN', 'LABORATORY'), controller);
```

#### Pre-built Role Checkers

```javascript
const { 
  isAdmin, 
  isLaboratory, 
  isParticipant,
  isLaboratoryOrAdmin,
  isParticipantOrAdmin
} = require('./middleware/roleCheck');

router.get('/admin-only', authenticate, isAdmin, controller);
router.get('/lab-endpoint', authenticate, isLaboratoryOrAdmin, controller);
```

#### Optional Authentication

```javascript
const { optionalAuthenticate } = require('./middleware/auth');

// Route accessible to both authenticated and unauthenticated users
router.get('/public-events', optionalAuthenticate, controller);
// If token present: req.user is set
// If no token: req.user is undefined, but route still accessible
```

#### Email Verification Check

```javascript
const { requireVerified } = require('./middleware/auth');

// Only allow users with verified email
router.post('/sensitive-action', authenticate, requireVerified, controller);
```

---

## 3. Usage Examples

### Example 1: Admin-Only Route

```javascript
const { verifyToken } = require('./middleware/auth');
const { authorizeRoles } = require('./middleware/roleCheck');

router.get('/admin/users', 
  verifyToken, 
  authorizeRoles(['ADMIN']), 
  getAllUsers
);
```

### Example 2: Multi-Role Access

```javascript
router.post('/events', 
  verifyToken, 
  authorizeRoles(['ADMIN', 'LABORATORY']), 
  createEvent
);
```

### Example 3: Using Pre-built Checkers

```javascript
const { authenticate, isLaboratoryOrAdmin } = require('./middleware/auth');

router.get('/sponsorships', 
  authenticate, 
  isLaboratoryOrAdmin, 
  getSponsorships
);
```

### Example 4: Public Route with Optional Auth

```javascript
const { optionalAuthenticate } = require('./middleware/auth');

router.get('/events', optionalAuthenticate, (req, res) => {
  // req.user exists if authenticated, undefined otherwise
  const events = req.user 
    ? getEventsForUser(req.user) 
    : getPublicEvents();
  res.json(events);
});
```

### Example 5: Verified Users Only

```javascript
router.post('/register-event', 
  authenticate, 
  requireVerified, 
  registerForEvent
);
```

---

## 4. Prisma Middleware (Database-Level)

The system includes Prisma middleware that enforces role-based data integrity at the database level.

### Rules Enforced

#### Role Changes
- Only `ADMIN` users can change user roles
- Non-admin users cannot promote themselves to admin
- Prevents privilege escalation

#### Participant Fields
- Only `PARTICIPANT` users can modify `statutInscription`
- Enforces participant-specific workflow

### How It Works

```javascript
// In database.js
prisma.$use(async (params, next) => {
  if (params.model === 'User' && params.action === 'update') {
    const existingUser = await prisma.user.findUnique({
      where: { id: params.args.where.id }
    });
    
    if (params.args.data.role && existingUser.role !== 'ADMIN') {
      throw new Error('Only admins can change user roles.');
    }
  }
  return next(params);
});
```

**Benefits:**
- Prevents direct database manipulation bypassing route middleware
- Enforces business rules at the data layer
- Fails fast with clear error messages

---

## 5. Controller Access to User Info

In any protected route, access the authenticated user:

```javascript
exports.myController = async (req, res) => {
  const currentUser = req.user; // Attached by authenticate middleware
  
  console.log('User ID:', currentUser.id);
  console.log('User Role:', currentUser.role);
  console.log('User Email:', currentUser.email);
  
  // Use user info for business logic
  if (currentUser.role === 'ADMIN') {
    // Admin-specific logic
  }
};
```

---

## 6. Error Responses

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Authentication token missing"
}
```

### 403 Forbidden (authorizeRoles)
```json
{
  "error": "Access denied"
}
```

### 403 Forbidden (checkRole)
```json
{
  "success": false,
  "message": "Access denied. Insufficient permissions"
}
```

### 403 Email Not Verified
```json
{
  "success": false,
  "message": "Please verify your email before accessing this resource",
  "code": "EMAIL_NOT_VERIFIED"
}
```

---

## 7. Best Practices

### ✅ Do

1. **Always authenticate first**
   ```javascript
   router.post('/endpoint', verifyToken, authorizeRoles(['ADMIN']), handler);
   ```

2. **Use specific roles**
   ```javascript
   authorizeRoles(['ADMIN', 'LABORATORY']) // Clear and specific
   ```

3. **Check email verification for sensitive operations**
   ```javascript
   router.post('/sensitive', verifyToken, requireVerified, handler);
   ```

4. **Use optionalAuthenticate for public routes with auth benefits**
   ```javascript
   router.get('/events', optionalAuthenticate, getEvents);
   ```

### ❌ Don't

1. **Don't skip authentication before authorization**
   ```javascript
   // WRONG - authorizeRoles expects req.user to exist
   router.get('/admin', authorizeRoles(['ADMIN']), handler);
   
   // CORRECT
   router.get('/admin', verifyToken, authorizeRoles(['ADMIN']), handler);
   ```

2. **Don't check roles in controllers - use middleware**
   ```javascript
   // WRONG
   exports.handler = (req, res) => {
     if (req.user.role !== 'ADMIN') return res.status(403);
     // ...
   };
   
   // CORRECT - Handle at route level
   router.get('/admin', verifyToken, isAdmin, handler);
   ```

3. **Don't trust client-provided roles - always use req.user.role**
   ```javascript
   // WRONG
   const role = req.body.role; // Never trust client input
   
   // CORRECT
   const role = req.user.role; // From verified JWT
   ```

---

## 8. Migration from Old System

If you're updating from `allowedRoles` approach:

```javascript
// OLD
<ProtectedRoute allowedRoles={['laboratory']}>

// NEW
<ProtectedRoute allowedRoles={['LABORATORY']}>
```

Routes using old middleware:

```javascript
// OLD
const { authenticate } = require('./middleware/auth.old');

// NEW
const { verifyToken } = require('./middleware/auth');
```

---

## 9. Complete Route Example

```javascript
const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/roleCheck');
const eventController = require('../controllers/eventController');

// Public routes
router.get('/events/public', eventController.getPublicEvents);

// Authenticated routes
router.get('/events/me', 
  verifyToken, 
  eventController.getMyEvents
);

// Admin only
router.post('/events', 
  verifyToken, 
  authorizeRoles(['ADMIN']), 
  eventController.createEvent
);

// Admin or Laboratory
router.get('/events/pending', 
  verifyToken, 
  authorizeRoles(['ADMIN', 'LABORATORY']), 
  eventController.getPendingEvents
);

// Participant with verified email
router.post('/events/:id/register', 
  verifyToken,
  requireVerified,
  authorizeRoles(['PARTICIPANT']), 
  eventController.registerForEvent
);

module.exports = router;
```

---

## Summary

This authorization system provides:

- ✅ Secure JWT-based authentication
- ✅ Flexible role-based authorization
- ✅ Database-level integrity enforcement
- ✅ Clear error messaging
- ✅ Easy-to-use middleware composition
- ✅ Protection against privilege escalation
- ✅ Support for optional authentication

Use `verifyToken` + `authorizeRoles([roles])` for the most modern, clean approach.
