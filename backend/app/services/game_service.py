"""Domain service orchestrating auth, households, profiles, sessions, scoring, and exports."""
from __future__ import annotations

import csv
import io
import random
import re
import time
import uuid
from datetime import date, datetime, timedelta, timezone

from fastapi import HTTPException, status

from app.core.config import Settings
from app.core.security import (
    create_access_token,
    generate_pairing_code,
    hash_pairing_code,
    hash_password,
    hash_pin,
    verify_password,
    verify_pin,
)
from app.ml.baseline import response_time_summary_ms, update_skill_state
from app.ml.predictor import AdaptivePredictor
from app.ml.selector import recommend_next_activity, select_next_question
from app.models.domain import (
    AnswerEvent,
    CaregiverAccount,
    GameSession,
    Household,
    Profile,
    Question,
    SkillState,
)
from app.repositories.json_migration import migrate_legacy_json_to_household
from app.repositories.question_bank import DIFFICULTY_LABELS, GAME_METADATA, QUESTION_BY_ID, QUESTIONS
from app.repositories.sqlalchemy_repo import SQLAlchemyRepository
from app.schemas.api import (
    AdaptiveRecommendationOut,
    AnswerSubmitRequest,
    AnswerSubmitResponse,
    AssignedActivityCreate,
    AssignedActivityOut,
    AuthResponse,
    CaregiverOut,
    CaregiverOverviewOut,
    GameConfigOut,
    GameInfoOut,
    HouseholdOut,
    LinkedCaregiverOut,
    LinkedPlayerOut,
    LinkPlayerRequest,
    LoginRequest,
    PairingCodeOut,
    ProfileCreate,
    ProfileOut,
    ProfileUpdateRequest,
    ProgressOut,
    QuestionClientOut,
    RegisterRequest,
    SessionCreateRequest,
    SessionFinishRequest,
    SessionOut,
    SessionSummaryOut,
    SkillProgressOut,
)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _derive_account_identifier(display_name: str, role: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", ".", display_name.strip().lower()).strip(".") or "user"
    return f"{role}:{slug}@mindmitra.local"


def _profile_to_out(p: Profile) -> ProfileOut:
    return ProfileOut(
        id=p.id,
        household_id=p.household_id,
        name=p.name,
        avatar=p.avatar,
        has_pin=p.has_pin,
        gentle_mode=p.gentle_mode,
        preferred_language=p.preferred_language,
        created_at=p.created_at,
    )


class GameService:
    def __init__(
        self, repo: SQLAlchemyRepository, predictor: AdaptivePredictor, settings: Settings
    ) -> None:
        self.repo = repo
        self.predictor = predictor
        self.settings = settings

    # ---------- Auth & Households ----------
    def register_caregiver(self, payload: RegisterRequest) -> AuthResponse:
        secret = (payload.pin or payload.password or "").strip()
        if len(secret) < 4:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Please enter a 4-digit PIN.",
            )
        identifier = (
            payload.email.strip().lower()
            if payload.email
            else _derive_account_identifier(payload.display_name, payload.role)
        )
        if self.repo.get_caregiver_by_email(identifier):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    "An account with this email already exists."
                    if payload.email
                    else f"A {payload.role} account with this name already exists. Please sign in or add an initial."
                ),
            )
        salt, pw_hash = hash_password(secret)
        now = _now_iso()
        household = Household(
            id=f"hh_{uuid.uuid4().hex[:10]}",
            name=(
                f"{payload.display_name.strip()}'s Space"
                if payload.role == "player"
                else payload.household_name.strip()
            ),
            created_at=now,
        )
        account = CaregiverAccount(
            id=f"usr_{uuid.uuid4().hex[:10]}",
            email=identifier,
            display_name=payload.display_name.strip(),
            role=payload.role,
            password_salt=salt,
            password_hash=pw_hash,
            household_id=household.id,
            created_at=now,
        )
        self.repo.create_household_and_caregiver(household, account)

        profile_out: ProfileOut | None = None
        if payload.role == "player":
            profile = Profile(
                id=f"prof_{uuid.uuid4().hex[:10]}",
                household_id=household.id,
                name=payload.display_name.strip()[:20],
                avatar=payload.avatar or "avatar_1",
                salt="",
                pin_hash="",
                gentle_mode=False,
                preferred_language="English",
                created_at=now,
            )
            self.repo.create_profile(profile)
            profile_out = _profile_to_out(profile)

        expire_hours = self.settings.jwt_expire_hours * (7 if payload.stay_signed_in else 1)
        token = create_access_token(
            account.id,
            household.id,
            self.settings.jwt_secret,
            expire_hours,
            role=account.role,
        )
        return AuthResponse(
            access_token=token,
            caregiver=CaregiverOut(
                id=account.id,
                email=account.email,
                display_name=account.display_name,
                role=account.role,  # type: ignore[arg-type]
                household_id=account.household_id,
            ),
            household=HouseholdOut(id=household.id, name=household.name, created_at=household.created_at),
            profile=profile_out,
        )

    def login_caregiver(self, payload: LoginRequest) -> AuthResponse:
        secret = (payload.pin or payload.password or "").strip()
        account = None
        if payload.email and payload.email.strip():
            account = self.repo.get_caregiver_by_email(payload.email.strip().lower())
        elif payload.display_name and payload.display_name.strip():
            preferred_role = payload.expected_role or "player"
            other_role = "caregiver" if preferred_role == "player" else "player"
            account = self.repo.get_caregiver_by_email(
                _derive_account_identifier(payload.display_name, preferred_role)
            )
            if not account:
                account = self.repo.get_caregiver_by_email(
                    _derive_account_identifier(payload.display_name, other_role)
                )
        if not account or not secret or not verify_password(
            secret, account.password_salt, account.password_hash
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid name or PIN.",
            )
        if payload.expected_role and account.role != payload.expected_role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"This account is registered as a {account.role}. Please sign in under the {account.role} option.",
            )
        household = self.repo.get_household(account.household_id)
        if not household:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Household not found.")

        profile_out: ProfileOut | None = None
        if account.role == "player":
            profs = self.repo.list_profiles(household.id, limit=1)
            if profs:
                profile_out = _profile_to_out(profs[0])

        expire_hours = self.settings.jwt_expire_hours * (7 if payload.stay_signed_in else 1)
        token = create_access_token(
            account.id,
            household.id,
            self.settings.jwt_secret,
            expire_hours,
            role=account.role,
        )
        return AuthResponse(
            access_token=token,
            caregiver=CaregiverOut(
                id=account.id,
                email=account.email,
                display_name=account.display_name,
                role=account.role,  # type: ignore[arg-type]
                household_id=account.household_id,
            ),
            household=HouseholdOut(id=household.id, name=household.name, created_at=household.created_at),
            profile=profile_out,
        )

    def get_current_account(self, user_id: str) -> AuthResponse:
        account = self.repo.get_caregiver(user_id)
        if not account:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found.")
        household = self.repo.get_household(account.household_id)
        if not household:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Household not found.")
        profile_out: ProfileOut | None = None
        if account.role == "player":
            profs = self.repo.list_profiles(household.id, limit=1)
            if profs:
                profile_out = _profile_to_out(profs[0])
        return AuthResponse(
            access_token="",
            caregiver=CaregiverOut(
                id=account.id,
                email=account.email,
                display_name=account.display_name,
                role=account.role,  # type: ignore[arg-type]
                household_id=account.household_id,
            ),
            household=HouseholdOut(id=household.id, name=household.name, created_at=household.created_at),
            profile=profile_out,
        )

    def get_household_info(self, household_id: str) -> HouseholdOut:
        hh = self.repo.get_household(household_id)
        if not hh:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Household not found.")
        return HouseholdOut(id=hh.id, name=hh.name, created_at=hh.created_at)

    def ensure_installation_household(self, installation_id: str) -> HouseholdOut:
        hh = self.repo.ensure_household(
            household_id=installation_id,
            name="MindMitra Local Household",
            created_at=_now_iso(),
        )
        return HouseholdOut(id=hh.id, name=hh.name, created_at=hh.created_at)

    def import_legacy_to_household(self, household_id: str) -> dict[str, int]:
        return migrate_legacy_json_to_household(self.repo, self.settings.legacy_data_dir, household_id)

    # ---------- Profiles (Household-Scoped) ----------
    def list_profiles(self, household_id: str, query: str = "", limit: int = 100) -> list[ProfileOut]:
        return [_profile_to_out(p) for p in self.repo.list_profiles(household_id, query=query, limit=limit)]

    def get_profile(self, household_id: str, profile_id: str) -> ProfileOut:
        p = self.repo.get_profile(household_id, profile_id)
        if not p:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
        return _profile_to_out(p)

    def create_profile(self, household_id: str, payload: ProfileCreate) -> ProfileOut:
        if payload.id:
            existing_by_id = self.repo.get_profile(household_id, payload.id)
            if existing_by_id:
                return _profile_to_out(existing_by_id)
        if self.repo.get_profile_by_name(household_id, payload.name):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="That profile name already exists. Please choose a different name.",
            )
        salt, pin_hash = hash_pin(payload.pin)
        profile = Profile(
            id=payload.id or uuid.uuid4().hex[:10],
            household_id=household_id,
            name=payload.name,
            avatar=payload.avatar,
            salt=salt,
            pin_hash=pin_hash,
            gentle_mode=payload.gentle_mode,
            preferred_language=payload.preferred_language,
            created_at=_now_iso(),
        )
        self.repo.create_profile(profile)
        return _profile_to_out(profile)

    def unlock_profile(self, household_id: str, profile_id: str, pin: str) -> ProfileOut:
        profile = self.repo.get_profile(household_id, profile_id)
        if not profile:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
        if not verify_pin(pin, profile.salt, profile.pin_hash):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect PIN.")
        return _profile_to_out(profile)

    def update_profile(
        self, household_id: str, profile_id: str, payload: ProfileUpdateRequest
    ) -> ProfileOut:
        salt = None
        pin_hash = None
        if payload.pin is not None:
            existing = self.repo.get_profile(household_id, profile_id)
            if not existing:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
            if existing.has_pin:
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="PIN is already set.")
            salt, pin_hash = hash_pin(payload.pin)
        updated = self.repo.update_profile_preferences(
            household_id,
            profile_id,
            gentle_mode=payload.gentle_mode,
            preferred_language=payload.preferred_language,
            salt=salt,
            pin_hash=pin_hash,
        )
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
        return _profile_to_out(updated)

    def delete_profile(self, household_id: str, profile_id: str, pin: str) -> None:
        profile = self.repo.get_profile(household_id, profile_id)
        if not profile:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
        if profile.has_pin and not verify_pin(pin, profile.salt, profile.pin_hash):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect PIN.")
        self.repo.delete_profile(household_id, profile_id)

    # ---------- Games & Configuration ----------
    def list_games(self) -> list[GameInfoOut]:
        counts: dict[str, int] = {}
        study_support: dict[str, bool] = {}
        for q in QUESTIONS:
            if q.active:
                counts[q.game] = counts.get(q.game, 0) + 1
                if q.study_prompt:
                    study_support[q.game] = True
        out: list[GameInfoOut] = []
        for name, meta in GAME_METADATA.items():
            out.append(
                GameInfoOut(
                    id=meta["id"],
                    name=name,
                    icon=meta["icon"],
                    domain=meta["domain"],
                    skill=meta["skill"],
                    description=meta["description"],
                    question_count=counts.get(name, 0),
                    supports_study_recall=study_support.get(name, False),
                )
            )
        return out

    def get_game_configuration(self, game_id: str) -> GameConfigOut:
        games = self.list_games()
        match = next((g for g in games if g.id == game_id or g.name == game_id), None)
        if not match:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found.")
        modes = ["relaxed", "timed", "adaptive"]
        if match.supports_study_recall:
            modes.append("study_recall")
        q_counts = [c for c in (5, 10, 15) if c <= match.question_count] or [match.question_count]
        return GameConfigOut(
            game=match,
            supported_languages=["English", "ಕನ್ನಡ", "हिन्दी"],
            supported_modes=modes,  # type: ignore[arg-type]
            supported_difficulties=["Adaptive", "Easy", "Medium", "Hard"],
            question_counts=q_counts,
            default_timer_seconds=120,
        )

    # ---------- Sessions & Server-Authoritative Timing ----------
    def _elapsed_seconds(self, session: GameSession) -> int:
        if session.status == "completed" or session.status == "abandoned":
            return session.duration_seconds
        if session.started_epoch <= 0:
            return session.duration_seconds
        now = time.time()
        extra_pause = (now - session.paused_at_epoch) if session.paused_at_epoch else 0.0
        elapsed = now - session.started_epoch - session.accumulated_pause_seconds - extra_pause
        return max(0, int(round(elapsed)))

    def _remaining_seconds(self, session: GameSession) -> int:
        if not session.timed_mode:
            return session.round_seconds
        return max(0, session.round_seconds - self._elapsed_seconds(session))

    def _build_client_question(
        self,
        question: Question,
        language: str,
        option_order: list[int],
        reason_code: str,
        explanation: str,
        model_version: str,
        predicted_prob: float | None = None,
    ) -> QuestionClientOut:
        loc = question.for_language(language)
        shuffled_options = [loc.options[i] for i in option_order]
        wrong_indices = [
            idx for idx, orig_i in enumerate(option_order) if orig_i != question.correct_index
        ]
        eliminated_idx = wrong_indices[0] if wrong_indices else None
        eliminated_text = shuffled_options[eliminated_idx] if eliminated_idx is not None else ""
        if eliminated_text:
            if language == "ಕನ್ನಡ":
                hint_text = f"ಸುಳಿವು: \"{eliminated_text}\" ಸರಿಯಾದ ಉತ್ತರವಲ್ಲ."
            elif language == "हिन्दी":
                hint_text = f"संकेत: \"{eliminated_text}\" सही उत्तर नहीं है।"
            else:
                hint_text = f"Hint: You can rule out \"{eliminated_text}\"."
        else:
            hint_text = ""

        return QuestionClientOut(
            id=question.id,
            game=question.game,
            question_type=question.question_type,
            category=question.category,
            skill=question.skill,
            language=language,
            difficulty=question.difficulty,
            study_prompt=loc.study_prompt,
            prompt=loc.prompt,
            options=shuffled_options,
            selection_reason=reason_code,
            selection_explanation=explanation,
            model_version=model_version,
            predicted_success_prob=predicted_prob,
            hint_available=True,
            hint_text=hint_text,
            hint_eliminated_index=eliminated_idx,
        )

    def _assign_next_question(self, session: GameSession) -> QuestionClientOut | None:
        skill_states = self.repo.get_skill_states(session.profile_id)
        recent_events = self.repo.list_answer_events(session.household_id, session.profile_id, limit=200)
        seed = (
            self.settings.random_seed + session.answered_count
            if self.settings.random_seed is not None
            else None
        )
        selection = select_next_question(
            game=session.game,
            skill_states=skill_states,
            recent_events=recent_events,
            already_served_ids=session.question_ids_served,
            requested_difficulty=session.requested_difficulty,
            manual_difficulty_level=session.manual_difficulty_level,
            gentle_mode=session.gentle_mode,
            predictor=self.predictor,
            target_success_prob=self.settings.target_success_prob,
            exploration_rate=self.settings.exploration_rate,
            seed=seed,
        )
        q = selection.question
        rng = random.Random(seed)
        option_order = list(range(len(q.options)))
        rng.shuffle(option_order)

        session.current_question_id = q.id
        session.current_option_order = option_order
        session.current_selection_reason = selection.reason_code
        session.current_model_version = selection.model_version
        if q.id not in session.question_ids_served:
            session.question_ids_served.append(q.id)
        self.repo.update_session(session)

        return self._build_client_question(
            question=q,
            language=session.language,
            option_order=option_order,
            reason_code=selection.reason_code,
            explanation=selection.explanation,
            model_version=selection.model_version,
            predicted_prob=selection.predicted_success_prob,
        )

    def create_session(self, household_id: str, payload: SessionCreateRequest) -> SessionOut:
        profile = self.repo.get_profile(household_id, payload.profile_id)
        if not profile:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
        if payload.game != "Adaptive Mix" and payload.game not in GAME_METADATA:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unknown game selected.")

        # Cap requested total_questions gracefully to available valid questions
        if payload.game == "Adaptive Mix":
            available_count = len([q for q in QUESTIONS if q.active])
        else:
            available_count = len([q for q in QUESTIONS if q.active and q.game == payload.game])
        capped_questions = min(payload.total_questions, max(available_count, 1))

        gentle = profile.gentle_mode if payload.gentle_mode is None else payload.gentle_mode
        timed_mode = payload.timed_mode or (payload.mode == "timed")
        time_map = {"Easy": 15, "Medium": 10, "Hard": 5, "Adaptive": 15}
        q_time = time_map.get(payload.difficulty, 15)
        if payload.difficulty == "Adaptive":
            skill_states = self.repo.get_skill_states(profile.id)
            avg_prob = (
                sum(st.success_probability for st in skill_states.values()) / len(skill_states)
                if skill_states
                else 0.5
            )
            if avg_prob >= 0.80 and not gentle:
                q_time = 10
        session = GameSession(
            id=uuid.uuid4().hex[:12],
            household_id=household_id,
            profile_id=profile.id,
            game=payload.game,
            mode=payload.mode,
            language=payload.language,
            requested_difficulty=payload.difficulty,
            manual_difficulty_level=payload.manual_difficulty_level,
            gentle_mode=gentle,
            total_questions=capped_questions,
            timed_mode=timed_mode,
            round_seconds=capped_questions * q_time,
            question_time_sec=q_time,
            study_time_sec=q_time,
            status="active",
            started_at=_now_iso(),
            started_epoch=time.time(),
        )
        self.repo.create_session(session)
        first_q = self._assign_next_question(session)
        return self._session_to_out(session, first_q)

    def get_session(
        self, household_id: str, session_id: str, language: str | None = None
    ) -> SessionOut:
        session = self.repo.get_session(household_id, session_id)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
        if language and language in ("English", "ಕನ್ನಡ", "हिन्दी") and language != session.language:
            session.language = language
            self.repo.update_session(session)

        current_q = None
        if session.status in ("active", "paused") and session.current_question_id:
            q = QUESTION_BY_ID.get(session.current_question_id)
            if q and len(session.current_option_order) == len(q.options):
                current_q = self._build_client_question(
                    q,
                    session.language,
                    session.current_option_order,
                    session.current_selection_reason,
                    "",
                    session.current_model_version,
                )
        return self._session_to_out(session, current_q)

    def pause_session(self, household_id: str, session_id: str) -> SessionOut:
        session = self.repo.get_session(household_id, session_id)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
        if session.status == "active":
            session.status = "paused"
            session.paused_at_epoch = time.time()
            self.repo.update_session(session)
        return self.get_session(household_id, session_id)

    def resume_session(self, household_id: str, session_id: str) -> SessionOut:
        session = self.repo.get_session(household_id, session_id)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
        if session.status == "paused":
            if session.paused_at_epoch is not None:
                session.accumulated_pause_seconds += max(0.0, time.time() - session.paused_at_epoch)
                session.paused_at_epoch = None
            session.status = "active"
            self.repo.update_session(session)
        return self.get_session(household_id, session_id)

    def submit_answer(
        self, household_id: str, session_id: str, payload: AnswerSubmitRequest
    ) -> AnswerSubmitResponse:
        session = self.repo.get_session(household_id, session_id)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
        active_lang = payload.language or session.language
        if payload.language and payload.language != session.language:
            session.language = payload.language
            self.repo.update_session(session)

        existing = self.repo.get_answer_event(payload.event_id)
        if existing:
            q = QUESTION_BY_ID[existing.question_id]
            loc = q.for_language(active_lang)
            skill_states = self.repo.get_skill_states(session.profile_id)
            st = skill_states.get(existing.skill)
            correct_idx_in_order = (
                session.current_option_order.index(q.correct_index)
                if q.id == session.current_question_id and q.correct_index in session.current_option_order
                else q.correct_index
            )
            return AnswerSubmitResponse(
                event_id=existing.event_id,
                already_recorded=True,
                is_correct=existing.is_correct,
                correct_index=correct_idx_in_order,
                correct_option=loc.options[q.correct_index],
                explanation=loc.explanation,
                session_completed=(session.status == "completed"),
                answered_count=session.answered_count,
                total_questions=session.total_questions,
                correct_count=session.correct_count,
                score_percent=session.score_percent,
                updated_skill=existing.skill,
                updated_difficulty=st.current_difficulty if st else existing.difficulty,
                updated_success_prob=round(st.success_probability, 3) if st else 0.5,
            )

        if session.status in ("completed", "abandoned"):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Session is already finished.")
        if payload.question_id != session.current_question_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Submitted question does not match the active session question.",
            )

        q = QUESTION_BY_ID.get(payload.question_id)
        if not q:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")

        order = session.current_option_order or list(range(len(q.options)))
        if payload.selected_index >= len(order):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid option index.")

        original_selected = order[payload.selected_index]
        is_correct = original_selected == q.correct_index
        correct_client_index = order.index(q.correct_index)
        loc = q.for_language(active_lang)

        event = AnswerEvent(
            event_id=payload.event_id,
            household_id=household_id,
            profile_id=session.profile_id,
            session_id=session.id,
            question_id=q.id,
            game=q.game,
            question_type=q.question_type,
            category=q.category,
            skill=q.skill,
            language=session.language,
            mode=session.mode,
            difficulty=q.difficulty,
            selected_index=payload.selected_index,
            is_correct=is_correct,
            response_time_ms=payload.response_time_ms,
            hints_used=payload.hints_used,
            attempt_count=payload.attempt_count,
            selection_reason=session.current_selection_reason,
            model_version=session.current_model_version,
            answered_at=_now_iso(),
        )
        inserted = self.repo.record_answer_event(event)
        if inserted:
            session.answered_count += 1
            if is_correct:
                session.correct_count += 1
            session.score_percent = round(
                (session.correct_count / max(session.answered_count, 1)) * 100
            )
            if session.answered_count >= session.total_questions:
                session.duration_seconds = self._elapsed_seconds(session)
                session.status = "completed"
                session.completed_at = _now_iso()
            self.repo.update_session(session)

            skill_states = self.repo.get_skill_states(session.profile_id)
            st = skill_states.get(q.skill) or SkillState(profile_id=session.profile_id, skill=q.skill)
            updated_state = update_skill_state(
                st,
                is_correct=is_correct,
                response_time_ms=payload.response_time_ms,
                paused_or_unfocused=payload.paused_or_unfocused or (session.status == "paused"),
                gentle_mode=session.gentle_mode,
            )
            self.repo.upsert_skill_state(updated_state)
        else:
            skill_states = self.repo.get_skill_states(session.profile_id)
            updated_state = skill_states.get(q.skill) or SkillState(
                profile_id=session.profile_id, skill=q.skill
            )

        return AnswerSubmitResponse(
            event_id=event.event_id,
            already_recorded=not inserted,
            is_correct=is_correct,
            correct_index=correct_client_index,
            correct_option=loc.options[q.correct_index],
            explanation=loc.explanation,
            session_completed=(session.status == "completed"),
            answered_count=session.answered_count,
            total_questions=session.total_questions,
            correct_count=session.correct_count,
            score_percent=session.score_percent,
            updated_skill=q.skill,
            updated_difficulty=updated_state.current_difficulty,
            updated_success_prob=round(updated_state.success_probability, 3),
        )

    def next_question(
        self, household_id: str, session_id: str, language: str | None = None
    ) -> SessionOut:
        session = self.repo.get_session(household_id, session_id)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
        if language and language in ("English", "ಕನ್ನಡ", "हिन्दी"):
            session.language = language
        if session.status == "completed" or session.answered_count >= session.total_questions:
            if session.status != "completed":
                session.duration_seconds = self._elapsed_seconds(session)
                session.status = "completed"
                session.completed_at = session.completed_at or _now_iso()
                self.repo.update_session(session)
            return self._session_to_out(session, None)

        next_q = self._assign_next_question(session)
        return self._session_to_out(session, next_q)

    def record_question_timeout(self, household_id: str, session_id: str, question_id: str) -> SessionOut:
        """Record an unanswered question timeout without counting it as a normal incorrect answer."""
        session = self.repo.get_session(household_id, session_id)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
        if session.status in ("completed", "abandoned"):
            return self._session_to_out(session, None)
        if session.current_question_id == question_id:
            session.answered_count += 1
            denom = max(session.answered_count, 1)
            session.score_percent = round((session.correct_count / denom) * 100)
            if session.answered_count >= session.total_questions:
                session.duration_seconds = self._elapsed_seconds(session)
                session.status = "completed"
                session.completed_at = _now_iso()
            self.repo.update_session(session)
        return self._session_to_out(session, None)

    def finish_session(
        self, household_id: str, session_id: str, payload: SessionFinishRequest
    ) -> SessionOut:
        session = self.repo.get_session(household_id, session_id)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
        if session.status == "completed":
            return self._session_to_out(session, None)

        server_elapsed = self._elapsed_seconds(session)
        session.duration_seconds = server_elapsed if server_elapsed > 0 else payload.duration_seconds
        if session.timed_mode and payload.timed_out:
            session.duration_seconds = min(session.round_seconds, max(session.duration_seconds, 1))
        session.status = "completed"
        session.completed_at = _now_iso()
        denom = max(session.answered_count, 1)
        session.score_percent = round((session.correct_count / denom) * 100) if session.answered_count else 0
        self.repo.update_session(session)
        return self._session_to_out(session, None)

    def abandon_session(self, household_id: str, session_id: str) -> SessionOut:
        session = self.repo.get_session(household_id, session_id)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
        if session.status not in ("completed", "abandoned"):
            session.duration_seconds = self._elapsed_seconds(session)
            session.status = "abandoned"
            session.completed_at = _now_iso()
            self.repo.update_session(session)
        return self._session_to_out(session, None)

    # ---------- Progress, Recommendations & Exports ----------
    def get_progress(self, household_id: str, profile_id: str) -> ProgressOut:
        profile = self.repo.get_profile(household_id, profile_id)
        if not profile:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")

        sessions = self.repo.list_completed_sessions(household_id, profile_id)
        skill_states = self.repo.get_skill_states(profile_id)
        events = self.repo.list_answer_events(household_id, profile_id, limit=1000)

        sessions_completed = len(sessions)
        avg_score = (
            round(sum(s.score_percent for s in sessions) / sessions_completed, 1)
            if sessions_completed
            else 0.0
        )
        best_score = max((s.score_percent for s in sessions), default=0)
        total_correct = sum(s.correct_count for s in sessions)
        total_answered = sum(max(s.answered_count, 1) for s in sessions)
        accuracy = round((total_correct / total_answered) * 100, 1) if sessions_completed else 0.0
        practice_minutes = sum(s.duration_seconds for s in sessions) // 60
        today_prefix = date.today().isoformat()
        today_activities = sum(1 for s in sessions if s.started_at.startswith(today_prefix))

        activity_mix: dict[str, int] = {}
        game_scores: dict[str, list[int]] = {}
        for s in sessions:
            activity_mix[s.game] = activity_mix.get(s.game, 0) + 1
            game_scores.setdefault(s.game, []).append(s.score_percent)

        strongest = None
        if game_scores:
            strongest = max(game_scores.items(), key=lambda kv: sum(kv[1]) / len(kv[1]))[0]

        skill_events: dict[str, list[AnswerEvent]] = {}
        for ev in events:
            skill_events.setdefault(ev.skill, []).append(ev)

        skills_out: list[SkillProgressOut] = []
        for meta in GAME_METADATA.values():
            sk = meta["skill"]
            st = skill_states.get(sk)
            evs = skill_events.get(sk, [])
            attempts = st.attempts if st else len(evs)
            corr = sum(1 for e in evs if e.is_correct)
            med_rt, _ = response_time_summary_ms(st.recent_response_times_ms) if st else (None, None)
            skills_out.append(
                SkillProgressOut(
                    skill=sk,
                    label=meta["skill_label"],
                    current_difficulty=st.current_difficulty if st else 2,
                    estimated_success_prob=round(st.success_probability, 3) if st else 0.5,
                    attempts=attempts,
                    correct_count=corr,
                    accuracy_percent=round((corr / len(evs)) * 100, 1) if evs else 0.0,
                    median_response_time_ms=med_rt,
                )
            )

        recent_summaries = [
            SessionSummaryOut(
                id=s.id,
                date=s.started_at[:16].replace("T", " "),
                game=s.game,
                mode=s.mode,
                language=s.language,
                score=s.score_percent,
                correct=s.correct_count,
                total=s.answered_count or s.total_questions,
                difficulty=s.requested_difficulty,
                duration=s.duration_seconds,
            )
            for s in reversed(sessions[-25:])
        ]

        return ProgressOut(
            profile=_profile_to_out(profile),
            sessions_completed=sessions_completed,
            average_score=avg_score,
            best_score=best_score,
            answer_accuracy=accuracy,
            practice_minutes=practice_minutes,
            today_activities=today_activities,
            daily_goal=3,
            game_types_played=len(activity_mix),
            skills=skills_out,
            recent_sessions=recent_summaries,
            activity_mix=activity_mix,
            strongest_activity=strongest,
        )

    def export_profile_csv(self, household_id: str, profile_id: str) -> str:
        progress = self.get_progress(household_id, profile_id)
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["Date", "Game", "Mode", "Language", "Difficulty", "Score (%)", "Correct", "Total", "Duration (s)"])
        for s in progress.recent_sessions:
            writer.writerow([s.date, s.game, s.mode, s.language, s.difficulty, s.score, s.correct, s.total, s.duration])
        return buf.getvalue()

    def get_recommendations(self, household_id: str, profile_id: str) -> AdaptiveRecommendationOut:
        profile = self.repo.get_profile(household_id, profile_id)
        if not profile:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
        skill_states = self.repo.get_skill_states(profile_id)
        recent_events = self.repo.list_answer_events(household_id, profile_id, limit=30)
        rec = recommend_next_activity(
            skill_states=skill_states,
            recent_events=recent_events,
            gentle_mode=profile.gentle_mode,
            predictor=self.predictor,
        )
        return AdaptiveRecommendationOut(
            recommended_game=rec["recommended_game"],
            recommended_difficulty=rec["recommended_difficulty"],
            difficulty_label=DIFFICULTY_LABELS.get(rec["recommended_difficulty"], "Balanced"),
            reason_code=rec["reason_code"],
            message=rec["message"],
            ml_mode=rec["ml_mode"],
            model_version=rec["model_version"],
            skill_focus=rec["skill_focus"],
        )

    def get_caregiver_overview(self, household_id: str) -> CaregiverOverviewOut:
        household = self.repo.get_household(household_id)
        profiles = {p.id: p for p in self.repo.list_profiles(household_id)}
        all_sessions = self.repo.list_completed_sessions(household_id)

        activity_mix: dict[str, int] = {}
        game_scores: dict[str, list[int]] = {}
        player_buckets: dict[str, list[GameSession]] = {}
        recent_records: list[dict] = []

        for s in all_sessions:
            if s.profile_id not in profiles:
                continue
            activity_mix[s.game] = activity_mix.get(s.game, 0) + 1
            game_scores.setdefault(s.game, []).append(s.score_percent)
            player_buckets.setdefault(s.profile_id, []).append(s)

        avg_by_activity = {
            g: round(sum(scores) / len(scores), 1) for g, scores in game_scores.items()
        }
        player_summaries = []
        for pid, sess_list in player_buckets.items():
            p = profiles[pid]
            player_summaries.append(
                {
                    "player": p.name,
                    "avatar": p.avatar,
                    "sessions": len(sess_list),
                    "average_score": round(sum(s.score_percent for s in sess_list) / len(sess_list), 1),
                    "correct_answers": sum(s.correct_count for s in sess_list),
                    "practice_minutes": round(sum(s.duration_seconds for s in sess_list) / 60, 1),
                }
            )

        for s in reversed(all_sessions[-30:]):
            p = profiles.get(s.profile_id)
            if not p:
                continue
            recent_records.append(
                {
                    "player": p.name,
                    "date": s.started_at[:16].replace("T", " "),
                    "game": s.game,
                    "mode": s.mode,
                    "language": s.language,
                    "score": s.score_percent,
                    "correct": s.correct_count,
                    "total": s.answered_count or s.total_questions,
                    "difficulty": s.requested_difficulty,
                    "duration": s.duration_seconds,
                }
            )

        total_sessions = len(all_sessions)
        avg_score = (
            round(sum(s.score_percent for s in all_sessions) / total_sessions, 1)
            if total_sessions
            else 0.0
        )
        return CaregiverOverviewOut(
            household_name=household.name if household else "My Household",
            sessions_recorded=total_sessions,
            profiles_included=len(profiles),
            average_score=avg_score,
            practice_minutes=sum(s.duration_seconds for s in all_sessions) // 60,
            activity_mix=activity_mix,
            average_score_by_activity=avg_by_activity,
            player_summaries=player_summaries,
            recent_records=recent_records,
            privacy_note=(
                "Only profiles belonging to your authenticated household are shown. "
                "These figures reflect game engagement only and are not clinical assessments."
            ),
        )

    # ---------- Consent-Based 6-Digit Pairing & Caregiver Links ----------
    def generate_pairing_code(self, household_id: str, profile_id: str) -> PairingCodeOut:
        profile = self.repo.get_profile(household_id, profile_id)
        if not profile:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
        code = generate_pairing_code()
        now = datetime.now(timezone.utc)
        expires_at = (now + timedelta(minutes=15)).isoformat()
        self.repo.create_pairing_code(
            code_id=f"pair_{uuid.uuid4().hex[:10]}",
            profile_id=profile.id,
            code_hash=hash_pairing_code(code),
            expires_at=expires_at,
            created_at=now.isoformat(),
        )
        return PairingCodeOut(code=code, expires_at=expires_at)

    def pair_caregiver_with_code(self, caregiver_id: str, code: str) -> ProfileOut:
        cleaned = code.strip()
        if not (len(cleaned) == 6 and cleaned.isdigit()):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Pairing code must be 6 digits.")
        record = self.repo.get_pairing_code_by_hash(hash_pairing_code(cleaned))
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid pairing code.")
        if record.used_at is not None:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This pairing code has already been used.")
        if datetime.now(timezone.utc) > datetime.fromisoformat(record.expires_at):
            raise HTTPException(status_code=status.HTTP_410_GONE, detail="This pairing code has expired.")
        profile = self.repo.get_profile_by_id_any(record.profile_id)
        if not profile:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Player profile not found.")
        self.repo.mark_pairing_code_used(record.id, _now_iso())
        self.repo.link_caregiver_to_profile(caregiver_id, profile.id, _now_iso())
        return _profile_to_out(profile)

    def list_caregivers_for_player(self, household_id: str, profile_id: str) -> list[LinkedCaregiverOut]:
        profile = self.repo.get_profile(household_id, profile_id)
        if not profile:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
        cgs = self.repo.list_linked_caregivers_for_profile(profile.id)
        return [LinkedCaregiverOut(id=c.id, display_name=c.display_name, email=c.email) for c in cgs]

    def revoke_caregiver_for_player(self, household_id: str, profile_id: str, caregiver_id: str) -> None:
        profile = self.repo.get_profile(household_id, profile_id)
        if not profile:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
        if not self.repo.unlink_caregiver_from_profile(caregiver_id, profile.id):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Caregiver link not found.")

    def unlink_player_by_caregiver(self, caregiver_id: str, profile_id: str) -> None:
        if not self.repo.unlink_caregiver_from_profile(caregiver_id, profile_id):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Player link not found.")

    # ---------- Caregiver Linking & Assigned Activities ----------
    def link_player_to_caregiver(self, caregiver_id: str, payload: LinkPlayerRequest) -> ProfileOut:
        profile = self.repo.find_profile_by_name_any(payload.profile_name)
        if not profile:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Player profile not found.")
        if profile.has_pin and not verify_pin(payload.pin, profile.salt, profile.pin_hash):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect player PIN.")
        self.repo.link_caregiver_to_profile(caregiver_id, profile.id, _now_iso())
        return _profile_to_out(profile)

    def list_linked_players(self, caregiver_id: str) -> list[LinkedPlayerOut]:
        pids = self.repo.list_linked_profile_ids(caregiver_id)
        out: list[LinkedPlayerOut] = []
        for pid in pids:
            profile = self.repo.get_profile_by_id_any(pid)
            if not profile:
                continue
            prog = self.get_progress(profile.household_id, profile.id)
            assignments = [
                AssignedActivityOut(**a) for a in self.repo.list_assignments_for_profile(profile.id)
            ]
            out.append(
                LinkedPlayerOut(
                    profile=prog.profile,
                    sessions_completed=prog.sessions_completed,
                    average_score=prog.average_score,
                    practice_minutes=prog.practice_minutes,
                    assignments=assignments,
                    recent_sessions=prog.recent_sessions[:10],
                )
            )
        return out

    def create_assignment(
        self, caregiver_id: str, payload: AssignedActivityCreate
    ) -> AssignedActivityOut:
        linked_ids = self.repo.list_linked_profile_ids(caregiver_id)
        if payload.profile_id not in linked_ids:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Please link this player to your caregiver account first.",
            )
        if payload.game != "Adaptive Mix" and payload.game not in GAME_METADATA:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unknown game selected.")
        rec = self.repo.create_assignment(
            assignment_id=f"asgn_{uuid.uuid4().hex[:10]}",
            caregiver_id=caregiver_id,
            profile_id=payload.profile_id,
            game=payload.game,
            frequency=payload.frequency,
            target_count=payload.target_count,
            note=payload.note.strip(),
            created_at=_now_iso(),
        )
        return AssignedActivityOut(**rec)

    def delete_assignment(self, caregiver_id: str, assignment_id: str) -> None:
        if not self.repo.delete_assignment(assignment_id, caregiver_id):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found.")

    def list_profile_assignments(self, household_id: str, profile_id: str) -> list[AssignedActivityOut]:
        profile = self.repo.get_profile(household_id, profile_id)
        if not profile:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
        return [AssignedActivityOut(**a) for a in self.repo.list_assignments_for_profile(profile_id)]

    def export_caregiver_csv(self, household_id: str) -> str:
        overview = self.get_caregiver_overview(household_id)
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["Player", "Date", "Game", "Mode", "Language", "Difficulty", "Score (%)", "Correct", "Total", "Duration (s)"])
        for r in overview.recent_records:
            writer.writerow([
                r["player"], r["date"], r["game"], r["mode"], r["language"],
                r["difficulty"], r["score"], r["correct"], r["total"], r["duration"],
            ])
        return buf.getvalue()

    def _session_to_out(self, session: GameSession, current_q: QuestionClientOut | None) -> SessionOut:
        return SessionOut(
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
            remaining_seconds=self._remaining_seconds(session),
            question_time_sec=session.question_time_sec,
            study_time_sec=session.study_time_sec,
            status=session.status,
            started_at=session.started_at,
            completed_at=session.completed_at,
            duration_seconds=session.duration_seconds,
            correct_count=session.correct_count,
            answered_count=session.answered_count,
            score_percent=session.score_percent,
            current_question=current_q,
        )
