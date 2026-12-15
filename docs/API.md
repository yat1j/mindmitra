# MindMitra — REST API Reference

All endpoints except `/api/health`, `/api/auth/register`, `/api/auth/login`, and `/api/games*` require `Authorization: Bearer <token>`.

## Authentication & Household
- `POST /api/auth/register` — Register caregiver + household, returns JWT token.
- `POST /api/auth/login` — Sign in, returns JWT token.
- `POST /api/auth/logout` — Client session sign-out.
- `GET /api/household` — Authenticated household metadata.
- `POST /api/household/import-legacy` — Idempotent migration of legacy JSON files.

## Profiles (Household-Scoped)
- `GET /api/profiles` — List profiles in household.
- `POST /api/profiles` — Create profile (optional 4-digit PIN).
- `GET /api/profiles/{profile_id}` — Get single profile.
- `POST /api/profiles/{profile_id}/unlock` — Verify 4-digit PIN.
- `PATCH /api/profiles/{profile_id}` — Update `gentle_mode` / `preferred_language`.
- `DELETE /api/profiles/{profile_id}` — Permanently delete profile & history.

## Games, Sessions & Adaptive Engine
- `GET /api/games` — List the 5 cognitive games.
- `GET /api/games/{game_id}/configuration` — Supported modes, languages, difficulties, question counts.
- `POST /api/sessions` — Create session (`mode`, `language`, `difficulty`, `total_questions`, `timed_mode`).
- `GET /api/sessions/{session_id}?language=...` — Fetch session & current question (optionally in new language).
- `POST /api/sessions/{session_id}/answers` — Submit answer (`event_id` idempotency, server-side scoring).
- `POST /api/sessions/{session_id}/next-question` — Advance to next adaptive question.
- `POST /api/sessions/{session_id}/pause` / `resume` / `complete` / `abandon`.
- `GET /api/profiles/{profile_id}/recommendations` — Next suggested activity & reason code.

## Analytics & Exports
- `GET /api/profiles/{profile_id}/progress` — KPIs, skill snapshots, recent sessions.
- `GET /api/profiles/{profile_id}/export` — Authenticated player CSV download.
- `GET /api/household/caregiver-summary` — Household-scoped caregiver overview.
- `GET /api/household/caregiver-export` — Authenticated household CSV download.
