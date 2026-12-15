"""Initial MindMitra schema for households, caregivers, profiles, skill states, sessions, and answer events."""
from __future__ import annotations

from alembic import op
import sqlalchemy as sa

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "households",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("created_at", sa.String(64), nullable=False),
    )
    op.create_table(
        "caregivers",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("email", sa.String(255), nullable=False, unique=True),
        sa.Column("display_name", sa.String(120), nullable=False),
        sa.Column("password_salt", sa.String(64), nullable=False),
        sa.Column("password_hash", sa.String(128), nullable=False),
        sa.Column("household_id", sa.String(64), sa.ForeignKey("households.id", ondelete="CASCADE"), nullable=False),
        sa.Column("created_at", sa.String(64), nullable=False),
    )
    op.create_table(
        "profiles",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("household_id", sa.String(64), sa.ForeignKey("households.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(64), nullable=False),
        sa.Column("avatar", sa.String(16), nullable=False),
        sa.Column("salt", sa.String(64), nullable=False, server_default=""),
        sa.Column("pin_hash", sa.String(128), nullable=False, server_default=""),
        sa.Column("gentle_mode", sa.Boolean, nullable=False, server_default=sa.false()),
        sa.Column("preferred_language", sa.String(32), nullable=False, server_default="English"),
        sa.Column("created_at", sa.String(64), nullable=False),
        sa.UniqueConstraint("household_id", "name", name="uq_household_profile_name"),
    )
    op.create_table(
        "skill_states",
        sa.Column("profile_id", sa.String(64), sa.ForeignKey("profiles.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("skill", sa.String(64), primary_key=True),
        sa.Column("alpha", sa.Float, nullable=False, server_default="2.0"),
        sa.Column("beta", sa.Float, nullable=False, server_default="2.0"),
        sa.Column("current_difficulty", sa.Integer, nullable=False, server_default="2"),
        sa.Column("consecutive_correct", sa.Integer, nullable=False, server_default="0"),
        sa.Column("consecutive_incorrect", sa.Integer, nullable=False, server_default="0"),
        sa.Column("recent_outcomes_json", sa.Text, nullable=False, server_default="[]"),
        sa.Column("recent_response_times_json", sa.Text, nullable=False, server_default="[]"),
        sa.Column("attempts", sa.Integer, nullable=False, server_default="0"),
        sa.Column("last_practiced_at", sa.String(64), nullable=True),
    )
    op.create_table(
        "sessions",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("household_id", sa.String(64), sa.ForeignKey("households.id", ondelete="CASCADE"), nullable=False),
        sa.Column("profile_id", sa.String(64), sa.ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False),
        sa.Column("game", sa.String(64), nullable=False),
        sa.Column("mode", sa.String(32), nullable=False, server_default="adaptive"),
        sa.Column("language", sa.String(32), nullable=False, server_default="English"),
        sa.Column("requested_difficulty", sa.String(32), nullable=False),
        sa.Column("manual_difficulty_level", sa.Integer, nullable=True),
        sa.Column("gentle_mode", sa.Boolean, nullable=False, server_default=sa.false()),
        sa.Column("total_questions", sa.Integer, nullable=False),
        sa.Column("timed_mode", sa.Boolean, nullable=False, server_default=sa.false()),
        sa.Column("round_seconds", sa.Integer, nullable=False, server_default="120"),
        sa.Column("status", sa.String(32), nullable=False),
        sa.Column("started_at", sa.String(64), nullable=False),
        sa.Column("started_epoch", sa.Float, nullable=False, server_default="0.0"),
        sa.Column("paused_at_epoch", sa.Float, nullable=True),
        sa.Column("accumulated_pause_seconds", sa.Float, nullable=False, server_default="0.0"),
        sa.Column("completed_at", sa.String(64), nullable=True),
        sa.Column("duration_seconds", sa.Integer, nullable=False, server_default="0"),
        sa.Column("correct_count", sa.Integer, nullable=False, server_default="0"),
        sa.Column("answered_count", sa.Integer, nullable=False, server_default="0"),
        sa.Column("score_percent", sa.Integer, nullable=False, server_default="0"),
        sa.Column("question_ids_served_json", sa.Text, nullable=False, server_default="[]"),
        sa.Column("current_question_id", sa.String(64), nullable=True),
        sa.Column("current_option_order_json", sa.Text, nullable=False, server_default="[]"),
        sa.Column("current_selection_reason", sa.String(64), nullable=False, server_default="UNDERPRACTICED_SKILL"),
        sa.Column("current_model_version", sa.String(64), nullable=False, server_default="baseline-v1"),
    )
    op.create_table(
        "answer_events",
        sa.Column("event_id", sa.String(128), primary_key=True),
        sa.Column("household_id", sa.String(64), sa.ForeignKey("households.id", ondelete="CASCADE"), nullable=False),
        sa.Column("profile_id", sa.String(64), sa.ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False),
        sa.Column("session_id", sa.String(64), sa.ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False),
        sa.Column("question_id", sa.String(64), nullable=False),
        sa.Column("game", sa.String(64), nullable=False),
        sa.Column("question_type", sa.String(64), nullable=False),
        sa.Column("category", sa.String(64), nullable=False),
        sa.Column("skill", sa.String(64), nullable=False),
        sa.Column("language", sa.String(32), nullable=False, server_default="English"),
        sa.Column("mode", sa.String(32), nullable=False, server_default="adaptive"),
        sa.Column("difficulty", sa.Integer, nullable=False),
        sa.Column("selected_index", sa.Integer, nullable=False),
        sa.Column("is_correct", sa.Boolean, nullable=False),
        sa.Column("response_time_ms", sa.Integer, nullable=False),
        sa.Column("hints_used", sa.Integer, nullable=False, server_default="0"),
        sa.Column("attempt_count", sa.Integer, nullable=False, server_default="1"),
        sa.Column("selection_reason", sa.String(64), nullable=False),
        sa.Column("model_version", sa.String(64), nullable=False),
        sa.Column("answered_at", sa.String(64), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("answer_events")
    op.drop_table("sessions")
    op.drop_table("skill_states")
    op.drop_table("profiles")
    op.drop_table("caregivers")
    op.drop_table("households")
