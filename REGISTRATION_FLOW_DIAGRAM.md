# Event Registration Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          LANDING PAGE (/)                                    │
│                                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                     │
│  │  Event Card  │  │  Event Card  │  │  Event Card  │                     │
│  │              │  │              │  │              │                     │
│  │ [Register  ] │  │ [Register  ] │  │ [Register  ] │                     │
│  └──────────────┘  └──────────────┘  └──────────────┘                     │
└─────────────────────────────────────────────────────────────────────────────┘
                                  │
                                  │ User clicks "Register Now"
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│              EVENT REGISTRATION PAGE (/event/register/1)                     │
│                                                                              │
│  Choose Account Option:                                                     │
│  ○ Auto-create account (System generates password)                         │
│  ● I'll create my own account ← USER SELECTS THIS                          │
│  ○ Register without account                                                │
│                                                                              │
│  [Continue to Registration]  ← USER CLICKS                                 │
└─────────────────────────────────────────────────────────────────────────────┘
                                  │
                                  │ navigate('/register', {
                                  │   state: { eventId, returnUrl }
                                  │ })
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    REGISTRATION PAGE (/register)                             │
│                                                                              │
│  ℹ️ [After registration, you'll be redirected back to event registration]   │
│                                                                              │
│  First Name: [_________]                                                   │
│  Last Name:  [_________]                                                   │
│  Email:      [_________]                                                   │
│  Password:   [_________]                                                   │
│  Fonction:   [_________]                                                   │
│  Specialite: [_________]                                                   │
│                                                                              │
│  [Register]  ← USER SUBMITS                                                │
└─────────────────────────────────────────────────────────────────────────────┘
                                  │
                                  │ POST /api/auth/register
                                  │ ✅ Account created
                                  │ navigate('/verify-email', {
                                  │   state: { email, eventId, returnUrl }
                                  │ })
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│               EMAIL VERIFICATION PAGE (/verify-email)                        │
│                                                                              │
│  📧 Enter the 6-digit code sent to: user@example.com                        │
│                                                                              │
│  Verification Code: [_] [_] [_] [_] [_] [_]                               │
│                                                                              │
│  [Verify Email]  ← USER ENTERS CODE & SUBMITS                              │
└─────────────────────────────────────────────────────────────────────────────┘
                                  │
                                  │ POST /api/auth/verify-email
                                  │ ✅ Email verified
                                  │ Store token & user in localStorage
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        SUCCESS SCREEN                                        │
│                                                                              │
│  ✅ Email Verified!                                                          │
│  Your email has been successfully verified.                                 │
│  Redirecting back to event registration...                                 │
│                                                                              │
│  ⏳ (Loading spinner)                                                        │
└─────────────────────────────────────────────────────────────────────────────┘
                                  │
                                  │ Wait 2 seconds
                                  │ navigate(returnUrl) → /event/register/1
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│         EVENT REGISTRATION PAGE - BACK AGAIN (/event/register/1)            │
│                                                                              │
│  ✅ Toast: "Account created successfully! Pre-filled your info."            │
│                                                                              │
│  ╔═══════════════════════════════════════════════════════════════════════╗ │
│  ║ AUTO-FILLED FROM USER DATA:                                           ║ │
│  ║ First Name: [John      ] ← user.prenom                               ║ │
│  ║ Last Name:  [Doe       ] ← user.nom                                  ║ │
│  ║ Email:      [john@ex..] ← user.email                                 ║ │
│  ║ Specialty:  [Cardiology] ← user.specialite                           ║ │
│  ║ Fonction:   [Doctor    ] ← user.fonction                             ║ │
│  ╚═══════════════════════════════════════════════════════════════════════╝ │
│                                                                              │
│  USER COMPLETES:                                                            │
│  Phone:       [_________]                                                   │
│  Institution: [_________]                                                   │
│  Motivation:  [_________]                                                   │
│                                                                              │
│  Account Option: ○ Skip (already have account) ← RECOMMENDED               │
│                                                                              │
│  [Complete Registration]  ← USER SUBMITS                                   │
└─────────────────────────────────────────────────────────────────────────────┘
                                  │
                                  │ POST /api/events/1/register
                                  │ ✅ Event registration created
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    SUCCESS - REGISTERED FOR EVENT!                           │
│                                                                              │
│  🎉 Registration Successful!                                                │
│  You've been successfully registered for the event.                         │
│  We'll send you confirmation details via email.                            │
│                                                                              │
│  [View My Events] [Back to Events]                                         │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Data Flow

### State Passed Through Navigation

```javascript
// EventRegister → Register
{
  eventId: "1",
  returnUrl: "/event/register/1"
}

// Register → VerifyEmail
{
  email: "user@example.com",
  eventId: "1",
  returnUrl: "/event/register/1"
}

// VerifyEmail → EventRegister (after success)
// Uses returnUrl from state
navigate("/event/register/1")
```

### LocalStorage Data

```javascript
// After email verification:
localStorage.setItem('token', jwt_token);
localStorage.setItem('user', JSON.stringify({
  id: "...",
  nom: "Doe",
  prenom: "John",
  email: "john@example.com",
  fonction: "Doctor",
  specialite: "Cardiology",
  role: "PARTICIPANT",
  isEmailVerified: true
}));
```

### Form Auto-Fill Logic

```javascript
// In EventRegister.tsx
useEffect(() => {
  if (isAuthenticated) {
    const user = JSON.parse(localStorage.getItem('user'));
    setFormData({
      firstName: user.prenom,    // ← Auto-filled
      lastName: user.nom,         // ← Auto-filled
      email: user.email,          // ← Auto-filled
      specialty: user.specialite, // ← Auto-filled
      fonction: user.fonction,    // ← Auto-filled
      phone: '',                  // User enters
      institution: '',            // User enters
      motivation: '',             // User enters
    });
  }
}, [isAuthenticated]);
```

## Key Features

✅ **Seamless Navigation** - User never loses context
✅ **Auto-Fill** - User data pre-populated after registration
✅ **Clear Feedback** - Info badges and success messages at each step
✅ **No Data Loss** - returnUrl passed through entire flow
✅ **Smart Redirect** - Different messages based on flow type
