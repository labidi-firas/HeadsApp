# Soutenance Technique — HeadsApp
## Fiche de révision complète (Questions / Réponses)

---

## 1. ARCHITECTURE GÉNÉRALE

### Q : Décris l'architecture globale du projet.
**R :**
HeadsApp est une application full-stack avec une architecture microservices :

| Couche | Technologie | Rôle |
|--------|------------|------|
| Frontend | React + TypeScript (Vite) | Interface utilisateur (Admin, Labo, Participant) |
| Backend API | Node.js + Express | API REST, logique métier, auth |
| Base de données | MongoDB + Prisma ORM | Stockage persistant |
| Microservice IA | Python + FastAPI | Matching IA (RapidFuzz + MiniLM) |
| Monitoring | Prometheus + Grafana | Métriques et dashboards |
| Blockchain | Polygon Amoy (ethers.js v6) | Ancrage des certificats |
| Communication | Nodemailer + Twilio | Emails + appels vocaux |
| CI/CD | GitHub Actions | Déploiement automatique sur Azure |

**Flux de communication :**
```
Navigateur → React → Express API → MongoDB
                              ↘→ Python FastAPI (matching IA)
                              ↘→ Polygon Amoy (blockchain)
                              ↘→ Twilio (appels) / Nodemailer (email)
```

---

### Q : Quels sont les trois rôles utilisateurs et leurs différences ?
**R :**

| Rôle | Accès | Profil associé |
|------|-------|----------------|
| `ADMIN` | Dashboard global, gestion users, certificats, check-in | `Administrateur` (niveau, permissions[]) |
| `LABORATORY` | Déclarer participants, import CSV, voir matchings | `Laboratoire` (nomLaboratoire, domain) |
| `PARTICIPANT` | S'inscrire aux événements, voir ses certificats | `Participant` (fonction, organisation) |

