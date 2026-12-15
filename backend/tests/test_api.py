"""End-to-end FastAPI tests for auth, household isolation, sessions, multilingual Qs, and exports."""
from __future__ import annotations

import json
from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import Settings
from main import create_app


def _make_client(tmp_path: Path) -> TestClient:
    db_file = tmp_path / "test.db"
    settings = Settings(
        db_path=db_file,
        database_url=f"sqlite:///{db_file.as_posix()}",
        legacy_data_dir=tmp_path / "legacy_data",
        model_dir=tmp_path / "empty_models",
        jwt_secret="test-secret-key-for-pytest",
        random_seed=42,
    )
    app = create_app(settings)
    return TestClient(app)


def _register_and_headers(client: TestClient, email: str, hh_name: str) -> dict[str, str]:
    res = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "password123",
            "display_name": "Caregiver",
            "household_name": hh_name,
        },
    )
    assert res.status_code == 201
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_and_games(tmp_path: Path):
    with _make_client(tmp_path) as client:
        res = client.get("/api/health")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "ok"
        assert data["database_connected"] is True
        assert data["question_count"] >= 70

        games = client.get("/api/games").json()
        assert len(games) == 5

        cfg = client.get("/api/games/sequence-safari/configuration").json()
        assert "study_recall" in cfg["supported_modes"]
        assert cfg["supported_languages"] == ["English", "ಕನ್ನಡ", "हिन्दी"]


def test_household_isolation_and_profile_pin(tmp_path: Path):
    with _make_client(tmp_path) as client:
        # No-login installation ID isolation
        i1 = {"X-Installation-Id": "install-alpha"}
        i2 = {"X-Installation-Id": "install-beta"}

        p1 = client.post(
            "/api/profiles",
            headers=i1,
            json={"id": "prof_asha_1", "name": "Asha", "avatar": "👵"},
        ).json()
        assert p1["id"] == "prof_asha_1"

        # Idempotent retry with same ID returns existing profile
        p1_retry = client.post(
            "/api/profiles",
            headers=i1,
            json={"id": "prof_asha_1", "name": "Asha", "avatar": "👵"},
        )
        assert p1_retry.status_code == 201
        assert p1_retry.json()["id"] == "prof_asha_1"

        # Duplicate name with different ID is rejected
        dup = client.post("/api/profiles", headers=i1, json={"name": "asha", "avatar": "🙂"})
        assert dup.status_code == 409

        # Installation 2 cannot see Installation 1's profile
        assert client.get("/api/profiles", headers=i2).json() == []
        assert client.get(f"/api/profiles/{p1['id']}", headers=i2).status_code == 404
        assert client.get(f"/api/profiles/{p1['id']}/progress", headers=i2).status_code == 404

        # Caregiver auth isolation still works when used
        h1 = _register_and_headers(client, "hh1@example.com", "Household One")
        h2 = _register_and_headers(client, "hh2@example.com", "Household Two")
        p2 = client.post("/api/profiles", headers=h1, json={"name": "Ramesh", "avatar": "👴", "pin": "1234"}).json()
        assert client.get(f"/api/profiles/{p2['id']}", headers=h2).status_code == 404
        assert client.post(f"/api/profiles/{p2['id']}/unlock", headers=h1, json={"pin": "9999"}).status_code == 401
        assert client.post(f"/api/profiles/{p2['id']}/unlock", headers=h1, json={"pin": "1234"}).status_code == 200


