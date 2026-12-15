"""Core domain models for MindMitra."""
from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(frozen=True)
class LocalizedContent:
    prompt: str
    options: list[str]
    explanation: str
    study_prompt: str | None = None


@dataclass(frozen=True)
class Question:
    id: str
    game: str
    question_type: str
    category: str
    skill: str
    difficulty: int
    prompt: str
    options: list[str]
    correct_index: int
    explanation: str
    study_prompt: str | None = None
    translations: dict[str, LocalizedContent] = field(default_factory=dict)
    tags: list[str] = field(default_factory=list)
    content_version: int = 2
    active: bool = True

    def for_language(self, language: str) -> LocalizedContent:
        if language in self.translations:
            return self.translations[language]
        return LocalizedContent(
            prompt=self.prompt,
            options=self.options,
            explanation=self.explanation,
            study_prompt=self.study_prompt,
        )


@dataclass
class Household:
    id: str
    name: str
    created_at: str


@dataclass
class CaregiverAccount:
    id: str
    email: str
    display_name: str
    password_salt: str
    password_hash: str
    household_id: str
    created_at: str
    role: str = "caregiver"


@dataclass
class Profile:
    id: str
    household_id: str
    name: str
    avatar: str
    salt: str = ""
    pin_hash: str = ""
    gentle_mode: bool = False
    preferred_language: str = "English"
    created_at: str = ""

    @property
    def has_pin(self) -> bool:
        return bool(self.pin_hash)


@dataclass
class SkillState:
    profile_id: str
    skill: str
    alpha: float = 2.0
    beta: float = 2.0
    current_difficulty: int = 2
    consecutive_correct: int = 0
    consecutive_incorrect: int = 0
    recent_outcomes: list[int] = field(default_factory=list)
    recent_response_times_ms: list[int] = field(default_factory=list)
    attempts: int = 0
    last_practiced_at: str | None = None

    @property
    def success_probability(self) -> float:
        denom = self.alpha + self.beta
        return self.alpha / denom if denom > 0 else 0.5


@dataclass
class GameSession:
    id: str
    household_id: str
    profile_id: str
    game: str
    mode: str  # "relaxed", "timed", "adaptive", "study_recall"
    language: str
    requested_difficulty: str
    manual_difficulty_level: int | None
    gentle_mode: bool
    total_questions: int
    timed_mode: bool
    round_seconds: int
    status: str  # "active", "paused", "completed", "abandoned"
    started_at: str
    started_epoch: float
    question_time_sec: int = 15
    study_time_sec: int = 15
    paused_at_epoch: float | None = None
    accumulated_pause_seconds: float = 0.0
    completed_at: str | None = None
    duration_seconds: int = 0
    correct_count: int = 0
    answered_count: int = 0
    score_percent: int = 0
    question_ids_served: list[str] = field(default_factory=list)
    current_question_id: str | None = None
    current_option_order: list[int] = field(default_factory=list)
    current_selection_reason: str = "UNDERPRACTICED_SKILL"
    current_model_version: str = "baseline-v1"


@dataclass
class AnswerEvent:
    event_id: str
    household_id: str
    profile_id: str
    session_id: str
    question_id: str
    game: str
    question_type: str
    category: str
    skill: str
    language: str
    mode: str
    difficulty: int
    selected_index: int
    is_correct: bool
    response_time_ms: int
    hints_used: int
    attempt_count: int
    selection_reason: str
    model_version: str
    answered_at: str
