from datetime import date, timedelta

from tests.utils import make_client, register


async def create_task(client, **overrides) -> dict:
    payload = {
        "title": "Temă de matematică",
        "kind": "homework",
        "due_date": (date.today() + timedelta(days=7)).isoformat(),
        "importance": 2,
        "minutes": 60,
    }
    payload.update(overrides)
    response = await client.post("/api/v1/tasks", json=payload)
    assert response.status_code == 201, response.text
    return response.json()


async def test_tasks_require_authentication(client) -> None:
    response = await client.get("/api/v1/tasks")
    assert response.status_code == 401


async def test_task_crud(client, register_user) -> None:
    await register_user()
    task = await create_task(client)
    assert task["title"] == "Temă de matematică"
    assert task["kind"] == "homework"
    assert task["done"] is False

    fetched = await client.get(f"/api/v1/tasks/{task['id']}")
    assert fetched.status_code == 200
    assert fetched.json()["id"] == task["id"]

    updated = await client.patch(
        f"/api/v1/tasks/{task['id']}",
        json={"title": "Temă editată", "importance": 3, "done": True},
    )
    assert updated.status_code == 200
    body = updated.json()
    assert body["title"] == "Temă editată"
    assert body["importance"] == 3
    assert body["done"] is True

    deleted = await client.delete(f"/api/v1/tasks/{task['id']}")
    assert deleted.status_code == 204
    missing = await client.get(f"/api/v1/tasks/{task['id']}")
    assert missing.status_code == 404
    assert missing.json()["detail"] == "Task not found"


async def test_task_filters(client, register_user) -> None:
    await register_user()
    future = await create_task(client, title="Examen viitor", kind="exam")
    past = await create_task(
        client,
        title="Temă restantă",
        kind="homework",
        due_date=(date.today() - timedelta(days=2)).isoformat(),
    )
    done = await create_task(client, title="Sarcină finalizată", kind="other")
    await client.patch(f"/api/v1/tasks/{done['id']}", json={"done": True})

    remaining = await client.get("/api/v1/tasks", params={"status": "remaining"})
    assert remaining.status_code == 200
    assert {item["id"] for item in remaining.json()} == {future["id"], past["id"]}

    completed = await client.get("/api/v1/tasks", params={"status": "done"})
    assert {item["id"] for item in completed.json()} == {done["id"]}

    late = await client.get("/api/v1/tasks", params={"status": "late"})
    assert {item["id"] for item in late.json()} == {past["id"]}

    exams = await client.get("/api/v1/tasks", params={"kind": "exam"})
    assert {item["id"] for item in exams.json()} == {future["id"]}

    searched = await client.get("/api/v1/tasks", params={"q": "restant"})
    assert {item["id"] for item in searched.json()} == {past["id"]}


async def test_task_validation_returns_standard_422(client, register_user) -> None:
    await register_user()
    cases = [
        {"title": "X", "kind": "exam", "due_date": "2026-01-10", "importance": 2, "minutes": 0},
        {"title": "X", "kind": "exam", "due_date": "2026-01-10", "importance": 4, "minutes": 10},
        {"title": "X", "kind": "unknown", "due_date": "2026-01-10", "importance": 2, "minutes": 10},
        {"title": "   ", "kind": "exam", "due_date": "2026-01-10", "importance": 2, "minutes": 10},
        {"title": "X", "kind": "exam", "due_date": "not-a-date", "importance": 2, "minutes": 10},
    ]
    for payload in cases:
        response = await client.post("/api/v1/tasks", json=payload)
        assert response.status_code == 422, payload
        assert isinstance(response.json()["detail"], list)


async def test_task_patch_rejects_explicit_null(client, register_user) -> None:
    await register_user()
    task = await create_task(client)

    for payload in ({"done": None}, {"title": None}, {"minutes": None}):
        response = await client.patch(f"/api/v1/tasks/{task['id']}", json=payload)
        assert response.status_code == 422, payload
        assert isinstance(response.json()["detail"], list)

    unchanged = await client.get(f"/api/v1/tasks/{task['id']}")
    assert unchanged.json()["done"] is False
    assert unchanged.json()["title"] == "Temă de matematică"


async def test_import_bac_skips_duplicates_per_user(client, register_user) -> None:
    await register_user(email="a@example.com")
    catalog = await client.get("/api/v1/catalog")
    assert catalog.status_code == 200
    works = catalog.json()
    assert len(works) == 14
    assert works[0]["title"] == "Amintiri din copilărie"
    title = works[0]["title"]

    first = await client.post(
        "/api/v1/tasks/import-bac",
        json={"titles": [title, "Operă inexistentă"], "due_date": "2026-02-01"},
    )
    assert first.status_code == 200
    assert first.json() == {"added": 1, "skipped": 1}

    second = await client.post(
        "/api/v1/tasks/import-bac",
        json={"titles": [title, "Operă inexistentă"], "due_date": "2026-02-01"},
    )
    assert second.json() == {"added": 0, "skipped": 2}

    tasks = await client.get("/api/v1/tasks", params={"kind": "bac_work"})
    assert len(tasks.json()) == 1
    assert tasks.json()[0]["title"] == title

    async with make_client() as other:
        await register(other, email="b@example.com")
        other_import = await other.post(
            "/api/v1/tasks/import-bac",
            json={"titles": [title], "due_date": "2026-02-01"},
        )
        assert other_import.json() == {"added": 1, "skipped": 0}


async def test_catalog_requires_authentication(client) -> None:
    response = await client.get("/api/v1/catalog")
    assert response.status_code == 401
