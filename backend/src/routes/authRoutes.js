const express = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const {
  registerValidation,
  loginValidation,
  updateProfileValidation,
  changePasswordValidation,
  verifyEmailValidation,
  resendVerificationValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
} = require('../middleware/validation');

const router = express.Router();

/**
 * @route   POST /api/auth/register
 * @desc    Inscription d'un nouvel utilisateur
 * @access  Public
 */
router.post('/register', registerValidation, authController.register);

/**
 * @route   POST /api/auth/verify-email
 * @desc    Vérifier l'email avec code à 6 chiffres
 * @access  Public
 */
router.post('/verify-email', verifyEmailValidation, authController.verifyEmail);

/**
 * @route   POST /api/auth/resend-verification
 * @desc    Renvoyer le code de vérification
 * @access  Public
 */
router.post('/resend-verification', resendVerificationValidation, authController.resendVerificationCode);

/**
 * @route   POST /api/auth/login
 * @desc    Connexion d'un utilisateur
 * @access  Public
 */
router.post('/login', loginValidation, authController.login);

/**
 * @route   POST /api/auth/logout
 * @desc    Déconnexion d'un utilisateur (clear cookie)
 * @access  Public
 */
router.post('/logout', authController.logout);

/**
 * @route   GET /api/auth/me
 * @desc    Obtenir le profil de l'utilisateur connecté
 * @access  Private
 */
router.get('/me', authenticate, authController.getProfile);

/**
 * @route   PUT /api/auth/profile
 * @desc    Modifier le profil de l'utilisateur connecté
 * @access  Private
 */
router.put('/profile', authenticate, updateProfileValidation, authController.updateProfile);

/**
 * @route   PUT /api/auth/change-password
 * @desc    Changer le mot de passe
 * @access  Private
 */
router.put('/change-password', authenticate, changePasswordValidation, authController.changePassword);

/**
 * @route   POST /api/auth/logout
 * @desc    Déconnexion
 * @access  Private
 */
router.post('/logout', authenticate, authController.logout);

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Demander réinitialisation mot de passe (envoie email)
 * @access  Public
 */
router.post('/forgot-password', forgotPasswordValidation, authController.forgotPassword);

/**
 * @route   GET /api/auth/verify-reset-token/:token
 * @desc    Vérifier validité du token de réinitialisation
 * @access  Public
 */
router.get('/verify-reset-token/:token', authController.verifyResetToken);

/**
 * @route   POST /api/auth/reset-password/:token
 * @desc    Réinitialiser le mot de passe avec token
 * @access  Public
 */
router.post('/reset-password/:token', resetPasswordValidation, authController.resetPassword);

module.exports = router;

