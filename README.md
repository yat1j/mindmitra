<div align="center">

# 🧠 MindMitra

**A Calm, 16-Bit Cognitive Gaming & Memory-Practice World for Older Adults and Their Caregivers**

[![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-61DAFB?style=for-the-badge&logo=react&logoColor=1F1833)](https://react.dev/)
[![Styling](https://img.shields.io/badge/UI-Tailwind%20CSS%20%2B%20Framer%20Motion-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=1F1833)](https://tailwindcss.com/)
[![Backend](https://img.shields.io/badge/Backend-FastAPI%20%2B%20SQLAlchemy-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![ML](https://img.shields.io/badge/Adaptive%20ML-scikit--learn%20%2B%20Beta--Binomial-F7C948?style=for-the-badge&logo=scikitlearn&logoColor=1F1833)](https://scikit-learn.org/)
[![Deploy](https://img.shields.io/badge/Deploy-Netlify%20%2B%20Render-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://www.netlify.com/)

</div>

---

## ✨ Overview

**MindMitra** turns evidence-inspired cognitive practice into a warm, dignified, accessible 16-bit twilight game world designed specifically for older adults—while giving family members and caregivers a private, consent-based portal to support their loved ones.

Unlike generic quiz apps or clinical-feeling dashboards, MindMitra adapts gently to each player's own pace, supports **English**, **ಕನ್ನಡ (Kannada)**, and **हिन्दी (Hindi)** end-to-end, includes **Voice Read-Aloud & Spoken Answer Input**, and requires only a **Name + 4-digit PIN** (no email addresses or complex passwords).

---

## 🎯 Key Features

### 1. Frictionless Dual-Role Access (Name + 4-Digit PIN)
- **No Email Required**: Older adults and caregivers sign up and sign in using only **Name + 4-digit PIN** with PBKDF2-HMAC-SHA256 hashing and signed JWT sessions.
- **Role-Aware Routing**:
  - **I'm here to play** → Opens the Player World dashboard immediately with custom pixel-art avatars.
  - **I'm a caregiver** → Opens the Caregiver Portal with strict household and link-level isolation.

### 2. Consent-Based Caregiver Linking
- **One-Time 6-Digit Pairing Codes**: Players generate a single-use, 15-minute pairing code in **Settings → Caregiver Access**.
- **Read-Only Progress & Activity Suggestions**: Linked caregivers can view session summaries, accuracy trends, CSV reports, and assign supportive daily/weekly activity goals. Players can revoke caregiver access at any time.

### 3. Five Cognitive Activities + Memory Study & Recall
| Activity | Cognitive Skill | Gameplay Mechanic |
| :--- | :--- | :--- |
| **Sequence Safari** | Short-Term Memory | Study-then-hide stimulus display followed by recall |
| **Focus Finder** | Visual Attention | Careful detail scanning and target spotting |
| **Number Navigator** | Numerical Reasoning | Gentle arithmetic and number pattern challenges |
| **Word Connections** | Language & Word Association | Vocabulary, synonyms, and category grouping |
| **Daily Life Planner** | Everyday Planning | Practical sequencing and real-world decisions |

- **Four Play Modes**:
  - **Adaptive Practice**: Personalised difficulty and skill rotation.
  - **Relaxed Practice**: Untimed, zero-pressure pacing.
  - **Timed Challenge**: Independent per-question countdowns (**15s Easy · 10s Medium · 5s Hard**), plus independent **Study Phase** timers for Sequence Safari. Unanswered timeouts are recorded cleanly without penalising adaptive estimates.
  - **Memory Study & Recall**: Dedicated stimulus-study and recall flow.
- **Question-Specific Gentle Hints**: Rules out one incorrect option in the player's selected language without revealing the answer.

### 4. Real Adaptive Machine-Learning Engine
- **Baseline Policy (Cold-Start Safe)**: Per-skill Beta-Binomial mastery estimation ($\alpha=2, \beta=2$) with hysteresis, contextual response-time medians/IQRs, spaced revisits, and **Gentle Mode** (caps difficulty at Balanced 3/5).
- **Statistical ML Predictor**: Calibrated `LogisticRegression` (`scikit-learn`) trained offline via `ml/scripts/train_model.py` with chronological/user-grouped evaluation and automatic fallback when no artifact is present.
- **Transparent Reason Codes**: Explains recommendations calmly (e.g., `UNDERPRACTICED_SKILL`, `RECENT_ERRORS`, `SUSTAINED_SUCCESS`, `SPACED_REVISIT`, `NEEDS_VARIETY`).

### 5. Accessibility & Multilingual Experience
- **Full Localization**: Interface, game descriptions, instructions, questions, options, hints, and feedback in **English**, **ಕನ್ನಡ**, and **हिन्दी**.
- **Voice Assistance**: Web Speech API read-aloud with adjustable speaking rate (`0.65x–1.25x`) and spoken answer recognition (`A–D`, `1–4`, or option text) with graceful browser fallbacks.
- **Senior-Friendly 16-Bit UI**: High-contrast `#FFFDF7` / `#FDE68A` typography on deep twilight-plum surfaces, `>= 44px` touch targets, keyboard shortcuts (`1–4` / `A–D`), and `prefers-reduced-motion` support.

---

## 🏗️ Architecture & Project Structure

```text
React + TypeScript + Vite (Netlify)
        │  HTTPS / REST (VITE_API_BASE_URL)
        ▼
FastAPI Backend (Python 3.12 · Render / Railway)
  ├── Role-Aware JWT Auth (Name + 4-digit PIN, PBKDF2)
  ├── GameService (sessions, per-question timers, hints, CSV exports)
  ├── Adaptive Engine (Beta-Binomial + Hysteresis + scikit-learn)
  └── SQLAlchemy 2.0 Repository (SQLite local dev / PostgreSQL prod)
```

```text
mindmitra/
├── frontend/                   # React + TypeScript + Vite + Tailwind (Netlify)
│   ├── src/
│   │   ├── app/                # AppContext (auth, language, voice state)
│   │   ├── components/         # AppShell, PixelArt backdrop & avatars
│   │   ├── features/landing/   # RoleLanding (Player & Caregiver Name+PIN)
│   │   ├── lib/                # API client, i18n dictionary, Web Speech helpers
│   │   ├── routes/             # Home, Play, Progress, Caregiver, Settings, About
│   │   └── test/               # Vitest + React Testing Library suite
│   └── netlify.toml            # SPA redirect & Vite build config
├── backend/                    # FastAPI + SQLAlchemy + Adaptive ML
│   ├── app/
│   │   ├── api/                # REST endpoints & role guards
│   │   ├── core/               # Settings & PBKDF2 / JWT security
│   │   ├── ml/                 # Baseline policy, selector, ML predictor
│   │   ├── models/             # Domain dataclasses & SQLAlchemy ORM
│   │   ├── repositories/       # SQLAlchemy repo, question bank & translations
│   │   ├── schemas/            # Pydantic v2 request/response schemas
│   │   └── services/           # GameService
│   ├── tests/                  # Pytest suite (API, adaptive ML, question bank)
│   ├── main.py
│   └── requirements.txt
├── ml/                         # Offline ML pipeline & synthetic data generator
├── docs/                       # ADAPTIVE_ENGINE.md & DEPLOYMENT.md
└── .env.example                # Environment variable template
```

---

## 🚀 Local Development

### Prerequisites
- **Python 3.11+**
- **Node.js 18+** & **npm**

### 1. Backend Setup
```bash
pip install -r backend/requirements.txt

# Optional: generate synthetic training data & fit the ML model
python -m ml.scripts.train_model
```
Start the FastAPI server from the repository root:
```powershell
# Windows PowerShell
$env:PYTHONPATH = "c:\mindmitra\mindmitra\backend"
python -m uvicorn main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```
```bash
# macOS / Linux
PYTHONPATH=backend uvicorn main:app --app-dir backend --reload --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5174
```
Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`. Open **http://127.0.0.1:5174/** in your browser.

---

## 🧪 Testing & Verification

```bash
# Backend & Adaptive ML tests (16 tests)
PYTHONPATH=backend pytest backend/tests -v

# Frontend unit & integration tests (3 tests) + TypeScript & Vite production build
cd frontend
npm run test
npm run build
```

---

## 🌐 Deployment (Netlify + Python Backend)

1. **Deploy the FastAPI Backend** (e.g., Render, Railway, or Fly.io):
   - Root directory: repository root (or `backend`)
   - Start command: `PYTHONPATH=backend uvicorn main:app --app-dir backend --host 0.0.0.0 --port $PORT`
   - Environment variables:
     - `MINDMITRA_DATABASE_URL` (PostgreSQL connection string in production)
     - `MINDMITRA_JWT_SECRET` (strong random 32+ char secret)
     - `MINDMITRA_CORS_ORIGINS` (your Netlify site URL, e.g. `https://mindmitra.netlify.app`)
2. **Deploy the Frontend on Netlify**:
   - Base directory: `frontend`
   - Build command: `npm run build`
   - Publish directory: `frontend/dist`
   - Environment variable: `VITE_API_BASE_URL=https://your-backend-url.onrender.com`
   - SPA routing is pre-configured in [frontend/netlify.toml](file:///c:/mindmitra/mindmitra/frontend/netlify.toml).

See [docs/DEPLOYMENT.md](file:///c:/mindmitra/mindmitra/docs/DEPLOYMENT.md) and [docs/ADAPTIVE_ENGINE.md](file:///c:/mindmitra/mindmitra/docs/ADAPTIVE_ENGINE.md) for full details.

---

## ⚠️ Wellbeing & Privacy Notice

MindMitra is an **educational cognitive engagement and practice platform**. It is **not** a medical device, does not provide clinical assessments, and does not diagnose, treat, or track dementia or any medical condition.
