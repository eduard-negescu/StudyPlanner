import hashlib
import hmac
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

import jwt
from pwdlib import PasswordHash

from app.core.config import get_settings

ACCESS_COOKIE = "access_token"
REFRESH_COOKIE = "refresh_token"
JWT_ALGORITHM = "HS256"

password_hasher = PasswordHash.recommended()
_DUMMY_HASH = password_hasher.hash("studyplanner-dummy-password")


@dataclass(frozen=True)
class IssuedToken:
    token: str
    expires_at: datetime
    jti: UUID | None = None


def utcnow() -> datetime:
    return datetime.now(UTC)


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return password_hasher.verify(password, password_hash)
    except Exception:
        return False


def verify_dummy_password(password: str) -> None:
    password_hasher.verify(password, _DUMMY_HASH)


def _encode(payload: dict) -> str:
    return jwt.encode(payload, get_settings().jwt_secret, algorithm=JWT_ALGORITHM)


def create_access_token(user_id: UUID) -> IssuedToken:
    settings = get_settings()
    now = utcnow()
    expires_at = now + timedelta(minutes=settings.access_token_ttl_minutes)
    token = _encode(
        {
            "sub": str(user_id),
            "type": "access",
            "iat": now,
            "exp": expires_at,
        }
    )
    return IssuedToken(token=token, expires_at=expires_at)


def create_refresh_token(user_id: UUID) -> IssuedToken:
    settings = get_settings()
    now = utcnow()
    expires_at = now + timedelta(days=settings.refresh_token_ttl_days)
    jti = uuid4()
    token = _encode(
        {
            "sub": str(user_id),
            "type": "refresh",
            "jti": str(jti),
            "iat": now,
            "exp": expires_at,
        }
    )
    return IssuedToken(token=token, expires_at=expires_at, jti=jti)


def decode_token(token: str, expected_type: str) -> dict:
    payload = jwt.decode(
        token,
        get_settings().jwt_secret,
        algorithms=[JWT_ALGORITHM],
        options={"require": ["exp", "sub", "type"]},
    )
    if payload.get("type") != expected_type:
        raise jwt.InvalidTokenError("unexpected token type")
    return payload


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def token_matches(token: str, token_hash: str) -> bool:
    return hmac.compare_digest(hash_token(token), token_hash)


def set_auth_cookies(response, access: IssuedToken, refresh: IssuedToken, settings) -> None:
    response.set_cookie(
        ACCESS_COOKIE,
        access.token,
        max_age=settings.access_token_ttl_minutes * 60,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
    )
    response.set_cookie(
        REFRESH_COOKIE,
        refresh.token,
        max_age=settings.refresh_token_ttl_days * 86400,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
    )


def clear_auth_cookies(response, settings) -> None:
    for name in (ACCESS_COOKIE, REFRESH_COOKIE):
        response.delete_cookie(
            name,
            path="/",
            httponly=True,
            secure=settings.cookie_secure,
            samesite="lax",
        )
