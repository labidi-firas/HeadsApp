# Système d'Authentification HeadsApp

## 🎯 Architecture des Flows

### Schéma Utilisateur

```javascript
{
  id: String,
  nom: String (required),
  prenom: String (required),
  email: String (unique, required),
  motDePasse: String (nullable pour OAuth),
  provider: Enum ["local", "google", "facebook"],
  providerId: String (nullable),
  emailVerified: Boolean,
  fonction: String (required),
  specialite: String (required),
  profileComplete: Boolean,
  createdAt: DateTime,
  lastLogin: DateTime
}
```

## 🟢 FLOW A — Signup email + code de vérification

### Étape 1: Signup
```http
POST /api/auth/signup
Content-Type: application/json

{
  "nom": "Dupont",
  "prenom": "Jean",
  "email": "jean@example.com",
  "motDePasse": "Password123!",
  "fonction": "Médecin",
  "specialite": "Cardiologie"
}
```

**Backend:**
1. Hashe le mot de passe (bcrypt)
2. Crée l'utilisateur avec `emailVerified = false`
3. Génère un code à 6 chiffres
4. Stocke le code avec expiration (10 min)
5. Envoie le code par email

**Réponse:**
```json
{
  "success": true,
  "message": "Un code de vérification a été envoyé à votre email",
  "data": {
    "user": {
      "id": "...",
      "email": "jean@example.com",
      "emailVerified": false
    }
  }
}
```

### Étape 2: Vérification email
```http
POST /api/auth/verify-email
Content-Type: application/json

{
  "email": "jean@example.com",
  "verificationCode": "123456"
}
```

**Backend:**
1. Vérifie le code et l'expiration
2. Met `emailVerified = true`
3. Autorise le login

**Réponse:**
```json
{
  "success": true,
  "message": "Email vérifié avec succès",
  "data": {
    "user": {
      "id": "...",
      "email": "jean@example.com",
      "emailVerified": true
    }
  }
}
```

## 🔵 FLOW B — Login email

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "jean@example.com",
  "motDePasse": "Password123!"
}
```

**Conditions vérifiées:**
1. ✅ Email + motDePasse valides
2. ✅ `emailVerified = true`
3. ✅ `profileComplete = true`

**Réponse:**
```json
{
  "success": true,
  "message": "Connexion réussie",
  "data": {
    "user": { ... },
    "token": "eyJhbGc..."
  }
}
```

**Erreurs possibles:**
- `EMAIL_NOT_VERIFIED`: Email non vérifié → Rediriger vers /verify-email
- `PROFILE_INCOMPLETE`: Profil incomplet → Rediriger vers /complete-profile

## 🌍 FLOW C — OAuth Google

### Boutons OAuth
Visibles sur:
- Page LOGIN
- Page SIGNUP

**Même bouton = signup + login automatique**

### Initier OAuth

```http
GET /api/oauth/google
```

### Callback OAuth

**Backend reçoit:**
```javascript
{
  provider: "google" | "facebook",
  providerId: "...",
  email: "user@example.com",
  fullName: "Jean Dupont"
}
```

### CAS 1: Utilisateur existe (email trouvé)

**Actions:**
1. Connecter l'utilisateur
2. Lier `provider` et `providerId` si pas encore liés
3. Met `emailVerified = true`

**Si profil complet:**
```
→ Redirection: /oauth/success?token=...
```

**Si profil incomplet:**
```
→ Redirection: /complete-profile?userId=...
```

### CAS 2: Nouvel utilisateur OAuth

**Création:**
```javascript
{
  email: "user@example.com",
  nom: "Dupont",
  prenom: "Jean",
  provider: "google",
  providerId: "...",
  motDePasse: null,
  emailVerified: true,
  fonction: null,
  specialite: null,
  profileComplete: false
}
```

**Redirection:**
```
→ /complete-profile?userId=...&email=...&nom=...&prenom=...
```

## 🧾 FLOW D — Compléter le profil (OBLIGATOIRE)

```http
POST /api/auth/complete-profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "fonction": "Médecin",
  "specialite": "Cardiologie"
}
```

**Actions:**
1. Met `fonction` et `specialite`
2. Met `profileComplete = true`

**Réponse:**
```json
{
  "success": true,
  "message": "Profil complété avec succès",
  "data": {
    "user": { ... },
    "token": "eyJhbGc..."
  }
}
```

**Après validation:**
→ Accès à l'application autorisé

## 🚫 Règles de blocage (Middleware)

### `requireCompleteProfile`

Bloque l'accès si:
```javascript
(provider === 'local' && !emailVerified)
|| !fonction
|| !specialite
|| !profileComplete
```

**Codes d'erreur:**
- `EMAIL_NOT_VERIFIED`: Email non vérifié
- `PROFILE_INCOMPLETE`: Profil incomplet

### Usage

```javascript
// Routes nécessitant un profil complet
router.get('/api/events', authenticate, requireCompleteProfile, getEvents);

