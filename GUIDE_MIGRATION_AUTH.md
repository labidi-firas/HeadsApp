# Guide d'implémentation du nouveau système d'authentification

## 📋 Vue d'ensemble

Ce document explique comment migrer vers le nouveau système d'authentification qui implémente **exactement** les flows spécifiés.

## 🔄 Étapes de migration

### 1. Mettre à jour le schéma Prisma

Le schéma Prisma a été mis à jour dans `backend/prisma/schema.prisma` avec :
- Enum `Provider` (local, google, facebook)
- Modèle `User` selon les spécifications exactes
- Nouveau modèle `EmailVerification` pour les codes de vérification

### 2. Migrer la base de données

```bash
cd backend
npx prisma generate
npx prisma db push
```

⚠️ **ATTENTION**: Cette migration va modifier le schéma User existant. Il est recommandé de :
1. Sauvegarder la base de données avant migration
2. Tester sur une base de développement d'abord

### 3. Remplacer les fichiers

Renommez les nouveaux fichiers pour remplacer les anciens :

```bash
# Services
mv src/services/authService.js src/services/authService.old.js
mv src/services/authService.new.js src/services/authService.js

# Controllers
mv src/controllers/authController.js src/controllers/authController.old.js
mv src/controllers/authController.new.js src/controllers/authController.js

# Middleware
mv src/middleware/auth.js src/middleware/auth.old.js
mv src/middleware/auth.new.js src/middleware/auth.js

# Routes
mv src/routes/authRoutes.js src/routes/authRoutes.old.js
mv src/routes/authRoutes.new.js src/routes/authRoutes.js

mv src/routes/oauthRoutes.js src/routes/oauthRoutes.old.js
mv src/routes/oauthRoutes.new.js src/routes/oauthRoutes.js

# Config
mv src/config/passport.js src/config/passport.old.js
mv src/config/passport.new.js src/config/passport.js
```

### 4. Mettre à jour app.js

Dans `src/app.js`, assurez-vous que les routes sont montées :

```javascript
const authRoutes = require('./routes/authRoutes');
const oauthRoutes = require('./routes/oauthRoutes');

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/oauth', oauthRoutes);
```

### 5. Variables d'environnement

Ajoutez dans `.env` :

```env
# OAuth Google
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/oauth/google/callback

# Frontend URL
FRONTEND_URL=http://localhost:5173

# Backend URL
BACKEND_URL=http://localhost:5000
```

### 6. Installer les dépendances manquantes

Toutes les dépendances nécessaires sont déjà dans `package.json`. Si besoin, exécutez:

```bash
npm install
```

## 📡 Routes implémentées

### FLOW A — Signup email + code de vérification

1. **POST /api/auth/signup**
   - Body: `{ nom, prenom, email, motDePasse, fonction, specialite }`
   - Crée utilisateur avec `emailVerified = false`
   - Envoie code à 6 chiffres par email
   - Expiration: 10 minutes

2. **POST /api/auth/verify-email**
   - Body: `{ email, verificationCode }`
   - Vérifie le code
   - Met `emailVerified = true`

3. **POST /api/auth/resend-verification**
   - Body: `{ email }`
   - Renvoie un nouveau code

### FLOW B — Login email

**POST /api/auth/login**
- Body: `{ email, motDePasse }`
- Conditions:
  - `emailVerified = true`
  - `profileComplete = true`
  - `fonction` et `specialite` renseignés
- Retourne JWT

**Boutons visibles sur LOGIN et SIGNUP**

- **GET /api/oauth/google**
- **GET /api/oauth/googleallback**
- **GET /api/oauth/facebook**
- **GET /api/oauth/facebook/callback**

Logique:
- Si email existe → connexion + liaison provider
- Si nouvel utilisateur → création avec `profileComplete = false` → redirection vers complete-profile

### FLOW D — Compléter le profil

**POST /api/auth/complete-profile**
- Header: `Authorization: Bearer <token>`
- Body: `{ fonction, specialite }`
- Met `profileComplete = true`
- Retourne JWT

## 🚫 Règles de blocage

Le middleware `requireCompleteProfile` bloque l'accès si :
- `provider = local` AND `emailVerified = false`
- OR `fonction = null`
- OR `specialite = null`
- OR `profileComplete = false`