def test_multilingual_session_pause_resume_and_exports(tmp_path: Path):
    with _make_client(tmp_path) as client:
        h1 = _register_and_headers(client, "care@example.com", "Care Home")
        p1 = client.post(
            "/api/profiles",
            headers=h1,
            json={"name": "Meera", "avatar": "🌸", "preferred_language": "हिन्दी"},
        ).json()

        sess = client.post(
            "/api/sessions",
            headers=h1,
            json={
                "profile_id": p1["id"],
                "game": "Number Navigator",
                "mode": "timed",
                "language": "हिन्दी",
                "difficulty": "Adaptive",
                "total_questions": 2,
                "timed_mode": True,
                "round_seconds": 120,
            },
        ).json()
        q1 = sess["current_question"]
        assert q1 is not None
        assert q1["language"] == "हिन्दी"
        assert "correct_index" not in q1

        # Pause & Resume
        paused = client.post(f"/api/sessions/{sess['id']}/pause", headers=h1).json()
        assert paused["status"] == "paused"
        resumed = client.post(f"/api/sessions/{sess['id']}/resume", headers=h1).json()
        assert resumed["status"] == "active"

        # Submit answer + idempotency check
        ans1 = client.post(
            f"/api/sessions/{sess['id']}/answers",
            headers=h1,
            json={"event_id": "evt-1", "question_id": q1["id"], "selected_index": 0, "response_time_ms": 4200},
        ).json()
        assert ans1["already_recorded"] is False

        ans1_dup = client.post(
            f"/api/sessions/{sess['id']}/answers",
            headers=h1,
            json={"event_id": "evt-1", "question_id": q1["id"], "selected_index": 0, "response_time_ms": 4200},
        ).json()
        assert ans1_dup["already_recorded"] is True

        # Switch language mid-session to Kannada
        sess_kn = client.post(f"/api/sessions/{sess['id']}/next-question?language=ಕನ್ನಡ", headers=h1).json()
        q2 = sess_kn["current_question"]
        assert q2["language"] == "ಕನ್ನಡ"

        ans2 = client.post(
            f"/api/sessions/{sess['id']}/answers",
            headers=h1,
            json={"event_id": "evt-2", "question_id": q2["id"], "selected_index": 1, "response_time_ms": 5100},
        ).json()
        assert ans2["session_completed"] is True

        # Exports
        csv_prof = client.get(f"/api/profiles/{p1['id']}/export", headers=h1)
        assert csv_prof.status_code == 200
        assert "Number Navigator" in csv_prof.text

        csv_cg = client.get("/api/household/caregiver-export", headers=h1)
        assert csv_cg.status_code == 200
        assert "Meera" in csv_cg.text


def test_idempotent_legacy_json_migration(tmp_path: Path):
    legacy_dir = tmp_path / "legacy_data"
    legacy_dir.mkdir(parents=True)
    with open(legacy_dir / "progress.json", "w", encoding="utf-8") as f:
        json.dump(
            [{"date": "2026-12-10 10:00", "game": "Sequence Safari", "score": 100, "correct": 3, "total": 3, "difficulty": "Easy", "duration": 45}],
            f,
        )
    with _make_client(tmp_path) as client:
        h1 = _register_and_headers(client, "mig@example.com", "Migrated")
        r1 = client.post("/api/household/import-legacy", headers=h1).json()
        assert r1["profiles_imported"] == 1
        assert r1["sessions_imported"] == 1

        # Running migration a second time skips duplicates
        r2 = client.post("/api/household/import-legacy", headers=h1).json()
        assert r2["profiles_imported"] == 0
        assert r2["profiles_skipped"] == 1
        assert r2["sessions_imported"] == 0
        assert r2["sessions_skipped"] == 1


def test_caregiver_linking_and_assignments(tmp_path: Path):
    with _make_client(tmp_path) as client:
        inst = {"X-Installation-Id": "inst-player-1"}
        p = client.post(
            "/api/profiles",
            headers=inst,
            json={"name": "Kiran", "avatar": "⭐", "pin": "4321"},
        ).json()

        cg_headers = _register_and_headers(client, "doc@example.com", "Care Team")

        # Wrong PIN rejected when linking
        bad = client.post(
            "/api/caregiver/link-player",
            headers=cg_headers,
            json={"profile_name": "Kiran", "pin": "0000"},
        )
        assert bad.status_code == 401

        # Correct PIN links player
        ok = client.post(
            "/api/caregiver/link-player",
            headers=cg_headers,
            json={"profile_name": "Kiran", "pin": "4321"},
        )
        assert ok.status_code == 200

        # Assign daily activity
        asgn = client.post(
            "/api/caregiver/assignments",
            headers=cg_headers,
            json={
                "profile_id": p["id"],
                "game": "Sequence Safari",
                "frequency": "daily",
                "target_count": 1,
                "note": "Try one memory round after breakfast",
            },
        )
        assert asgn.status_code == 201

        linked = client.get("/api/caregiver/linked-players", headers=cg_headers).json()
        assert len(linked) == 1
        assert len(linked[0]["assignments"]) == 1

        player_asgns = client.get(f"/api/profiles/{p['id']}/assignments", headers=inst).json()
        assert len(player_asgns) == 1
        assert player_asgns[0]["game"] == "Sequence Safari"


