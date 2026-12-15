"""Idempotent migration of legacy Streamlit JSON files into a target household."""
from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path

from app.models.domain import GameSession, Profile
from app.repositories.sqlalchemy_repo import SQLAlchemyRepository


def _read_json(path: Path, default: object) -> object:
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def migrate_legacy_json_to_household(
    repo: SQLAlchemyRepository,
    legacy_data_dir: Path,
    household_id: str,
) -> dict[str, int]:
    """Safely import legacy users.json / progress_*.json into a household.

    Idempotent: skips any profile or session ID that already exists, never overwriting records.
    """
    summary = {"profiles_imported": 0, "profiles_skipped": 0, "sessions_imported": 0, "sessions_skipped": 0}
    if not legacy_data_dir.exists():
        return summary

    users_file = legacy_data_dir / "users.json"
    legacy_single = legacy_data_dir / "progress.json"
    users_data: list[dict] = []

    if users_file.exists():
        raw = _read_json(users_file, [])
        if isinstance(raw, list):
            users_data = [u for u in raw if isinstance(u, dict) and u.get("id") and u.get("name")]
    elif legacy_single.exists():
        users_data = [{"id": "main", "name": "Player 1", "avatar": "🙂", "salt": "", "pin_hash": ""}]

    for u in users_data:
        uid = f"leg_{household_id[:6]}_{re.sub(r'[^A-Za-z0-9_-]', '', str(u['id']))}"
        name = str(u["name"])[:20]
        if repo.get_profile(household_id, uid) or repo.get_profile_by_name(household_id, name):
            summary["profiles_skipped"] += 1
        else:
            profile = Profile(
                id=uid,
                household_id=household_id,
                name=name,
                avatar=str(u.get("avatar", "🙂")),
                salt=str(u.get("salt", "")),
                pin_hash=str(u.get("pin_hash", "")),
                gentle_mode=False,
                preferred_language="English",
                created_at=datetime.now(timezone.utc).isoformat(),
            )
            repo.create_profile(profile)
            summary["profiles_imported"] += 1

        raw_uid = re.sub(r"[^A-Za-z0-9_-]", "", str(u["id"]))
        progress_path = legacy_data_dir / f"progress_{raw_uid}.json"
        if not progress_path.exists() and str(u["id"]) == "main" and legacy_single.exists():
            progress_path = legacy_single

        records = _read_json(progress_path, [])
        if isinstance(records, list):
            for idx, rec in enumerate(records):
                if not isinstance(rec, dict):
                    continue
                fingerprint = hashlib.sha1(
                    f"{uid}:{idx}:{rec.get('date','')}:{rec.get('game','')}:{rec.get('score','')}".encode()
                ).hexdigest()[:12]
                sess_id = f"legsess_{fingerprint}"
                if repo.get_session(household_id, sess_id):
                    summary["sessions_skipped"] += 1
                    continue
                total = max(int(rec.get("total", 0) or 0), 1)
                correct = int(rec.get("correct", 0) or 0)
                score = int(rec.get("score", round(correct / total * 100)))
                date_str = str(rec.get("date", datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M")))
                session = GameSession(
                    id=sess_id,
                    household_id=household_id,
                    profile_id=uid,
                    game=str(rec.get("game", "Sequence Safari")),
                    mode="timed",
                    language="English",
                    requested_difficulty=str(rec.get("difficulty", "Medium")),
                    manual_difficulty_level=None,
                    gentle_mode=False,
                    total_questions=total,
                    timed_mode=True,
                    round_seconds=120,
                    status="completed",
                    started_at=date_str,
                    started_epoch=0.0,
                    completed_at=date_str,
                    duration_seconds=int(rec.get("duration", 0) or 0),
                    correct_count=correct,
                    answered_count=total,
                    score_percent=score,
                )
                repo.create_session(session)
                summary["sessions_imported"] += 1

    return summary
