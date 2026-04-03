# MindEase — Mental Health Support Platform

## Stack
- **Frontend**: React + Tailwind CSS + Axios
- **Backend**: Node.js + Express + MongoDB + JWT Auth
- **ML Service**: Python + Flask + scikit-learn / BERT + Claude API fallback
- **Database**: MongoDB Atlas

## Project Structure
```
mindease/
├── backend/                  # Node.js + Express API
│   ├── config/               # DB connection, env config
│   ├── controllers/          # Auth, Chat, Predict, Helplines logic
│   ├── middleware/           # JWT auth middleware
│   ├── models/               # Mongoose schemas (User, ChatHistory)
│   ├── routes/               # Express route definitions
│   └── utils/                # Helper functions
├── frontend/                 # React app
│   └── src/
│       ├── components/       # Auth, Chat, Predict, Helplines, shared UI
│       ├── pages/            # Page-level components
│       ├── context/          # Auth context (JWT)
│       ├── hooks/            # Custom hooks
│       └── utils/            # API client, helpers
├── ml_service/               # Python Flask ML API
│   ├── models/               # Saved .pkl / .pt model files
│   ├── utils/                # Preprocessing, inference helpers
│   ├── data/                 # Put your CSV + JSON data files HERE
│   │   ├── labelledisordersdata.csv
│   │   └── botconvosdata.json
│   ├── train.py              # Full training pipeline
│   ├── app.py                # Flask API server
│   └── requirements.txt
└── docker-compose.yml        # Optional: run everything together
```

## Quick Start

### 1. Clone & install
```bash
git clone <your-repo>
cd mindease
```

### 2. Backend
```bash
cd backend
cp .env.example .env        # fill in your values
npm install
npm run dev
```

### 3. ML Service (train first, then serve)
```bash
cd ml_service
pip install -r requirements.txt
# Place your data files in ml_service/data/
python train.py              # trains model, saves to ml_service/models/
python app.py                # starts Flask on port 5001
```

### 4. Frontend
```bash
cd frontend
npm install
npm start                    # React on port 3000
```

## Environment Variables

### backend/.env
```
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/mindease
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRES_IN=7d
ML_SERVICE_URL=http://localhost:5001
ANTHROPIC_API_KEY=your_anthropic_key
```

### frontend/.env
```
REACT_APP_API_URL=http://localhost:5000/api
```

### ml_service/.env
```
ANTHROPIC_API_KEY=your_anthropic_key
```
