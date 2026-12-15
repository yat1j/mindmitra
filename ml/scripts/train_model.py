"""Train and evaluate the MindMitra statistical adaptive model.

Usage:
    python -m ml.scripts.train_model
"""
from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    balanced_accuracy_score,
    brier_score_loss,
    log_loss,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import GroupShuffleSplit
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR / "backend") not in sys.path:
    sys.path.insert(0, str(ROOT_DIR / "backend"))

from app.ml.predictor import EXPECTED_FEATURES
from ml.scripts.generate_synthetic_data import generate_synthetic_interactions

MIN_TRAINING_ROWS = 100
NUMERIC_FEATURES = [
    "skill_alpha_ratio",
    "recent_accuracy",
    "user_attempts_in_skill",
    "question_difficulty",
    "difficulty_gap",
    "median_rt_sec",
]
CATEGORICAL_FEATURES = ["question_type", "game"]


def train_and_evaluate(
    df: pd.DataFrame | None = None,
    model_dir: Path | None = None,
    seed: int = 42,
    data_source: str = "synthetic_simulated",
) -> dict:
    """Train LogisticRegression pipeline using user-grouped split and save versioned artifacts."""
    if df is None:
        df = generate_synthetic_interactions(num_users=50, interactions_per_user=35, seed=seed)
        data_source = "synthetic_simulated"

    if len(df) < MIN_TRAINING_ROWS:
        raise ValueError(f"Insufficient training data: {len(df)} rows (minimum {MIN_TRAINING_ROWS}).")

    target_dir = Path(model_dir) if model_dir else (ROOT_DIR / "ml" / "models")
    target_dir.mkdir(parents=True, exist_ok=True)

    # Sort chronologically within each user and split by user group to prevent leakage
    df = df.sort_values(["user_id", "step"]).reset_index(drop=True)
    splitter = GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=seed)
    train_idx, test_idx = next(splitter.split(df, df["is_correct"], groups=df["user_id"]))

    train_df = df.iloc[train_idx]
    test_df = df.iloc[test_idx]

    X_train = train_df[EXPECTED_FEATURES]
    y_train = train_df["is_correct"].astype(int)
    X_test = test_df[EXPECTED_FEATURES]
    y_test = test_df["is_correct"].astype(int)

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), NUMERIC_FEATURES),
            ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL_FEATURES),
        ]
    )
    pipeline = Pipeline(
        steps=[
            ("prep", preprocessor),
            ("clf", LogisticRegression(C=1.0, max_iter=500, random_state=seed)),
        ]
    )
    pipeline.fit(X_train, y_train)

    probs = pipeline.predict_proba(X_test)[:, 1]
    preds = (probs >= 0.5).astype(int)

    roc_auc: float | None = None
    roc_note = "ok"
    if len(set(y_test)) < 2:
        roc_note = "undefined_single_class_in_test_split"
    else:
        roc_auc = round(float(roc_auc_score(y_test, probs)), 4)

    evaluation = {
        "data_source": data_source,
        "is_simulated": data_source == "synthetic_simulated",
        "split_strategy": "user_grouped_holdout_25pct",
        "train_rows": int(len(train_df)),
        "test_rows": int(len(test_df)),
        "train_users": int(train_df["user_id"].nunique()),
        "test_users": int(test_df["user_id"].nunique()),
        "test_positive_rate": round(float(y_test.mean()), 4),
        "log_loss": round(float(log_loss(y_test, probs, labels=[0, 1])), 4),
        "brier_score": round(float(brier_score_loss(y_test, probs)), 4),
        "balanced_accuracy": round(float(balanced_accuracy_score(y_test, preds)), 4),
        "precision": round(float(precision_score(y_test, preds, zero_division=0)), 4),
        "recall": round(float(recall_score(y_test, preds, zero_division=0)), 4),
        "roc_auc": roc_auc,
        "roc_auc_note": roc_note,
    }

    model_version = "ml-logreg-v1"
    metadata = {
        "model_version": model_version,
        "algorithm": "LogisticRegression",
        "features": EXPECTED_FEATURES,
        "numeric_features": NUMERIC_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "seed": seed,
        "data_source": data_source,
        "evaluation": evaluation,
    }

    joblib.dump(pipeline, target_dir / "adaptive_model.joblib")
    with open(target_dir / "model_metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    with open(target_dir / "evaluation_report.json", "w", encoding="utf-8") as f:
        json.dump(evaluation, f, indent=2)

    return metadata


if __name__ == "__main__":
    meta = train_and_evaluate()
    print(json.dumps(meta, indent=2))
