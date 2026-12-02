from uuid import UUID

import jwt
from fastapi import APIRouter, HTTPException, Request, Response, status
from sqlalchemy import select

from app.core.deps import CurrentUser, SessionDep, SettingsDep
from app.core.security import (
    REFRESH_COOKIE,
    clear_auth_cookies,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    hash_token,
    set_auth_cookies,
    token_matches,
    utcnow,
    verify_dummy_password,
    verify_password,
)
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest, UserOut
from app.services.sample_data import seed_test_data

router = APIRouter(prefix="/auth", tags=["auth"])

_INVALID_CREDENTIALS = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Invalid email or password",
)
_REFRESH_ERROR = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Invalid or expired refresh token",
)


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(
    payload: RegisterRequest,
    response: Response,
    session: SessionDep,
    settings: SettingsDep,
) -> UserOut:
    if not settings.allow_registration:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Registration is disabled"
        )
    existing = await session.scalar(select(User.id).where(User.email == payload.email))
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        display_name=payload.display_name,
    )
    session.add(user)
    await session.flush()

    if payload.seed_test_data:
        await seed_test_data(session, user)

    access = create_access_token(user.id)
    refresh = create_refresh_token(user.id)
    session.add(
        RefreshToken(
            user_id=user.id,
            jti=refresh.jti,
            token_hash=hash_token(refresh.token),
            expires_at=refresh.expires_at,
        )
    )
    await session.commit()
    await session.refresh(user)
    set_auth_cookies(response, access, refresh, settings)
    return UserOut.model_validate(user)


@router.post("/login", response_model=UserOut)
async def login(
    payload: LoginRequest,
    response: Response,
    session: SessionDep,
    settings: SettingsDep,
) -> UserOut:
    user = await session.scalar(select(User).where(User.email == payload.email))
    if user is None:
        verify_dummy_password(payload.password)
        raise _INVALID_CREDENTIALS
    if not verify_password(payload.password, user.password_hash):
        raise _INVALID_CREDENTIALS

    access = create_access_token(user.id)
    refresh = create_refresh_token(user.id)
    session.add(
        RefreshToken(
            user_id=user.id,
            jti=refresh.jti,
            token_hash=hash_token(refresh.token),
            expires_at=refresh.expires_at,
        )
    )
    await session.commit()
    set_auth_cookies(response, access, refresh, settings)
    return UserOut.model_validate(user)


@router.post("/refresh", response_model=UserOut)
async def refresh(
    request: Request,
    response: Response,
    session: SessionDep,
    settings: SettingsDep,
) -> UserOut:
    token = request.cookies.get(REFRESH_COOKIE)
    if not token:
        raise _REFRESH_ERROR
    try:
        payload = decode_token(token, "refresh")
        user_id = UUID(payload["sub"])
        jti = UUID(payload["jti"])
    except (jwt.InvalidTokenError, ValueError, KeyError) as exc:
        raise _REFRESH_ERROR from exc

    stored = await session.scalar(select(RefreshToken).where(RefreshToken.jti == jti))
    if (
        stored is None
        or stored.user_id != user_id
        or stored.revoked_at is not None
        or stored.expires_at <= utcnow()
        or not token_matches(token, stored.token_hash)
    ):
        raise _REFRESH_ERROR

    user = await session.get(User, user_id)
    if user is None:
        raise _REFRESH_ERROR

    stored.revoked_at = utcnow()
    access = create_access_token(user.id)
    new_refresh = create_refresh_token(user.id)
    session.add(
        RefreshToken(
            user_id=user.id,
            jti=new_refresh.jti,
            token_hash=hash_token(new_refresh.token),
            expires_at=new_refresh.expires_at,
        )
    )
    await session.commit()
    set_auth_cookies(response, access, new_refresh, settings)
    return UserOut.model_validate(user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    request: Request,
    session: SessionDep,
    settings: SettingsDep,
) -> Response:
    token = request.cookies.get(REFRESH_COOKIE)
    if token:
        try:
            payload = decode_token(token, "refresh")
            jti = UUID(payload["jti"])
        except (jwt.InvalidTokenError, ValueError, KeyError):
            jti = None
        if jti is not None:
            stored = await session.scalar(select(RefreshToken).where(RefreshToken.jti == jti))
            if stored is not None and stored.revoked_at is None:
                stored.revoked_at = utcnow()
                await session.commit()

    response = Response(status_code=status.HTTP_204_NO_CONTENT)
    clear_auth_cookies(response, settings)
    return response


@router.get("/me", response_model=UserOut)
async def me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)
