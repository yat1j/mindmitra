"""SQLite persistence repository for profiles, skill states, sessions, and answer events."""
from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

from app.models.domain import AnswerEvent, GameSession, Profile, SkillState


class SQLiteRepository:
    """Thread-safe SQLite repository using per-operation connections with WAL mode."""

    def __init__(self, db_path: Path) -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_schema()

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(str(self.db_path), timeout=15.0)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        conn.execute("PRAGMA journal_mode = WAL;")
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS profiles (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
                    avatar TEXT NOT NULL,
                    salt TEXT NOT NULL DEFAULT '',
                    pin_hash TEXT NOT NULL DEFAULT '',
                    gentle_mode INTEGER NOT NULL DEFAULT 0,
                    preferred_language TEXT NOT NULL DEFAULT 'English',
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS skill_states (
                    profile_id TEXT NOT NULL,
                    skill TEXT NOT NULL,
                    alpha REAL NOT NULL DEFAULT 2.0,
                    beta REAL NOT NULL DEFAULT 2.0,
                    current_difficulty INTEGER NOT NULL DEFAULT 2,
                    consecutive_correct INTEGER NOT NULL DEFAULT 0,
                    consecutive_incorrect INTEGER NOT NULL DEFAULT 0,
                    recent_outcomes_json TEXT NOT NULL DEFAULT '[]',
                    recent_response_times_json TEXT NOT NULL DEFAULT '[]',
                    attempts INTEGER NOT NULL DEFAULT 0,
                    last_practiced_at TEXT,
                    PRIMARY KEY (profile_id, skill),
                    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS sessions (
                    id TEXT PRIMARY KEY,
                    profile_id TEXT NOT NULL,
                    game TEXT NOT NULL,
                    requested_difficulty TEXT NOT NULL,
                    manual_difficulty_level INTEGER,
                    gentle_mode INTEGER NOT NULL DEFAULT 0,
                    total_questions INTEGER NOT NULL,
                    timed_mode INTEGER NOT NULL DEFAULT 0,
                    round_seconds INTEGER NOT NULL DEFAULT 120,
                    status TEXT NOT NULL,
                    started_at TEXT NOT NULL,
                    completed_at TEXT,
                    duration_seconds INTEGER NOT NULL DEFAULT 0,
                    correct_count INTEGER NOT NULL DEFAULT 0,
                    answered_count INTEGER NOT NULL DEFAULT 0,
                    score_percent INTEGER NOT NULL DEFAULT 0,
                    question_ids_served_json TEXT NOT NULL DEFAULT '[]',
                    current_question_id TEXT,
                    current_option_order_json TEXT NOT NULL DEFAULT '[]',
                    current_selection_reason TEXT NOT NULL DEFAULT 'UNDERPRACTICED_SKILL',
                    current_model_version TEXT NOT NULL DEFAULT 'baseline-v1',
                    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS answer_events (
                    event_id TEXT PRIMARY KEY,
                    profile_id TEXT NOT NULL,
                    session_id TEXT NOT NULL,
                    question_id TEXT NOT NULL,
                    game TEXT NOT NULL,
                    question_type TEXT NOT NULL,
                    category TEXT NOT NULL,
                    skill TEXT NOT NULL,
                    difficulty INTEGER NOT NULL,
                    selected_index INTEGER NOT NULL,
                    is_correct INTEGER NOT NULL,
                    response_time_ms INTEGER NOT NULL,
                    hints_used INTEGER NOT NULL DEFAULT 0,
                    attempt_count INTEGER NOT NULL DEFAULT 1,
                    selection_reason TEXT NOT NULL,
                    model_version TEXT NOT NULL,
                    answered_at TEXT NOT NULL,
                    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
                    FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
                );

                CREATE INDEX IF NOT EXISTS idx_sessions_profile ON sessions(profile_id, started_at DESC);
                CREATE INDEX IF NOT EXISTS idx_answers_profile_time ON answer_events(profile_id, answered_at DESC);
                CREATE INDEX IF NOT EXISTS idx_answers_session ON answer_events(session_id);
                """
            )

    # ---------- Profiles ----------
    def list_profiles(self) -> list[Profile]:
        with self._connect() as conn:
            rows = conn.execute("SELECT * FROM profiles ORDER BY created_at ASC, name ASC").fetchall()
            return [self._row_to_profile(r) for r in rows]

    def get_profile(self, profile_id: str) -> Profile | None:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM profiles WHERE id = ?", (profile_id,)).fetchone()
            return self._row_to_profile(row) if row else None

    def get_profile_by_name(self, name: str) -> Profile | None:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM profiles WHERE name = ? COLLATE NOCASE", (name,)).fetchone()
            return self._row_to_profile(row) if row else None

    def create_profile(self, profile: Profile) -> Profile:
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO profiles (id, name, avatar, salt, pin_hash, gentle_mode, preferred_language, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    profile.id,
                    profile.name,
                    profile.avatar,
                    profile.salt,
                    profile.pin_hash,
                    int(profile.gentle_mode),
                    profile.preferred_language,
                    profile.created_at,
                ),
            )
        return profile

    def update_profile_preferences(
        self,
        profile_id: str,
        gentle_mode: bool | None = None,
        preferred_language: str | None = None,
    ) -> Profile | None:
        profile = self.get_profile(profile_id)
        if not profile:
            return None
        new_gentle = profile.gentle_mode if gentle_mode is None else gentle_mode
        new_lang = profile.preferred_language if preferred_language is None else preferred_language
        with self._connect() as conn:
            conn.execute(
                "UPDATE profiles SET gentle_mode = ?, preferred_language = ? WHERE id = ?",
                (int(new_gentle), new_lang, profile_id),
            )
        return self.get_profile(profile_id)

    def delete_profile(self, profile_id: str) -> bool:
        with self._connect() as conn:
            cur = conn.execute("DELETE FROM profiles WHERE id = ?", (profile_id,))
            return cur.rowcount > 0

    # ---------- Skill States ----------
    def get_skill_states(self, profile_id: str) -> dict[str, SkillState]:
        with self._connect() as conn:
            rows = conn.execute("SELECT * FROM skill_states WHERE profile_id = ?", (profile_id,)).fetchall()
            return {r["skill"]: self._row_to_skill_state(r) for r in rows}

    def upsert_skill_state(self, state: SkillState) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO skill_states (
                    profile_id, skill, alpha, beta, current_difficulty,
                    consecutive_correct, consecutive_incorrect,
                    recent_outcomes_json, recent_response_times_json,
                    attempts, last_practiced_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(profile_id, skill) DO UPDATE SET
                    alpha = excluded.alpha,
                    beta = excluded.beta,
                    current_difficulty = excluded.current_difficulty,
                    consecutive_correct = excluded.consecutive_correct,
                    consecutive_incorrect = excluded.consecutive_incorrect,
                    recent_outcomes_json = excluded.recent_outcomes_json,
                    recent_response_times_json = excluded.recent_response_times_json,
                    attempts = excluded.attempts,
                    last_practiced_at = excluded.last_practiced_at
                """,
                (
                    state.profile_id,
                    state.skill,
                    state.alpha,
                    state.beta,
                    state.current_difficulty,
                    state.consecutive_correct,
                    state.consecutive_incorrect,
                    json.dumps(state.recent_outcomes[-20:]),
                    json.dumps(state.recent_response_times_ms[-30:]),
                    state.attempts,
                    state.last_practiced_at,
                ),
            )

    # ---------- Sessions ----------
    def create_session(self, session: GameSession) -> GameSession:
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO sessions (
                    id, profile_id, game, requested_difficulty, manual_difficulty_level,
                    gentle_mode, total_questions, timed_mode, round_seconds, status,
                    started_at, completed_at, duration_seconds, correct_count, answered_count,
                    score_percent, question_ids_served_json, current_question_id,
                    current_option_order_json, current_selection_reason, current_model_version
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    session.id,
                    session.profile_id,
                    session.game,
                    session.requested_difficulty,
                    session.manual_difficulty_level,
                    int(session.gentle_mode),
                    session.total_questions,
                    int(session.timed_mode),
                    session.round_seconds,
                    session.status,
                    session.started_at,
                    session.completed_at,
                    session.duration_seconds,
                    session.correct_count,
                    session.answered_count,
                    session.score_percent,
                    json.dumps(session.question_ids_served),
                    session.current_question_id,
                    json.dumps(session.current_option_order),
                    session.current_selection_reason,
                    session.current_model_version,
                ),
            )
        return session

    def get_session(self, session_id: str) -> GameSession | None:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)).fetchone()
            return self._row_to_session(row) if row else None

    def update_session(self, session: GameSession) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                UPDATE sessions SET
                    status = ?,
                    completed_at = ?,
                    duration_seconds = ?,
                    correct_count = ?,
                    answered_count = ?,
                    score_percent = ?,
                    question_ids_served_json = ?,
                    current_question_id = ?,
                    current_option_order_json = ?,
                    current_selection_reason = ?,
                    current_model_version = ?
                WHERE id = ?
                """,
                (
                    session.status,
                    session.completed_at,
                    session.duration_seconds,
                    session.correct_count,
                    session.answered_count,
                    session.score_percent,
                    json.dumps(session.question_ids_served),
                    session.current_question_id,
                    json.dumps(session.current_option_order),
                    session.current_selection_reason,
                    session.current_model_version,
                    session.id,
                ),
            )

    def list_completed_sessions(self, profile_id: str | None = None) -> list[GameSession]:
        with self._connect() as conn:
            if profile_id:
                rows = conn.execute(
                    "SELECT * FROM sessions WHERE profile_id = ? AND status = 'completed' ORDER BY started_at ASC",
                    (profile_id,),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM sessions WHERE status = 'completed' ORDER BY started_at ASC"
                ).fetchall()
            return [self._row_to_session(r) for r in rows]

    # ---------- Answer Events ----------
    def get_answer_event(self, event_id: str) -> AnswerEvent | None:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM answer_events WHERE event_id = ?", (event_id,)).fetchone()
            return self._row_to_answer_event(row) if row else None

    def record_answer_event(self, event: AnswerEvent) -> bool:
        """Insert an answer event idempotently. Returns True if newly inserted, False if duplicate."""
        with self._connect() as conn:
            cur = conn.execute(
                """
                INSERT OR IGNORE INTO answer_events (
                    event_id, profile_id, session_id, question_id, game,
                    question_type, category, skill, difficulty, selected_index,
                    is_correct, response_time_ms, hints_used, attempt_count,
                    selection_reason, model_version, answered_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    event.event_id,
                    event.profile_id,
                    event.session_id,
                    event.question_id,
                    event.game,
                    event.question_type,
                    event.category,
                    event.skill,
                    event.difficulty,
                    event.selected_index,
                    int(event.is_correct),
                    event.response_time_ms,
                    event.hints_used,
                    event.attempt_count,
                    event.selection_reason,
                    event.model_version,
                    event.answered_at,
                ),
            )
            return cur.rowcount > 0

    def list_answer_events(self, profile_id: str, limit: int = 500) -> list[AnswerEvent]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM answer_events WHERE profile_id = ? ORDER BY answered_at DESC LIMIT ?",
                (profile_id, limit),
            ).fetchall()
            return [self._row_to_answer_event(r) for r in rows]

    # ---------- Row Mappers ----------
    @staticmethod
    def _row_to_profile(row: sqlite3.Row) -> Profile:
        return Profile(
            id=row["id"],
            name=row["name"],
            avatar=row["avatar"],
            salt=row["salt"],
            pin_hash=row["pin_hash"],
            gentle_mode=bool(row["gentle_mode"]),
            preferred_language=row["preferred_language"],
            created_at=row["created_at"],
        )

    @staticmethod
    def _row_to_skill_state(row: sqlite3.Row) -> SkillState:
        return SkillState(
            profile_id=row["profile_id"],
            skill=row["skill"],
            alpha=float(row["alpha"]),
            beta=float(row["beta"]),
            current_difficulty=int(row["current_difficulty"]),
            consecutive_correct=int(row["consecutive_correct"]),
            consecutive_incorrect=int(row["consecutive_incorrect"]),
            recent_outcomes=json.loads(row["recent_outcomes_json"] or "[]"),
            recent_response_times_ms=json.loads(row["recent_response_times_json"] or "[]"),
            attempts=int(row["attempts"]),
            last_practiced_at=row["last_practiced_at"],
        )

    @staticmethod
    def _row_to_session(row: sqlite3.Row) -> GameSession:
        return GameSession(
            id=row["id"],
            profile_id=row["profile_id"],
            game=row["game"],
            requested_difficulty=row["requested_difficulty"],
            manual_difficulty_level=row["manual_difficulty_level"],
            gentle_mode=bool(row["gentle_mode"]),
            total_questions=int(row["total_questions"]),
            timed_mode=bool(row["timed_mode"]),
            round_seconds=int(row["round_seconds"]),
            status=row["status"],
            started_at=row["started_at"],
            completed_at=row["completed_at"],
            duration_seconds=int(row["duration_seconds"]),
            correct_count=int(row["correct_count"]),
            answered_count=int(row["answered_count"]),
            score_percent=int(row["score_percent"]),
            question_ids_served=json.loads(row["question_ids_served_json"] or "[]"),
            current_question_id=row["current_question_id"],
            current_option_order=json.loads(row["current_option_order_json"] or "[]"),
            current_selection_reason=row["current_selection_reason"],
            current_model_version=row["current_model_version"],
        )

    @staticmethod
    def _row_to_answer_event(row: sqlite3.Row) -> AnswerEvent:
        return AnswerEvent(
            event_id=row["event_id"],
            profile_id=row["profile_id"],
            session_id=row["session_id"],
            question_id=row["question_id"],
            game=row["game"],
            question_type=row["question_type"],
            category=row["category"],
            skill=row["skill"],
            difficulty=int(row["difficulty"]),
            selected_index=int(row["selected_index"]),
            is_correct=bool(row["is_correct"]),
            response_time_ms=int(row["response_time_ms"]),
            hints_used=int(row["hints_used"]),
            attempt_count=int(row["attempt_count"]),
            selection_reason=row["selection_reason"],
            model_version=row["model_version"],
            answered_at=row["answered_at"],
        )
