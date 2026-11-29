from dataclasses import replace
from datetime import date, timedelta

import pytest

from app.services.scheduler import (
    SchedulerSettings,
    SchedulerTask,
    compute_feasibility,
    detect_late,
    schedule_ab,
)

BAZA = date(2026, 1, 5)


def feasible_tasks() -> list[SchedulerTask]:
    return [
        SchedulerTask(1, "Examen economie", "exam", BAZA + timedelta(days=2), 1, 150),
        SchedulerTask(2, "Temă statistică", "homework", BAZA + timedelta(days=3), 2, 150),
        SchedulerTask(3, "Examen drept", "exam", BAZA + timedelta(days=4), 3, 240),
    ]


def overloaded_tasks() -> list[SchedulerTask]:
    return [
        SchedulerTask(1, "Examen fizică", "exam", BAZA + timedelta(days=2), 3, 200),
        SchedulerTask(2, "Temă română", "homework", BAZA + timedelta(days=3), 2, 200),
        SchedulerTask(3, "Operă Ion", "bac_work", BAZA + timedelta(days=1), 1, 100),
    ]


def default_settings(**overrides) -> SchedulerSettings:
    values = {
        "start_date": BAZA,
        "days": 5,
        "start_minute": 16 * 60,
        "daily_minutes": 120,
        "block_minutes": 45,
        "break_minutes": 5,
    }
    values.update(overrides)
    return SchedulerSettings(**values)


def test_feasible_example_matches_notebook() -> None:
    result = schedule_ab(feasible_tasks(), default_settings())

    assert result.feasible is True
    assert [
        (row.deadline, row.demand, row.capacity, row.deficit, row.ok) for row in result.feasibility
    ] == [
        (BAZA + timedelta(days=2), 150, 360, 0, True),
        (BAZA + timedelta(days=3), 300, 480, 0, True),
        (BAZA + timedelta(days=4), 540, 600, 0, True),
    ]
    assert result.pending == []
    assert detect_late(result.days) == []

    first_day = result.days[0].blocks
    assert [
        (block.start, block.minutes, block.task.title if block.task else None)
        for block in first_day
    ] == [
        (960, 45, "Examen economie"),
        (1005, 5, None),
        (1010, 45, "Examen economie"),
        (1055, 5, None),
        (1060, 20, "Examen economie"),
    ]
    assert [
        (block.start, block.minutes, block.task.title if block.task else None)
        for block in result.days[1].blocks
    ] == [
        (960, 40, "Examen economie"),
        (1000, 5, None),
        (1005, 45, "Temă statistică"),
        (1050, 5, None),
        (1055, 25, "Temă statistică"),
    ]

    per_task: dict[str, int] = {}
    for day in result.days:
        for block in day.blocks:
            if block.task is not None:
                per_task[block.task.title] = per_task.get(block.task.title, 0) + block.minutes
    assert per_task == {
        "Examen economie": 150,
        "Temă statistică": 150,
        "Examen drept": 240,
    }


def test_overloaded_example_matches_notebook() -> None:
    result = schedule_ab(overloaded_tasks(), default_settings())

    assert result.feasible is False
    assert [
        (row.deadline, row.demand, row.capacity, row.deficit, row.ok) for row in result.feasibility
    ] == [
        (BAZA + timedelta(days=1), 100, 240, 0, True),
        (BAZA + timedelta(days=2), 300, 360, 0, True),
        (BAZA + timedelta(days=3), 500, 480, 20, False),
    ]

    first_study = next(block for block in result.days[0].blocks if block.task is not None)
    assert first_study.task is not None
    assert first_study.task.title == "Examen fizică"

    assert result.pending == []
    late = detect_late(result.days)
    assert len(late) == 1
    assert late[0].task.title == "Operă Ion"
    assert late[0].last_day == BAZA + timedelta(days=4)
    assert late[0].days_late == 3

    late_blocks = [
        (day.day, block.task.title)
        for day in result.days
        for block in day.blocks
        if block.task is not None and block.task.title == "Operă Ion"
    ]
    assert late_blocks == [
        (BAZA + timedelta(days=3), "Operă Ion"),
        (BAZA + timedelta(days=4), "Operă Ion"),
        (BAZA + timedelta(days=4), "Operă Ion"),
    ]
    assert all(day > BAZA + timedelta(days=1) for day, _ in late_blocks)


def test_splits_breaks_and_daily_budget_include_breaks() -> None:
    result = schedule_ab(feasible_tasks(), default_settings())

    for day in result.days:
        study = sum(block.minutes for block in day.blocks if block.task is not None)
        pause = sum(block.minutes for block in day.blocks if block.task is None)
        assert study + pause <= 120
        assert pause % 5 == 0
        for block in day.blocks:
            assert block.start >= 960
            assert block.end <= 1080

    assert any(
        block.task is not None and block.minutes < 45 for day in result.days for block in day.blocks
    )


def test_pending_remainder() -> None:
    task = SchedulerTask(1, "Sarcină lungă", "other", BAZA + timedelta(days=20), 2, 300)
    result = schedule_ab([task], default_settings(days=1))

    assert result.pending == [(task, 190)]
    day = result.days[0]
    assert sum(block.minutes for block in day.blocks if block.task is not None) == 110
    assert sum(block.minutes for block in day.blocks if block.task is None) == 10
    assert any(block.task is not None and block.minutes == 20 for block in day.blocks)


def test_empty_and_all_done_tasks() -> None:
    empty = schedule_ab([], default_settings())
    assert empty.feasible is True
    assert empty.feasibility == []
    assert empty.pending == []
    assert len(empty.days) == 5
    assert all(day.blocks == () for day in empty.days)
    assert detect_late(empty.days) == []

    done_tasks = [replace(task, done=True) for task in feasible_tasks()]
    done = schedule_ab(done_tasks, default_settings())
    assert done.feasible is True
    assert done.feasibility == []
    assert done.pending == []
    assert all(day.blocks == () for day in done.days)


def test_compute_feasibility_ignores_done_tasks() -> None:
    tasks = feasible_tasks()
    done_task = replace(tasks[0], done=True)
    report = compute_feasibility([done_task, tasks[1], tasks[2]], BAZA, 5, 120)
    assert [row.deadline for row in report] == [BAZA + timedelta(days=3), BAZA + timedelta(days=4)]
    assert report[0].demand == 150
    assert report[1].demand == 390


@pytest.mark.parametrize(
    "overrides",
    [
        {"days": 0},
        {"days": 32},
        {"start_minute": -1},
        {"start_minute": 1440},
        {"daily_minutes": 0},
        {"start_minute": 1439, "daily_minutes": 2},
        {"block_minutes": 0},
        {"block_minutes": 241},
        {"break_minutes": -1},
        {"break_minutes": 121},
        {"start_date": date.max, "days": 2},
    ],
)
def test_validation_bounds(overrides: dict) -> None:
    with pytest.raises(ValueError):
        schedule_ab(feasible_tasks(), default_settings(**overrides))


def test_validation_boundaries_are_accepted() -> None:
    result = schedule_ab(
        [],
        default_settings(
            days=31,
            start_minute=1439,
            daily_minutes=1,
            block_minutes=240,
            break_minutes=120,
        ),
    )
    assert len(result.days) == 31
