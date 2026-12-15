# MindMitra — Implementation Plan

## 1. Existing-Feature Inventory (from `shankhin-s/MindMitra`)

Audited from `_upstream_MindMitra/app.py` (769 lines) and git history (`ca05100` through `800121e`). Note that `database/db.py`, `games/*.py`, `ml/*.py`, and `utils/helpers.py` in the upstream repo were empty 0-byte placeholders; all working code resided in `app.py`.

### Preserved Working Features
1. **Multi-Profile Management & PIN Security**:
   - Create profile with `name` (max 20 chars), `avatar` (`🙂, 👵, 👴, 👩, 👨, 🧑, 🌸, 🌻, ⭐`), and optional 4-digit PIN (PBKDF2-HMAC-SHA256 with random 8-byte hex salt).
   - Select/unlock profile with PIN verification, switch player, and permanently delete profile + history (with confirmation and PIN check).
   - Legacy single-player migration (`data/progress.json` → `Player 1` `main` + `progress_main.json`).
2. **Five Cognitive Games**:
   - **Sequence Safari** (Memory — 10 original questions, includes `study` display phase that hides before answering).
   - **Focus Finder** (Attention — 9 original questions).
   - **Number Navigator** (Reasoning — 9 original questions).
   - **Word Connections** (Language — 9 original questions).
   - **Daily Life Planner** (Planning — 9 original questions).
3. **Gameplay Loop**:
   - Difficulty selection (`Easy`, `Medium`, `Hard`), shuffled options, immediate correctness feedback + explanation, pause/resume, restart round, round summary with score %, correct/total, and elapsed duration.
4. **Multilingual & Voice Accessibility**:
   - UI language selector: English, ಕನ್ನಡ (Kannada), हिन्दी (Hindi) with `TRANSLATIONS` mapping.
   - Text-to-Speech ("Read question", "Read feedback aloud", configurable speaking speed `0.65–1.25`).
   - Spoken answer / voice command recognition (`option A/B/C/D`, option text match, `repeat`, `pause`, `next`, `submit`).
5. **Progress & Caregiver Views**:
   - **My Progress**: 4 KPIs (sessions, average score, answer accuracy, practice time), Score Journey chart, Activity Mix chart, Skill-by-skill snapshot table, strongest activity highlight, recent sessions table, CSV export.
   - **Caregiver Dashboard**: Cross-profile overview (note: in multi-user deployment, only non-PIN-locked or explicitly consented profiles should be aggregated; documented in privacy section), activity mix, average score by activity, player overview, session records, CSV export.
   - **Daily Practice Goal**: Sidebar/header indicator (`X of 3 activities` today).
   - **Non-clinical Disclaimer**: Explicit educational/engagement disclaimer on Progress, Caregiver, and About views.

### Gaps & Incomplete Areas Identified
- `DIFFICULTY = {"Easy":(3,120),"Medium":(3,120),"Hard":(3,120)}` had identical question counts and timers and no per-question difficulty levels (1–5).
- `ml/train_model.py` and `ml/predict.py` were empty (0 bytes); no adaptive selection or ML personalization existed.
- Universal 120s countdown timer imposed time pressure on all games, which is suboptimal for older adults.
- Streamlit monolith cannot be deployed as a static Netlify site.

---

## 2. Architecture Decisions

- **Frontend (`frontend/`)**: React 18 + TypeScript + Vite + Tailwind CSS + React Router + Framer Motion + Lucide React + Recharts + Vitest/React Testing Library. Deployed as a static SPA to **Netlify**.
- **Backend (`backend/`)**: Python 3.12 + FastAPI + Pydantic v2 + SQLite (local/dev/single-instance persistent DB) with PostgreSQL (`DATABASE_URL`) support for production multi-user hosting (e.g., Render / Railway / Fly.io + Supabase/Postgres). Includes automatic JSON migration from legacy `data/users.json` and `data/progress_*.json`.
- **Adaptive & ML Engine (`backend/app/ml/` + `ml/`)**:
  - **Baseline Policy**: Per-user, per-skill Beta-Binomial model ($\alpha_0=2, \beta_0=2$) + exponentially weighted recent accuracy + contextual response-time median/IQR normalization + bounded difficulty 1–5 with hysteresis + weighted category/skill selector with reason codes (`RECENT_ERRORS`, `SUSTAINED_SUCCESS`, `NEEDS_VARIETY`, `SPACED_REVISIT`, `UNDERPRACTICED_SKILL`, `USER_SELECTED_DIFFICULTY`).
  - **Statistical ML Component**: Scikit-learn `LogisticRegression` (calibrated probability of correct answer) trained on strictly pre-answer features (no target leakage), evaluated with chronological/user-grouped splits (log loss, Brier score, balanced accuracy, ROC-AUC). Falls back cleanly to the baseline policy when no valid artifact exists or history is below threshold.
- **Visual & Accessibility Design**: Warm, dignified, high-contrast palette (`#FAF8F2` ivory, `#24483F` forest green, `#39766D` calm teal, `#DCE8DD` sage, `#EFE7DB` warm beige, `#24332F` primary text), 18–20px base typography, >=44px touch targets, `prefers-reduced-motion` support, keyboard navigation, ARIA live announcements, and optional gentle timer (untimed by default).

---

## 3. Migration Plan

1. **Preserve Question Bank**: Extract all 46 original questions from `app.py` into structured JSON/Python records with stable IDs, difficulty ratings (1–5), skill tags, and categories, then expand with curated, validated questions across difficulties 1–5.
2. **Preserve User & Progress Compatibility**: Support importing/migrating legacy `data/users.json` and `data/progress_*.json` into the SQLite/PostgreSQL repository on startup if present.
3. **Separate UI from Domain Logic**: Move all scoring, answer validation, adaptive selection, and profile PIN hashing to FastAPI so the frontend never receives `correct_answer` before submission.

---

## 4. Acceptance Criteria

- All 5 original cognitive games playable with mouse, keyboard, and voice/TTS support.
- Profiles (create, PIN unlock, switch, delete) and translations (English, ಕನ್ನಡ, हिन्दी) preserved.
- Genuine per-user adaptive difficulty (1–5), category rotation, spaced revisit, and repetition avoidance.
- Statistical ML training script (`python -m ml.scripts.train_model`) producing reproducible artifacts and honest evaluation metrics on synthetic data, with automatic fallback when absent.
- All backend, ML, and frontend tests passing; `npm run build` producing a Netlify-ready `frontend/dist/`.
