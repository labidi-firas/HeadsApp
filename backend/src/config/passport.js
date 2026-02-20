const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

/**
 * Configuration de Passport pour OAuth (Google uniquement)
 * Même bouton pour signup + login
 */

// Sérialisation de l'utilisateur pour la session
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// Désérialisation de l'utilisateur depuis la session
passport.deserializeUser(async (id, done) => {
  done(null, { id });
});

// ========== GOOGLE OAUTH STRATEGY ==========
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use('google', new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL || `${process.env.BACKEND_URL}/api/oauth/google/callback`,
      userProfileURL: 'https://www.googleapis.com/oauth2/v3/userinfo',
      scope: ['profile', 'email'],
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        // Passer les données du profil Google
        console.log('✅ [Google OAuth] Profile reçu:', profile.displayName, profile.emails?.[0]?.value);
        return done(null, profile);
      } catch (error) {
        console.error('❌ [Google OAuth] Erreur lors du traitement du profil:', error);
        return done(error, null);
      }
    }
  ));
  
  console.log('✅ Google OAuth configured');
} else {
  console.warn('⚠️ Google OAuth not configured - missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET');
}

module.exports = passport;
