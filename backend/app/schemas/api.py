"""Pydantic v2 API schemas for MindMitra."""
from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field, field_validator

LanguageCode = Literal["English", "ಕನ್ನಡ", "हिन्दी"]
PlayMode = Literal["relaxed", "timed", "adaptive", "study_recall"]


class HealthResponse(BaseModel):
    status: str
    database_connected: bool
    app_name: str
    version: str
    ml_mode: str
    model_version: str
    question_count: int


# ---------- Auth & Household ----------
AccountRole = Literal["player", "caregiver"]


class RegisterRequest(BaseModel):
    display_name: str = Field(..., min_length=1, max_length=80)
    pin: str | None = Field(default=None, min_length=4, max_length=6)
    email: str | None = Field(default=None, max_length=255)
    password: str | None = Field(default=None, min_length=4, max_length=128)
    household_name: str = Field(default="My Household", min_length=1, max_length=120)
    role: AccountRole = "caregiver"
    stay_signed_in: bool = True
    avatar: str = Field(default="avatar_1", max_length=16)

    @field_validator("email")
    @classmethod
    def clean_email(cls, v: str | None) -> str | None:
        if v is None or not v.strip():
            return None
        cleaned = v.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Please enter a valid email address.")
        return cleaned

    @field_validator("pin")
    @classmethod
    def clean_pin(cls, v: str | None) -> str | None:
        if v is None or not v.strip():
            return None
        cleaned = v.strip()
        if not cleaned.isdigit() or not (4 <= len(cleaned) <= 6):
            raise ValueError("Please enter a 4-digit PIN.")
        return cleaned


class LoginRequest(BaseModel):
    display_name: str | None = Field(default=None, max_length=80)
    pin: str | None = Field(default=None, min_length=4, max_length=6)
    email: str | None = Field(default=None, max_length=255)
    password: str | None = Field(default=None, min_length=1, max_length=128)
    expected_role: AccountRole | None = None
    stay_signed_in: bool = True


class CaregiverOut(BaseModel):
    id: str
    email: str
    display_name: str
    role: AccountRole = "caregiver"
    household_id: str


class HouseholdOut(BaseModel):
    id: str
    name: str
    created_at: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    caregiver: CaregiverOut
    household: HouseholdOut
    profile: ProfileOut | None = None


class PairingCodeOut(BaseModel):
    code: str
    expires_at: str


class PairWithCodeRequest(BaseModel):
    code: str = Field(..., min_length=6, max_length=6)


class LinkedCaregiverOut(BaseModel):
    id: str
    display_name: str
    email: str


# ---------- Profiles ----------
class ProfileOut(BaseModel):
    id: str
    household_id: str
    name: str
    avatar: str
    has_pin: bool
    gentle_mode: bool
    preferred_language: str
    created_at: str


class ProfileCreate(BaseModel):
    id: str | None = Field(default=None, max_length=64)
    name: str = Field(..., min_length=1, max_length=20)
    avatar: str = Field(default="🙂", min_length=1, max_length=8)
    pin: str = Field(default="", max_length=4)
    gentle_mode: bool = False
    preferred_language: LanguageCode = "English"

    @field_validator("name")
    @classmethod
    def clean_name(cls, v: str) -> str:
        cleaned = " ".join(v.split())
        if not cleaned:
            raise ValueError("Please enter a profile name.")
        return cleaned[:20]

    @field_validator("pin")
    @classmethod
    def validate_pin(cls, v: str) -> str:
        if v and (not v.isdigit() or len(v) != 4):
            raise ValueError("PIN must contain exactly four digits.")
        return v


class ProfileUnlockRequest(BaseModel):
    pin: str = Field(default="", max_length=4)


class ProfileUnlockResponse(BaseModel):
    unlocked: bool
    profile: ProfileOut


class ProfileUpdateRequest(BaseModel):
    gentle_mode: bool | None = None
    preferred_language: LanguageCode | None = None
    pin: str | None = Field(default=None, max_length=4)


class ProfileDeleteRequest(BaseModel):
    pin: str = Field(default="", max_length=4)


# ---------- Games ----------
class GameInfoOut(BaseModel):
    id: str
    name: str
    icon: str
    domain: str
    skill: str
    description: str
    question_count: int
    supports_study_recall: bool


class GameConfigOut(BaseModel):
    game: GameInfoOut
    supported_languages: list[LanguageCode]
    supported_modes: list[PlayMode]
    supported_difficulties: list[str]
    question_counts: list[int]
    default_timer_seconds: int


# ---------- Questions & Sessions ----------
class QuestionClientOut(BaseModel):
    """Question payload sent to client — never includes correct_index."""
    id: str
    game: str
    question_type: str
    category: str
    skill: str
    language: str
    difficulty: int
    study_prompt: str | None = None
    prompt: str
    options: list[str]
    selection_reason: str
    selection_explanation: str
    model_version: str
    predicted_success_prob: float | None = None
    hint_available: bool = True
    hint_text: str = ""
    hint_eliminated_index: int | None = None


