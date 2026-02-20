const express = require('express');
const passport = require('passport');
const authController = require('../controllers/authController');

const router = express.Router();

/**
 * Routes OAuth (Google uniquement)
 * 
 * FLOW C — OAuth Google
 * Même bouton = signup + login automatique
 */

// ========== GOOGLE OAUTH ==========

/**
 * @route   GET /api/oauth/google
 * @desc    Initier le flow OAuth Google (signup + login)
 * @access  Public
 */
router.get('/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false
  })
);

/**
 * @route   GET /api/oauth/google/callback
 * @desc    Callback OAuth Google
 * @access  Public
 */
router.get('/google/callback', (req, res, next) => {
  passport.authenticate('google', { session: false }, async (err, user, info) => {
    // Gérer l'erreur Passport (ex: échec réseau, credentials invalides)
    if (err) {
      console.error('❌ [OAuth] Erreur Passport:', err.message || err);
      return res.redirect(`${process.env.FRONTEND_URL}/login?error=oauth_failed&message=${encodeURIComponent(err.message || 'Authentication failed')}`);
    }

    // Pas d'utilisateur retourné
    if (!user) {
      console.error('❌ [OAuth] Authentification échouée - pas d\'utilisateur');
      return res.redirect(`${process.env.FRONTEND_URL}/login?error=no_user`);
    }

    try {
      const profile = user;

      if (!profile || !profile.emails || !profile.emails[0]) {
        console.error('❌ [OAuth] Pas de données profil');
        return res.redirect(`${process.env.FRONTEND_URL}/login?error=no_profile_data`);
      }

      const email = profile.emails[0].value;
      const fullName = profile.displayName || 'User';
      const providerId = profile.id;

      console.log('✅ [OAuth Google] Authentification pour:', email);

      // Authenticate via authController
      const result = await authController.oauthAuthentication({
        provider: 'google',
        providerId,
        email,
        fullName
      });

      // CAS 1: Profil complet
      if (!result.requiresProfileCompletion && result.token) {
        res.cookie('token', result.token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 7 * 24 * 60 * 60 * 1000
        });

        console.log('✅ [OAuth] Profil complet, redirection vers oauth/success');
        return res.redirect(`${process.env.FRONTEND_URL}/oauth/success?role=${result.user.role}`);
      }

      // CAS 2: Profil incomplet
      const jwt = require('jsonwebtoken');
      const tempToken = jwt.sign(
        { id: result.user.id, email: result.user.email },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      res.cookie('token', tempToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 1000
      });

      console.log('⚠️ [OAuth] Profil incomplet, redirection vers oauth/success?complete=false');
      const redirectUrl = `${process.env.FRONTEND_URL}/oauth/success?complete=false&userId=${encodeURIComponent(result.user.id)}&email=${encodeURIComponent(result.user.email)}&prenom=${encodeURIComponent(result.user.prenom)}&nom=${encodeURIComponent(result.user.nom)}&provider=google`;
      return res.redirect(redirectUrl);

    } catch (error) {
      console.error('❌ [OAuth] Callback error:', error);
      return res.redirect(`${process.env.FRONTEND_URL}/login?error=callback_failed&message=${encodeURIComponent(error.message)}`);
    }
  })(req, res, next); // Appel du custom callback
});

module.exports = router;
