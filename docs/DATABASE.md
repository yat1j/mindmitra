# MindMitra — Database & Migrations

## Engine Support
- **Local Development**: SQLite (`sqlite:///backend/data/mindmitra.db`) with `WAL` mode and foreign keys enabled.
- **Production**: PostgreSQL (e.g. Supabase PostgreSQL) via `DATABASE_URL=postgresql://...`.

## Schema Tables (`backend/app/models/orm.py`)
1. `households`: `id`, `name`, `created_at`
2. `caregivers`: `id`, `email` (unique), `display_name`, `password_salt`, `password_hash`, `household_id`
3. `profiles`: `id`, `household_id`, `name`, `avatar`, `salt`, `pin_hash`, `gentle_mode`, `preferred_language`, `created_at`
4. `skill_states`: `(profile_id, skill)`, `alpha`, `beta`, `current_difficulty`, `consecutive_correct`, `consecutive_incorrect`, `recent_outcomes_json`, `recent_response_times_json`, `attempts`, `last_practiced_at`
5. `sessions`: `id`, `household_id`, `profile_id`, `game`, `mode`, `language`, `requested_difficulty`, `status`, `started_epoch`, `paused_at_epoch`, `accumulated_pause_seconds`, `duration_seconds`, `score_percent`, etc.
6. `answer_events`: `event_id` (PK), `household_id`, `profile_id`, `session_id`, `question_id`, `skill`, `language`, `mode`, `difficulty`, `is_correct`, `response_time_ms`, `selection_reason`, `model_version`, `answered_at`

## Running Alembic Migrations
```bash
cd backend
alembic upgrade head
```
