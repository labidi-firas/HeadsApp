# HeadsApp — Deployment Guide

Complete reference for how the three services are deployed, configured, and how to fix the issues we encountered.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│  Browser / User                                             │
└───────────────────────────┬─────────────────────────────────┘
                            │ HTTPS
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  FRONTEND — Vercel                                          │
│  React + TypeScript + Vite                                  │
│  https://heads-app.vercel.app                               │
└───────────────────────────┬─────────────────────────────────┘
                            │ REST API calls (HTTPS)
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  BACKEND — Azure App Service (Linux, Node.js 22)            │
│  Express.js + Prisma (MongoDB)                              │
│  https://headsapp-backend-dcbph4fmbrcjgfek                  │
│              .francecentral-01.azurewebsites.net            │
└───────────────────────────┬─────────────────────────────────┘
                            │ HTTP POST /match, /analyze-dataset
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  PYTHON AI — Azure App Service (Linux, Docker container)    │
│  FastAPI + uvicorn + sentence-transformers + rapidfuzz      │
│  https://headsapp-matching2-dfesemazdyhafraq                │
│              .francecentral-01.azurewebsites.net            │
└─────────────────────────────────────────────────────────────┘
```

**MongoDB** is hosted on MongoDB Atlas and accessed by the backend via Prisma.

---

## 1. Frontend — Vercel

### Technology
- React 18 + TypeScript + Vite
- Source: `frontend/` directory

### How deployment works
The frontend is deployed directly on **Vercel** by connecting the GitHub repository.  
Every push to `main` that touches `frontend/` triggers an automatic Vercel build and deploy.

Vercel runs:
```
npm run build   →   dist/
```
and serves the resulting static files globally via its CDN.

### Environment variables (set in Vercel dashboard)
| Variable | Purpose |
|---|---|
| `VITE_API_URL` | URL of the backend API (e.g. `https://headsapp-backend-....azurewebsites.net`) |

### How to redeploy
Push any change to `frontend/` on the `main` branch. Vercel picks it up automatically.

**Important:** Vercel checks the git commit author's email against GitHub accounts. If the commit email is wrong (e.g. `your-email@example.com` placeholder), Vercel cannot identify the author and blocks the deployment. Always ensure git is configured with your real GitHub email:
```bash
git config user.email "firaslabidi17@gmail.com"
git config user.name "labidi-firas"
```

**If Vercel blocks the deploy anyway** (Hobby plan limitation with collaborators), deploy manually via CLI:
```bash
cd frontend
npx vercel --prod
```

---

## 2. Backend — Azure App Service (Node.js)

### Technology
- Node.js 22 + Express.js + Prisma ORM (MongoDB Atlas)
- Source: `backend/` directory (excluding `backend/python_matching/`)

### GitHub Actions workflow
File: `.github/workflows/deploy-backend.yml`

Triggers on every push to `main` that modifies `backend/**`.

**Steps:**
1. Checkout code
2. Setup Node.js 20
3. `npm ci --omit=dev` (install production dependencies only)
4. `npx prisma generate` (generates the Prisma client from the schema)
5. Deploy the `./backend` folder to the Azure App Service `headsapp-backend` using the publish profile

```yaml
- name: Deploy to Azure App Service
  uses: azure/webapps-deploy@v3
  with:
    app-name: headsapp-backend
    publish-profile: ${{ secrets.AZURE_BACKEND_PUBLISH_PROFILE }}
    package: ./backend
```

Azure then runs `npm start` → `node src/app.js`.

### Required GitHub secrets
| Secret | How to get it |
|---|---|
| `AZURE_BACKEND_PUBLISH_PROFILE` | Azure Portal → headsapp-backend → Overview → Download publish profile |
| `DATABASE_URL` | MongoDB Atlas connection string (used during `prisma generate`) |

### Required environment variables on Azure
Set in: **Azure Portal → headsapp-backend → Paramètres → Variables d'environnement**

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret key for signing JWT tokens |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `SESSION_SECRET` | Express session secret |
| `FRONTEND_URL` | URL of the frontend (for CORS + OAuth redirect) |
| `SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS` | Gmail SMTP credentials for sending emails |
| `PYTHON_AI_URL` | URL of the Python AI microservice (see section 3) |

### How to redeploy
Push any change to `backend/**` on `main`. The workflow runs automatically.

---

## 3. Python AI Service — Azure App Service (Docker)

