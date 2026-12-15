"""SQLAlchemy 2.0 persistence repository supporting SQLite (dev) and PostgreSQL (production)."""
from __future__ import annotations

import json
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

from sqlalchemy import create_engine, event, select
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.models.domain import (
    AnswerEvent,
    CaregiverAccount,
    GameSession,
    Household,
    Profile,
    SkillState,
)
from app.models.orm import (
    AnswerEventORM,
    AssignedActivityORM,
    Base,
    CaregiverLinkORM,
    CaregiverORM,
    HouseholdORM,
    PairingCodeORM,
    ProfileORM,
    SessionORM,
    SkillStateORM,
)


class SQLAlchemyRepository:
    """Repository backed by SQLAlchemy (SQLite or PostgreSQL) with household isolation."""

    def __init__(self, database_url: str) -> None:
        self.database_url = database_url
        connect_args: dict = {}
        if database_url.startswith("sqlite:///"):
            db_file = Path(database_url.replace("sqlite:///", "", 1))
            db_file.parent.mkdir(parents=True, exist_ok=True)
            connect_args = {"check_same_thread": False, "timeout": 15.0}

        self.engine: Engine = create_engine(
            database_url,
            future=True,
            pool_pre_ping=True,
            connect_args=connect_args,
        )
        if database_url.startswith("sqlite:///"):
            @event.listens_for(self.engine, "connect")
            def _set_sqlite_pragmas(dbapi_conn, _conn_record):
                cursor = dbapi_conn.cursor()
                cursor.execute("PRAGMA foreign_keys=ON;")
                cursor.execute("PRAGMA journal_mode=WAL;")
                cursor.close()

        self.SessionLocal = sessionmaker(bind=self.engine, expire_on_commit=False, class_=Session)
        Base.metadata.create_all(self.engine)

    @contextmanager
    def _session(self) -> Iterator[Session]:
        db = self.SessionLocal()
        try:
            yield db
            db.commit()
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def check_connection(self) -> bool:
        try:
            with self._session() as db:
                db.execute(select(1))
            return True
        except Exception:
            return False

    # ---------- Households & Caregivers ----------
    def create_household_and_caregiver(
        self, household: Household, caregiver: CaregiverAccount
    ) -> tuple[Household, CaregiverAccount]:
        with self._session() as db:
            db.add(HouseholdORM(id=household.id, name=household.name, created_at=household.created_at))
            db.flush()
            db.add(
                CaregiverORM(
                    id=caregiver.id,
                    email=caregiver.email.lower(),
                    display_name=caregiver.display_name,
                    role=caregiver.role,
                    password_salt=caregiver.password_salt,
                    password_hash=caregiver.password_hash,
                    household_id=caregiver.household_id,
                    created_at=caregiver.created_at,
                )
            )
        return household, caregiver

    def get_caregiver_by_email(self, email: str) -> CaregiverAccount | None:
        with self._session() as db:
            row = db.scalar(select(CaregiverORM).where(CaregiverORM.email == email.lower()))
            return self._orm_to_caregiver(row) if row else None

    def get_caregiver(self, caregiver_id: str) -> CaregiverAccount | None:
        with self._session() as db:
            row = db.get(CaregiverORM, caregiver_id)
            return self._orm_to_caregiver(row) if row else None

    def get_household(self, household_id: str) -> Household | None:
        with self._session() as db:
            row = db.get(HouseholdORM, household_id)
            return Household(id=row.id, name=row.name, created_at=row.created_at) if row else None

    def ensure_household(self, household_id: str, name: str, created_at: str) -> Household:
        with self._session() as db:
            row = db.get(HouseholdORM, household_id)
            if row is None:
                row = HouseholdORM(id=household_id, name=name, created_at=created_at)
                db.add(row)
                db.flush()
            return Household(id=row.id, name=row.name, created_at=row.created_at)

    # ---------- Profiles (strictly scoped by household_id) ----------
    def list_profiles(self, household_id: str, query: str = "", limit: int = 100) -> list[Profile]:
        with self._session() as db:
            stmt = select(ProfileORM).where(ProfileORM.household_id == household_id)
            if query.strip():
                stmt = stmt.where(ProfileORM.name.ilike(f"%{query.strip()}%"))
            stmt = stmt.order_by(ProfileORM.created_at.asc(), ProfileORM.name.asc()).limit(limit)
            rows = db.scalars(stmt).all()
            return [self._orm_to_profile(r) for r in rows]

    def get_profile(self, household_id: str, profile_id: str) -> Profile | None:
        with self._session() as db:
            row = db.scalar(
                select(ProfileORM).where(
                    ProfileORM.id == profile_id, ProfileORM.household_id == household_id
                )
            )
            return self._orm_to_profile(row) if row else None

    def get_profile_by_name(self, household_id: str, name: str) -> Profile | None:
        with self._session() as db:
            rows = db.scalars(
                select(ProfileORM).where(ProfileORM.household_id == household_id)
            ).all()
            target = name.casefold()
            for r in rows:
                if r.name.casefold() == target:
                    return self._orm_to_profile(r)
            return None

    def create_profile(self, profile: Profile) -> Profile:
        with self._session() as db:
            db.add(
                ProfileORM(
                    id=profile.id,
                    household_id=profile.household_id,
                    name=profile.name,
                    avatar=profile.avatar,
                    salt=profile.salt,
                    pin_hash=profile.pin_hash,
                    gentle_mode=profile.gentle_mode,
                    preferred_language=profile.preferred_language,
                    created_at=profile.created_at,
                )
            )
        return profile

    def update_profile_preferences(
        self,
        household_id: str,
        profile_id: str,
        gentle_mode: bool | None = None,
        preferred_language: str | None = None,
        salt: str | None = None,
        pin_hash: str | None = None,
    ) -> Profile | None:
        with self._session() as db:
            row = db.scalar(
                select(ProfileORM).where(
                    ProfileORM.id == profile_id, ProfileORM.household_id == household_id
                )
            )
            if not row:
                return None
            if gentle_mode is not None:
                row.gentle_mode = gentle_mode
            if preferred_language is not None:
                row.preferred_language = preferred_language
            if salt is not None and pin_hash is not None:
                row.salt = salt
                row.pin_hash = pin_hash
            db.flush()
            return self._orm_to_profile(row)

    def delete_profile(self, household_id: str, profile_id: str) -> bool:
        with self._session() as db:
            row = db.scalar(
                select(ProfileORM).where(
                    ProfileORM.id == profile_id, ProfileORM.household_id == household_id
                )
            )
            if not row:
                return False
            db.delete(row)
            return True

    # ---------- Skill States ----------
    def get_skill_states(self, profile_id: str) -> dict[str, SkillState]:
        with self._session() as db:
            rows = db.scalars(
                select(SkillStateORM).where(SkillStateORM.profile_id == profile_id)
            ).all()
            return {r.skill: self._orm_to_skill_state(r) for r in rows}

    def upsert_skill_state(self, state: SkillState) -> None:
        with self._session() as db:
            row = db.get(SkillStateORM, (state.profile_id, state.skill))
            if row is None:
                row = SkillStateORM(profile_id=state.profile_id, skill=state.skill)
                db.add(row)
            row.alpha = state.alpha
            row.beta = state.beta
            row.current_difficulty = state.current_difficulty
            row.consecutive_correct = state.consecutive_correct
            row.consecutive_incorrect = state.consecutive_incorrect
            row.recent_outcomes_json = json.dumps(state.recent_outcomes[-20:])
            row.recent_response_times_json = json.dumps(state.recent_response_times_ms[-30:])
            row.attempts = state.attempts
            row.last_practiced_at = state.last_practiced_at

    # ---------- Sessions ----------
    def create_session(self, session: GameSession) -> GameSession:
        with self._session() as db:
            db.add(
                SessionORM(
                    id=session.id,
                    household_id=session.household_id,
                    profile_id=session.profile_id,
                    game=session.game,
                    mode=session.mode,
                    language=session.language,
                    requested_difficulty=session.requested_difficulty,
                    manual_difficulty_level=session.manual_difficulty_level,
                    gentle_mode=session.gentle_mode,
                    total_questions=session.total_questions,
                    timed_mode=session.timed_mode,
                    round_seconds=session.round_seconds,
                    question_time_sec=session.question_time_sec,
                    study_time_sec=session.study_time_sec,
                    status=session.status,
                    started_at=session.started_at,
                    started_epoch=session.started_epoch,
                    paused_at_epoch=session.paused_at_epoch,
                    accumulated_pause_seconds=session.accumulated_pause_seconds,
                    completed_at=session.completed_at,
                    duration_seconds=session.duration_seconds,
                    correct_count=session.correct_count,
                    answered_count=session.answered_count,
                    score_percent=session.score_percent,
                    question_ids_served_json=json.dumps(session.question_ids_served),
                    current_question_id=session.current_question_id,
                    current_option_order_json=json.dumps(session.current_option_order),
                    current_selection_reason=session.current_selection_reason,
                    current_model_version=session.current_model_version,
                )
            )
        return session

    def get_session(self, household_id: str, session_id: str) -> GameSession | None:
        with self._session() as db:
            row = db.scalar(
                select(SessionORM).where(
                    SessionORM.id == session_id, SessionORM.household_id == household_id
                )
            )
            return self._orm_to_session(row) if row else None

    def update_session(self, session: GameSession) -> None:
        with self._session() as db:
            row = db.get(SessionORM, session.id)
            if not row:
                return
            row.status = session.status
            row.paused_at_epoch = session.paused_at_epoch
            row.accumulated_pause_seconds = session.accumulated_pause_seconds
            row.completed_at = session.completed_at
            row.duration_seconds = session.duration_seconds
            row.correct_count = session.correct_count
            row.answered_count = session.answered_count
            row.score_percent = session.score_percent
            row.question_ids_served_json = json.dumps(session.question_ids_served)
            row.current_question_id = session.current_question_id
            row.current_option_order_json = json.dumps(session.current_option_order)
            row.current_selection_reason = session.current_selection_reason
            row.current_model_version = session.current_model_version

    def list_completed_sessions(
        self, household_id: str, profile_id: str | None = None
    ) -> list[GameSession]:
        with self._session() as db:
            stmt = select(SessionORM).where(
                SessionORM.household_id == household_id,
                SessionORM.status == "completed",
            )
            if profile_id:
                stmt = stmt.where(SessionORM.profile_id == profile_id)
            stmt = stmt.order_by(SessionORM.started_at.asc())
            rows = db.scalars(stmt).all()
            return [self._orm_to_session(r) for r in rows]

    # ---------- Answer Events ----------
    def get_answer_event(self, event_id: str) -> AnswerEvent | None:
        with self._session() as db:
            row = db.get(AnswerEventORM, event_id)
            return self._orm_to_answer_event(row) if row else None

    def record_answer_event(self, event_obj: AnswerEvent) -> bool:
        """Insert an answer event idempotently. Returns True if newly inserted."""
        with self._session() as db:
            existing = db.get(AnswerEventORM, event_obj.event_id)
            if existing is not None:
                return False
            db.add(
                AnswerEventORM(
                    event_id=event_obj.event_id,
                    household_id=event_obj.household_id,
                    profile_id=event_obj.profile_id,
                    session_id=event_obj.session_id,
                    question_id=event_obj.question_id,
                    game=event_obj.game,
                    question_type=event_obj.question_type,
                    category=event_obj.category,
                    skill=event_obj.skill,
                    language=event_obj.language,
                    mode=event_obj.mode,
                    difficulty=event_obj.difficulty,
                    selected_index=event_obj.selected_index,
                    is_correct=event_obj.is_correct,
                    response_time_ms=event_obj.response_time_ms,
                    hints_used=event_obj.hints_used,
                    attempt_count=event_obj.attempt_count,
                    selection_reason=event_obj.selection_reason,
                    model_version=event_obj.model_version,
                    answered_at=event_obj.answered_at,
                )
            )
            return True

    def list_answer_events(
        self, household_id: str, profile_id: str, limit: int = 500
    ) -> list[AnswerEvent]:
        with self._session() as db:
            rows = db.scalars(
                select(AnswerEventORM)
                .where(
                    AnswerEventORM.household_id == household_id,
                    AnswerEventORM.profile_id == profile_id,
                )
                .order_by(AnswerEventORM.answered_at.desc())
                .limit(limit)
            ).all()
            return [self._orm_to_answer_event(r) for r in rows]

    # ---------- Caregiver Links & Assignments ----------
    def link_caregiver_to_profile(self, caregiver_id: str, profile_id: str, created_at: str) -> None:
        with self._session() as db:
            existing = db.get(CaregiverLinkORM, (caregiver_id, profile_id))
            if existing is None:
                db.add(CaregiverLinkORM(caregiver_id=caregiver_id, profile_id=profile_id, created_at=created_at))

    def unlink_caregiver_from_profile(self, caregiver_id: str, profile_id: str) -> bool:
        with self._session() as db:
            row = db.get(CaregiverLinkORM, (caregiver_id, profile_id))
            if not row:
                return False
            db.delete(row)
            return True

    def list_linked_caregivers_for_profile(self, profile_id: str) -> list[CaregiverAccount]:
        with self._session() as db:
            cids = db.scalars(
                select(CaregiverLinkORM.caregiver_id).where(CaregiverLinkORM.profile_id == profile_id)
            ).all()
            out: list[CaregiverAccount] = []
            for cid in cids:
                cg = db.get(CaregiverORM, cid)
                if cg:
                    out.append(self._orm_to_caregiver(cg))
            return out

    def create_pairing_code(
        self, code_id: str, profile_id: str, code_hash: str, expires_at: str, created_at: str
    ) -> None:
        with self._session() as db:
            db.add(
                PairingCodeORM(
                    id=code_id,
                    profile_id=profile_id,
                    code_hash=code_hash,
                    expires_at=expires_at,
                    used_at=None,
                    attempts=0,
                    created_at=created_at,
                )
            )

    def get_pairing_code_by_hash(self, code_hash: str) -> PairingCodeORM | None:
        with self._session() as db:
            return db.scalar(select(PairingCodeORM).where(PairingCodeORM.code_hash == code_hash))

    def mark_pairing_code_used(self, code_id: str, used_at: str) -> None:
        with self._session() as db:
            row = db.get(PairingCodeORM, code_id)
            if row:
                row.used_at = used_at

    def list_linked_profile_ids(self, caregiver_id: str) -> list[str]:
        with self._session() as db:
            rows = db.scalars(
                select(CaregiverLinkORM.profile_id).where(CaregiverLinkORM.caregiver_id == caregiver_id)
            ).all()
            return list(rows)

    def get_profile_by_id_any(self, profile_id: str) -> Profile | None:
        with self._session() as db:
            row = db.get(ProfileORM, profile_id)
            return self._orm_to_profile(row) if row else None

    def find_profile_by_name_any(self, name: str) -> Profile | None:
        with self._session() as db:
            target = name.strip().casefold()
            rows = db.scalars(select(ProfileORM)).all()
            for r in rows:
                if r.name.casefold() == target:
                    return self._orm_to_profile(r)
            return None

    def create_assignment(
        self,
        assignment_id: str,
        caregiver_id: str,
        profile_id: str,
        game: str,
        frequency: str,
        target_count: int,
        note: str,
        created_at: str,
    ) -> dict:
        with self._session() as db:
            row = AssignedActivityORM(
                id=assignment_id,
                caregiver_id=caregiver_id,
                profile_id=profile_id,
                game=game,
                frequency=frequency,
                target_count=target_count,
                note=note,
                active=True,
                created_at=created_at,
            )
            db.add(row)
        return {
            "id": assignment_id,
            "caregiver_id": caregiver_id,
            "profile_id": profile_id,
            "game": game,
            "frequency": frequency,
            "target_count": target_count,
            "note": note,
            "active": True,
            "created_at": created_at,
        }

    def list_assignments_for_profile(self, profile_id: str) -> list[dict]:
        with self._session() as db:
            rows = db.scalars(
                select(AssignedActivityORM)
                .where(AssignedActivityORM.profile_id == profile_id, AssignedActivityORM.active.is_(True))
                .order_by(AssignedActivityORM.created_at.desc())
            ).all()
            return [
                {
                    "id": r.id,
                    "caregiver_id": r.caregiver_id,
                    "profile_id": r.profile_id,
                    "game": r.game,
                    "frequency": r.frequency,
                    "target_count": r.target_count,
                    "note": r.note,
                    "active": bool(r.active),
                    "created_at": r.created_at,
                }
                for r in rows
            ]

    def delete_assignment(self, assignment_id: str, caregiver_id: str) -> bool:
        with self._session() as db:
            row = db.scalar(
                select(AssignedActivityORM).where(
                    AssignedActivityORM.id == assignment_id,
                    AssignedActivityORM.caregiver_id == caregiver_id,
                )
            )
            if not row:
                return False
            db.delete(row)
            return True

    # ---------- ORM Mappers ----------
    @staticmethod
    def _orm_to_caregiver(r: CaregiverORM) -> CaregiverAccount:
        return CaregiverAccount(
            id=r.id,
            email=r.email,
            display_name=r.display_name,
            role=getattr(r, "role", "caregiver"),
            password_salt=r.password_salt,
            password_hash=r.password_hash,
            household_id=r.household_id,
            created_at=r.created_at,
        )

    @staticmethod
    def _orm_to_profile(r: ProfileORM) -> Profile:
        return Profile(
            id=r.id,
            household_id=r.household_id,
            name=r.name,
            avatar=r.avatar,
            salt=r.salt,
            pin_hash=r.pin_hash,
            gentle_mode=bool(r.gentle_mode),
            preferred_language=r.preferred_language,
            created_at=r.created_at,
        )

    @staticmethod
    def _orm_to_skill_state(r: SkillStateORM) -> SkillState:
        return SkillState(
            profile_id=r.profile_id,
            skill=r.skill,
            alpha=float(r.alpha),
            beta=float(r.beta),
            current_difficulty=int(r.current_difficulty),
            consecutive_correct=int(r.consecutive_correct),
            consecutive_incorrect=int(r.consecutive_incorrect),
            recent_outcomes=json.loads(r.recent_outcomes_json or "[]"),
            recent_response_times_ms=json.loads(r.recent_response_times_json or "[]"),
            attempts=int(r.attempts),
            last_practiced_at=r.last_practiced_at,
        )

    @staticmethod
    def _orm_to_session(r: SessionORM) -> GameSession:
        return GameSession(
            id=r.id,
            household_id=r.household_id,
            profile_id=r.profile_id,
            game=r.game,
            mode=r.mode,
            language=r.language,
            requested_difficulty=r.requested_difficulty,
            manual_difficulty_level=r.manual_difficulty_level,
            gentle_mode=bool(r.gentle_mode),
            total_questions=int(r.total_questions),
            timed_mode=bool(r.timed_mode),
            round_seconds=int(r.round_seconds),
            question_time_sec=int(getattr(r, "question_time_sec", 15)),
            study_time_sec=int(getattr(r, "study_time_sec", 15)),
            status=r.status,
            started_at=r.started_at,
            started_epoch=float(r.started_epoch),
            paused_at_epoch=float(r.paused_at_epoch) if r.paused_at_epoch is not None else None,
            accumulated_pause_seconds=float(r.accumulated_pause_seconds),
            completed_at=r.completed_at,
            duration_seconds=int(r.duration_seconds),
            correct_count=int(r.correct_count),
            answered_count=int(r.answered_count),
            score_percent=int(r.score_percent),
            question_ids_served=json.loads(r.question_ids_served_json or "[]"),
            current_question_id=r.current_question_id,
            current_option_order=json.loads(r.current_option_order_json or "[]"),
            current_selection_reason=r.current_selection_reason,
            current_model_version=r.current_model_version,
        )

    @staticmethod
    def _orm_to_answer_event(r: AnswerEventORM) -> AnswerEvent:
        return AnswerEvent(
            event_id=r.event_id,
            household_id=r.household_id,
            profile_id=r.profile_id,
            session_id=r.session_id,
            question_id=r.question_id,
            game=r.game,
            question_type=r.question_type,
            category=r.category,
            skill=r.skill,
            language=r.language,
            mode=r.mode,
            difficulty=int(r.difficulty),
            selected_index=int(r.selected_index),
            is_correct=bool(r.is_correct),
            response_time_ms=int(r.response_time_ms),
            hints_used=int(r.hints_used),
            attempt_count=int(r.attempt_count),
            selection_reason=r.selection_reason,
            model_version=r.model_version,
            answered_at=r.answered_at,
        )
