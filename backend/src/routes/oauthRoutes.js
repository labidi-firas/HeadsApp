const express = require('express');
const passport = require('passport');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const authController = require('../controllers/authController');
const { generateTokensAndSetCookies } = require('../config/jwt');
const prisma = require('../config/database');

const router = express.Router();

const isProduction = process.env.NODE_ENV === 'production';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? 'none' : 'lax',
};

// ========== GOOGLE OAUTH ==========

router.get('/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false
  })
);

router.get('/google/callback', (req, res, next) => {
  passport.authenticate('google', { session: false }, async (err, user, info) => {
    if (err) {
      console.error('❌ [OAuth] Erreur Passport:', err.message || err);
      return res.redirect(`${process.env.FRONTEND_URL}/login?error=oauth_failed&message=${encodeURIComponent(err.message || 'Authentication failed')}`);
    }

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

      const result = await authController.oauthAuthentication({
        provider: 'google',
        providerId,
        email,
        fullName
      });

      // CAS 1: Profil complet — set real httpOnly cookies before redirect
      if (!result.requiresProfileCompletion) {
        console.log('✅ [OAuth] Profil complet, setting cookies and redirecting');
        const { refreshToken } = generateTokensAndSetCookies(res, result.user);

        // Store hashed refresh token in DB (same as email/password login)
        const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
        await prisma.user.update({
          where: { id: result.user.id },
          data: {
            refreshToken: hashedRefreshToken,
            refreshTokenExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          },
        });

        return res.redirect(`${process.env.FRONTEND_URL}/oauth/success?role=${result.user.role}`);
      }

      // CAS 2: Profil incomplet — set a short-lived temp token cookie
      const tempToken = jwt.sign(
        { id: result.user.id, email: result.user.email },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      res.cookie('token', tempToken, {
        ...COOKIE_OPTIONS,
        maxAge: 60 * 60 * 1000,
      });

      console.log('⚠️ [OAuth] Profil incomplet, redirection vers oauth/success?complete=false');
      const redirectUrl = `${process.env.FRONTEND_URL}/oauth/success?complete=false&userId=${encodeURIComponent(result.user.id)}&email=${encodeURIComponent(result.user.email)}&prenom=${encodeURIComponent(result.user.prenom)}&nom=${encodeURIComponent(result.user.nom)}&provider=google`;
      return res.redirect(redirectUrl);

    } catch (error) {
      console.error('❌ [OAuth] Callback error:', error);
      return res.redirect(`${process.env.FRONTEND_URL}/login?error=callback_failed&message=${encodeURIComponent(error.message)}`);
    }
  })(req, res, next);
});

module.exports = router;
