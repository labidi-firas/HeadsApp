require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware simple
app.use(cors());
app.use(express.json());

// Route de test
app.get('/', (req, res) => {
  res.json({ success: true, message: 'Backend is running!' });
});

// Démarrage
const server = app.listen(PORT, () => {
  console.log(`✅ Serveur démarré sur http://localhost:${PORT}`);
});

// Empêcher le serveur de se fermer
server.on('error', (error) => {
  console.error('❌ Erreur serveur:', error);
});

// Garder le processus actif
process.on('SIGINT', () => {
  console.log('Arrêt du serveur...');
  server.close(() => {
    console.log('Serveur arrêté');
    process.exit(0);
  });
});

console.log('✅ Script chargé, serveur devrait être actif...');
