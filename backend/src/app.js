require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const passport = require('./config/passport');
const authRoutes = require('./routes/authRoutes');
const oauthRoutes = require('./routes/oauthRoutes');
const eventRoutes = require('./routes/eventRoutes');
const userRoutes = require('./routes/userRoutes');
const sponsorshipRoutes = require('./routes/sponsorshipRoutes');
const priseEnChargeRoutes = require('./routes/priseEnChargeRoutes');
const laboratoryRoutes = require('./routes/laboratoryRoutes');
const callRoutes = require('./routes/callRoutes');
const badgeRoutes = require('./routes/badgeRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const officialAttendeeRoutes = require('./routes/officialAttendeeRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { startReminderScheduler } = require('./schedulers/reminderScheduler');
const { register, metricsMiddleware } = require('./middleware/metrics');
// Initialiser la connexion MongoDB via Prisma
require('./config/database');
// Admin seeding
const { seedAdmin } = require('./config/seedAdmin');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware de base
app.use(cors({
  origin: (origin, callback) => {
    // Permettre les requêtes sans origin (fichiers locaux, Postman, etc.)
    if (!origin) return callback(null, true);
    
    // Permettre les origins configurées
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [];
    if (allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      return callback(null, true);
    }
  
    callback(null, true); // En développement, tout autoriser
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-skip-interceptor', 'X-Skip-Interceptor'],
}));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));
app.use(cookieParser());
app.use(morgan('dev'));
app.use(metricsMiddleware);

// Prometheus metrics endpoint
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// Initialize Passport
app.use(passport.initialize());

// Route de test
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🚀 API HeadsApp - Medical Event Sponsorship Verification System',
    version: '2.0.0',
    features: {
      authentication: 'JWT Authentication',
      passwordReset: 'Email-based password reset',
      oauth: 'Google & Facebook login'
    },
    endpoints: {
      auth: '/api/auth',
      oauth: {
        google: '/api/auth/google',
        facebook: '/api/auth/facebook'
      }
    },
  });
});

// Routes API
app.use('/api/auth', authRoutes);
app.use('/api/oauth', oauthRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/users', userRoutes);
app.use('/api/sponsorships', sponsorshipRoutes);
app.use('/api/prises-en-charge', priseEnChargeRoutes);
app.use('/api/laboratories', laboratoryRoutes);
app.use('/api/calls', callRoutes);
app.use('/api/badges', badgeRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/official-attendees', officialAttendeeRoutes);
app.use('/api/certificates', certificateRoutes);

// Middleware de gestion des erreurs
app.use(notFound);
app.use(errorHandler);

// Démarrage du serveur
const server = app.listen(PORT, '0.0.0.0', async () => {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   🚀 Serveur HeadsApp démarré avec succès !                  ║
║                                                               ║
║   📍 URL: http://localhost:${PORT}                             ║
║   📡 Mode: ${process.env.NODE_ENV || 'development'}                                  ║
║   🔐 Auth API: http://localhost:${PORT}/api/auth              ║
║   📧 Reset Password: Activé                                   ║
║                         ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
  `);

  // Seed admin account on startup
  try {
    await seedAdmin();
  } catch (error) {
    console.error('⚠️  Failed to seed admin account:', error.message);
  }

  // Start daily call reminder scheduler
  startReminderScheduler();
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`❌ Le port ${PORT} est déjà utilisé`);
  } else {
    console.error('❌ Erreur serveur:', error);
  }
  process.exit(1);
});

// Empêcher la fermeture prématurée
process.stdin.resume();

// Gestion propre de l'arrêt
process.on('SIGINT', () => {
  console.log('\n🛑 Arrêt du serveur...');
  server.close(() => {
    console.log('✅ Serveur arrêté proprement');
    process.exit(0);
  });
});

module.exports = app;
