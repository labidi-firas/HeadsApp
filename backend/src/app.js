require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const { errorHandler, notFound } = require('./middleware/errorHandler');
// Initialiser la connexion MongoDB via Prisma
require('./config/database');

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
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan('dev'));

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
app.use('/api/events', eventRoutes);

// Middleware de gestion des erreurs
app.use(notFound);
app.use(errorHandler);

// Démarrage du serveur
const server = app.listen(PORT, '0.0.0.0', () => {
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
