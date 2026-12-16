"""Application configuration loaded from environment variables."""
from __future__ import annotations

import os
import secrets
from dataclasses import dataclass, field
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[3]
BACKEND_DIR = Path(__file__).resolve().parents[2]
ML_MODELS_DIR = ROOT_DIR / "ml" / "models"


def _load_dotenv_file(path: Path) -> None:
    if not path.exists():
        return
    try:
        for line in path.read_text(encoding="utf-8").splitlines():
            stripped = line.strip()
            if not stripped or stripped.startswith("#") or "=" not in stripped:
                continue
            key, val = stripped.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val
    except OSError:
        pass


_load_dotenv_file(ROOT_DIR / ".env")
_load_dotenv_file(BACKEND_DIR / ".env")

_DEV_EPHEMERAL_SECRET = secrets.token_hex(32)


def _parse_origins(raw: str) -> list[str]:
    items = [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
    return items or [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:4173",
    ]


def _default_database_url(db_path: Path) -> str:
    env_url = os.getenv("DATABASE_URL", "").strip()
    if env_url:
        # Render / Heroku sometimes provide postgres:// instead of postgresql://
        if env_url.startswith("postgres://"):
            return env_url.replace("postgres://", "postgresql://", 1)
        return env_url
    return f"sqlite:///{db_path.as_posix()}"


@dataclass(frozen=True)
class Settings:
    app_name: str = "MindMitra Adaptive API"
    app_version: str = "2.1.0"
    db_path: Path = field(
        default_factory=lambda: Path(
            os.getenv("MINDMITRA_DB_PATH", str(BACKEND_DIR / "data" / "mindmitra.db"))
        )
    )
    database_url: str = ""
    legacy_data_dir: Path = field(
        default_factory=lambda: Path(
            os.getenv("MINDMITRA_LEGACY_DATA_DIR", str(ROOT_DIR / "data"))
        )
    )
    model_dir: Path = field(
        default_factory=lambda: Path(
            os.getenv("MINDMITRA_MODEL_DIR", str(ML_MODELS_DIR))
        )
    )
    cors_origins: list[str] = field(
        default_factory=lambda: _parse_origins(
            os.getenv(
                "MINDMITRA_CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,http://localhost:4173",
            )
        )
    )
    jwt_secret: str = field(
        default_factory=lambda: os.getenv("MINDMITRA_JWT_SECRET", "").strip() or _DEV_EPHEMERAL_SECRET
    )
    jwt_expire_hours: int = int(os.getenv("MINDMITRA_JWT_EXPIRE_HOURS", "24"))
    random_seed: int | None = field(
        default_factory=lambda: (
            int(os.environ["MINDMITRA_RANDOM_SEED"])
            if os.getenv("MINDMITRA_RANDOM_SEED", "").strip().isdigit()
            else None
        )
    )
    target_success_prob: float = float(os.getenv("MINDMITRA_TARGET_SUCCESS_PROB", "0.75"))
    exploration_rate: float = float(os.getenv("MINDMITRA_EXPLORATION_RATE", "0.20"))
    groq_api_key: str = field(default_factory=lambda: os.getenv("GROQ_API_KEY", "").strip())
    groq_model: str = field(default_factory=lambda: os.getenv("GROQ_MODEL", "llama-3.1-8b-instant").strip())

    def __post_init__(self) -> None:
        if not self.database_url:
            object.__setattr__(self, "database_url", _default_database_url(self.db_path))


def get_settings() -> Settings:
    return Settings()