**Sous-rôle laboratoire :**
- `DELEGUE` → accès complet (crée l'équipe, exporte, gère tout)
- `SUPERVISEUR` → accès restreint (ne peut pas exporter, surveille uniquement)

---

## 2. INTELLIGENCE ARTIFICIELLE — MATCHING

### Q : Est-ce un vrai AI ? Comment il run ?
**R :**

**Oui, c'est un vrai AI.** Voici le détail :

#### Ce qui est "vrai AI"

**1. `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`**
C'est un **vrai modèle de deep learning** (réseau de neurones Transformer) entraîné par Microsoft sur des millions de phrases en 50+ langues. Il pèse ~117MB.

```python
from sentence_transformers import SentenceTransformer
MODEL = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')
```

Quand tu fais `MODEL.encode("Mohamed Ben Ali")` → il retourne un **vecteur de 384 nombres** (embedding) qui représente le sens du texte dans l'espace mathématique. Deux noms similaires → vecteurs proches → cosine similarity élevée.

**2. `LogisticRegression` (scikit-learn)**
C'est un **vrai modèle ML** entraîné **par notre application** avec les feedbacks des labs. Il apprend à partir des décisions humaines : "ce score = bon match" ou "ce score = mauvais match".

#### Comment il run

```
Au démarrage du container Python :
  → FastAPI (uvicorn) démarre sur port 8000
  → sentence-transformers charge le modèle MiniLM en RAM (~117MB)
  → Le modèle reste chargé en mémoire → rapide à chaque appel

Quand le backend Node.js appelle /match :
  → Python reçoit { candidate: {...}, pool: [...] }
  → Pour chaque candidat dans pool :
      MiniLM.encode(nom_a) → vecteur 384 dims
      MiniLM.encode(nom_b) → vecteur 384 dims
      cosine_similarity(vecteur_a, vecteur_b) → score 0-1
      + RapidFuzz.ratio(nom_a, nom_b) → score 0-100
      → blended score = 0.60 × rapidfuzz + 0.40 × cosine
  → Retourne les meilleurs matches avec scores
```

#### Ce qui n'est PAS "vrai AI" (mais reste utile)

**RapidFuzz** → pas de l'IA, c'est un algorithme classique (Levenshtein, distance d'édition). Très rapide car écrit en C++. Il gère les fautes de frappe.

**LogisticRegression** → du ML classique (pas du deep learning). Simple mais efficace pour un problème binaire (correct / incorrect).

#### Réponse à dire en soutenance

> *"Le vrai AI c'est MiniLM — un modèle Transformer pré-entraîné par Microsoft que j'ai intégré via la bibliothèque sentence-transformers. Il tourne dans un microservice Python FastAPI dans un container Docker séparé. Le modèle est chargé en mémoire au démarrage du container et reste disponible pour tous les appels. Je l'ai combiné avec RapidFuzz (algorithme classique) pour avoir à la fois la robustesse aux typos ET la compréhension sémantique."*

---

### Q : Tu as créé ton propre modèle IA ou consommé un modèle existant ?
**R :**
Les deux. Le système utilise **deux niveaux** :

**Niveau 1 — Modèles pré-entraînés (consommés) :**
- **`sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`** (HuggingFace)
  - Modèle de 384 dimensions, multilingue, entraîné sur 50+ langues
  - On ne l'a PAS entraîné : on l'utilise tel quel pour calculer la similarité sémantique entre deux noms
- **RapidFuzz** (bibliothèque Python) → algorithmes de fuzzy string matching

**Niveau 2 — Modèle entraîné par nous :**
- **`LogisticRegression`** de scikit-learn
- On l'entraîne **avec les feedbacks réels des laboratoires** (validations / rejets)
- Input : [scoreNom, scoreDateNaissance, scoreCIN, scoreEmail, has_dob, has_cin]
- Output : probabilité que ce soit le bon match (1 = correct, 0 = incorrect)
- Il se réentraîne automatiquement dès qu'on accumule ≥ 10 exemples de feedback

**Résumé :** On consomme MiniLM + RapidFuzz pour le calcul de scores. On entraîne notre propre LogisticRegression sur les décisions humaines pour affiner la prédiction finale.

---

### Q : Comment fonctionne exactement le score de matching ?
**R :**
Le score final est une **moyenne pondérée** de 4 dimensions :

| Dimension | Poids | Méthode |
|-----------|-------|---------|
| Nom complet | 0.40 | `0.60 × RapidFuzz + 0.40 × cosine_similarity(MiniLM)` |
| Date de naissance | 0.20 | Exact=100, même mois=50, même année=20, différent=0 |
| CIN (carte identité) | 0.30 | `RapidFuzz.ratio` sur l'ID normalisé |
| Email | 0.10 | Exact=100, sinon `RapidFuzz.ratio` |

```python
# Exemple pour le nom :
rapid_fuzzy = max(token_sort_ratio, partial_ratio, WRatio)
embedding_a = MODEL.encode(nom_normalise_a)
embedding_b = MODEL.encode(nom_normalise_b)
cosine_sim = np.dot(emb_a, emb_b) / (norm(emb_a) * norm(emb_b))
name_score = 0.60 * rapid_fuzzy + 0.40 * (cosine_sim * 100)
```

**Score final :**
```
total = Σ(score_dimension × poids) / Σ(poids_actifs)
```
(Les poids s'adaptent si CIN ou DOB sont absents)

**Niveaux de confiance :**
- ≥ 85 → `high`
- ≥ 60 → `medium`
- ≥ 30 → `low`
- < 30 → `none`

---

### Q : Pourquoi combiner RapidFuzz ET MiniLM ? Pas juste l'un des deux ?
**R :**
Chacun a ses forces et faiblesses :

| | RapidFuzz | MiniLM |
|-|-----------|--------|
| **Force** | Très rapide, gère bien les fautes de frappe | Comprend le sens sémantique, multilinguisme |
| **Faiblesse** | Sensible aux différences d'écriture (Jean vs John) | Plus lent (calcul d'embeddings), indifférent aux typos légers |

**Exemple concret :**
- "Mohamed Ben Ali" vs "M. Ben Ali" → RapidFuzz : 60, MiniLM : 95 → combiné : 74 ✅
- "Ahmed" vs "Ahamed" (faute de frappe) → RapidFuzz : 91, MiniLM : 70 → combiné : 83 ✅

On obtient le meilleur des deux mondes : robustesse aux typos ET compréhension sémantique.

---

### Q : Comment fonctionne le système de feedback et l'apprentissage ?
**R :**
```
1. Lab voit un matching proposé par l'IA
2. Lab valide (correct) ou rejette (incorrect)
3. Backend envoie POST /feedback à Python avec :
   { scores: [scoreNom, scoreDOB, scoreCIN, scoreEmail, has_dob, has_cin], label: 1 ou 0 }
4. Python stocke l'exemple dans training_data.json
5. Dès que N ≥ 10 exemples : réentraîne LogisticRegression
6. Le modèle améliore sa précision sur les futures prédictions
```

Cela permet au système de **s'adapter aux habitudes spécifiques de chaque laboratoire** (certains labs ont des données avec emails toujours présents, d'autres non).

---

## 3. PYTHON — MICROSERVICE FASTAPI

### Q : Où se trouve l'appel Python ? Est-il local ?
**R :**
Le microservice Python tourne dans un **container Docker séparé** sur le port 8000.

**En local (docker-compose) :**
```
Backend Node.js → http://python-matching:8000/match
```
Le nom `python-matching` est le nom du service Docker — résolu automatiquement par le réseau interne Docker (`headsapp-net`).

**En production (Azure) :**
```
Backend → https://headsapp-matching2-dfesemazdyhafraq.francecentral-01.azurewebsites.net/match
```

**Code dans le backend Node.js (`priseEnChargeController.js`) :**
```javascript
const response = await fetch('http://python-matching:8000/match', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    candidate: { nom, prenom, dateNaissance, carteIdentite, email },
    pool: participantsOfficiels
  })
});
const result = await response.json();
// Stocke ResultatCorrespondance avec les scores
```

**Plan de secours :** Si Python est injoignable, le backend bascule sur `backend/src/utils/matching.js` — une implémentation pure JavaScript de l'algorithme (Levenshtein, token sort, etc.).

---

### Q : Quels sont les endpoints du microservice Python ?
**R :**

| Endpoint | Méthode | Description |
|----------|---------|-------------|
| `/match` | POST | Lance le matching d'un candidat contre une liste |
| `/feedback` | POST | Envoie le résultat humain pour entraîner le modèle |
| `/analyze-dataset` | POST | Détecte les erreurs de données (colonnes échangées, etc.) |
| `/model-status` | GET | Retourne la précision actuelle du classifieur |
| `/retrain` | POST | Force le réentraînement immédiat |
| `/metrics` | GET | Métriques Prometheus |
| `/health` | GET | Healthcheck |

---

### Q : Qu'est-ce que `/analyze-dataset` détecte exactement ?
**R :**
Avant d'importer un fichier CSV/Excel, le système analyse les données et détecte :

**Problèmes globaux :**
- Colonnes échangées : nom ↔ email, prenom ↔ dateNaissance, etc.
- Format de date incorrect (attendu : DD/MM/YYYY ou YYYY-MM-DD)

**Problèmes par ligne :**
- Noms numériques (ex: "12345" dans le champ nom)
- Email dans le champ nom ou prénom
- Spécialité dans le mauvais champ
- Décalage de colonnes (toutes les valeurs d'une ligne décalées d'une colonne)

Le système propose des **corrections automatiques** avec un score de confiance, que le lab peut appliquer avant d'importer.

---

## 4. BLOCKCHAIN — POLYGON AMOY

### Q : Pourquoi avoir intégré la blockchain ? Comment ça marche ?
**R :**
**Pourquoi :** Pour garantir l'**authenticité et l'infalsifiabilité** des certificats de participation. Quelqu'un pourrait falsifier un PDF — la blockchain permet de le détecter.

**Comment ça marche (étapes) :**

```
1. GÉNÉRATION :
   Admin génère le PDF d'un certificat (PDFKit)
   → Calcul du hash SHA256 du PDF
   → Stockage dans Certificate.pdfHash en base

2. ANCRAGE (blockchain) :
   On crée les métadonnées : { v:1, id: certId, hash: pdfHash, event, ts }
   → Encodage JSON → hexadécimal (UTF-8)
   → Transaction 0-valeur envoyée sur Polygon Amoy (ethers.js v6)
     wallet.sendTransaction({ to: wallet.address, value: 0n, data: dataHex })
   → La transaction est visible sur amoy.polygonscan.com
   → On stocke le txHash en base (Certificate.blockchainTxHash)

3. VÉRIFICATION (publique, sans compte) :
   GET /api/certificates/verify/:token
   → Recalcul du hash du PDF actuel
   → Comparaison avec le hash stocké
   → Validation du format du txHash (0x + 64 hex chars)
   → Retourne { valid: true/false, tampered: true/false, reason }
```

**Si POLYGON_PRIVATE_KEY non configuré :** Mode simulation — fake txHash généré par SHA256 locale, réseau affiché = `polygon-simulated`.

**Technologie :** `ethers.js v6` (`JsonRpcProvider`, `Wallet`, `sendTransaction`)

---

### Q : Pourquoi une transaction "0 valeur" (0 ETH/POL) ? C'est possible ?
**R :**
Oui, c'est parfaitement valide. Une transaction blockchain ne doit pas forcément transférer de l'argent. On envoie une transaction de soi-même à soi-même (`to: wallet.address`) avec `value: 0` — on paie uniquement les **gas fees** (~0.002 POL, moins de 0.001€ en testnet).

L'intérêt : le champ `data` de la transaction peut contenir du texte arbitraire. On y encode nos métadonnées (hash du PDF, ID du certificat...). Ces données sont **immuables et publiquement vérifiables** sur la blockchain pour toujours.

---

### Q : Polygon Amoy, c'est quoi ? Pourquoi pas Ethereum mainnet ?
**R :**
- **Ethereum mainnet** : réseau principal, transactions coûtent des dizaines d'euros en gas → trop cher pour un projet académique
- **Polygon Amoy** : testnet officiel de Polygon (remplace Mumbai, déprécié en 2024)
  - Transactions gratuites (ou quasi-gratuites avec faucet)
  - POL (anciennement MATIC) obtenu gratuitement via faucet.polygon.technology
  - Compatible EVM (même interface que Ethereum, même outils)
  - Transactions visibles sur `amoy.polygonscan.com`

Pour une vraie mise en production, on passerait sur le mainnet Polygon avec de vrais fonds.

---

## 5. DOCKER

### Q : Pourquoi Docker ? Ça sert à quoi concrètement ?
**R :**
Docker permet de **packager chaque service dans un conteneur isolé** avec toutes ses dépendances, pour qu'il fonctionne identiquement partout (dev, staging, production).

**Les 5 services docker-compose.yml :**

| Service | Image | Port | Rôle |
|---------|-------|------|------|
| `backend` | Dockerfile (Node.js) | 5000 | API Express |
| `python-matching` | Dockerfile (Python 3.10) | 8000 | FastAPI IA |
| `mongodb` | mongo:7.0 | 27017 | Base de données |
| `prometheus` | prom/prometheus:v2.52.0 | 9090 | Collecte métriques |
| `grafana` | grafana/grafana:11.1.0 | 3000 | Dashboards visuels |

**Communication entre services :**
- Tous sont sur le même réseau Docker (`headsapp-net` — bridge)
- Le backend appelle Python par son nom DNS : `http://python-matching:8000`
- Aucun port n'a besoin d'être exposé publiquement entre eux

**Avantages concrets :**
1. Pas besoin d'installer Python localement pour que le backend fonctionne
2. MongoDB tourne dans un container → pas d'installation locale
3. `docker-compose up -d` → tout démarre en une commande
4. En production, on déploie la même image → "works on my machine" éliminé

---

### Q : Comment lancer le projet en local ?
**R :**
```bash
# 1. Cloner le repo
git clone https://github.com/labidi-firas/HeadsApp.git

# 2. Configurer les variables d'environnement
cp backend/.env.example backend/.env
# Remplir DATABASE_URL, JWT_SECRET, etc.

# 3. Lancer tous les services
docker-compose up -d

# Services disponibles :
# Frontend :  http://localhost:8080 (Vite dev server, séparé)
# Backend :   http://localhost:5000
# Python IA : http://localhost:8000
# MongoDB :   localhost:27017
# Prometheus: http://localhost:9090
# Grafana :   http://localhost:3000 (admin / headsapp2026)
```

---

## 6. PROMETHEUS + GRAFANA

### Q : Pourquoi Prometheus et Grafana ? Ça ne suffisait pas de mettre des console.log ?
**R :**
`console.log` → on lit des logs texte quand il y a un problème.
Prometheus + Grafana → on **visualise des tendances en temps réel** et on peut configurer des **alertes automatiques**.

**Ce que Prometheus fait :**
- Scrape (interroge) les endpoints `/metrics` du backend et du microservice Python toutes les 15-30 secondes
- Stocke les données en série temporelle (15 jours de rétention)
- Les métriques sont des compteurs, histogrammes, jauges

**Ce que Grafana fait :**
- Se connecte à Prometheus comme datasource
- Affiche des graphiques : latence HTTP, volume de requêtes, taux de succès des scans QR, etc.

**Métriques custom du backend :**
```
http_request_duration_seconds        → latence par route/méthode/status
headsapp_qr_scans_total              → scans QR (succès vs échec)
headsapp_certificates_generated_total → certificats générés (par template)
headsapp_user_logins_total           → connexions (OAuth vs JWT)
headsapp_ai_matching_requests_total  → appels au matching IA
headsapp_active_events               → nombre d'événements actifs
```

**Métriques custom Python :**
```
headsapp_matching_requests_total    → par niveau de confiance (high/medium/low/none)
headsapp_matching_duration_seconds  → temps de traitement du matching
headsapp_model_accuracy             → précision du LogisticRegression
headsapp_feedback_total             → feedbacks reçus (correct vs incorrect)
```

**Implémentation backend (prom-client) :**
```javascript
// middleware/metrics.js
const httpDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5]
});

// Sur chaque requête :
const end = httpDuration.startTimer();
res.on('finish', () => end({ method, route: normalizedRoute, status_code }));
```

---

## 7. GITHUB ACTIONS — CI/CD

### Q : Pourquoi GitHub Actions ? Comment ça fonctionne ?
**R :**
GitHub Actions automatise le **déploiement sur Azure** à chaque push sur `main` — sans intervention manuelle.

**Sans CI/CD :**
```
Push code → SSH dans le serveur → git pull → npm install → pm2 restart → espérer que ça marche
```

**Avec GitHub Actions :**
```
Push code → GitHub détecte → lance le workflow → teste, build, déploie → Azure App Service mis à jour
```

**Workflow 1 — Backend Node.js (`.github/workflows/deploy-backend.yml`) :**
```yaml
Déclencheur : push sur main, fichiers backend/**
Étapes :
  1. Checkout du code
  2. Setup Node.js 20 + npm ci (cache)
  3. npm ci --omit=dev (dépendances prod seulement)
  4. prisma generate (génère le client Prisma)
  5. azure/webapps-deploy → héberge sur headsapp-backend (Azure App Service)
```

**Workflow 2 — Microservice Python (`.github/workflows/deploy-matching.yml`) :**
```yaml
Déclencheur : push sur main, fichiers backend/python_matching/**
Étapes :
  1. Checkout
  2. Login GitHub Container Registry (ghcr.io)
  3. Build image Docker + push vers ghcr.io/labidi-firas/headsapp-matching:latest
  4. Scan de sécurité Trivy (CRITICAL, HIGH)
  5. Upload rapport Trivy (artefact 30 jours)
  6. azure/webapps-deploy → déploie l'image sur headsapp-matching2
```

**Secrets GitHub Actions utilisés :**
- `AZURE_BACKEND_PUBLISH_PROFILE` → credentials Azure pour le backend
- `DATABASE_URL` → connexion MongoDB (pour prisma generate)
- `GHCR_TOKEN` → token pour pousser l'image Docker

---

### Q : C'est quoi Trivy dans le workflow Python ?
**R :**
Trivy est un scanner de vulnérabilités open-source. Après avoir buildé l'image Docker du microservice Python, on la scanne pour détecter des dépendances avec des failles de sécurité connues (CVE).

Si une dépendance Python a une vulnérabilité critique ou haute, Trivy la signale dans un rapport JSON (conservé 30 jours comme artefact du workflow). Cela fait partie des bonnes pratiques **DevSecOps** — intégrer la sécurité dans le pipeline CI/CD.

---

## 8. BASE DE DONNÉES — ENTITÉS ET RELATIONS

### Q : Explique les principales entités et leurs relations.
**R :**

**Entités principales :**

```
User (1) ──── (1) Laboratoire
User (1) ──── (1) Participant
User (1) ──── (1) Administrateur

Event (1) ──── (N) ParticipantOfficiel    [liste officielle importée]
Event (1) ──── (N) PriseEnCharge          [déclarations des labs]
Event (1) ──── (N) EventRegistration      [inscriptions participants]
Event (1) ──── (N) Badge
Event (1) ──── (N) AttendanceRecord       [log check-in QR]
Event (1) ──── (N) OfficialAttendee       [présents confirmés]
Event (1) ──── (N) Certificate

Laboratoire (1) ──── (N) PriseEnCharge

PriseEnCharge (1) ──── (N) ResultatCorrespondance
ParticipantOfficiel (1) ──── (N) ResultatCorrespondance
EventRegistration (1) ──── (N) ResultatCorrespondance

OfficialAttendee (1) ──── (0..1) Certificate
```

**Cascade deletes :** Supprimer un Event supprime automatiquement tous ses ParticipantsOfficiels, PrisesEnCharge, Badges, OfficialAttendees, Certificates, etc.

---

### Q : Quelle est la différence entre ParticipantOfficiel, OfficialAttendee, EventRegistration ?
**R :**

| Entité | Quand créé | Qui crée | Rôle |
|--------|-----------|----------|------|
| `ParticipantOfficiel` | Import CSV/Excel par le lab | Laboratoire | Liste des personnes déclarées pour sponsoring (matching IA) |
| `EventRegistration` | Inscription en ligne | Participant (self-service) | Inscriptions via le formulaire public de l'événement |
| `OfficialAttendee` | Après check-in QR | Système (check-in) | Personnes physiquement présentes à l'événement — éligibles aux certificats |

`OfficialAttendee` est la source de vérité pour les certificats : seules les personnes scannées (`certificateGenerated` flag) reçoivent un PDF.

---

### Q : Comment fonctionne le check-in QR ?
**R :**
```
1. Badge PDF envoyé au participant → contient un QR code
2. QR encode un JWT token signé (qrToken)
3. Admin scanne avec le scanner de l'app (/admin/check-in)
4. Frontend envoie POST /api/attendance/check-in { qrToken }
5. Backend :
   a. Vérifie le JWT (signature, expiration)
   b. Extrait badgeId + participantEmail
   c. Crée AttendanceRecord (timestamp, checkedInBy)
   d. Crée ou met à jour OfficialAttendee (attendanceStatus: PRESENT)
6. Réponse : nom du participant + événement (affiché à l'écran)
```

Contrainte unique sur `(badgeId, eventId)` → impossible de checker deux fois le même badge pour le même événement.

---

## 9. AUTHENTIFICATION

### Q : Comment fonctionne l'authentification JWT ?
**R :**

**Connexion :**
```
POST /api/auth/login { email, password }
→ Vérification bcrypt du mot de passe
→ Génération Access Token (JWT, HS256, expire 1 jour)
→ Génération Refresh Token (64 bytes hex aléatoire, expire 7 jours)
→ Stockage Refresh Token en base (User.refreshToken)
→ Envoi des deux en httpOnly cookie
```

**Chaque requête authentifiée :**
```
Requête → middleware authenticate()
→ Extrait token depuis cookie ou header Authorization: Bearer
→ jwt.verify(token, JWT_SECRET)
→ Charge l'utilisateur depuis DB
→ Vérifie statut ACTIVE
→ req.user = user → suite de la chaîne
```

**Renouvellement :**
```
Access token expiré → POST /api/auth/refresh
→ Lit refreshToken depuis cookie
→ Vérifie en base (non révoqué)
→ Génère nouveau Access Token
→ Retourne au client
```

**OAuth Google :**
```
"Se connecter avec Google" → /api/oauth/google → Google consent screen
→ Callback → Passport extrait profil (email, nom, photo)
→ Trouve ou crée le User en base
→ Génère JWT + Refresh token → cookie httpOnly
→ Redirect frontend → /oauth/success
```

---

### Q : Pourquoi httpOnly pour les cookies ?
**R :**
Un cookie `httpOnly` n'est pas accessible via `document.cookie` en JavaScript. Cela protège contre les attaques **XSS** : même si un script malveillant est injecté dans la page, il ne peut pas lire le token d'authentification.

`secure: true` (en production) → cookie envoyé uniquement en HTTPS.
`sameSite: 'none'` (en production) → nécessaire pour les requêtes cross-origin entre le frontend Vercel et le backend Azure.

---

## 10. FONCTIONS IMPORTANTES

### Q : Explique la fonction `generateBatch` dans les certificats.
**R :**
```javascript
// POST /api/certificates/event/:eventId/generate
async function generateBatch(req, res) {
  // 1. Récupère l'événement
  const event = await prisma.event.findUnique({ where: { id: eventId } });

  // 2. Récupère TOUS les OfficialAttendees
  const allAttendees = await prisma.officialAttendee.findMany({ where: { eventId } });

  // 3. Récupère les certificats déjà créés pour cet événement
  const existingCerts = await prisma.certificate.findMany({ where: { eventId }, select: { officialAttendeeId: true } });
  const certifiedIds = new Set(existingCerts.map(c => c.officialAttendeeId));

  // 4. Filtre : garde ceux qui n'ont pas encore de certificat réel
  const attendees = allAttendees.filter(a => !a.certificateGenerated || !certifiedIds.has(a.id));

  // 5. Corrige les flags "stale" (marqué true mais pas de cert en base)
  for (const a of attendees) {
    if (a.certificateGenerated && !certifiedIds.has(a.id)) {
      await prisma.officialAttendee.update({ where: { id: a.id }, data: { certificateGenerated: false } });
    }
  }

  // 6. Pour chaque attendee éligible : génère le PDF + hash + crée Certificate
  for (const attendee of attendees) {
    const { pdfBuffer, pdfHash } = await generateCertificate({ ... });
    await prisma.certificate.create({ data: { pdfHash, blockchainStatus: 'PENDING', ... } });
    await prisma.officialAttendee.update({ where: { id: attendee.id }, data: { certificateGenerated: true } });
    metrics.certificatesGenerated.inc({ template: templateId });
  }
}
```

**Bug corrigé :** Le flag `certificateGenerated: true` pouvait être stale (marqué true mais aucun Certificate en base). Le double-check contre `certifiedIds` évite que des personnes soient ignorées lors d'une regénération.

---

### Q : Explique la génération de PDF avec PDFKit.
**R :**
PDFKit est une bibliothèque Node.js qui crée des PDF de manière programmatique (pas de template HTML — du dessin vectoriel direct).

```javascript
// certificateService.js
const doc = new PDFDocument({ size: 'A4', layout: 'landscape' });

// Fond de page
doc.rect(0, 0, pageW, pageH).fill('#1a0a3e'); // navy

// Texte
doc.font('fonts/Playfair-Bold.ttf')
   .fontSize(48)
   .fillColor('#ffffff')
   .text(recipientName, { align: 'center' });

// QR Code (image PNG intégrée)
const qrBuffer = await QRCode.toBuffer(verifyUrl, { errorCorrectionLevel: 'H' });
doc.image(qrBuffer, x, y, { width: 80 });

// Hash SHA256
const hash = crypto.createHash('sha256').update(pdfBuffer).digest('hex');
```

3 templates : **Prestige** (navy/or), **Academy** (bleu/teal), **Heritage** (crème/or vintage).

---

### Q : Explique la fonction d'import CSV.
**R :**
```
1. Lab upload fichier CSV/Excel
2. Frontend : papaparse (CSV) ou xlsx (Excel) parse le fichier côté client
3. Aperçu des données affiché → POST /prises-en-charge/analyze-preview
4. Python /analyze-dataset détecte :
   - Colonnes échangées (nom ↔ email, etc.)
   - Dates mal formatées
   - Noms numériques, emails dans mauvais champs
5. Lab corrige les suggestions
6. POST /prises-en-charge/import { rows: [...], autoMatch: true }
7. Backend :
   - prisma.priseEnCharge.createMany({ data: rows })  (insert en batch)
   - Si autoMatch: boucle sur chaque row → appel Python /match → stocke ResultatCorrespondance
8. Retourne { imported: N, matched: M, errors: [] }
```

---

## 11. PACKAGES INSTALLÉS

### Q : Qu'avez-vous installé ? Cite les packages principaux et leur rôle.

**Backend Node.js :**
```
express          → Serveur HTTP, routing
@prisma/client   → ORM MongoDB (typage, queries)
jsonwebtoken     → Création et vérification JWT
bcrypt           → Hachage des mots de passe
passport         → Middleware OAuth (Google)
helmet           → Headers de sécurité (CSP, HSTS, X-Frame-Options)
cors             → Cross-Origin Resource Sharing
express-rate-limit → Limitation du nombre de requêtes (anti-bruteforce)
express-validator  → Validation des inputs utilisateur
pdfkit           → Génération de PDF
qrcode           → Génération QR codes
xlsx / papaparse → Lecture Excel / CSV
ethers           → Interaction Polygon blockchain (ethers.js v6)
nodemailer       → Envoi d'emails (SMTP Gmail)
twilio           → Appels vocaux automatisés
prom-client      → Exposition métriques Prometheus
node-cron        → Tâches planifiées (rappels, nettoyages)
multer           → Upload fichiers (CSV, images)
dotenv           → Variables d'environnement (.env)
morgan           → Logs HTTP
```

**Python microservice :**
```
fastapi          → Framework API REST async
uvicorn          → Serveur ASGI pour FastAPI
sentence-transformers → Embeddings MiniLM (similarité sémantique)
rapidfuzz        → Fuzzy string matching optimisé (C++)
scikit-learn     → LogisticRegression, cross-validation
numpy            → Calculs vectoriels (cosine similarity)
pandas           → Manipulation DataFrames (analyze-dataset)
prometheus-fastapi-instrumentator → Métriques Prometheus auto
```

**Frontend React :**
```
react + react-dom       → UI framework
typescript              → Typage statique
vite                    → Build tool (dev server rapide)
react-router-dom        → Routing SPA
axios                   → Requêtes HTTP vers le backend
@tanstack/react-query   → Gestion état serveur (cache, revalidation)
tailwindcss             → CSS utilitaire
shadcn/ui               → Composants UI (Button, Card, Table, etc.)
lucide-react            → Icônes SVG
recharts                → Graphiques (dashboard)
react-hook-form         → Gestion formulaires
zod                     → Validation schémas
```

---

## 12. SÉCURITÉ

### Q : Comment sécurisez-vous l'application ?

**R :**

| Menace | Protection |
|--------|-----------|
| Injection SQL | MongoDB (pas de SQL), Prisma ORM (requêtes paramétrées) |
| XSS | Cookie httpOnly, Content Security Policy (Helmet) |
| CSRF | SameSite cookie + CORS allowlist |
| Bruteforce login | express-rate-limit sur /api/auth/* |
| Accès non autorisé | JWT vérifié sur chaque route, RBAC avec authorizeRoles() |
| Mot de passe | bcrypt (hash unidirectionnel, salt auto) |
| Secrets exposés | Variables d'environnement (.env), jamais en code source |
| Dépendances vulnérables | Trivy scan automatique dans CI/CD |
| Secrets GitHub | Stockés dans GitHub Secrets, jamais en clair dans les workflows |

---

## 13. DÉPLOIEMENT — AZURE

### Q : Où est déployée l'application en production ?
**R :**

| Service | URL |
|---------|-----|
| Frontend | https://heads-app.vercel.app (Vercel) |
| Backend | https://headsapp-backend-dcbph4fmbrcjgfek.francecentral-01.azurewebsites.net |
| Python IA | https://headsapp-matching2-dfesemazdyhafraq.francecentral-01.azurewebsites.net |
| Base de données | MongoDB Atlas (cluster0.tmz6cnf.mongodb.net) |

- Frontend → **Vercel** (déploiement automatique depuis GitHub)
- Backend + Python → **Azure App Service** (déployés via GitHub Actions)
- MongoDB → **Atlas** (cloud managé, replica set pour Prisma)

---

## 14. QUESTIONS PIÈGES / DIFFICILES

### Q : Pourquoi MongoDB et pas PostgreSQL ou MySQL ?
**R :**
MongoDB (document store) est adapté à ce projet car :
1. Les données de matching IA et résultats sont des JSON imbriqués (ResultatCorrespondance avec scores multiples) → naturels en documents
2. Le champ `location` et `metadata` d'un Event sont des objets JSON flexibles (varies par événement)
3. Prisma supporte MongoDB avec une API identique à PostgreSQL → migration possible si besoin
4. MongoDB Atlas offre un cluster cloud gratuit avec replica set (requis par Prisma pour les transactions)

**Inconvénient reconnu :** MongoDB n'a pas de vraies transactions ACID multi-documents (sauf avec replica set). Pour un système bancaire, PostgreSQL serait préférable.

---

### Q : Pourquoi ne pas avoir utilisé une seule application au lieu de microservices ?
**R :**
La séparation backend Node.js / microservice Python existe pour une raison technique précise : **Python est le seul langage avec un accès mature à sentence-transformers et scikit-learn**.

Node.js n'a pas d'équivalent stable pour charger des modèles HuggingFace ou entraîner du ML. Plutôt que de convertir le modèle en ONNX ou d'utiliser TensorFlow.js (plus complexe, moins flexible), on a choisi l'approche microservice :
- Chaque service est dans son langage optimal
- Le microservice Python peut évoluer indépendamment (changer de modèle, ajouter des endpoints)
- En cas de crash Python, le backend reste opérationnel (fallback JS)

---

### Q : Et si le microservice Python est down en production ?
**R :**
Le backend a un **plan de secours en JavaScript** : `backend/src/utils/matching.js`.

Cette implémentation reproduit les algorithmes de base (Levenshtein, token sort ratio, partial ratio) en pur JavaScript, sans dépendance Python. Elle ne dispose pas du modèle MiniLM, donc les résultats sont légèrement moins précis sur les variations sémantiques (Jean vs John) — mais fonctionnels pour les cas standards (fautes de frappe, noms composés).

En pratique, `try { appel Python } catch { fallback JS }` dans le contrôleur.

---

### Q : Comment vous assurez-vous que le PDF n'a pas été falsifié ?
**R :**
```
1. À la génération : SHA256(pdfBuffer) → stocké dans Certificate.pdfHash
2. Hash ancré sur Polygon Amoy → txHash stocké
3. À la vérification publique (/verify/:token) :
   a. On recharge le Certificate depuis la DB
   b. On régénère le PDF avec les mêmes paramètres
   c. On recalcule SHA256 → compare avec le stored pdfHash
   d. Si différent → tampered: true (quelqu'un a modifié les données)
   e. On vérifie aussi que txHash a le bon format (0x + 64 chars hex)
```

**Limite :** La vérification compare le hash recalculé depuis la DB — pas depuis le fichier PDF que l'utilisateur a reçu. Si quelqu'un modifie le PDF sur son ordinateur et le soumet à la vérification, le hash ne correspondra pas. Mais si les données en DB sont modifiées, le hash stocké ne correspond plus au txHash sur la blockchain (immuable).

---

### Q : Qu'est-ce que Prisma ? C'est quoi un ORM ?
**R :**
**ORM** (Object-Relational Mapper) : couche d'abstraction entre le code et la base de données. Au lieu d'écrire des requêtes MongoDB directement :

```javascript
// Sans ORM (MongoDB driver brut) :
db.collection('users').findOne({ email: 'test@test.com' })

// Avec Prisma :
prisma.user.findUnique({ where: { email: 'test@test.com' } })
```

**Avantages Prisma :**
- Typage TypeScript automatique (autocomplete, erreurs à la compilation)
- `schema.prisma` = source unique de vérité pour les modèles
- Migrations gérées (`prisma migrate dev`)
- Prisma Client généré automatiquement à partir du schéma

---

### Q : Twilio, ça sert à quoi dans le projet ?
**R :**
Twilio est utilisé pour les **rappels vocaux automatisés** avant un événement.

```
1. Cron job → quelques jours avant l'événement :
   POST Twilio Studio Flow (TWILIO_STUDIO_FLOW_SID)
   → Twilio appelle le numéro du participant (TWILIO_PHONE_NUMBER)
   → Message vocal automatique (TTS ou pre-recorded) : "Rappel de votre inscription..."
   → CallLog créé avec status: pending

2. Participant répond :
   → Webhook Twilio → POST /api/calls/studio-callback
   → Backend met à jour CallLog (answered, confirmed, no-answer, etc.)
```

Le `BACKEND_PUBLIC_URL` (ngrok en développement) est nécessaire pour que Twilio puisse appeler le webhook en local.

---

### Q : Quel est le workflow complet d'un participant depuis l'inscription jusqu'au certificat ?
**R :**

```
1. INSCRIPTION
   Participant → /event-register/:eventId (formulaire public)
   → EventRegistration créé (sponsorshipStatus: none ou pending)
   → Si demande sponsoring : email envoyé au laboratoire

2. SPONSORING (optionnel)
   Lab approuve → sponsorshipStatus: approved + montant
   → Email de confirmation envoyé au participant
   → Badge PDF généré et envoyé par email (QR code inclus)

3. CHECK-IN
   Admin scanne le QR du badge le jour de l'événement
   → AttendanceRecord créé
   → OfficialAttendee créé (PRESENT)

4. GÉNÉRATION CERTIFICAT
   Admin → /admin/certificates → "Generate All"
   → POST /api/certificates/event/:id/generate
   → PDF généré pour chaque OfficialAttendee
   → SHA256 hash calculé et stocké

5. ANCRAGE BLOCKCHAIN
   Admin → "Anchor to Blockchain"
   → Transaction Polygon Amoy envoyée
   → txHash stocké en base

6. ENVOI EMAIL
   Admin → "Send All"
   → Certificat PDF envoyé par email avec lien de vérification

7. VÉRIFICATION PUBLIQUE
   Employeur scanne QR sur le PDF → /verify/certificate/:token
   → Hash vérifié + txHash Polygon confirmé
   → Page de vérification affiche : "✅ Authentic Certificate"
```

---

## 15. DONNÉES DÉMO — SCÉNARIO VIDÉO

### Création d'un événement (formulaire admin)

#### Champs obligatoires

| Champ | Valeur |
|-------|--------|
| **Title*** | `Congrès National de Cardiologie Interventionnelle 2026` |
| **Start Date*** | `2026-10-15` |
| **End Date*** | `2026-10-17` |
| **Location*** | `Hôtel El Mouradi Palm Marina, Sousse, Tunisie` |

#### Champs optionnels

| Champ | Valeur |
|-------|--------|
| **Association/Organizer** | `Société Tunisienne de Cardiologie et de Chirurgie Cardiovasculaire` |
| **Contact Email** | `contact@stcccv2026.tn` |
| **Phone** | `+216 73 241 500` |
| **Prix (DA)** | `350` |
| **Max Capacity** | `250` |
| **Nbre de nuitées** | `2` |
| **Nbre de diners** | `1` |

#### Description

```
Le Congrès National de Cardiologie Interventionnelle 2026 réunit les cardiologues,
chirurgiens cardiovasculaires et professionnels de santé de toute la Tunisie et du
Maghreb autour des dernières avancées en matière de cardiologie interventionnelle,
insuffisance cardiaque et imagerie cardiovasculaire.

Au programme : ateliers pratiques, sessions plénières, cas cliniques interactifs
et symposiums industriels avec prise en charge possible par les laboratoires
pharmaceutiques partenaires.
```

#### Programme Builder — 3 sessions

**Session 1**

| Champ | Valeur |
|-------|--------|
| Day / Date | `Jour 1 — 15 Octobre 2026` |
| Session title | `Ouverture officielle & Keynote : L'IA en cardiologie` |
| Start Time | `09:00` |
| End Time | `10:30` |
| Speaker | `Pr. Hedi Chaker` |
| Room | `Salle Plénière A` |

**Session 2**

| Champ | Valeur |
|-------|--------|
| Day / Date | `Jour 1 — 15 Octobre 2026` |
| Session title | `Atelier : Coronarographie et angioplastie percutanée` |
| Start Time | `11:00` |
| End Time | `13:00` |
| Speaker | `Dr. Sonia Marzouki` |
| Room | `Salle Atelier B` |

**Session 3**

| Champ | Valeur |
|-------|--------|
| Day / Date | `Jour 2 — 16 Octobre 2026` |
| Session title | `Symposium : Insuffisance cardiaque et nouvelles thérapies` |
| Start Time | `14:00` |
| End Time | `16:00` |
| Speaker | `Pr. Mehdi Boussaid` |
| Room | `Salle Plénière A` |

#### Workflow dans la vidéo
1. Créer l'événement → statut **DRAFT**
2. Remplir le formulaire avec les données ci-dessus
3. Ajouter les 3 sessions du programme
4. Sauvegarder → l'événement apparaît dans la liste
5. Changer le statut → **PUBLISHED** (montrer le dropdown)

---

## 16. RÉSUMÉ RAPIDE À MÉMORISER

```
Stack technique :
  Frontend  : React + TypeScript + TailwindCSS + Shadcn/UI (Vite)
  Backend   : Node.js + Express + MongoDB + Prisma
  IA        : Python + FastAPI + sentence-transformers (MiniLM) + RapidFuzz + scikit-learn
  Auth      : JWT (HS256) + OAuth Google (Passport.js) + bcrypt
  Emails    : Nodemailer (Gmail SMTP)
  Appels    : Twilio Studio
  PDF       : PDFKit (backend) — génération programmatique, pas de template HTML
  QR        : qrcode (npm) — correction d'erreur niveau H
  Blockchain: ethers.js v6 → Polygon Amoy Testnet — transaction 0-valeur self-transfer
  Monitoring: prom-client + prometheus-fastapi-instrumentator → Prometheus → Grafana
  CI/CD     : GitHub Actions → Azure App Service + Vercel
  Conteneurs: Docker Compose (5 services)
  DB Cloud  : MongoDB Atlas (replica set, France Central)

IA Matching :
  Score = 0.40×NomScore + 0.30×CINScore + 0.20×DOBScore + 0.10×EmailScore
  NomScore = 0.60×RapidFuzz + 0.40×MiniLM_cosine
  Feedback → LogisticRegression → réentraînement auto à 10+ samples

Blockchain :
  PDF → SHA256 hash → tx(data=JSON_metadata, value=0) → Polygon Amoy
  Vérification : recalcul hash + format txHash

Monitoring :
  Backend expose /metrics (prom-client)
  Python expose /metrics (prometheus-fastapi-instrumentator)
  Prometheus scrape toutes les 15-30s → Grafana dashboard
```

---

*Bonne chance pour ta soutenance !*
