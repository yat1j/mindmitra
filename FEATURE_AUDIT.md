# MindMitra — Feature Audit

Status legend:
- **Preserved**: Original behaviour retained with parity.
- **Improved**: Original behaviour retained and enhanced (accessibility, ML, UX, or persistence).
- **Repaired**: Incomplete/broken behaviour in original repo fixed.
- **Blocked**: Could not be completed in this environment (with reason).

| Original Feature | Source in `app.py` | Status | Notes |
|---|---|---|---|
| User profiles (create, avatar, list, switch) | `load_users`, `add_profile`, lines 400–430 | **Improved** | Persisted in SQLite/Postgres (with legacy JSON migration); clean profile cards and switcher. |
| Optional 4-digit PIN lock & PBKDF2 hashing | `add_profile`, `verify_pin`, lines 147–163 | **Preserved** | PBKDF2-HMAC-SHA256 with random salt preserved on backend. |
| Permanent profile deletion | `delete_profile`, lines 165–174, 460–494 | **Preserved** | Confirmation + PIN verification required before deleting profile and history. |
| Legacy single-player migration (`progress.json`) | `load_users`, lines 119–129 | **Preserved** | Supported in repository migration helper. |
| Sequence Safari (Memory) + study phase | `BANK["Sequence Safari"]`, lines 564–573 | **Improved** | All 10 original questions preserved + expanded difficulty 1–5; study-then-hide flow preserved with accessible controls. |
| Focus Finder (Attention) | `BANK["Focus Finder"]`, lines 230–240 | **Improved** | All 9 original questions preserved + expanded across difficulties 1–5. |
| Number Navigator (Reasoning) | `BANK["Number Navigator"]`, lines 241–251 | **Improved** | All 9 original questions preserved + expanded across difficulties 1–5. |
| Word Connections (Language) | `BANK["Word Connections"]`, lines 252–262 | **Improved** | All 9 original questions preserved + expanded across difficulties 1–5. |
| Daily Life Planner (Planning) | `BANK["Daily Life Planner"]`, lines 263–273 | **Improved** | All 9 original questions preserved + expanded across difficulties 1–5. |
| Difficulty levels (`Easy`, `Medium`, `Hard`) | `DIFFICULTY`, line 275 | **Repaired** | Original mapped all 3 to `(3, 120)` with no difficulty filtering. Now maps to bounded 1–5 adaptive difficulty + user override / gentle mode. |
| Immediate answer feedback & explanation | Lines 631–636 | **Improved** | Server-side validation (answer key never sent before submit), calm non-punitive feedback, ARIA live region. |
| Pause / Resume / Restart round | Lines 559–562, 642–648 | **Improved** | Preserved with keyboard & accessible controls; timer is optional/gentle (no forced countdown). |
| Multilingual UI (`English`, `ಕನ್ನಡ`, `हिन्दी`) | `TRANSLATIONS`, `tr`, lines 382–385 | **Preserved** | Full translation dictionary preserved and extended for new UI sections. |
| Text-to-Speech (Read question & feedback, speed) | `speak`, `speech_locale`, lines 317–337 | **Improved** | Implemented via browser Web Speech API (`speechSynthesis`) with adjustable rate (0.65–1.25) and locale (`en-IN`, `kn-IN`, `hi-IN`). |
| Voice input (spoken answers & commands) | `transcribe_audio`, `spoken_answer_index`, lines 339–379 | **Improved** | Implemented in-browser via Web Speech `SpeechRecognition` API with graceful fallback message when unsupported. |
| Daily practice goal (`X of 3 activities`) | Lines 454–456 | **Preserved** | Shown on dashboard/header based on real completed sessions today. |
| My Progress (KPIs, charts, skill table, CSV) | Lines 662–711 | **Improved** | Uses real backend session & answer records; Recharts with accessible tables and CSV export. |
| Caregiver Dashboard (overview, charts, CSV) | Lines 713–755 | **Improved** | Preserved with clear non-clinical disclaimer and privacy note (PIN-protected profiles excluded from unauthenticated cross-profile summary unless unlocked). |
| About & Non-clinical disclaimer | Lines 757–769 | **Preserved** | Included in dedicated About view and footer/progress disclaimers. |
| Adaptive ML Engine (`ml/train_model.py`, `ml/predict.py`) | 0-byte placeholders in upstream | **Repaired** | Implemented full Beta-Binomial + hysteresis baseline + scikit-learn `LogisticRegression` pipeline with synthetic data generator and evaluation. |
