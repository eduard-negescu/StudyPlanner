from httpx import ASGITransport, AsyncClient

from app.main import app


def make_client() -> AsyncClient:
    transport = ASGITransport(app=app)
    return AsyncClient(transport=transport, base_url="http://testserver")


async def register(
    client: AsyncClient,
    email: str = "user@example.com",
    password: str = "password123",
    display_name: str | None = "Test User",
) -> dict:
    payload: dict[str, str] = {"email": email, "password": password}
    if display_name is not None:
        payload["display_name"] = display_name
    response = await client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 201, response.text
    return response.json()