### Technology
- Python 3.11 + FastAPI + uvicorn
- sentence-transformers (`paraphrase-multilingual-MiniLM-L12-v2`)
- rapidfuzz, scikit-learn, numpy, joblib
- Source: `backend/python_matching/`
- Deployed as a **Docker container** (not code-based)

### Why Docker and not code-based?
The Python service uses heavy ML libraries (PyTorch, sentence-transformers) that are too large and complex to install reliably via a standard Azure App Service build. Docker guarantees the exact environment, pre-downloads the AI model into the image, and makes startup fast.

### How the Docker image is built and deployed

#### Step 1 — GitHub Actions builds the image
File: `.github/workflows/deploy-matching.yml`

Triggers on every push to `main` that modifies `backend/python_matching/**`.

```yaml
- name: Build and push Docker image
  uses: docker/build-push-action@v5
  with:
    context: ./backend/python_matching
    push: true
    tags: ghcr.io/${{ github.repository_owner }}/headsapp-matching:latest
```

The image is pushed to **GitHub Container Registry (GHCR)**:
```
ghcr.io/labidi-firas/headsapp-matching:latest
```

#### Step 2 — Azure pulls the new image
```yaml
- name: Deploy container to Azure App Service
  uses: azure/webapps-deploy@v3
  with:
    app-name: headsapp-matching2
    publish-profile: ${{ secrets.AZURE_MATCHING2_PUBLISH_PROFILE }}
    images: ghcr.io/${{ github.repository_owner }}/headsapp-matching:latest
```

Azure App Service `headsapp-matching2` pulls the new image from GHCR and restarts the container.

### Dockerfile explained

```dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install PyTorch CPU-only (much smaller than the full GPU version)
RUN pip install --no-cache-dir torch==2.5.1+cpu \
    --extra-index-url https://download.pytorch.org/whl/cpu

# Install remaining Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application source code
COPY . .

# Pre-download the sentence-transformer model into the image
# so the container starts instantly (no download on first request)
RUN python -c "from sentence_transformers import SentenceTransformer; \
    SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')"

EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
```

Key points:
- PyTorch is installed **before** `requirements.txt` so pip does not accidentally reinstall it without the `+cpu` flag
- The AI model is **baked into the image** — no internet download needed at container startup
- The container listens on port **8000**

### Required GitHub secrets
| Secret | How to get it |
|---|---|
| `AZURE_MATCHING2_PUBLISH_PROFILE` | Azure Portal → headsapp-matching2 → Overview → Download publish profile |
| `GITHUB_TOKEN` | Provided automatically by GitHub Actions (for pushing to GHCR) |

### Azure App Service plan
`headsapp-matching2` must be on plan **B2 or higher** (3.5 GB RAM).  
The sentence-transformer model alone uses ~500 MB in memory. A free or B1 plan (1 GB) will run out of memory during inference.

Current plan: **B2** (France Central).

### How to redeploy
Push any change to `backend/python_matching/**` on `main`.

---

## 4. API Endpoints of the Python Service

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Health check — returns model status and sample count |
| GET | `/model-status` | Returns whether the classifier is trained, accuracy, sample count |
| POST | `/match` | Match a lab declaration against sponsorship candidates (used by Run AI button) |
| POST | `/analyze-dataset` | Analyze an imported CSV/Excel for data quality issues (used by Import AI) |
| POST | `/feedback` | Send a validate/reject decision so the model can learn from it |
| POST | `/retrain` | Force retrain the classifier from accumulated feedback |

### How `/match` works
1. Backend sends the lab declaration + list of sponsorship request candidates as JSON
2. Python computes 4 scores per candidate:
   - **Name score**: rapidfuzz fuzzy matching (60%) + sentence-transformer cosine similarity (40%)
   - **Date of birth score**: exact / partial year match
   - **CIN score**: fuzzy string ratio
   - **Email score**: exact or fuzzy match
3. Overall score is computed using either:
   - **Weighted fallback** (fixed weights) if no classifier is trained yet
   - **Learned model** (LogisticRegression) once enough lab decisions have been collected via `/feedback`
4. Returns best score, top matches, and which model was used

### How the classifier learns
Each time a lab validates or rejects a match, the backend calls `/feedback` with the scores and the decision (1=match, 0=no match). Once 10+ decisions are collected, the service retrains a LogisticRegression classifier automatically. This classifier then replaces the fixed weights.

---

## 5. How the Backend Calls the Python Service

In `backend/src/controllers/priseEnChargeController.js`:

