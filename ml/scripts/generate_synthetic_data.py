"""Deterministic synthetic interaction-history generator for ML testing and offline demos.

All generated records are strictly simulated and must never be presented as real user data.
"""
from __future__ import annotations

import math
import random
import sys
from pathlib import Path

import pandas as pd

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR / "backend") not in sys.path:
    sys.path.insert(0, str(ROOT_DIR / "backend"))

from app.ml.baseline import response_time_summary_ms, update_skill_state, weighted_recent_accuracy
from app.models.domain import SkillState
from app.repositories.question_bank import QUESTIONS


def _sigmoid(x: float) -> float:
    return 1.0 / (1.0 + math.exp(-max(-20.0, min(20.0, x))))


def generate_synthetic_interactions(
    num_users: int = 40,
    interactions_per_user: int = 35,
    seed: int = 42,
) -> pd.DataFrame:
    """Generate synthetic pre-answer feature rows and simulated outcomes with zero target leakage."""
    rng = random.Random(seed)
    rows: list[dict] = []

    for u_idx in range(num_users):
        user_id = f"sim_user_{u_idx:03d}"
        # Each simulated user has latent ability per skill (not leaked to features)
        latent_ability = {
            q.skill: rng.uniform(-0.8, 1.4)
            for q in QUESTIONS
        }
        base_rt_ms = rng.uniform(4500.0, 12000.0)
        skill_states: dict[str, SkillState] = {}

        for step in range(interactions_per_user):
            q = rng.choice(QUESTIONS)
            st = skill_states.get(q.skill) or SkillState(profile_id=user_id, skill=q.skill)

            # Strictly pre-answer features
            alpha_ratio = st.success_probability
            rec_acc = weighted_recent_accuracy(st.recent_outcomes[-6:]) if st.recent_outcomes else 0.5
            attempts = st.attempts
            cur_diff = st.current_difficulty
            med_rt_ms, _ = response_time_summary_ms(st.recent_response_times_ms)
            med_rt_sec = (med_rt_ms / 1000.0) if med_rt_ms else 8.0

            # Simulated outcome probability from latent ability & question difficulty
            logit = latent_ability[q.skill] - 0.55 * (q.difficulty - 2.5) + 0.015 * min(attempts, 15)
            p_true = _sigmoid(logit)
            is_correct = 1 if rng.random() < p_true else 0
            rt_ms = int(max(1500, rng.gauss(base_rt_ms + q.difficulty * 900, 1800)))

            rows.append(
                {
                    "user_id": user_id,
                    "step": step,
                    "skill_alpha_ratio": round(alpha_ratio, 5),
                    "recent_accuracy": round(rec_acc, 5),
                    "user_attempts_in_skill": attempts,
                    "question_difficulty": q.difficulty,
                    "difficulty_gap": q.difficulty - cur_diff,
                    "median_rt_sec": round(med_rt_sec, 3),
                    "question_type": q.question_type,
                    "game": q.game,
                    "is_correct": is_correct,
                    "is_simulated": True,
                }
            )

            # Update state AFTER recording pre-answer features
            skill_states[q.skill] = update_skill_state(
                st,
                is_correct=bool(is_correct),
                response_time_ms=rt_ms,
                paused_or_unfocused=False,
                gentle_mode=False,
            )

    return pd.DataFrame(rows)


if __name__ == "__main__":
    out_dir = ROOT_DIR / "ml" / "data"
    out_dir.mkdir(parents=True, exist_ok=True)
    df = generate_synthetic_interactions()
    out_path = out_dir / "synthetic_interactions.csv"
    df.to_csv(out_path, index=False)
    print(f"Generated {len(df)} simulated interactions -> {out_path}")
