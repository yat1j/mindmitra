"""Adaptive question selection combining baseline policy, ML predictions, and variety rules."""
from __future__ import annotations

import random
from dataclasses import dataclass

from app.ml.baseline import (
    DIFFICULTY_MAX,
    DIFFICULTY_MIN,
    GENTLE_MAX_DIFFICULTY,
    response_time_summary_ms,
    weighted_recent_accuracy,
)
from app.ml.predictor import AdaptivePredictor
from app.models.domain import AnswerEvent, Question, SkillState
from app.repositories.question_bank import GAME_METADATA, QUESTIONS

REASON_EXPLANATIONS: dict[str, str] = {
    "RECENT_ERRORS": "We've chosen a gentler question in this area for extra, comfortable practice.",
    "SUSTAINED_SUCCESS": "Your recent answers show steady confidence, so we've included a slightly richer challenge.",
    "NEEDS_VARIETY": "We've rotated in a fresh topic to keep your practice varied and engaging.",
    "SPACED_REVISIT": "This activity revisits a topic you practised earlier to strengthen recall.",
    "UNDERPRACTICED_SKILL": "This activity exercises a skill you haven't practised as much recently.",
    "USER_SELECTED_DIFFICULTY": "Matched to the difficulty level you selected for this session.",
}


@dataclass(frozen=True)
class SelectionResult:
    question: Question
    reason_code: str
    explanation: str
    model_version: str
    predicted_success_prob: float | None


def _target_difficulty(
    skill_state: SkillState | None,
    requested_difficulty: str,
    manual_difficulty_level: int | None,
    gentle_mode: bool,
) -> tuple[int, str]:
    max_diff = GENTLE_MAX_DIFFICULTY if gentle_mode else DIFFICULTY_MAX
    if manual_difficulty_level is not None:
        return max(DIFFICULTY_MIN, min(max_diff, manual_difficulty_level)), "USER_SELECTED_DIFFICULTY"

    if requested_difficulty == "Easy":
        return 1 if gentle_mode else 2, "USER_SELECTED_DIFFICULTY"
    if requested_difficulty == "Medium":
        return min(3, max_diff), "USER_SELECTED_DIFFICULTY"
    if requested_difficulty == "Hard":
        return min(4, max_diff), "USER_SELECTED_DIFFICULTY"

    # Adaptive mode
    if skill_state is None or skill_state.attempts == 0:
        return 2 if not gentle_mode else 1, "UNDERPRACTICED_SKILL"

    diff = max(DIFFICULTY_MIN, min(max_diff, skill_state.current_difficulty))
    if skill_state.consecutive_incorrect >= 1 or weighted_recent_accuracy(skill_state.recent_outcomes[-4:]) < 0.5:
        return diff, "RECENT_ERRORS"
    if skill_state.consecutive_correct >= 1 and weighted_recent_accuracy(skill_state.recent_outcomes[-4:]) >= 0.8:
        return diff, "SUSTAINED_SUCCESS"
    return diff, "NEEDS_VARIETY"


