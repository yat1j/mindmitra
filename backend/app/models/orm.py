"""SQLAlchemy ORM models supporting SQLite (dev) and PostgreSQL (production)."""
from __future__ import annotations

from sqlalchemy import Boolean, Float, ForeignKey, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class HouseholdORM(Base):
    __tablename__ = "households"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)


class CaregiverORM(Base):
    __tablename__ = "caregivers"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False, default="caregiver")
    password_salt: Mapped[str] = mapped_column(String(64), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(128), nullable=False)
    household_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("households.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)


class PairingCodeORM(Base):
    __tablename__ = "pairing_codes"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    profile_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    code_hash: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    expires_at: Mapped[str] = mapped_column(String(64), nullable=False)
    used_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)


class ProfileORM(Base):
    __tablename__ = "profiles"
    __table_args__ = (UniqueConstraint("household_id", "name", name="uq_household_profile_name"),)

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    household_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("households.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(64), nullable=False)
    avatar: Mapped[str] = mapped_column(String(16), nullable=False)
    salt: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    pin_hash: Mapped[str] = mapped_column(String(128), nullable=False, default="")
    gentle_mode: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    preferred_language: Mapped[str] = mapped_column(String(32), nullable=False, default="English")
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)


class SkillStateORM(Base):
    __tablename__ = "skill_states"

    profile_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("profiles.id", ondelete="CASCADE"), primary_key=True
    )
    skill: Mapped[str] = mapped_column(String(64), primary_key=True)
    alpha: Mapped[float] = mapped_column(Float, nullable=False, default=2.0)
    beta: Mapped[float] = mapped_column(Float, nullable=False, default=2.0)
    current_difficulty: Mapped[int] = mapped_column(Integer, nullable=False, default=2)
    consecutive_correct: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    consecutive_incorrect: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    recent_outcomes_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    recent_response_times_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    last_practiced_at: Mapped[str | None] = mapped_column(String(64), nullable=True)


class SessionORM(Base):
    __tablename__ = "sessions"
    __table_args__ = (
        Index("idx_sessions_household_profile", "household_id", "profile_id", "started_at"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    household_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("households.id", ondelete="CASCADE"), nullable=False
    )
    profile_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False
    )
    game: Mapped[str] = mapped_column(String(64), nullable=False)
    mode: Mapped[str] = mapped_column(String(32), nullable=False, default="adaptive")
    language: Mapped[str] = mapped_column(String(32), nullable=False, default="English")
    requested_difficulty: Mapped[str] = mapped_column(String(32), nullable=False)
    manual_difficulty_level: Mapped[int | None] = mapped_column(Integer, nullable=True)
    gentle_mode: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    total_questions: Mapped[int] = mapped_column(Integer, nullable=False)
    timed_mode: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    round_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=120)
    question_time_sec: Mapped[int] = mapped_column(Integer, nullable=False, default=15)
    study_time_sec: Mapped[int] = mapped_column(Integer, nullable=False, default=15)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    started_at: Mapped[str] = mapped_column(String(64), nullable=False)
    started_epoch: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    paused_at_epoch: Mapped[float | None] = mapped_column(Float, nullable=True)
    accumulated_pause_seconds: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    completed_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    correct_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    answered_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    score_percent: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    question_ids_served_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    current_question_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    current_option_order_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    current_selection_reason: Mapped[str] = mapped_column(String(64), nullable=False, default="UNDERPRACTICED_SKILL")
    current_model_version: Mapped[str] = mapped_column(String(64), nullable=False, default="baseline-v1")


class AnswerEventORM(Base):
    __tablename__ = "answer_events"
    __table_args__ = (
        Index("idx_answers_profile_answered", "profile_id", "answered_at"),
        Index("idx_answers_session", "session_id"),
    )

    event_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    household_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("households.id", ondelete="CASCADE"), nullable=False
    )
    profile_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False
    )
    session_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False
    )
    question_id: Mapped[str] = mapped_column(String(64), nullable=False)
    game: Mapped[str] = mapped_column(String(64), nullable=False)
    question_type: Mapped[str] = mapped_column(String(64), nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    skill: Mapped[str] = mapped_column(String(64), nullable=False)
    language: Mapped[str] = mapped_column(String(32), nullable=False, default="English")
    mode: Mapped[str] = mapped_column(String(32), nullable=False, default="adaptive")
    difficulty: Mapped[int] = mapped_column(Integer, nullable=False)
    selected_index: Mapped[int] = mapped_column(Integer, nullable=False)
    is_correct: Mapped[bool] = mapped_column(Boolean, nullable=False)
    response_time_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    hints_used: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    attempt_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    selection_reason: Mapped[str] = mapped_column(String(64), nullable=False)
    model_version: Mapped[str] = mapped_column(String(64), nullable=False)
    answered_at: Mapped[str] = mapped_column(String(64), nullable=False)


class CaregiverLinkORM(Base):
    __tablename__ = "caregiver_links"

    caregiver_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("caregivers.id", ondelete="CASCADE"), primary_key=True
    )
    profile_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("profiles.id", ondelete="CASCADE"), primary_key=True
    )
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)


class AssignedActivityORM(Base):
    __tablename__ = "assigned_activities"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    caregiver_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("caregivers.id", ondelete="CASCADE"), nullable=False, index=True
    )
    profile_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    game: Mapped[str] = mapped_column(String(64), nullable=False)
    frequency: Mapped[str] = mapped_column(String(16), nullable=False)  # "daily" | "weekly"
    target_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    note: Mapped[str] = mapped_column(String(240), nullable=False, default="")
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