```js
const PYTHON_URL = process.env.PYTHON_AI_URL || 'http://localhost:5002';
const fetch = require('node-fetch');

const pyRes = await fetch(`${PYTHON_URL}/match`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
  timeout: 60000,
});

if (!pyRes.ok) {
  const err = await pyRes.text();
  throw new Error(`Python AI service error (${pyRes.status}): ${err}`);
}

const aiResult = await pyRes.json();
```

The `PYTHON_AI_URL` environment variable must be set on the Azure backend to:
```
https://headsapp-matching2-dfesemazdyhafraq.francecentral-01.azurewebsites.net
```

---

## 6. Files to Never Commit

`.gitignore` in `backend/python_matching/`:
```
classifier.pkl
__pycache__/
*.pyc
```

**classifier.pkl must never be committed** — it is a binary file trained with a specific version of scikit-learn. If it gets committed and the Docker image picks it up, it will fail with a version mismatch error when the production environment uses a different sklearn version.

---

## 7. Issues We Encountered and How We Fixed Them

### Issue 1 — Backend crashed at startup: `Cannot find module '../utils/matching'`

**Symptom:**  
The backend (Node.js) crashed immediately on Azure with:
```
Error: Cannot find module '../utils/matching'
Require stack: priseEnChargeController.js → priseEnChargeRoutes.js → app.js
```

**Cause:**  
A `require('../utils/matching')` line was left at the top of `priseEnChargeController.js` from a previous session, but the file `utils/matching.js` was never created or committed to git. Node.js crashes at startup when it cannot resolve a `require` at module load time.

**Fix:**  
Removed the unused import line from `priseEnChargeController.js`.

**Commit:** `6e6daba`

---

### Issue 2 — Python `/match` returned 500 with no details

**Symptom:**  
Clicking Run AI produced:
```
❌ [runAIMatching] Error: Python AI service error (500): Internal Server Error
```
The body was plain text `Internal Server Error`, not JSON.

**Cause:**  
The `/match` endpoint in `app.py` had no `try/except`. When it crashed, FastAPI's default unhandled exception handler returned the generic `Internal Server Error` response before our code could format a better message.

**Fix:**  
Wrapped the entire body of the `/match` endpoint in `try/except Exception as e` and re-raised as an `HTTPException` with `detail=f"{type(e).__name__}: {e}"`. This made the error message visible in the backend logs.

**Commit:** `2887e49`

---

### Issue 3 — `AttributeError: 'LogisticRegression' object has no attribute 'multi_class'`

**Symptom:**  
Python service logs showed this traceback on every request to `/match` and `/model-status`:
```
AttributeError: 'LogisticRegression' object has no attribute 'multi_class'
```
The `/model-status` and `/match` endpoints both returned 500.

**Cause:**  
A `classifier.pkl` file existed inside the Docker container. It had been trained with an older version of scikit-learn that included a `multi_class` parameter on `LogisticRegression`. When loaded with scikit-learn 1.5.2 (which removed `multi_class`), `joblib.load()` succeeded without error, but the resulting object was in an inconsistent state. When scikit-learn's `cross_val_score` tried to `clone()` the estimator (by calling `get_params()`), it attempted to access `multi_class` and crashed.

The same broken object was also used in `compute_overall_learned()` inside `/match`, causing that endpoint to crash too.

**Why `load_classifier()` didn't catch it:**  
The original code only caught exceptions thrown by `joblib.load()` itself. Since the load succeeded, the broken object was stored as `CLASSIFIER` and no exception was raised at load time.

**Fix:**  
Added a validation step in `load_classifier()` — after loading, we immediately call `clf.predict_proba([[0,0,0,0,0,0]])` on a dummy input. If the model is broken, this throws an exception which is now caught, the pkl file is deleted, and a fresh retrain is triggered from `training_data.json`.

Also added a `try/except` around `cross_val_score` in `model_status()` so a broken classifier never crashes the status endpoint.

```python
def load_classifier():
    global CLASSIFIER
    if MODEL_FILE.exists():
        import joblib
        try:
            clf = joblib.load(MODEL_FILE)
            clf.predict_proba([[0.0, 0.0, 0.0, 0.0, 0, 0]])  # validate compatibility
            CLASSIFIER = clf
        except Exception as e:
            print(f"[AI] Could not load/validate classifier ({e}), deleting and retraining")
            MODEL_FILE.unlink(missing_ok=True)
            CLASSIFIER = None
            retrain_classifier()
```

**Commit:** `f0ef796`