## 🔐 Sécurité

Implémentée :
- ✅ bcrypt pour les mots de passe
- ✅ OAuth côté backend uniquement
- ✅ Expiration des codes (10 min)
- ✅ Rate limiting sur tentatives échouées (5 max)
- ✅ Index unique sur email
- ✅ Index unique sur providerId
- ✅ JWT sécurisé

## 🔁 Liaison des comptes

Si un utilisateur :
1. S'inscrit par email
2. Puis utilise Google/Facebook avec le même email

→ Le système lie automatiquement le provider au compte existant (pas de duplication)

## 🧪 Tests

### Test 1: Signup email
```bash
POST http://localhost:5000/api/auth/signup
Content-Type: application/json

{
  "nom": "Dupont",
  "prenom": "Jean",
  "email": "jean.dupont@example.com",
  "motDePasse": "Password123!",
  "fonction": "Médecin",
  "specialite": "Cardiologie"
}
```

### Test 2: Vérification email
```bash
POST http://localhost:5000/api/auth/verify-email
Content-Type: application/json

{
  "email": "jean.dupont@example.com",
  "verificationCode": "123456"
}
```

### Test 3: Login
```bash
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "jean.dupont@example.com",
  "motDePasse": "Password123!"
}
```

### Test 4: OAuth (via navigateur)
```
http://localhost:5000/api/oauth/google
http://localhost:5000/api/oauth/facebook
```
### Test 5: Compléter le profil
```bash
POST http://localhost:5000/api/auth/complete-profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "fonction": "Médecin",
  "specialite": "Cardiologie"
}
```

## 📱 Frontend

### Pages à créer/modifier

1. **Signup Page** (`/signup`)
   - Formulaire: nom, prenom, email, motDePasse, fonction, specialite
   - Boutons OAuth: Google, Facebook

2. **Verify Email Page** (`/verify-email`)
   - Input: OAuth: Google
   - Bouton: Renvoyer le code

3. **Login Page** (`/login`)
   - Formulaire: email, motDePasse
   - Boutons OAuth: Google, Facebook
 OAuth: Google
4. **Complete Profile Page** (`/complete-profile`)
   - Formulaire: fonction, specialite
   - Affiché après OAuth si profil incomplet

5. **OAuth Success Page** (`/oauth/success`)
   - Récupère le token depuis URL
   - Stocke dans localStorage
   - Redirige vers dashboard

## 🐛 Dépannage

### Erreur "EMAIL_NOT_VERIFIED"
→ L'utilisateur doit vérifier son email avant de se connecter

### Erreur "PROFILE_INCOMPLETE"
→ L'utilisateur doit compléter son profil (fonction + specialite)

### OAuth ne fonctionne pas
→ Vérifier les credentials dans `.env`
→ Vérifier les URLs de callback dans Google/Facebook Console
'URL de callback dans Google
## 📚 Structure des fichiers

```
backend/
├── prisma/
│   └── schema.prisma (✅ Mis à jour)
├── src/
│   ├── config/
│   │   └── passport.new.js (✅ Nouveau)
│   ├── controllers/
│   │   └── authController.new.js (✅ Nouveau)
│   ├── middleware/
│   │   └── auth.new.js (✅ Nouveau)
│   ├── routes/
│   │   ├── authRoutes.new.js (✅ Nouveau)
│   │   └── oauthRoutes.new.js (✅ Nouveau)
│   └── services/
│       └── authService.new.js (✅ Nouveau)
```

## ✅ Checklist de migration

- [ ] Sauvegarder la base de données
- [ ] Mettre à jour le schéma Prisma
- [ ] Exécuter `npx prisma db push`
- [ ] Remplacer les fichiers (renommer .new.js → .js)
- [ ] Mettre à jour app.js avec les nouvelles routes
- [ ] Configurer les variables d'environnement OAuth
- [ ] Installer `passport-facebook` Googleogin, OAuth, Complete Profile)
- [ ] Mettre à jour le frontend
- [ ] Tester la liaison des comptes

## 🚀 Déploiement

En production, assurez-vous de :
1. Utiliser HTTPS
2. Configurer les URLs de callback OAuth en production
3. Activer rate'URL de callback OAuth Google
4. Monitorer les tentatives de connexion échouées
5. Configurer les emails transactionnels
