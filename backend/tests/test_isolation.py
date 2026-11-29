from tests.utils import make_client, register


async def test_users_cannot_read_or_mutate_each_others_data(client, register_user) -> None:
    await register_user(email="owner@example.com")
    task = (
        await client.post(
            "/api/v1/tasks",
            json={
                "title": "Sarcină privată",
                "kind": "exam",
                "due_date": "2026-01-07",
                "importance": 2,
                "minutes": 60,
            },
        )
    ).json()
    plan = (
        await client.post(
            "/api/v1/plans",
            json={
                "start_date": "2026-01-05",
                "days": 3,
                "start_minute": 960,
                "daily_minutes": 120,
                "block_minutes": 45,
                "break_minutes": 5,
            },
        )
    ).json()

    async with make_client() as other:
        await register(other, email="intruder@example.com")

        assert (await other.get("/api/v1/tasks")).json() == []
        assert (await other.get(f"/api/v1/tasks/{task['id']}")).status_code == 404
        assert (
            await other.patch(f"/api/v1/tasks/{task['id']}", json={"done": True})
        ).status_code == 404
        assert (await other.delete(f"/api/v1/tasks/{task['id']}")).status_code == 404

        assert (await other.get("/api/v1/plans")).json() == []
        assert (await other.get(f"/api/v1/plans/{plan['id']}")).status_code == 404
        assert (await other.delete(f"/api/v1/plans/{plan['id']}")).status_code == 404

        catalog = await other.get("/api/v1/catalog")
        assert catalog.status_code == 200
        assert len(catalog.json()) == 14

    owner_task = await client.get(f"/api/v1/tasks/{task['id']}")
    assert owner_task.status_code == 200
    assert owner_task.json()["done"] is False
    owner_plan = await client.get(f"/api/v1/plans/{plan['id']}")
    assert owner_plan.status_code == 200
