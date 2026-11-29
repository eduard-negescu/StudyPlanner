import os

TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL") or os.environ.get("DATABASE_URL")
if not TEST_DATABASE_URL:
    raise RuntimeError("Set TEST_DATABASE_URL (or DATABASE_URL) to a PostgreSQL test database.")

os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ["ENVIRONMENT"] = "test"
os.environ["JWT_SECRET"] = "test-secret-0123456789abcdef0123456789abcdef"
os.environ["COOKIE_SECURE"] = "false"
os.environ["CORS_ORIGINS"] = ""
os.environ["TRUSTED_HOSTS"] = ""
os.environ["ALLOW_REGISTRATION"] = "true"
os.environ["FRONTEND_URL"] = "http://localhost:3000"

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text

from app import models  # noqa: F401
from app.data.bac_works import BAC_WORKS
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.main import app
from app.models.bac_work import BacWork


@pytest_asyncio.fixture(scope="session", autouse=True)
async def database_schema():
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.drop_all)
        await connection.run_sync(Base.metadata.create_all)
    async with SessionLocal() as session:
        session.add_all(
            [
                BacWork(title=title, author=author, minutes=minutes)
                for title, author, minutes in BAC_WORKS
            ]
        )
        await session.commit()
    yield
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest_asyncio.fixture
async def reset_db(database_schema):
    async with engine.begin() as connection:
        await connection.execute(
            text(
                "TRUNCATE users, refresh_tokens, tasks, plans, plan_days, plan_blocks "
                "RESTART IDENTITY CASCADE"
            )
        )
    yield


@pytest_asyncio.fixture
async def client(reset_db):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as http_client:
        yield http_client


@pytest_asyncio.fixture
async def db_session(reset_db):
    async with SessionLocal() as session:
        yield session


@pytest_asyncio.fixture
async def register_user(client):
    async def _register(
        email: str = "user@example.com",
        password: str = "password123",
        display_name: str | None = "Test User",
    ):
        payload = {"email": email, "password": password}
        if display_name is not None:
            payload["display_name"] = display_name
        response = await client.post("/api/v1/auth/register", json=payload)
        assert response.status_code == 201, response.text
        return response

    return _register
