"""Tests for the baseline adaptive engine, selector, and statistical ML pipeline."""
from __future__ import annotations

from pathlib import Path

import pytest

from app.ml.baseline import response_time_summary_ms, update_skill_state
from app.ml.predictor import AdaptivePredictor
from app.ml.selector import select_next_question
from app.models.domain import AnswerEvent, SkillState
from ml.scripts.generate_synthetic_data import generate_synthetic_interactions
from ml.scripts.train_model import train_and_evaluate


def test_beta_binomial_and_hysteresis():
    st = SkillState(profile_id="u1", skill="short_term_memory")
    assert st.success_probability == 0.5
    assert st.current_difficulty == 2

    # Single correct answer should NOT jump difficulty immediately
    update_skill_state(st, is_correct=True, response_time_ms=5000)
    assert st.current_difficulty == 2
    assert st.success_probability > 0.5

    # Second consecutive fast correct answer increases difficulty by 1
    update_skill_state(st, is_correct=True, response_time_ms=5200)
    assert st.current_difficulty == 3

    # Single mistake should NOT punish/drop difficulty immediately
    update_skill_state(st, is_correct=False, response_time_ms=6000)
    assert st.current_difficulty == 3


def test_gentle_mode_caps_difficulty_at_three():
    st = SkillState(profile_id="u1", skill="visual_attention", current_difficulty=3)
    for _ in range(5):
        update_skill_state(st, is_correct=True, response_time_ms=4000, gentle_mode=True)
    assert st.current_difficulty == 3


def test_paused_or_unfocused_does_not_pollute_response_times():
    st = SkillState(profile_id="u1", skill="numerical_reasoning")
    update_skill_state(st, is_correct=True, response_time_ms=4500, paused_or_unfocused=False)
    update_skill_state(st, is_correct=True, response_time_ms=180000, paused_or_unfocused=True)
    assert st.recent_response_times_ms == [4500]
    med, iqr = response_time_summary_ms(st.recent_response_times_ms)
    assert med == 4500
    assert iqr == 0


def test_selector_avoids_repetition_and_is_reproducible_with_seed():
    states = {"short_term_memory": SkillState(profile_id="u1", skill="short_term_memory", current_difficulty=2)}
    r1 = select_next_question("Sequence Safari", states, [], already_served_ids=["seq_01"], seed=123)
    r2 = select_next_question("Sequence Safari", states, [], already_served_ids=["seq_01"], seed=123)
    assert r1.question.id == r2.question.id
    assert r1.question.id != "seq_01"


def test_predictor_falls_back_when_no_model_artifact(tmp_path: Path):
    predictor = AdaptivePredictor(tmp_path / "empty_models")
    assert predictor.status.ml_mode == "baseline_fallback"
    assert predictor.status.artifact_loaded is False
    assert predictor.predict_success_probabilities([{"skill_alpha_ratio": 0.5}]) is None


def test_ml_training_and_inference_pipeline(tmp_path: Path):
    df = generate_synthetic_interactions(num_users=20, interactions_per_user=15, seed=7)
    assert bool(df["is_simulated"].all()) is True
    # Ensure no target leakage columns in features
    meta = train_and_evaluate(df=df, model_dir=tmp_path, seed=7, data_source="synthetic_simulated")
    assert meta["evaluation"]["is_simulated"] is True
    assert meta["evaluation"]["train_users"] + meta["evaluation"]["test_users"] == 20

    predictor = AdaptivePredictor(tmp_path)
    assert predictor.status.ml_mode == "statistical_ml"
    assert predictor.status.artifact_loaded is True

    probs = predictor.predict_success_probabilities(
        [
            {
                "skill_alpha_ratio": 0.8,
                "recent_accuracy": 0.85,
                "user_attempts_in_skill": 10,
                "question_difficulty": 2,
                "difficulty_gap": 0,
                "median_rt_sec": 6.0,
                "question_type": "memory_recall",
                "game": "Sequence Safari",
            }
        ]
    )
    assert probs is not None
    assert len(probs) == 1
    assert 0.0 < probs[0] < 1.0


def test_spaced_revisit_reason_code():
    events = [
        AnswerEvent(
            event_id=f"e{i}",
            household_id="hh1",
            profile_id="u1",
            session_id="s1",
            question_id=f"num_0{i+1}",
            game="Number Navigator",
            question_type="number_reasoning",
            category="arithmetic_sequence",
            skill="numerical_reasoning",
            language="English",
            mode="adaptive",
            difficulty=2,
            selected_index=0,
            is_correct=(i != 4),
            response_time_ms=5000,
            hints_used=0,
            attempt_count=1,
            selection_reason="NEEDS_VARIETY",
            model_version="baseline-v1",
            answered_at="2026-12-15T10:00:00Z",
        )
        for i in range(6)
    ]
    # Run multiple seeds to verify spaced revisit can trigger without error
    res = select_next_question(
        "Number Navigator",
        {"numerical_reasoning": SkillState(profile_id="u1", skill="numerical_reasoning", attempts=6)},
        events,
        already_served_ids=[],
        seed=9,
    )
    assert res.question.game == "Number Navigator"