---

### Issue 4 — 400 Bad Request on event registration (`accountOption` null)

**Symptom:**  
Submitting the event registration form returned:
```
❌ API Error: 400 Bad Request
```

**Cause:**  
`accountOption` is a required `String` in the Prisma schema (not nullable). The frontend sent `accountOption: null` when an unauthenticated user submitted the form without clicking one of the three account option buttons ("Auto account", "Create my own", "I already have an account"). The `validateForm()` function never checked for it, and the `finalAccountOption` computation silently passed `null` to the API.

A secondary case: when `fromRegistration=true` the account option section is hidden entirely, so the user never sees the buttons — yet `accountOption` remained `null`.

**Fix:**  
- Frontend ([EventRegister.tsx](frontend/src/pages/EventRegister.tsx)): added a guard in `handleSubmit` that blocks submission with a toast if the user is unauthenticated and hasn't chosen an option. Fixed `finalAccountOption` to resolve deterministically for all cases (authenticated → `'skip'`, `fromRegistration` → `'skip'`, otherwise use chosen value).
- Backend ([eventRegistrationController.js](backend/src/controllers/eventRegistrationController.js)): added `accountOption` validation in `validateRegistrationData()` as a safety net so null/invalid values return a clear 400 message instead of a cryptic Prisma error.

**Commit:** `1c9307a`

---

### Issue 5 — Vercel deployment blocked: commit author not recognized

**Symptom:**  
Every push to `main` produced a **Blocked** deployment in Vercel:
```
The deployment was blocked because the commit author did not have contributing access to the project on Vercel.
The Hobby Plan does not support collaboration for private repositories.
```

**Cause:**  
The local git config had `user.email = your-email@example.com` (a placeholder never replaced). Vercel maps commit authors to GitHub accounts via their email. With a fake email, Vercel could not identify the author as the project owner and blocked the deployment.

**Fix:**  
1. Set the correct git identity:
```bash
git config user.email "firaslabidi17@gmail.com"
git config user.name "labidi-firas"
```
2. Created an empty commit to trigger a new deployment with the correct author:
```bash
git commit --allow-empty -m "chore: trigger Vercel deployment with correct author identity"
git push origin main
```

**Commit:** `3687052`

---

## 8. Deployment Checklist (from scratch)

If you need to set everything up on a new machine or account:

### GitHub secrets to configure
Go to: **GitHub repo → Settings → Secrets and variables → Actions**

| Secret name | Value |
|---|---|
| `AZURE_BACKEND_PUBLISH_PROFILE` | Download from Azure Portal → headsapp-backend → Overview |
| `AZURE_MATCHING2_PUBLISH_PROFILE` | Download from Azure Portal → headsapp-matching2 → Overview |
| `DATABASE_URL` | MongoDB Atlas connection string |

`GITHUB_TOKEN` is provided automatically and does not need to be added.

### Azure environment variables to configure
Go to: **Azure Portal → headsapp-backend → Paramètres → Variables d'environnement**

```
DATABASE_URL=mongodb+srv://...
JWT_SECRET=...
SESSION_SECRET=...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
FRONTEND_URL=https://heads-app.vercel.app
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
PYTHON_AI_URL=https://headsapp-matching2-dfesemazdyhafraq.francecentral-01.azurewebsites.net
```

### Azure App Service plan for Python
`headsapp-matching2` must be on **B2 minimum** (3.5 GB RAM).  
Set in: Azure Portal → headsapp-matching2 → Plan App Service → Effectuer un scale-up → B2.

### GHCR package visibility
The Docker image `ghcr.io/labidi-firas/headsapp-matching` must be set to **public** (or Azure must be given credentials to pull from a private registry).  
Set in: GitHub → Profile → Packages → headsapp-matching → Package settings → Change visibility → Public.

---

## 9. Local Development

### Frontend
```bash
cd frontend
npm install
npm run dev      # starts on http://localhost:5173
```

### Backend
```bash
cd backend
npm install
npx prisma generate
npm run dev      # starts on http://localhost:8080
```
Requires a `.env` file in `backend/` with all variables listed in section 2.

### Python AI service
```bash
cd backend/python_matching
pip install -r requirements.txt
pip install torch==2.5.1+cpu --extra-index-url https://download.pytorch.org/whl/cpu
uvicorn app:app --host 0.0.0.0 --port 5002 --reload
```
The backend `.env` should set `PYTHON_AI_URL=http://localhost:5002` for local development.
