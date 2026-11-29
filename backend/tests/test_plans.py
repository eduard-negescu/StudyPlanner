from datetime import date
from uuid import uuid4


async def create_task(
    client, title: str, kind: str, due: str, importance: int, minutes: int
) -> dict:
    response = await client.post(
        "/api/v1/tasks",
        json={
            "title": title,
            "kind": kind,
            "due_date": due,
            "importance": importance,
            "minutes": minutes,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def plan_payload(**overrides) -> dict:
    payload = {
        "start_date": "2026-01-05",
        "days": 5,
        "start_minute": 960,
        "daily_minutes": 120,
        "block_minutes": 45,
        "break_minutes": 5,
    }
    payload.update(overrides)
    return payload


async def seed_notebook_tasks(client) -> list[dict]:
    return [
        await create_task(client, "Examen economie", "exam", "2026-01-07", 1, 150),
        await create_task(client, "Temă statistică", "homework", "2026-01-08", 2, 150),
        await create_task(client, "Examen drept", "exam", "2026-01-09", 3, 240),
    ]


async def test_plan_create_list_detail_delete(client, register_user) -> None:
    await register_user()
    await seed_notebook_tasks(client)

    created = await client.post("/api/v1/plans", json=plan_payload())
    assert created.status_code == 201, created.text
    plan = created.json()
    assert plan["strategy"] == "ab"
    assert plan["feasible"] is True
    assert plan["days"] == 5
    assert plan["total_study_minutes"] == 540
    assert plan["total_break_minutes"] == 50
    assert plan["late_count"] == 0
    assert plan["pending"] == []
    assert len(plan["feasibility"]) == 3
    assert all(row["ok"] for row in plan["feasibility"])
    assert len(plan["schedule"]) == 5
    assert plan["schedule"][0]["day"] == "2026-01-05"
    assert plan["schedule"][0]["study_minutes"] == 110
    assert plan["schedule"][0]["break_minutes"] == 10
    assert plan["schedule"][0]["blocks"][0]["kind"] == "study"
    assert plan["schedule"][0]["blocks"][1]["kind"] == "break"

    listing = await client.get("/api/v1/plans")
    assert listing.status_code == 200
    summaries = listing.json()
    assert len(summaries) == 1
    assert summaries[0]["id"] == plan["id"]
    assert "schedule" not in summaries[0]

    detail = await client.get(f"/api/v1/plans/{plan['id']}")
    assert detail.status_code == 200
    assert detail.json()["schedule"] == plan["schedule"]

    deleted = await client.delete(f"/api/v1/plans/{plan['id']}")
    assert deleted.status_code == 204
    missing = await client.get(f"/api/v1/plans/{plan['id']}")
    assert missing.status_code == 404
    assert (await client.get("/api/v1/plans")).json() == []


async def test_plan_snapshot_survives_task_edit_and_delete(client, register_user) -> None:
    await register_user()
    task = await create_task(client, "Titlu original", "exam", "2026-01-07", 2, 60)

    created = await client.post("/api/v1/plans", json=plan_payload(days=3))
    assert created.status_code == 201, created.text
    plan = created.json()
    study_blocks = [
        block for day in plan["schedule"] for block in day["blocks"] if block["kind"] == "study"
    ]
    assert study_blocks
    assert all(block["task_id"] == task["id"] for block in study_blocks)
    assert all(block["title_snapshot"] == "Titlu original" for block in study_blocks)
    assert all(block["due_snapshot"] == "2026-01-07" for block in study_blocks)

    edited = await client.patch(
        f"/api/v1/tasks/{task['id']}",
        json={"title": "Titlu modificat", "due_date": "2026-02-01", "minutes": 120},
    )
    assert edited.status_code == 200

    after_edit = (await client.get(f"/api/v1/plans/{plan['id']}")).json()
    edited_study_blocks = [
        block
        for day in after_edit["schedule"]
        for block in day["blocks"]
        if block["kind"] == "study"
    ]
    assert all(block["task_id"] == task["id"] for block in edited_study_blocks)
    assert all(block["title_snapshot"] == "Titlu original" for block in edited_study_blocks)
    assert all(block["due_snapshot"] == "2026-01-07" for block in edited_study_blocks)

    deleted = await client.delete(f"/api/v1/tasks/{task['id']}")
    assert deleted.status_code == 204

    after_delete = await client.get(f"/api/v1/plans/{plan['id']}")
    assert after_delete.status_code == 200
    surviving = after_delete.json()
    surviving_study_blocks = [
        block
        for day in surviving["schedule"]
        for block in day["blocks"]
        if block["kind"] == "study"
    ]
    assert surviving_study_blocks
    assert all(block["task_id"] is None for block in surviving_study_blocks)
    assert all(block["title_snapshot"] == "Titlu original" for block in surviving_study_blocks)
    assert all(block["due_snapshot"] == "2026-01-07" for block in surviving_study_blocks)
    assert surviving["total_study_minutes"] == plan["total_study_minutes"]


async def test_plan_captures_pending_and_late(client, register_user) -> None:
    await register_user()
    await create_task(client, "Operă Ion", "bac_work", "2026-01-06", 1, 100)
    await create_task(client, "Examen fizică", "exam", "2026-01-07", 3, 200)
    await create_task(client, "Temă română", "homework", "2026-01-08", 2, 200)

    plan = (await client.post("/api/v1/plans", json=plan_payload())).json()
    assert plan["feasible"] is False
    assert plan["feasibility"][-1]["deficit"] == 20
    assert plan["late_count"] == 1
    late_blocks = [block for day in plan["schedule"] for block in day["blocks"] if block["late"]]
    assert late_blocks
    assert all(block["title_snapshot"] == "Operă Ion" for block in late_blocks)

    pending_plan = (
        await client.post(
            "/api/v1/plans",
            json=plan_payload(days=1, daily_minutes=60, block_minutes=45),
        )
    ).json()
    assert pending_plan["pending"]
    pending_titles = {item["title"] for item in pending_plan["pending"]}
    assert pending_titles


async def test_plan_validation(client, register_user) -> None:
    await register_user()
    cases = [
        plan_payload(days=0),
        plan_payload(days=32),
        plan_payload(start_minute=1440),
        plan_payload(daily_minutes=0),
        plan_payload(start_minute=1400, daily_minutes=60),
        plan_payload(block_minutes=0),
        plan_payload(block_minutes=241),
        plan_payload(break_minutes=-1),
        plan_payload(break_minutes=121),
        plan_payload(start_date=date.max.isoformat(), days=2),
    ]
    for payload in cases:
        response = await client.post("/api/v1/plans", json=payload)
        assert response.status_code == 422, payload
        assert isinstance(response.json()["detail"], list)


async def test_plan_not_found(client, register_user) -> None:
    await register_user()
    missing = await client.get(f"/api/v1/plans/{uuid4()}")
    assert missing.status_code == 404
    delete = await client.delete(f"/api/v1/plans/{uuid4()}")
    assert delete.status_code == 404


async def test_plan_endpoints_require_authentication(client) -> None:
    assert (await client.post("/api/v1/plans", json=plan_payload())).status_code == 401
    assert (await client.get("/api/v1/plans")).status_code == 401


async def test_plan_list_pagination(client, register_user) -> None:
    await register_user()
    for _ in range(3):
        response = await client.post("/api/v1/plans", json=plan_payload(days=1))
        assert response.status_code == 201
    page = await client.get("/api/v1/plans", params={"limit": 2, "offset": 1})
    assert page.status_code == 200
    assert len(page.json()) == 2