class SessionCreateRequest(BaseModel):
    profile_id: str = Field(..., min_length=1, max_length=64)
    game: str = Field(..., min_length=1, max_length=64)
    mode: PlayMode = "adaptive"
    language: LanguageCode = "English"
    difficulty: Literal["Adaptive", "Easy", "Medium", "Hard"] = "Adaptive"
    manual_difficulty_level: int | None = Field(default=None, ge=1, le=5)
    gentle_mode: bool | None = None
    total_questions: int = Field(default=5, ge=1, le=15)
    timed_mode: bool = False
    round_seconds: int = Field(default=120, ge=30, le=900)


class SessionOut(BaseModel):
    id: str
    household_id: str
    profile_id: str
    game: str
    mode: str
    language: str
    requested_difficulty: str
    manual_difficulty_level: int | None
    gentle_mode: bool
    total_questions: int
    timed_mode: bool
    round_seconds: int
    remaining_seconds: int
    question_time_sec: int = 15
    study_time_sec: int = 15
    status: str
    started_at: str
    completed_at: str | None = None
    duration_seconds: int = 0
    correct_count: int = 0
    answered_count: int = 0
    score_percent: int = 0
    current_question: QuestionClientOut | None = None


class AnswerSubmitRequest(BaseModel):
    event_id: str = Field(..., min_length=1, max_length=128)
    question_id: str = Field(..., min_length=1, max_length=64)
    selected_index: int = Field(..., ge=0, le=3)
    response_time_ms: int = Field(default=0, ge=0, le=600_000)
    hints_used: int = Field(default=0, ge=0, le=5)
    attempt_count: int = Field(default=1, ge=1, le=5)
    paused_or_unfocused: bool = False
    language: LanguageCode | None = None


class AnswerSubmitResponse(BaseModel):
    event_id: str
    already_recorded: bool
    is_correct: bool
    correct_index: int
    correct_option: str
    explanation: str
    session_completed: bool
    answered_count: int
    total_questions: int
    correct_count: int
    score_percent: int
    updated_skill: str
    updated_difficulty: int
    updated_success_prob: float


class TimeoutRequest(BaseModel):
    question_id: str = Field(..., min_length=1, max_length=64)
    phase: Literal["study", "answer"] = "answer"


class SessionFinishRequest(BaseModel):
    duration_seconds: int = Field(default=0, ge=0, le=7200)
    timed_out: bool = False


class SkillProgressOut(BaseModel):
    skill: str
    label: str
    current_difficulty: int
    estimated_success_prob: float
    attempts: int
    correct_count: int
    accuracy_percent: float
    median_response_time_ms: int | None = None


class SessionSummaryOut(BaseModel):
    id: str
    date: str
    game: str
    mode: str
    language: str
    score: int
    correct: int
    total: int
    difficulty: str
    duration: int


class ProgressOut(BaseModel):
    profile: ProfileOut
    sessions_completed: int
    average_score: float
    best_score: int
    answer_accuracy: float
    practice_minutes: int
    today_activities: int
    daily_goal: int
    game_types_played: int
    skills: list[SkillProgressOut]
    recent_sessions: list[SessionSummaryOut]
    activity_mix: dict[str, int]
    strongest_activity: str | None = None


class AdaptiveRecommendationOut(BaseModel):
    recommended_game: str
    recommended_difficulty: int
    difficulty_label: str
    reason_code: str
    message: str
    ml_mode: str
    model_version: str
    skill_focus: str


class CaregiverOverviewOut(BaseModel):
    household_name: str
    sessions_recorded: int
    profiles_included: int
    average_score: float
    practice_minutes: int
    activity_mix: dict[str, int]
    average_score_by_activity: dict[str, float]
    player_summaries: list[dict]
    recent_records: list[dict]
    privacy_note: str


class LinkPlayerRequest(BaseModel):
    profile_name: str = Field(..., min_length=1, max_length=64)
    pin: str = Field(default="", max_length=4)


class AssignedActivityCreate(BaseModel):
    profile_id: str = Field(..., min_length=1, max_length=64)
    game: str = Field(..., min_length=1, max_length=64)
    frequency: Literal["daily", "weekly"] = "daily"
    target_count: int = Field(default=1, ge=1, le=14)
    note: str = Field(default="", max_length=240)


class AssignedActivityOut(BaseModel):
    id: str
    caregiver_id: str
    profile_id: str
    game: str
    frequency: str
    target_count: int
    note: str
    active: bool
    created_at: str


class LinkedPlayerOut(BaseModel):
    profile: ProfileOut
    sessions_completed: int
    average_score: float
    practice_minutes: int
    assignments: list[AssignedActivityOut]
    recent_sessions: list[SessionSummaryOut]


class AssistantAskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=500)
    language: LanguageCode = "English"


class AssistantAskResponse(BaseModel):
    answer: str
    source: Literal["groq", "fallback"] = "groq"
