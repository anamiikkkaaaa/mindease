# DEPLOY GUIDE — MindEase

## Overview
- **Frontend**   → Vercel (free tier, automatic deploys from GitHub)
- **Backend**    → Render (free tier web service)
- **ML Service** → Render (separate web service) or Railway
- **Database**   → MongoDB Atlas (free M0 cluster)

---

## Step 1 — MongoDB Atlas

1. Go to https://cloud.mongodb.com → create free M0 cluster
2. Create a database user (username + strong password)
3. Add `0.0.0.0/0` to IP Allowlist (or specific Render/Railway IPs)
4. Get connection string:
   `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/mindease`

---

## Step 2 — Train and save model BEFORE deploying

```bash
cd ml_service
pip install -r requirements.txt
# Place data files in ml_service/data/
python train.py                # trains sklearn model
# Models saved to ml_service/models/
```

**Important**: Commit the saved model files OR host them on cloud storage.
For Render, you can commit small pkl files (<50MB) to the repo.
For large BERT models, use Render Disk or download from HuggingFace on startup.

---

## Step 3 — Deploy ML Service to Render

1. Go to https://render.com → New → Web Service
2. Connect your GitHub repo
3. Settings:
   - **Root directory**: `ml_service`
   - **Runtime**: Python 3
   - **Build command**: `pip install -r requirements.txt`
   - **Start command**: `python app.py`
   - **Instance type**: Free (or Starter for no cold starts)
4. Environment variables:
   - `ANTHROPIC_API_KEY` = your key
5. After deploy, copy the URL: `https://mindease-ml.onrender.com`

---

## Step 4 — Deploy Backend to Render

1. New → Web Service
2. Settings:
   - **Root directory**: `backend`
   - **Runtime**: Node
   - **Build command**: `npm install`
   - **Start command**: `node server.js`
3. Environment variables:
   ```
   PORT                = 5000
   MONGODB_URI         = mongodb+srv://...  (from Step 1)
   JWT_SECRET          = (generate: openssl rand -base64 32)
   JWT_EXPIRES_IN      = 7d
   ML_SERVICE_URL      = https://mindease-ml.onrender.com
   ANTHROPIC_API_KEY   = sk-ant-...
   FRONTEND_URL        = https://mindease.vercel.app  (fill after Step 5)
   ```
4. After deploy, copy the URL: `https://mindease-backend.onrender.com`

---

## Step 5 — Deploy Frontend to Vercel

1. Go to https://vercel.com → New Project → Import GitHub repo
2. Settings:
   - **Root directory**: `frontend`
   - **Framework**: Create React App
   - **Build command**: `npm run build`
   - **Output directory**: `build`
3. Environment variables:
   - `REACT_APP_API_URL` = `https://mindease-backend.onrender.com/api`
4. Deploy → get URL: `https://mindease.vercel.app`
5. Go back to Render backend → update `FRONTEND_URL` = `https://mindease.vercel.app`

---

## Step 6 — git init and first commit

```bash
cd mindease

# Initialise git
git init
git add .
git commit -m "feat: initial MindEase project setup"

# Push to GitHub
git remote add origin https://github.com/<your-username>/mindease.git
git branch -M main
git push -u origin main
```

After pushing, Render and Vercel will auto-deploy on every new push to `main`.

---

## Local dev (all three services)

**Terminal 1 — MongoDB** (or use Atlas)
```bash
mongod
```

**Terminal 2 — ML Service**
```bash
cd ml_service
python train.py      # first time only
python app.py        # runs on :5001
```

**Terminal 3 — Backend**
```bash
cd backend
cp .env.example .env   # fill in values
npm install
npm run dev            # runs on :5000 with nodemon
```

**Terminal 4 — Frontend**
```bash
cd frontend
cp .env.example .env   # REACT_APP_API_URL=http://localhost:5000/api
npm install
npm start              # runs on :3000
```

Or with Docker:
```bash
# From repo root
cp backend/.env.example .env   # fill JWT_SECRET + ANTHROPIC_API_KEY
docker-compose up --build
# App at http://localhost:3000
```
