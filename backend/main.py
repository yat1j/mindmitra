"""FastAPI application entrypoint for MindMitra."""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.core.config import Settings, get_settings
from app.ml.predictor import AdaptivePredictor
from app.repositories.question_bank import validate_question_bank
from app.repositories.sqlalchemy_repo import SQLAlchemyRepository
from app.services.game_service import GameService


def create_app(settings: Settings | None = None) -> FastAPI:
    cfg = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        errors = validate_question_bank()
        if errors:
            raise RuntimeError(f"Invalid question bank: {errors}")
        repo = SQLAlchemyRepository(cfg.database_url)
        predictor = AdaptivePredictor(cfg.model_dir)
        app.state.game_service = GameService(repo=repo, predictor=predictor, settings=cfg)
        yield

    app = FastAPI(
        title=cfg.app_name,
        version=cfg.app_version,
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )
    app.include_router(router)
    return app


app = create_app()