def test_player_role_pairing_code_and_per_question_timers(tmp_path: Path):
    with _make_client(tmp_path) as client:
        # Register a player account (auto-creates primary profile, no PIN)
        p_reg = client.post(
            "/api/auth/register",
            json={
                "email": "asha@example.com",
                "password": "password123",
                "display_name": "Asha",
                "role": "player",
            },
        )
        assert p_reg.status_code == 201
        p_data = p_reg.json()
        assert p_data["profile"] is not None
        assert p_data["profile"]["name"] == "Asha"
        p_headers = {"Authorization": f"Bearer {p_data['access_token']}"}
        pid = p_data["profile"]["id"]

        # Player cannot access caregiver routes
        assert client.get("/api/caregiver/linked-players", headers=p_headers).status_code == 403

        # Per-question timing by difficulty
        s_easy = client.post("/api/sessions", headers=p_headers, json={"profile_id": pid, "game": "Focus Finder", "mode": "timed", "difficulty": "Easy", "total_questions": 3}).json()
        s_med = client.post("/api/sessions", headers=p_headers, json={"profile_id": pid, "game": "Focus Finder", "mode": "timed", "difficulty": "Medium", "total_questions": 3}).json()
        s_hard = client.post("/api/sessions", headers=p_headers, json={"profile_id": pid, "game": "Focus Finder", "mode": "timed", "difficulty": "Hard", "total_questions": 3}).json()
        assert s_easy["question_time_sec"] == 15
        assert s_med["question_time_sec"] == 10
        assert s_hard["question_time_sec"] == 5

        # Timeout endpoint advances answered_count without marking incorrect
        t_res = client.post(f"/api/sessions/{s_easy['id']}/timeout", headers=p_headers, json={"question_id": s_easy["current_question"]["id"], "phase": "answer"}).json()
        assert t_res["answered_count"] == 1

        # Player generates 6-digit pairing code
        pair_code = client.post(f"/api/player/{pid}/pairing-code", headers=p_headers).json()["code"]
        assert len(pair_code) == 6

        # Caregiver pairs with code (single-use)
        cg_headers = _register_and_headers(client, "caregiver2@example.com", "Support")
        paired = client.post("/api/caregiver/pair", headers=cg_headers, json={"code": pair_code})
        assert paired.status_code == 200
        assert paired.json()["id"] == pid

        # Reusing the same code is rejected
        reuse = client.post("/api/caregiver/pair", headers=cg_headers, json={"code": pair_code})
        assert reuse.status_code == 409

        # Player can revoke caregiver access
        cgs = client.get(f"/api/player/{pid}/caregivers", headers=p_headers).json()
        assert len(cgs) == 1
        rev = client.delete(f"/api/player/{pid}/caregivers/{cgs[0]['id']}", headers=p_headers)
        assert rev.status_code == 204
        assert client.get("/api/caregiver/linked-players", headers=cg_headers).json() == []


def test_name_and_pin_auth_without_email(tmp_path: Path):
    with _make_client(tmp_path) as client:
        # Player registers with Name + 4-digit PIN only (no email)
        reg = client.post(
            "/api/auth/register",
            json={"display_name": "Ramesh", "pin": "2468", "role": "player"},
        )
        assert reg.status_code == 201
        data = reg.json()
        assert data["profile"]["name"] == "Ramesh"
        assert data["caregiver"]["role"] == "player"

        # Duplicate player name rejected
        dup = client.post(
            "/api/auth/register",
            json={"display_name": "Ramesh", "pin": "1111", "role": "player"},
        )
        assert dup.status_code == 409

        # Wrong PIN rejected
        bad = client.post(
            "/api/auth/login",
            json={"display_name": "Ramesh", "pin": "0000", "expected_role": "player"},
        )
        assert bad.status_code == 401

        # Correct Name + PIN signs in
        ok = client.post(
            "/api/auth/login",
            json={"display_name": "Ramesh", "pin": "2468", "expected_role": "player"},
        )
        assert ok.status_code == 200
        assert ok.json()["profile"]["name"] == "Ramesh"

        # Caregiver with same name can register separately without email
        cg = client.post(
            "/api/auth/register",
            json={"display_name": "Ramesh", "pin": "9876", "role": "caregiver"},
        )
        assert cg.status_code == 201
        assert cg.json()["caregiver"]["role"] == "caregiver"
