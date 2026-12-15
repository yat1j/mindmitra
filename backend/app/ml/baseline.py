"""Explainable Beta-Binomial baseline adaptation and contextual response-time policy."""
from __future__ import annotations

from datetime import datetime, timezone
import statistics

from app.models.domain import SkillState

DIFFICULTY_MIN = 1
DIFFICULTY_MAX = 5
GENTLE_MAX_DIFFICULTY = 3

# Per-skill thresholds allow tuning memory vs. arithmetic pacing independently.
SKILL_THRESHOLDS: dict[str, dict[str, float]] = {
    "short_term_memory": {"up_acc": 0.80, "down_acc": 0.45, "up_streak": 2, "down_streak": 2},
    "visual_attention": {"up_acc": 0.78, "down_acc": 0.45, "up_streak": 2, "down_streak": 2},
    "numerical_reasoning": {"up_acc": 0.78, "down_acc": 0.45, "up_streak": 2, "down_streak": 2},
    "verbal_fluency": {"up_acc": 0.80, "down_acc": 0.42, "up_streak": 2, "down_streak": 2},
    "everyday_planning": {"up_acc": 0.80, "down_acc": 0.42, "up_streak": 2, "down_streak": 2},
}


def weighted_recent_accuracy(outcomes: list[int], decay: float = 0.82) -> float:
    """Compute exponentially weighted accuracy over recent outcomes (most recent last)."""
    if not outcomes:
        return 0.5
    weights = [decay ** idx for idx in range(len(outcomes) - 1, -1, -1)]
    total_w = sum(weights)
    if total_w <= 0:
        return 0.5
    return sum(w * o for w, o in zip(weights, outcomes)) / total_w


def response_time_summary_ms(times_ms: list[int]) -> tuple[int | None, int | None]:
    """Return (median_ms, iqr_ms) using robust statistics, or (None, None) if empty."""
    valid = sorted(t for t in times_ms if t > 0)
    if not valid:
        return None, None
    median = int(statistics.median(valid))
    if len(valid) < 4:
        return median, 0
    q1 = statistics.median(valid[: len(valid) // 2])
    q3 = statistics.median(valid[(len(valid) + 1) // 2 :])
    return median, max(0, int(q3 - q1))


def update_skill_state(
    state: SkillState,
    is_correct: bool,
    response_time_ms: int,
    paused_or_unfocused: bool = False,
    gentle_mode: bool = False,
) -> SkillState:
    """Update Beta-Binomial skill estimate and bounded difficulty with hysteresis."""
    if is_correct:
        state.alpha += 1.0
        state.consecutive_correct += 1
        state.consecutive_incorrect = 0
    else:
        state.beta += 1.0
        state.consecutive_incorrect += 1
        state.consecutive_correct = 0

    state.attempts += 1
    state.recent_outcomes = (state.recent_outcomes + [1 if is_correct else 0])[-12:]
    if not paused_or_unfocused and response_time_ms > 0:
        state.recent_response_times_ms = (state.recent_response_times_ms + [int(response_time_ms)])[-25:]
    state.last_practiced_at = datetime.now(timezone.utc).isoformat()

    # Controlled difficulty adaptation with hysteresis
    cfg = SKILL_THRESHOLDS.get(
        state.skill, {"up_acc": 0.78, "down_acc": 0.45, "up_streak": 2, "down_streak": 2}
    )
    recent_acc = weighted_recent_accuracy(state.recent_outcomes[-6:])
    max_diff = GENTLE_MAX_DIFFICULTY if gentle_mode else DIFFICULTY_MAX

    # Contextual response-time check: if the user took > 2.2x their median time,
    # avoid rushing an upward difficulty jump even if they got it right.
    median_rt, _ = response_time_summary_ms(state.recent_response_times_ms[:-1])
    very_slow_compared_to_self = (
        median_rt is not None and response_time_ms > 0 and response_time_ms > median_rt * 2.2
    )

    if (
        state.consecutive_correct >= int(cfg["up_streak"])
        and recent_acc >= cfg["up_acc"]
        and not very_slow_compared_to_self
        and state.current_difficulty < max_diff
    ):
        state.current_difficulty += 1
        state.consecutive_correct = 0
    elif (
        state.consecutive_incorrect >= int(cfg["down_streak"])
        and recent_acc <= cfg["down_acc"]
        and state.current_difficulty > DIFFICULTY_MIN
    ):
        state.current_difficulty -= 1
        state.consecutive_incorrect = 0

    state.current_difficulty = max(DIFFICULTY_MIN, min(max_diff, state.current_difficulty))
    return state
