const express = require('express');
const authController = require('../controllers/authController');
const { authenticate, requireVerified } = require('../middleware/auth');

const router = express.Router();

// ─── FLOW A — Signup + email verification ────────────────────────────────────
router.post('/signup', authController.signup);
router.post('/register', authController.signup); // alias
router.post('/verify-email', authController.verifyEmail);
router.post('/resend-verification', authController.resendVerificationCode);

// ─── FLOW B — Login ───────────────────────────────────────────────────────────
router.post('/login', authController.login);
router.post('/refresh', authController.refresh); // Refresh access token

// ─── FLOW C — Complete profile ────────────────────────────────────────────────
router.post('/complete-profile', authenticate, authController.completeProfile);

// ─── Common ───────────────────────────────────────────────────────────────────
router.get('/me', authenticate, requireVerified, authController.getProfile);
router.get('/profile', authenticate, authController.getProfile);
router.put('/profile', authenticate, authController.updateProfile);
router.post('/logout', authController.logout);

// ─── AI Avatar generation ────────────────────────────────────────────────────
router.post('/generate-avatar', authenticate, authController.generateAvatar);

// ─── Password Reset ───────────────────────────────────────────────────────────
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);
router.get('/verify-reset-token/:token', authController.verifyResetToken);

module.exports = router;