// Route de complétion de profil (pas de requireCompleteProfile)
router.post('/api/auth/complete-profile', authenticate, completeProfile);
```

## 🔁 Liaison des comptes (IMPORTANT)

### Scénario

1. Utilisateur s'inscrit par **email** → `provider = "local"`
2. Plus tard, utilise **Google** avec le même email

### Action du backend

```javascript
// Ne PAS créer nouveau compte
// Lier le provider au compte existant
await prisma.user.update({
  where: { email },
  data: {
    provider: "google",
    providerId: "...",
    emailVerified: true
  }
});
```

→ **Pas de duplication de compte**

## 🔐 Sécurité

### ✅ Implémenté

1. **Bcrypt** pour les mots de passe
2. **OAuth côté backend uniquement** (Client ID + Secret)
3. **HTTPS** (en production)
4. **Expiration des codes** (10 minutes)
5. **Rate limiting** sur vérification (5 tentatives max)
6. **Index unique** sur email
7. **Index unique** sur providerId
8. **JWT sécurisé** (7 jours expiration)
9. **HTTP-only cookies** pour les tokens

### Rate Limiting

```javascript
// Après 5 tentatives échouées
accountLockedUntil = now + 30 minutes
```

## 📊 Diagramme des flows

```mermaid
graph TD
    A[Utilisateur] --> B{Méthode?}
    B -->|Email| C[Signup]
    B -->|OAuth| D[OAuth Flow]
    
    C --> E[Code envoyé]
    E --> F[Verify Email]
    F --> G{Email vérifié?}
    G -->|Oui| H[Login autorisé]
    G -->|Non| F
    
    D --> I{Compte existe?}
    I -->|Oui| J[Login + Lier provider]
    I -->|Non| K[Créer compte]
    
    J --> L{Profil complet?}
    K --> M[Complete Profile]
    L -->|Oui| N[Dashboard]
    L -->|Non| M
    M --> N
    
    H --> O[Login]
    O --> P{Vérifications?}
    P -->|OK| N
    P -->|Email non vérifié| F
    P -->|Profil incomplet| M
```

## 🎨 Frontend - Pages requises

### 1. Signup (`/signup`)
- Formulaire: nom, prenom, email, motDePasse, fonction, specialite
- Bouton OAuth: Google
- Lien: "Déjà inscrit? Se connecter"

### 2. Verify Email (`/verify-email`)
- Input: Code à 6 chiffres
- Bouton: Vérifier
- Bouton: Renvoyer le code
- Message: "Code envoyé à [email]"

### 3. Login (`/login`)
- Formulaire: email, motDePasse
- Bouton OAuth: Google
- Lien: "Pas de compte? S'inscrire"
- Lien: "Mot de passe oublié?"

### 4. Complete Profile (`/complete-profile`)
- Affiche: email, nom, prenom (readonly)
- Formulaire: fonction, specialite
- Bouton: Compléter le profil
- Message: "Merci de compléter votre profil pour accéder à l'application"

### 5. OAuth Success (`/oauth/success`)
```javascript
// Récupérer token depuis URL
const params = new URLSearchParams(window.location.search);
const token = params.get('token');

// Stocker dans localStorage
localStorage.setItem('token', token);

// Rediriger
window.location.href = '/dashboard';
```

## 🧪 Tests

### Test manuel complet

#### Test 1: Signup email
1. POST /api/auth/signup
2. Vérifier email reçu
3. Noter le code à 6 chiffres

#### Test 2: Vérification
1. POST /api/auth/verify-email avec le code
2. Vérifier `emailVerified = true` dans la réponse

#### Test 3: Login
1. POST /api/auth/login
2. Vérifier réception du token

#### Test 4: OAuth Google
1. Navigateur: GET http://localhost:5000/api/oauth/google
2. Se connecter avec Google
3. Si premier accès: compléter le profil
4. Si déjà inscrit: login direct

#### Test 5: Liaison des comptes
1. S'inscrire par email: user@gmail.com
2. Se connecter avec Google: user@gmail.com
3. Vérifier que le provider est lié (pas de duplication)

## 🐛 Codes d'erreur

| Code | Message | Action |
|------|---------|--------|
| `EMAIL_NOT_VERIFIED` | Email non vérifié | → /verify-email |
| `PROFILE_INCOMPLETE` | Profil incomplet | → /complete-profile |
| `ACCOUNT_LOCKED` | Compte verrouillé | → Attendre 30 min |
| `INVALID_CODE` | Code invalide | → Renvoyer code |
| `CODE_EXPIRED` | Code expiré | → Renvoyer code |

## 📦 Dépendances

```json
{
  "bcryptjs": "^2.4.3",
  "passport": "^0.6.0",
  "passport-google-oauth20": "^2.0.0",
  "jsonwebtoken": "^9.0.2",
  "@prisma/client": "^5.0.0"
}
```

## 🔗 Liens utiles

- [Documentation Prisma](https://www.prisma.io/docs)
- [Passport Google OAuth](http://www.passportjs.org/packages/passport-google-oauth20/)
- [Passport Facebook OAuth](http://www.passportjs.org/packages/passport-facebook/)