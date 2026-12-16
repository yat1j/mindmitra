"""FastAPI routes with household-scoped authentication and authorization."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, Response, status

from app.core.security import decode_access_token
from app.repositories.question_bank import QUESTIONS
from app.schemas.api import (
    AdaptiveRecommendationOut,
    AnswerSubmitRequest,
    AnswerSubmitResponse,
    AssignedActivityCreate,
    AssignedActivityOut,
    AssistantAskRequest,
    AssistantAskResponse,
    AuthResponse,
    CaregiverOverviewOut,
    GameConfigOut,
    GameInfoOut,
    HealthResponse,
    HouseholdOut,
    LinkedCaregiverOut,
    LinkedPlayerOut,
    LinkPlayerRequest,
    LoginRequest,
    PairingCodeOut,
    PairWithCodeRequest,
    ProfileCreate,
    ProfileDeleteRequest,
    ProfileOut,
    ProfileUnlockRequest,
    ProfileUnlockResponse,
    ProfileUpdateRequest,
    ProgressOut,
    RegisterRequest,
    SessionCreateRequest,
    SessionFinishRequest,
    SessionOut,
    TimeoutRequest,
)
from app.services.assistant_service import ask_mitra
from app.services.game_service import GameService

router = APIRouter(prefix="/api", tags=["mindmitra"])


def _svc(request: Request) -> GameService:
    return request.app.state.game_service


def require_household(
    request: Request,
    x_installation_id: str | None = Header(default=None),
    authorization: str | None = Header(default=None),
) -> str:
    """Resolve household_id from X-Installation-Id (no-login local-first) or optional bearer JWT."""
    svc = _svc(request)
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        claims = decode_access_token(token, svc.settings.jwt_secret)
        if claims:
            return str(claims["hid"])
    raw_id = (x_installation_id or "local-default").strip()
    safe_id = "".join(ch for ch in raw_id if ch.isalnum() or ch in "-_")[:64] or "local-default"
    svc.ensure_installation_household(safe_id)
    return safe_id


def require_caregiver(
    request: Request,
    authorization: str | None = Header(default=None),
) -> str:
    """Require an authenticated caregiver JWT (role == 'caregiver') and return caregiver_id."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Caregiver sign-in required.")
    token = authorization.split(" ", 1)[1].strip()
    svc = _svc(request)
    claims = decode_access_token(token, svc.settings.jwt_secret)
    if not claims or not claims.get("sub"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired caregiver token.")
    if claims.get("role") != "caregiver":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Caregiver account required.")
    return str(claims["sub"])


@router.get("/auth/me", response_model=AuthResponse)
def get_me(request: Request, authorization: str | None = Header(default=None)) -> AuthResponse:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated.")
    token = authorization.split(" ", 1)[1].strip()
    svc = _svc(request)
    claims = decode_access_token(token, svc.settings.jwt_secret)
    if not claims or not claims.get("sub"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token.")
    return svc.get_current_account(str(claims["sub"]))


# ---------- Health & Auth ----------
@router.get("/health", response_model=HealthResponse)
def health(request: Request) -> HealthResponse:
    svc = _svc(request)
    return HealthResponse(
        status="ok",
        database_connected=svc.repo.check_connection(),
        app_name=svc.settings.app_name,
        version=svc.settings.app_version,
        ml_mode=svc.predictor.status.ml_mode,
        model_version=svc.predictor.status.model_version,
        question_count=len([q for q in QUESTIONS if q.active]),
    )


@router.post("/auth/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, request: Request) -> AuthResponse:
    return _svc(request).register_caregiver(payload)


@router.post("/auth/login", response_model=AuthResponse)
def login(payload: LoginRequest, request: Request) -> AuthResponse:
    return _svc(request).login_caregiver(payload)


@router.post("/auth/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout() -> None:
    return None


@router.get("/household", response_model=HouseholdOut)
def get_household(request: Request, household_id: str = Depends(require_household)) -> HouseholdOut:
    return _svc(request).get_household_info(household_id)


@router.post("/household/import-legacy")
def import_legacy(request: Request, household_id: str = Depends(require_household)) -> dict[str, int]:
    return _svc(request).import_legacy_to_household(household_id)


# ---------- Profiles ----------
@router.get("/profiles", response_model=list[ProfileOut])
def list_profiles(
    request: Request,
    q: str = Query(default=""),
    limit: int = Query(default=24, ge=1, le=100),
    household_id: str = Depends(require_household),
) -> list[ProfileOut]:
    return _svc(request).list_profiles(household_id, query=q, limit=limit)


@router.get("/profiles/{profile_id}", response_model=ProfileOut)
def get_profile(
    profile_id: str, request: Request, household_id: str = Depends(require_household)
) -> ProfileOut:
    return _svc(request).get_profile(household_id, profile_id)


@router.post("/profiles", response_model=ProfileOut, status_code=status.HTTP_201_CREATED)
def create_profile(
    payload: ProfileCreate, request: Request, household_id: str = Depends(require_household)
) -> ProfileOut:
    return _svc(request).create_profile(household_id, payload)


@router.post("/profiles/{profile_id}/unlock", response_model=ProfileUnlockResponse)
def unlock_profile(
    profile_id: str,
    payload: ProfileUnlockRequest,
    request: Request,
    household_id: str = Depends(require_household),
) -> ProfileUnlockResponse:
    profile = _svc(request).unlock_profile(household_id, profile_id, payload.pin)
    return ProfileUnlockResponse(unlocked=True, profile=profile)


@router.patch("/profiles/{profile_id}", response_model=ProfileOut)
def update_profile(
    profile_id: str,
    payload: ProfileUpdateRequest,
    request: Request,
    household_id: str = Depends(require_household),
) -> ProfileOut:
    return _svc(request).update_profile(household_id, profile_id, payload)


@router.delete("/profiles/{profile_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_profile(
    profile_id: str,
    request: Request,
    payload: ProfileDeleteRequest | None = None,
    household_id: str = Depends(require_household),
) -> None:
    pin = payload.pin if payload else ""
    _svc(request).delete_profile(household_id, profile_id, pin)


@router.get("/profiles/{profile_id}/progress", response_model=ProgressOut)
def get_progress(
    profile_id: str, request: Request, household_id: str = Depends(require_household)
) -> ProgressOut:
    return _svc(request).get_progress(household_id, profile_id)


@router.get("/profiles/{profile_id}/export")
def export_profile_csv(
    profile_id: str, request: Request, household_id: str = Depends(require_household)
) -> Response:
    csv_text = _svc(request).export_profile_csv(household_id, profile_id)
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=mindmitra_progress_report.csv"},
    )


@router.get("/profiles/{profile_id}/recommendations", response_model=AdaptiveRecommendationOut)
def get_recommendations(
    profile_id: str, request: Request, household_id: str = Depends(require_household)
) -> AdaptiveRecommendationOut:
    return _svc(request).get_recommendations(household_id, profile_id)


# ---------- Games ----------
@router.get("/games", response_model=list[GameInfoOut])
def list_games(request: Request) -> list[GameInfoOut]:
    return _svc(request).list_games()


@router.get("/games/{game_id}/configuration", response_model=GameConfigOut)
def get_game_configuration(game_id: str, request: Request) -> GameConfigOut:
    return _svc(request).get_game_configuration(game_id)


# ---------- Sessions ----------
@router.post("/sessions", response_model=SessionOut, status_code=status.HTTP_201_CREATED)
def create_session(
    payload: SessionCreateRequest, request: Request, household_id: str = Depends(require_household)
) -> SessionOut:
    return _svc(request).create_session(household_id, payload)


@router.get("/sessions/{session_id}", response_model=SessionOut)
def get_session(
    session_id: str,
    request: Request,
    language: str | None = Query(default=None),
    household_id: str = Depends(require_household),
) -> SessionOut:
    return _svc(request).get_session(household_id, session_id, language=language)


@router.post("/sessions/{session_id}/answers", response_model=AnswerSubmitResponse)
def submit_answer(
    session_id: str,
    payload: AnswerSubmitRequest,
    request: Request,
    household_id: str = Depends(require_household),
) -> AnswerSubmitResponse:
    return _svc(request).submit_answer(household_id, session_id, payload)


@router.post("/sessions/{session_id}/next-question", response_model=SessionOut)
def next_question(
    session_id: str,
    request: Request,
    language: str | None = Query(default=None),
    household_id: str = Depends(require_household),
) -> SessionOut:
    return _svc(request).next_question(household_id, session_id, language=language)


@router.post("/sessions/{session_id}/pause", response_model=SessionOut)
def pause_session(
    session_id: str, request: Request, household_id: str = Depends(require_household)
) -> SessionOut:
    return _svc(request).pause_session(household_id, session_id)


@router.post("/sessions/{session_id}/resume", response_model=SessionOut)
def resume_session(
    session_id: str, request: Request, household_id: str = Depends(require_household)
) -> SessionOut:
    return _svc(request).resume_session(household_id, session_id)


@router.post("/sessions/{session_id}/timeout", response_model=SessionOut)
def timeout_question(
    session_id: str,
    payload: TimeoutRequest,
    request: Request,
    household_id: str = Depends(require_household),
) -> SessionOut:
    return _svc(request).record_question_timeout(household_id, session_id, payload.question_id)


@router.post("/sessions/{session_id}/complete", response_model=SessionOut)
@router.post("/sessions/{session_id}/finish", response_model=SessionOut)
def complete_session(
    session_id: str,
    payload: SessionFinishRequest,
    request: Request,
    household_id: str = Depends(require_household),
) -> SessionOut:
    return _svc(request).finish_session(household_id, session_id, payload)


@router.post("/sessions/{session_id}/abandon", response_model=SessionOut)
def abandon_session(
    session_id: str, request: Request, household_id: str = Depends(require_household)
) -> SessionOut:
    return _svc(request).abandon_session(household_id, session_id)


# ---------- Caregiver Household Summary ----------
@router.get("/household/caregiver-summary", response_model=CaregiverOverviewOut)
@router.get("/caregiver/overview", response_model=CaregiverOverviewOut)
def caregiver_overview(
    request: Request, household_id: str = Depends(require_household)
) -> CaregiverOverviewOut:
    return _svc(request).get_caregiver_overview(household_id)


@router.get("/household/caregiver-export")
def caregiver_export(
    request: Request, household_id: str = Depends(require_household)
) -> Response:
    csv_text = _svc(request).export_caregiver_csv(household_id)
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=mindmitra_caregiver_report.csv"},
    )


@router.get("/profiles/{profile_id}/assignments", response_model=list[AssignedActivityOut])
def list_profile_assignments(
    profile_id: str, request: Request, household_id: str = Depends(require_household)
) -> list[AssignedActivityOut]:
    return _svc(request).list_profile_assignments(household_id, profile_id)


@router.post("/player/{profile_id}/pairing-code", response_model=PairingCodeOut)
def generate_pairing_code(
    profile_id: str, request: Request, household_id: str = Depends(require_household)
) -> PairingCodeOut:
    return _svc(request).generate_pairing_code(household_id, profile_id)


@router.get("/player/{profile_id}/caregivers", response_model=list[LinkedCaregiverOut])
def list_player_caregivers(
    profile_id: str, request: Request, household_id: str = Depends(require_household)
) -> list[LinkedCaregiverOut]:
    return _svc(request).list_caregivers_for_player(household_id, profile_id)


@router.delete("/player/{profile_id}/caregivers/{caregiver_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_caregiver(
    profile_id: str,
    caregiver_id: str,
    request: Request,
    household_id: str = Depends(require_household),
) -> None:
    _svc(request).revoke_caregiver_for_player(household_id, profile_id, caregiver_id)


@router.post("/caregiver/pair", response_model=ProfileOut)
def pair_with_code(
    payload: PairWithCodeRequest,
    request: Request,
    caregiver_id: str = Depends(require_caregiver),
) -> ProfileOut:
    return _svc(request).pair_caregiver_with_code(caregiver_id, payload.code)


@router.delete("/caregiver/players/{profile_id}", status_code=status.HTTP_204_NO_CONTENT)
def unlink_player(
    profile_id: str,
    request: Request,
    caregiver_id: str = Depends(require_caregiver),
) -> None:
    _svc(request).unlink_player_by_caregiver(caregiver_id, profile_id)


@router.post("/caregiver/link-player", response_model=ProfileOut)
def link_player(
    payload: LinkPlayerRequest,
    request: Request,
    caregiver_id: str = Depends(require_caregiver),
) -> ProfileOut:
    return _svc(request).link_player_to_caregiver(caregiver_id, payload)


@router.get("/caregiver/linked-players", response_model=list[LinkedPlayerOut])
def linked_players(
    request: Request,
    caregiver_id: str = Depends(require_caregiver),
) -> list[LinkedPlayerOut]:
    return _svc(request).list_linked_players(caregiver_id)


@router.post("/caregiver/assignments", response_model=AssignedActivityOut, status_code=status.HTTP_201_CREATED)
def create_assignment(
    payload: AssignedActivityCreate,
    request: Request,
    caregiver_id: str = Depends(require_caregiver),
) -> AssignedActivityOut:
    return _svc(request).create_assignment(caregiver_id, payload)


@router.delete("/caregiver/assignments/{assignment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_assignment(
    assignment_id: str,
    request: Request,
    caregiver_id: str = Depends(require_caregiver),
) -> None:
    _svc(request).delete_assignment(caregiver_id, assignment_id)


# ---------- Support AI Mascot ----------
@router.post("/assistant/ask", response_model=AssistantAskResponse)
def assistant_ask(payload: AssistantAskRequest, request: Request) -> AssistantAskResponse:
    settings = _svc(request).settings
    answer, source = ask_mitra(
        question=payload.question,
        language=payload.language,
        groq_api_key=settings.groq_api_key,
        groq_model=settings.groq_model,
    )
    return AssistantAskResponse(answer=answer, source=source)
