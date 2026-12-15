<div align="center">

# 🧠 MindMitra

**A Calm, 16-Bit Cognitive Gaming & Memory-Practice World for Older Adults and Their Caregivers**

[![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-61DAFB?style=for-the-badge&logo=react&logoColor=1F1833)](https://react.dev/)
[![Styling](https://img.shields.io/badge/UI-Tailwind%20CSS%20%2B%20Framer%20Motion-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=1F1833)](https://tailwindcss.com/)
[![Backend](https://img.shields.io/badge/Backend-FastAPI%20%2B%20SQLAlchemy-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![ML](https://img.shields.io/badge/Adaptive%20ML-scikit--learn%20%2B%20Beta--Binomial-F7C948?style=for-the-badge&logo=scikitlearn&logoColor=1F1833)](https://scikit-learn.org/)
[![Deploy](https://img.shields.io/badge/Deploy-Vercel%20%2B%20Render-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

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

## 🏗️ System Architecture

MindMitra separates the static **React + Vite** frontend (hosted on **Vercel**) from the **FastAPI + Adaptive ML** backend and **PostgreSQL** database so that authentication, server-side answer validation, timers, caregiver access control, and ML inference remain secure and stateful.

```mermaid
flowchart LR
    U["Older Adult / Caregiver Browser"] -->|HTTPS| FE["React + TypeScript + Vite (Vercel)"]
    FE -->|REST JSON + JWT Bearer Token| API["FastAPI Backend (Render / Railway)"]
    FE -->|Web Speech API| Voice["TTS Read-Aloud & Voice Input"]

    subgraph Backend ["FastAPI Application Services"]
        API --> Auth["Name + 4-Digit PIN Auth (PBKDF2 + JWT)"]
        API --> Game["GameService (Sessions, Timers, Hints, CSV)"]
        API --> Link["Caregiver Pairing & Assignments"]
        Game --> ML["Adaptive Engine (Beta-Binomial + scikit-learn)"]
    end

    Auth --> DB[("PostgreSQL / SQLAlchemy 2.0")]
    Game --> DB
    Link --> DB
    ML --> DB
```

### Layer Breakdown
1. **Presentation Layer (`frontend/`)**: React 18, TypeScript, Tailwind CSS, Framer Motion, React Router, and Recharts. Communicates with the backend solely through `VITE_API_BASE_URL` with zero secrets in the client bundle.
2. **API & Security Layer (`backend/app/api/`, `backend/app/core/`)**: FastAPI REST endpoints with Pydantic v2 validation, PBKDF2-HMAC-SHA256 PIN hashing, role-aware JWT authorization (`player` vs `caregiver`), and explicit CORS origins.
3. **Adaptive ML Layer (`backend/app/ml/`, `ml/`)**: Combines a deterministic Beta-Binomial baseline with hysteresis and contextual response-time tracking alongside an optional calibrated `LogisticRegression` artifact (`ml/models/adaptive_model.joblib`).
4. **Persistence Layer (`backend/app/models/`, `backend/app/repositories/`)**: SQLAlchemy 2.0 ORM with Alembic migrations, storing accounts, player profiles, caregiver links, single-use pairing codes, sessions, answer events, and per-skill adaptive states.

---

## 📂 Project Structure

```text
mindmitra/
├── frontend/                   # React + TypeScript + Vite + Tailwind (Vercel)
│   ├── src/
│   │   ├── app/                # AppContext (auth, language, voice state)
│   │   ├── components/         # AppShell, PixelArt backdrop & avatars
│   │   ├── features/landing/   # RoleLanding (Player & Caregiver Name+PIN)
│   │   ├── lib/                # API client, i18n dictionary, Web Speech helpers
│   │   ├── routes/             # Home, Play, Progress, Caregiver, Settings, About
│   │   └── test/               # Vitest + React Testing Library suite
│   └── vercel.json             # SPA rewrite & Vite build config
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

## 🌐 Deployment (Vercel + Python Backend)

1. **Deploy the FastAPI Backend** (Render, Railway, or Fly.io):
   - **Build Command**: `pip install -r backend/requirements.txt`
   - **Start Command**: `PYTHONPATH=backend uvicorn main:app --app-dir backend --host 0.0.0.0 --port $PORT`
   - **Environment Variables**:
     - `MINDMITRA_DATABASE_URL`: PostgreSQL connection string
     - `MINDMITRA_JWT_SECRET`: strong random 32+ character secret
     - `MINDMITRA_CORS_ORIGINS`: your Vercel site URL (e.g. `https://mindmitra.vercel.app`)
2. **Deploy the Frontend on Vercel**:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment Variable**: `VITE_API_BASE_URL` = your deployed FastAPI backend URL
   - SPA routing is pre-configured in [frontend/vercel.json](file:///c:/mindmitra/mindmitra/frontend/vercel.json).

See [docs/DEPLOYMENT.md](file:///c:/mindmitra/mindmitra/docs/DEPLOYMENT.md) and [docs/ADAPTIVE_ENGINE.md](file:///c:/mindmitra/mindmitra/docs/ADAPTIVE_ENGINE.md) for full details.

---

## ⚠️ Wellbeing & Privacy Notice

MindMitra is an **educational cognitive engagement and practice platform**. It is **not** a medical device, does not provide clinical assessments, and does not diagnose, treat, or track dementia or any medical condition.
