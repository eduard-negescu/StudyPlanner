import pytest

from scripts.reset_password import reset_user_password
from tests.utils import make_client, register


async def test_register_login_and_me(client) -> None:
    response = await client.post(
        "/api/v1/auth/register",
        json={"email": "user@example.com", "password": "password123", "display_name": "Test User"},
    )
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "user@example.com"
    assert body["display_name"] == "Test User"

    set_cookies = response.headers.get_list("set-cookie")
    joined = " ".join(set_cookies).lower()
    assert "access_token=" in joined
    assert "refresh_token=" in joined
    assert "httponly" in joined
    assert "samesite=lax" in joined
    assert "path=/" in joined
    assert "secure" not in joined

    me = await client.get("/api/v1/auth/me")
    assert me.status_code == 200
    assert me.json()["id"] == body["id"]


async def test_register_with_test_data_seeds_tasks_and_plan(client) -> None:
    response = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "seed@example.com",
            "password": "password123",
            "seed_test_data": True,
        },
    )
    assert response.status_code == 201

    tasks = await client.get("/api/v1/tasks")
    assert tasks.status_code == 200
    titles = {task["title"] for task in tasks.json()}
    assert "Examen Matematică" in titles
    assert "Recapitulare „Luceafărul”" in titles
    assert any(task["done"] for task in tasks.json())

    plans = await client.get("/api/v1/plans")
    assert plans.status_code == 200
    assert len(plans.json()) == 1


async def test_me_requires_authentication(client) -> None:
    response = await client.get("/api/v1/auth/me")
    assert response.status_code == 401
    assert response.json()["detail"] == "Not authenticated"


async def test_duplicate_email_is_case_insensitive(client) -> None:
    first = await client.post(
        "/api/v1/auth/register",
        json={"email": "User@Example.com", "password": "password123"},
    )
    assert first.status_code == 201
    assert first.json()["email"] == "user@example.com"

    duplicate = await client.post(
        "/api/v1/auth/register",
        json={"email": "user@example.com", "password": "password123"},
    )
    assert duplicate.status_code == 409
    assert duplicate.json()["detail"] == "Email already registered"

    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "USER@example.com", "password": "password123"},
    )
    assert login.status_code == 200


async def test_login_failures_are_generic(client) -> None:
    await client.post(
        "/api/v1/auth/register",
        json={"email": "known@example.com", "password": "password123"},
    )
    wrong = await client.post(
        "/api/v1/auth/login",
        json={"email": "known@example.com", "password": "wrong-password"},
    )
    unknown = await client.post(
        "/api/v1/auth/login",
        json={"email": "unknown@example.com", "password": "wrong-password"},
    )
    assert wrong.status_code == 401
    assert unknown.status_code == 401
    assert wrong.json()["detail"] == unknown.json()["detail"] == "Invalid email or password"


async def test_password_length_validation(client) -> None:
    response = await client.post(
        "/api/v1/auth/register",
        json={"email": "short@example.com", "password": "short"},
    )
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert any(item["loc"][-1] == "password" for item in detail)


async def test_refresh_rotation_revokes_old_token(client) -> None:
    await register(client)
    old_refresh = client.cookies.get("refresh_token")
    old_access = client.cookies.get("access_token")
    assert old_refresh and old_access

    refreshed = await client.post("/api/v1/auth/refresh")
    assert refreshed.status_code == 200
    new_refresh = client.cookies.get("refresh_token")
    assert new_refresh and new_refresh != old_refresh

    client.cookies.set("refresh_token", old_refresh)
    reused = await client.post("/api/v1/auth/refresh")
    assert reused.status_code == 401
    assert reused.json()["detail"] == "Invalid or expired refresh token"


async def test_refresh_without_cookie(client) -> None:
    response = await client.post("/api/v1/auth/refresh")
    assert response.status_code == 401


async def test_logout_revokes_refresh_and_clears_cookies(client) -> None:
    await register(client)
    old_refresh = client.cookies.get("refresh_token")
    assert old_refresh

    response = await client.post("/api/v1/auth/logout")
    assert response.status_code == 204
    assert client.cookies.get("refresh_token") is None
    assert client.cookies.get("access_token") is None

    me = await client.get("/api/v1/auth/me")
    assert me.status_code == 401

    client.cookies.set("refresh_token", old_refresh)
    refresh = await client.post("/api/v1/auth/refresh")
    assert refresh.status_code == 401


async def test_reset_password_cli_revokes_refresh_tokens(client) -> None:
    await register(client, email="reset@example.com", password="password123")
    old_refresh = client.cookies.get("refresh_token")
    assert old_refresh

    assert await reset_user_password("RESET@example.com", "newpassword456") is True
    assert await reset_user_password("missing@example.com", "newpassword456") is False

    client.cookies.set("refresh_token", old_refresh)
    refresh = await client.post("/api/v1/auth/refresh")
    assert refresh.status_code == 401

    old_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "reset@example.com", "password": "password123"},
    )
    assert old_login.status_code == 401

    new_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "reset@example.com", "password": "newpassword456"},
    )
    assert new_login.status_code == 200

    with pytest.raises(ValueError):
        await reset_user_password("reset@example.com", "short")


async def test_reset_password_rejects_short_password_without_changing_user(client) -> None:
    await register(client, email="guard@example.com", password="password123")
    with pytest.raises(ValueError):
        await reset_user_password("guard@example.com", "short")
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "guard@example.com", "password": "password123"},
    )
    assert login.status_code == 200


async def test_csrf_origin_check(client) -> None:
    blocked = await client.post(
        "/api/v1/auth/login",
        json={"email": "user@example.com", "password": "password123"},
        headers={"Origin": "https://evil.example"},
    )
    assert blocked.status_code == 403
    assert blocked.json()["detail"] == "Origin not allowed"

    allowed = await client.post(
        "/api/v1/auth/login",
        json={"email": "user@example.com", "password": "password123"},
        headers={"Origin": "http://localhost:3000"},
    )
    assert allowed.status_code == 401


async def test_health_is_public(client) -> None:
    response = await client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


async def test_second_client_does_not_share_cookies(client) -> None:
    await register(client)
    async with make_client() as other:
        me = await other.get("/api/v1/auth/me")
        assert me.status_code == 401
