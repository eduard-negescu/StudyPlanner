async def test_smoke_register_login_me_task_and_plan(client) -> None:
    registered = await client.post(
        "/api/v1/auth/register",
        json={"email": "smoke@example.com", "password": "password123", "display_name": "Smoke"},
    )
    assert registered.status_code == 201

    logged_in = await client.post(
        "/api/v1/auth/login",
        json={"email": "smoke@example.com", "password": "password123"},
    )
    assert logged_in.status_code == 200

    me = await client.get("/api/v1/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == "smoke@example.com"

    task = await client.post(
        "/api/v1/tasks",
        json={
            "title": "Examen final",
            "kind": "exam",
            "due_date": "2026-01-07",
            "importance": 3,
            "minutes": 120,
        },
    )
    assert task.status_code == 201

    import_response = await client.post(
        "/api/v1/tasks/import-bac",
        json={"titles": ["Ion"], "due_date": "2026-01-08"},
    )
    assert import_response.status_code == 200
    assert import_response.json() == {"added": 1, "skipped": 0}

    plan = await client.post(
        "/api/v1/plans",
        json={
            "start_date": "2026-01-05",
            "days": 5,
            "start_minute": 960,
            "daily_minutes": 120,
            "block_minutes": 45,
            "break_minutes": 5,
        },
    )
    assert plan.status_code == 201
    body = plan.json()
    assert body["feasible"] is True
    assert body["total_study_minutes"] > 0
    assert len(body["schedule"]) == 5
