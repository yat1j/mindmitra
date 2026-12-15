"""Tests for the MindMitra multilingual question bank integrity."""
from __future__ import annotations

from app.repositories.question_bank import GAME_METADATA, QUESTIONS, validate_question_bank


def test_question_bank_is_valid_across_all_languages():
    errors = validate_question_bank()
    assert errors == []


def test_all_five_games_and_difficulties_present():
    games_in_bank = {q.game for q in QUESTIONS}
    assert games_in_bank == set(GAME_METADATA.keys())
    for game in GAME_METADATA:
        diffs = {q.difficulty for q in QUESTIONS if q.game == game}
        assert diffs == {1, 2, 3, 4, 5}, f"{game} missing difficulty levels: {diffs}"
        for q in QUESTIONS:
            if q.game == game:
                for lang in ("English", "हिन्दी", "ಕನ್ನಡ"):
                    loc = q.for_language(lang)
                    assert loc.prompt
                    assert len(loc.options) == 4
                    assert loc.explanation