def select_next_question(
    game: str,
    skill_states: dict[str, SkillState],
    recent_events: list[AnswerEvent],
    already_served_ids: list[str],
    requested_difficulty: str = "Adaptive",
    manual_difficulty_level: int | None = None,
    gentle_mode: bool = False,
    predictor: AdaptivePredictor | None = None,
    target_success_prob: float = 0.75,
    exploration_rate: float = 0.20,
    seed: int | None = None,
) -> SelectionResult:
    """Select the next question using adaptive difficulty, ML scoring, spaced revisit, and variety."""
    rng = random.Random(seed)

    # Filter eligible questions for the requested game (or all games if "Adaptive Mix")
    if game == "Adaptive Mix":
        pool = [q for q in QUESTIONS if q.active]
    else:
        pool = [q for q in QUESTIONS if q.active and q.game == game]
    if not pool:
        pool = [q for q in QUESTIONS if q.active]

    # Exclude questions already served in this session unless pool is exhausted
    unseen_in_session = [q for q in pool if q.id not in set(already_served_ids)]
    session_candidates = unseen_in_session if unseen_in_session else pool

    # Duolingo-style progressive mastery:
    # Track latest outcome per question across history (recent_events is newest-first).
    # Prioritize unseen questions and previously wrong questions; only repeat already-mastered
    # questions once all unseen/wrong questions in the pool have been practised.
    last_outcome_by_qid: dict[str, bool] = {}
    for ev in recent_events:
        if ev.question_id not in last_outcome_by_qid:
            last_outcome_by_qid[ev.question_id] = ev.is_correct

    unseen_or_wrong = [
        q for q in session_candidates if last_outcome_by_qid.get(q.id) is not True
    ]
    candidates = unseen_or_wrong if unseen_or_wrong else session_candidates

    # Track recent history for repetition avoidance and spaced revisit
    recent_q_ids = [e.question_id for e in recent_events[:12]]
    recent_categories = [e.category for e in recent_events[:4]]
    incorrect_older_ids = {
        qid
        for qid, was_correct in last_outcome_by_qid.items()
        if not was_correct
        and qid not in set(already_served_ids)
        and qid not in set(recent_q_ids[:2])
    }

    # Determine target difficulty per skill
    skill_targets: dict[str, tuple[int, str]] = {}
    for q in candidates:
        if q.skill not in skill_targets:
            skill_targets[q.skill] = _target_difficulty(
                skill_states.get(q.skill),
                requested_difficulty,
                manual_difficulty_level,
                gentle_mode,
            )

    # Optional ML predictions
    ml_probs: list[float] | None = None
    model_version = "baseline-v1"
    if predictor is not None and predictor.status.artifact_loaded:
        feature_rows = []
        for q in candidates:
            st = skill_states.get(q.skill)
            alpha_ratio = st.success_probability if st else 0.5
            rec_acc = weighted_recent_accuracy(st.recent_outcomes[-6:]) if st and st.recent_outcomes else 0.5
            attempts = st.attempts if st else 0
            cur_diff = st.current_difficulty if st else 2
            med_rt_ms, _ = response_time_summary_ms(st.recent_response_times_ms) if st else (None, None)
            feature_rows.append(
                {
                    "skill_alpha_ratio": alpha_ratio,
                    "recent_accuracy": rec_acc,
                    "user_attempts_in_skill": attempts,
                    "question_difficulty": q.difficulty,
                    "difficulty_gap": q.difficulty - cur_diff,
                    "median_rt_sec": (med_rt_ms / 1000.0) if med_rt_ms else 8.0,
                    "question_type": q.question_type,
                    "game": q.game,
                }
            )
        ml_probs = predictor.predict_success_probabilities(feature_rows)
        if ml_probs is not None:
            model_version = predictor.status.model_version

    # Score every candidate
    scored: list[tuple[Question, float, str, float | None]] = []
    for idx, q in enumerate(candidates):
        target_diff, base_reason = skill_targets[q.skill]
        diff_distance = abs(q.difficulty - target_diff)
        # Base suitability weight: exact difficulty match scores highest, falls off smoothly
        weight = max(0.08, 1.0 - 0.32 * diff_distance)

        reason = base_reason
        # Penalise recently seen questions to prevent repetition
        if q.id in recent_q_ids:
            recency_rank = recent_q_ids.index(q.id)
            weight *= 0.15 + 0.05 * recency_rank

        # Reward fresh category variety
        if q.category not in recent_categories:
            weight *= 1.25
            if reason == "NEEDS_VARIETY":
                reason = "NEEDS_VARIETY"

        # Spaced revisit for previously missed questions (when not overridden by manual difficulty)
        if q.id in incorrect_older_ids and manual_difficulty_level is None:
            weight *= 1.8
            reason = "SPACED_REVISIT"

        # Under-practised skill boost in Adaptive Mix
        st = skill_states.get(q.skill)
        if game == "Adaptive Mix" and (st is None or st.attempts < 3):
            weight *= 1.3
            reason = "UNDERPRACTICED_SKILL"

        # Blend in ML predicted probability suitability when available
        pred_prob = ml_probs[idx] if ml_probs is not None else None
        if pred_prob is not None and manual_difficulty_level is None:
            prob_distance = abs(pred_prob - target_success_prob)
            ml_suitability = max(0.25, 1.2 - 1.5 * prob_distance)
            weight *= ml_suitability

        scored.append((q, max(0.01, weight), reason, pred_prob))

    # Controlled exploration vs. weighted exploitation
    if rng.random() < exploration_rate and len(scored) > 1:
        # Soft-weighted exploration across candidates
        weights = [item[1] ** 0.5 for item in scored]
    else:
        weights = [item[1] ** 2 for item in scored]

    chosen_q, _, chosen_reason, chosen_prob = rng.choices(scored, weights=weights, k=1)[0]
    return SelectionResult(
        question=chosen_q,
        reason_code=chosen_reason,
        explanation=REASON_EXPLANATIONS.get(chosen_reason, REASON_EXPLANATIONS["NEEDS_VARIETY"]),
        model_version=model_version,
        predicted_success_prob=round(chosen_prob, 3) if chosen_prob is not None else None,
    )


def recommend_next_activity(
    skill_states: dict[str, SkillState],
    recent_events: list[AnswerEvent],
    gentle_mode: bool = False,
    predictor: AdaptivePredictor | None = None,
) -> dict:
    """Recommend one next game and difficulty for the dashboard."""
    # Find least-practiced or lowest-confidence skill
    skill_to_game = {meta["skill"]: name for name, meta in GAME_METADATA.items()}
    best_game = "Sequence Safari"
    best_score = -1.0
    best_reason = "UNDERPRACTICED_SKILL"
    best_diff = 2 if not gentle_mode else 1

    for skill, game_name in skill_to_game.items():
        st = skill_states.get(skill)
        if st is None or st.attempts == 0:
            priority = 2.0
            reason = "UNDERPRACTICED_SKILL"
            diff = 2 if not gentle_mode else 1
        else:
            acc = weighted_recent_accuracy(st.recent_outcomes[-6:])
            # Prioritise skills needing gentle reinforcement, or least recently played
            priority = (1.0 - acc) + (0.3 if st.attempts < 5 else 0.0)
            reason = "RECENT_ERRORS" if acc < 0.6 else "NEEDS_VARIETY"
            diff = min(st.current_difficulty, GENTLE_MAX_DIFFICULTY if gentle_mode else DIFFICULTY_MAX)
        if priority > best_score:
            best_score = priority
            best_game = game_name
            best_reason = reason
            best_diff = diff

    return {
        "recommended_game": best_game,
        "recommended_difficulty": best_diff,
        "reason_code": best_reason,
        "message": REASON_EXPLANATIONS.get(best_reason, REASON_EXPLANATIONS["NEEDS_VARIETY"]),
        "ml_mode": predictor.status.ml_mode if predictor else "baseline_fallback",
        "model_version": predictor.status.model_version if predictor else "baseline-v1",
        "skill_focus": GAME_METADATA[best_game]["skill_label"],
    }
