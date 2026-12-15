"""Statistical ML predictor with automatic fallback to baseline-only mode."""
from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import pandas as pd


EXPECTED_FEATURES = [
    "skill_alpha_ratio",
    "recent_accuracy",
    "user_attempts_in_skill",
    "question_difficulty",
    "difficulty_gap",
    "median_rt_sec",
    "question_type",
    "game",
]


@dataclass
class ModelStatus:
    ml_mode: str  # "statistical_ml" or "baseline_fallback"
    model_version: str
    artifact_loaded: bool
    evaluation: dict[str, Any]


class AdaptivePredictor:
    """Loads a trained scikit-learn pipeline when available and compatible."""

    def __init__(self, model_dir: Path) -> None:
        self.model_dir = Path(model_dir)
        self.pipeline: Any = None
        self.metadata: dict[str, Any] = {}
        self.status = ModelStatus(
            ml_mode="baseline_fallback",
            model_version="baseline-v1",
            artifact_loaded=False,
            evaluation={},
        )
        self._load()

    def _load(self) -> None:
        model_path = self.model_dir / "adaptive_model.joblib"
        meta_path = self.model_dir / "model_metadata.json"
        if not model_path.exists() or not meta_path.exists():
            return
        try:
            with open(meta_path, encoding="utf-8") as f:
                meta = json.load(f)
            if meta.get("features") != EXPECTED_FEATURES:
                return
            pipeline = joblib.load(model_path)
            self.pipeline = pipeline
            self.metadata = meta
            self.status = ModelStatus(
                ml_mode="statistical_ml",
                model_version=str(meta.get("model_version", "ml-logreg-v1")),
                artifact_loaded=True,
                evaluation=meta.get("evaluation", {}),
            )
        except Exception:
            self.pipeline = None
            self.metadata = {}
            self.status = ModelStatus(
                ml_mode="baseline_fallback",
                model_version="baseline-v1",
                artifact_loaded=False,
                evaluation={},
            )

    def predict_success_probabilities(self, rows: list[dict[str, Any]]) -> list[float] | None:
        """Return P(correct) for each candidate feature dict, or None if in fallback mode."""
        if self.pipeline is None or not rows:
            return None
        try:
            df = pd.DataFrame(rows, columns=EXPECTED_FEATURES)
            probs = self.pipeline.predict_proba(df)[:, 1]
            return [float(max(0.01, min(0.99, p))) for p in probs]
        except Exception:
            return None
