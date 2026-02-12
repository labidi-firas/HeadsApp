const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const FacebookStrategy = require('passport-facebook').Strategy;
const prisma = require('./database');

/**
 * Configuration de Passport pour OAuth (Google & Facebook)
 */

// Sérialisation de l'utilisateur pour la session
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// Désérialisation de l'utilisateur depuis la session
passport.deserializeUser(async (id, done) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        laboratoire: true,
        organisateur: true,
        administrateur: true,
      },
    });
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

// ========== GOOGLE OAUTH STRATEGY ==========
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5001/api/auth/google/callback',
        scope: ['profile', 'email'],
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          console.log('📧 Google Profile:', profile);

          // Vérifier si l'utilisateur existe déjà (par Google ID)
          let user = await prisma.user.findUnique({
            where: { googleId: profile.id },
            include: {
              laboratoire: true,
              organisateur: true,
              administrateur: true,
            },
          });

          if (user) {
            // Utilisateur existant
            console.log('✅ Utilisateur Google existant:', user.email);
            return done(null, user);
          }

          // Vérifier si un utilisateur avec cet email existe déjà
          const existingUserByEmail = await prisma.user.findUnique({
            where: { email: profile.emails[0].value },
          });

          if (existingUserByEmail) {
            // Lier le compte Google à l'utilisateur existant
            user = await prisma.user.update({
              where: { id: existingUserByEmail.id },
              data: {
                googleId: profile.id,
                profilePicture: profile.photos[0]?.value,
                authProvider: 'google',
              },
              include: {
                laboratoire: true,
                organisateur: true,
                administrateur: true,
              },
            });
            console.log('🔗 Compte Google lié à utilisateur existant');
            return done(null, user);
          }

          // Créer un nouvel utilisateur
          const [firstName, ...lastNameParts] = profile.displayName.split(' ');
          const lastName = lastNameParts.join(' ') || firstName;

          user = await prisma.user.create({
            data: {
              nom: lastName,
              prenom: firstName,
              email: profile.emails[0].value,
              motDePasse: null, // Pas de mot de passe pour OAuth
              role: 'LABORATOIRE', // Rôle par défaut (peut être changé)
              googleId: profile.id,
              profilePicture: profile.photos[0]?.value,
              authProvider: 'google',
              laboratoire: {
                create: {
                  nomLaboratoire: `Laboratoire ${profile.displayName}`,
                  contactEmail: profile.emails[0].value,
                },
              },
            },
            include: {
              laboratoire: true,
            },
          });

          console.log('✅ Nouvel utilisateur Google créé:', user.email);
          return done(null, user);
        } catch (error) {
          console.error('❌ Erreur Google OAuth:', error);
          return done(error, null);
        }
      }
    )
  );
}

// ========== FACEBOOK OAUTH STRATEGY ==========
if (process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET) {
  passport.use(
    new FacebookStrategy(
      {
        clientID: process.env.FACEBOOK_APP_ID,
        clientSecret: process.env.FACEBOOK_APP_SECRET,
        callbackURL: process.env.FACEBOOK_CALLBACK_URL || 'http://localhost:5001/api/auth/facebook/callback',
        profileFields: ['id', 'emails', 'name', 'picture.type(large)'],
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          console.log('📘 Facebook Profile:', profile);

          // Vérifier si l'utilisateur existe déjà (par Facebook ID)
          let user = await prisma.user.findUnique({
            where: { facebookId: profile.id },
            include: {
              laboratoire: true,
              organisateur: true,
              administrateur: true,
            },
          });

          if (user) {
            // Utilisateur existant
            console.log('✅ Utilisateur Facebook existant:', user.email);
            return done(null, user);
          }

          // Vérifier si un utilisateur avec cet email existe déjà
          const email = profile.emails?.[0]?.value || `${profile.id}@facebook.com`;
          const existingUserByEmail = await prisma.user.findUnique({
            where: { email },
          });

          if (existingUserByEmail) {
            // Lier le compte Facebook à l'utilisateur existant
            user = await prisma.user.update({
              where: { id: existingUserByEmail.id },
              data: {
                facebookId: profile.id,
                profilePicture: profile.photos?.[0]?.value,
                authProvider: 'facebook',
              },
              include: {
                laboratoire: true,
                organisateur: true,
                administrateur: true,
              },
            });
            console.log('🔗 Compte Facebook lié à utilisateur existant');
            return done(null, user);
          }

          // Créer un nouvel utilisateur
          user = await prisma.user.create({
            data: {
              nom: profile.name.familyName || profile.name.givenName,
              prenom: profile.name.givenName,
              email,
              motDePasse: null, // Pas de mot de passe pour OAuth
              role: 'LABORATOIRE', // Rôle par défaut
              facebookId: profile.id,
              profilePicture: profile.photos?.[0]?.value,
              authProvider: 'facebook',
              laboratoire: {
                create: {
                  nomLaboratoire: `Laboratoire ${profile.name.givenName}`,
                  contactEmail: email,
                },
              },
            },
            include: {
              laboratoire: true,
            },
          });

          console.log('✅ Nouvel utilisateur Facebook créé:', user.email);
          return done(null, user);
        } catch (error) {
          console.error('❌ Erreur Facebook OAuth:', error);
          return done(error, null);
        }
      }
    )
  );
}

module.exports = passport;
