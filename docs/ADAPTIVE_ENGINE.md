# MindMitra Adaptive Cognitive Engine

## 1. Design Philosophy
MindMitra's adaptive engine adjusts activity difficulty, topic variety, and spaced revisits to each individual player's own response history. It is an educational engagement system — **not** a clinical diagnostic tool.

## 2. Two-Layer Architecture

### Layer 1: Explainable Rule-Based Baseline (`backend/app/ml/baseline.py`)
Works safely from the very first question without requiring any trained ML artifact:
- **Beta-Binomial Skill Estimate**: Each `(profile_id, skill)` pair starts with $\alpha_0 = 2.0, \beta_0 = 2.0$ (initial success probability $0.50$). Each correct answer increments $\alpha$; each incorrect answer increments $\beta$.
- **Weighted Recent Performance**: Exponentially weighted accuracy ($\text{decay} = 0.82$) over the last 6–12 answers detects recent shifts without letting a single outlier cause a sudden jump.
- **Contextual Response Time**: Tracks median and interquartile range (IQR) of prior response times per skill. Slow answers are **never** marked incorrect. If a user pauses or switches tabs (`paused_or_unfocused = true`), that response time is excluded from timing statistics.
- **Controlled Difficulty (1–5) with Hysteresis**:
  - Difficulty increases by at most 1 level after 2 consecutive fast/normal correct answers with recent weighted accuracy $\ge 0.78$ (0.80 for memory/language/planning).
  - Difficulty decreases by at most 1 level after 2 consecutive incorrect answers with recent weighted accuracy $\le 0.45$.
  - **Gentle Mode** caps difficulty at level 3 (Balanced).
  - Manual difficulty overrides (`Easy`, `Medium`, `Hard`) are always respected.

### Layer 2: Statistical ML Predictor (`backend/app/ml/predictor.py` + `ml/scripts/train_model.py`)
When a compatible trained model artifact exists (`ml/models/adaptive_model.joblib` + `model_metadata.json`), a scikit-learn `LogisticRegression` pipeline predicts $P(\text{correct})$ for each candidate question using strictly pre-answer features:
- `skill_alpha_ratio`
- `recent_accuracy`
- `user_attempts_in_skill`
- `question_difficulty`
- `difficulty_gap`
- `median_rt_sec`
- `question_type` (one-hot encoded)
- `game` (one-hot encoded)

**Fallback Behaviour**: If the model artifact is missing, corrupted, or has an incompatible feature schema, the engine automatically operates in `baseline_fallback` mode (`baseline-v1`).

## 3. Question Selection & Reason Codes (`backend/app/ml/selector.py`)
1. Filters active questions for the requested game (or all games in `Adaptive Mix`).
2. Excludes questions already served in the current session and penalises recently seen questions.
3. Boosts previously missed questions after at least 3 intervening answers (`SPACED_REVISIT`).
4. Scores candidates by difficulty match, category variety, and (when available) proximity to `target_success_prob` (default `0.75`).
5. Samples using controlled weighted randomness (with optional `seed` for reproducible tests).

Reason codes returned to the UI:
- `RECENT_ERRORS`: Gentler practice after recent mistakes.
- `SUSTAINED_SUCCESS`: Gradual step up after steady confidence.
- `NEEDS_VARIETY`: Fresh topic rotation.
- `SPACED_REVISIT`: Revisiting a previously missed question.
- `UNDERPRACTICED_SKILL`: Encouraging an under-practised skill area.
- `USER_SELECTED_DIFFICULTY`: Honouring the player's explicit difficulty choice.

## 4. Synthetic Data & Evaluation
Because no real longitudinal dataset was present in the original repository, `ml/scripts/generate_synthetic_data.py` generates deterministic simulated histories (`is_simulated = true`) strictly for offline testing and demonstration. Training uses a **user-grouped 25% holdout split** (`GroupShuffleSplit`) with chronological ordering per user to prevent target leakage.
