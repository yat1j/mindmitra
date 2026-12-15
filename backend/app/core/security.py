"""Password hashing, PIN verification, pairing codes, and signed role-aware JWT tokens."""
from __future__ import annotations

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt


def hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    """Hash an account PIN or password using PBKDF2-HMAC-SHA256 with a 16-byte random salt."""
    if len(password) < 4:
        raise ValueError("PIN or password must be at least 4 characters long.")
    actual_salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), actual_salt.encode("utf-8"), 120_000
    ).hex()
    return actual_salt, digest


def verify_password(password: str, salt: str, password_hash: str) -> bool:
    if not password or not salt or not password_hash:
        return False
    candidate = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000
    ).hex()
    return hmac.compare_digest(candidate, password_hash)


def hash_pin(pin: str, salt: str | None = None) -> tuple[str, str]:
    """Hash a 4-digit PIN using PBKDF2-HMAC-SHA256 with a random hex salt."""
    if not pin:
        return "", ""
    if not pin.isdigit() or len(pin) != 4:
        raise ValueError("PIN must contain exactly four digits.")
    actual_salt = salt or secrets.token_hex(8)
    digest = hashlib.pbkdf2_hmac(
        "sha256", pin.encode("utf-8"), actual_salt.encode("utf-8"), 100_000
    ).hex()
    return actual_salt, digest


def verify_pin(pin: str, salt: str, pin_hash: str) -> bool:
    """Verify a candidate PIN against stored salt and PBKDF2 hash."""
    if not pin_hash:
        return True
    if not pin or not salt:
        return False
    candidate = hashlib.pbkdf2_hmac(
        "sha256", pin.encode("utf-8"), salt.encode("utf-8"), 100_000
    ).hex()
    return hmac.compare_digest(candidate, pin_hash)


def generate_pairing_code() -> str:
    """Generate a cryptographically random 6-digit pairing code."""
    return str(secrets.randbelow(900_000) + 100_000)


def hash_pairing_code(code: str) -> str:
    return hashlib.sha256(code.strip().encode("utf-8")).hexdigest()


def create_access_token(
    user_id: str,
    household_id: str,
    secret: str,
    expire_hours: int = 24,
    role: str = "caregiver",
) -> str:
    now = datetime.now(timezone.utc)
    payload: dict[str, Any] = {
        "sub": user_id,
        "hid": household_id,
        "role": role,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=expire_hours)).timestamp()),
    }
    return jwt.encode(payload, secret, algorithm="HS256")


def decode_access_token(token: str, secret: str) -> dict[str, Any] | None:
    try:
        data = jwt.decode(token, secret, algorithms=["HS256"])
        if isinstance(data, dict) and data.get("sub") and data.get("hid"):
            return data
        return None
    except jwt.PyJWTError:
        return None
