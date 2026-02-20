# HeadsApp Backend - Module d'Authentification

## 📋 Description
Backend du système de vérification de prise en charge pour laboratoires pharmaceutiques lors d'événements médicaux.

## 🛠️ Technologies
- **Node.js** + **Express.js**
- **Prisma** (ORM)
- **MongoDB** (Base de données)
- **JWT** (Authentification)
- **bcryptjs** (Hachage des mots de passe)

## 📦 Installation

### 1. Installer les dépendances
```bash
npm install
```

### 2. Configuration de l'environnement
Copiez `.env.example` vers `.env` et configurez vos variables :
```bash
cp .env.example .env
```

### 3. Configurer MongoDB
Assurez-vous que MongoDB est installé et en cours d'exécution :
```bash
# Windows
mongod

# Ou utilisez MongoDB Atlas (cloud)
DATABASE_URL="mongodb+srv://username:password@cluster.mongodb.net/headsapp"
```

### 4. Générer le client Prisma
```bash
npm run prisma:generate
```

### 5. Appliquer les migrations (optionnel avec MongoDB)
```bash
npm run prisma:migrate
```

### 6. Lancer le serveur
```bash
# Mode développement (avec nodemon)
npm run dev

# Mode production
npm start
```

Le serveur démarre sur `http://localhost:5000`

## 📚 API Endpoints - Authentification

### 📝 Inscription
```http
POST /api/auth/register
Content-Type: application/json

{
  "nom": "Dupont",
  "prenom": "Jean",
  "email": "jean.dupont@lab.com",
  "motDePasse": "motdepasse123",
  "role": "LABORATOIRE",
  "nomLaboratoire": "Laboratoire Dupont",
  "contactEmail": "contact@lab.com",
  "telephone": "0612345678",
  "adresse": "123 Rue de la Santé, Paris"
}
```

**Rôles disponibles :**
- `LABORATOIRE`
- `ORGANISATEUR`
- `ADMINISTRATEUR`

**Réponse :**
```json
{
  "success": true,
  "message": "Inscription réussie",
  "data": {
    "user": {
      "id": "...",
      "nom": "Dupont",
      "prenom": "Jean",
      "email": "jean.dupont@lab.com",
      "role": "LABORATOIRE",
      "laboratoire": { ... }
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### 🔐 Connexion
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "jean.dupont@lab.com",
  "motDePasse": "motdepasse123"
}
```

**Réponse :**
```json
{
  "success": true,
  "message": "Connexion réussie",
  "data": {
    "user": { ... },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### 👤 Obtenir le profil
```http
GET /api/auth/me
Authorization: Bearer {token}
```

**Réponse :**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "nom": "Dupont",
    "prenom": "Jean",
    "email": "jean.dupont@lab.com",
    "role": "LABORATOIRE",
    "laboratoire": {
      "nomLaboratoire": "Laboratoire Dupont",
      "contactEmail": "contact@lab.com",
      "telephone": "0612345678"
    }
  }
}
```

### ✏️ Modifier le profil
```http
PUT /api/auth/profile
Authorization: Bearer {token}
Content-Type: application/json

{
  "nom": "Dupont",
  "prenom": "Jean",
  "telephone": "0698765432"
}
```

### 🔑 Changer le mot de passe
```http
PUT /api/auth/change-password
Authorization: Bearer {token}
Content-Type: application/json

{
  "ancienMotDePasse": "motdepasse123",
  "nouveauMotDePasse": "nouveaumotdepasse456"
}
```

### 🚪 Déconnexion
```http
POST /api/auth/logout
Authorization: Bearer {token}
```

## 🗂️ Structure du Projet

```
backend/
├── src/                       # Code source de l'application
│   ├── app.js                # Point d'entrée de l'application
│   ├── config/               # Fichiers de configuration
│   │   ├── database.js       # Configuration Prisma
│   │   ├── jwt.js            # Configuration JWT
│   │   ├── passport.js       # Configuration OAuth (Google)
│   │   ├── email.js          # Templates d'emails
│   │   └── seedAdmin.js      # Seed administrateur
│   ├── controllers/          # Logique métier des routes
│   │   ├── authController.js
│   │   ├── eventController.js
│   │   ├── eventRegistrationController.js
│   │   ├── userController.js
│   │   └── sponsorshipController.js
│   ├── middleware/           # Middlewares Express
│   │   ├── auth.js           # Authentification JWT & vérification rôles
│   │   ├── validation.js     # Validation des entrées
│   │   └── errorHandler.js   # Gestion centralisée des erreurs
│   ├── routes/               # Définition des routes API
│   │   ├── authRoutes.js
│   │   ├── oauthRoutes.js
│   │   ├── eventRoutes.js
│   │   ├── userRoutes.js
│   │   └── sponsorshipRoutes.js
│   └── utils/                # Utilitaires
│
├── prisma/                   # Configuration Prisma
│   ├── schema.prisma         # Schéma de la base de données
│   └── seed.js               # Script de seed
│
├── scripts/                  # Scripts utilitaires
│   ├── database/            # Migrations & corrections DB
│   ├── dev/                 # Outils de développement
│   ├── mongodb/             # Configuration MongoDB
│   ├── test/                # Scripts de test
│   └── README.md            # Documentation des scripts
│
├── docs/                     # Documentation
│   ├── HeadsApp_Auth_API.postman_collection.json
│   └── MONGODB_REPLICA_SET_SETUP.md
│
├── .env                      # Variables d'environnement
├── .env.example              # Template des variables d'environnement
├── .gitignore
├── package.json
└── README.md                 # Ce fichier
```

> **Note**: Cette architecture suit les bonnes pratiques MVC sans couche de service supplémentaire.
> La logique métier est directement dans les contrôleurs pour plus de simplicité.

## 🧪 Tests avec Postman

1. Importez la collection Postman (à créer)
2. Créez un environnement avec :
   - `baseUrl`: `http://localhost:5000`
   - `token`: (sera automatiquement rempli après login)

## 🔒 Sécurité

- Mots de passe hachés avec **bcryptjs** (salt rounds: 10)
- Authentification par **JWT** (durée : 7 jours par défaut)
- Validation des données avec **express-validator**
- Protection des routes sensibles
- Gestion des rôles utilisateurs

## 📊 Modèle de Données

### User (Base)
- id, nom, prenom, email, motDePasse, role, isActive, dateCréation

### Laboratoire (hérite de User)
- nomLaboratoire, contactEmail, telephone, adresse

### Organisateur (hérite de User)
- fonction, organisation

### Administrateur (hérite de User)
- niveau, permissions

## 🐛 Gestion des Erreurs

Toutes les erreurs sont gérées de manière centralisée :

```json
{
  "success": false,
  "message": "Message d'erreur explicite"
}
```

Codes HTTP utilisés :
- `200` : Succès
- `201` : Créé
- `400` : Mauvaise requête
- `401` : Non authentifié
- `403` : Accès refusé
- `404` : Non trouvé
- `500` : Erreur serveur

## 📝 Scripts NPM

```bash
npm start              # Démarrer le serveur
npm run dev            # Démarrer en mode développement
npm run prisma:generate # Générer le client Prisma
npm run prisma:migrate # Appliquer les migrations
npm run prisma:studio  # Ouvrir Prisma Studio (interface visuelle)
```

## 🚀 Prochaines Étapes

- [ ] Gestion des événements
- [ ] Gestion des prises en charge
- [ ] Module IA de matching
- [ ] Système de notifications
- [ ] Export de données

## 👨‍💻 Auteur

Équipe HeadsApp - 2026

## 📄 Licence

MIT
