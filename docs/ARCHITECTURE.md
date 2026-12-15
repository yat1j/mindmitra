# MindMitra — System Architecture

```text
React + TypeScript + Vite (Netlify)
  ├── AuthGate (Caregiver Register / Sign In, JWT Bearer)
  ├── ProfileGate (Household Profiles, Optional 4-Digit PIN)
  ├── Game Library & PlayPage (4 Modes, EN / HI / KN, Web Speech TTS & Voice)
  └── Progress & Caregiver Dashboards (Recharts + Authenticated CSV Exports)
        │  HTTPS / JSON (VITE_API_BASE_URL)
        ▼
FastAPI Backend (Python 3.12)
  ├── Auth & Household Isolation (PBKDF2-HMAC-SHA256 + HS256 JWT)
  ├── GameService (Server-Authoritative Timing, Idempotent Scoring)
  ├── Multilingual Question Bank (72 validated items in EN, HI, KN)
  ├── Adaptive Engine (Beta-Binomial + Hysteresis + LogisticRegression ML)
  └── SQLAlchemy 2.0 + Alembic (SQLite dev / PostgreSQL prod)
```
