"""Pure A+B study scheduler ported from ``algorithm/study_algorithm.ipynb``.

The combined strategy (section 4 of the notebook) computes a feasibility report
first and then orders tasks either by least-slack/earliest-deadline when the
whole horizon is feasible, or by importance when any deadline is overloaded.

Complexity: ``O(D x N log N + B)`` where ``D`` is the number of days, ``N`` the
number of active tasks and ``B`` the number of emitted blocks. The scheduler has
no database or FastAPI imports and its behaviour (sort keys, slack formula,
break budget, partial blocks, pending remainder and late detection) mirrors the
notebook exactly.
"""

from dataclasses import dataclass
from datetime import date, timedelta

MAX_DAYS = 31
MAX_MINUTE_OF_DAY = 1440
MAX_BLOCK_MINUTES = 240
MAX_BREAK_MINUTES = 120
MAX_TASK_MINUTES = 10080


@dataclass(frozen=True)
class SchedulerTask:
    id: int | str | None
    title: str
    kind: str
    due: date
    importance: int
    minutes: int
    done: bool = False

    def __post_init__(self) -> None:
        if not self.title.strip():
            raise ValueError("Introdu un titlu.")
        if self.importance not in (1, 2, 3):
            raise ValueError("Alege tipul și importanța.")
        if not 1 <= self.minutes <= MAX_TASK_MINUTES:
            raise ValueError("Durata trebuie să fie între 1 și 10 080 de minute.")


@dataclass(frozen=True)
class Block:
    start: int
    minutes: int
    task: SchedulerTask | None = None

    @property
    def end(self) -> int:
        return self.start + self.minutes


@dataclass(frozen=True)
class StudyDay:
    day: date
    blocks: tuple[Block, ...]


@dataclass(frozen=True)
class SchedulerSettings:
    start_date: date
    days: int
    start_minute: int
    daily_minutes: int
    block_minutes: int
    break_minutes: int


@dataclass(frozen=True)
class FeasibilityRow:
    deadline: date
    demand: int
    capacity: int
    deficit: int
    ok: bool


@dataclass(frozen=True)
class LateTask:
    task: SchedulerTask
    last_day: date
    days_late: int


@dataclass(frozen=True)
class ScheduleResult:
    days: list[StudyDay]
    pending: list[tuple[SchedulerTask, int]]
    feasibility: list[FeasibilityRow]
    feasible: bool


def study_capacity_until(deadline: date, day: date, daily_minutes: int) -> int:
    if deadline < day:
        return 0
    return (deadline - day).days * daily_minutes


def capacity_between(start: date, days: int, daily_minutes: int, deadline: date) -> int:
    capacity = 0
    for offset in range(days):
        day = start + timedelta(days=offset)
        if day > deadline:
            break
        capacity += daily_minutes
    return capacity


def compute_feasibility(
    tasks: list[SchedulerTask], start_date: date, days: int, daily_minutes: int
) -> list[FeasibilityRow]:
    active = [task for task in tasks if not task.done]
    report: list[FeasibilityRow] = []
    for deadline in sorted({task.due for task in active}):
        demand = sum(task.minutes for task in active if task.due <= deadline)
        capacity = capacity_between(start_date, days, daily_minutes, deadline)
        deficit = demand - capacity
        report.append(
            FeasibilityRow(
                deadline=deadline,
                demand=demand,
                capacity=capacity,
                deficit=max(0, deficit),
                ok=deficit <= 0,
            )
        )
    return report


def _validate_settings(settings: SchedulerSettings) -> None:
    if not 1 <= settings.days <= MAX_DAYS:
        raise ValueError("Alege între 1 și 31 de zile.")
    if (
        not 0 <= settings.start_minute < MAX_MINUTE_OF_DAY
        or not 1 <= settings.daily_minutes <= MAX_MINUTE_OF_DAY - settings.start_minute
    ):
        raise ValueError(
            "Bugetul zilnic trebuie să fie pozitiv, iar sesiunea să se termine până la miezul nopții."
        )
    if (
        not 1 <= settings.block_minutes <= MAX_BLOCK_MINUTES
        or not 0 <= settings.break_minutes <= MAX_BREAK_MINUTES
    ):
        raise ValueError("Un bloc poate avea 1-240 min, iar o pauză 0-120 min.")
    if (date.max - settings.start_date).days < settings.days - 1:
        raise ValueError("Intervalul depășește ultima dată acceptată.")


def _planifica(
    tasks: list[SchedulerTask],
    settings: SchedulerSettings,
    key_fn,
) -> tuple[list[StudyDay], list[tuple[SchedulerTask, int]]]:
    _validate_settings(settings)

    pending = {task: task.minutes for task in tasks if not task.done}
    schedule: list[StudyDay] = []
    for offset in range(settings.days):
        day = settings.start_date + timedelta(days=offset)
        ordered = sorted(pending, key=lambda task: key_fn(task, pending[task], day))
        blocks: list[Block] = []
        cursor = settings.start_minute
        end = settings.start_minute + settings.daily_minutes
        for task in ordered:
            while pending[task]:
                pause = settings.break_minutes if blocks else 0
                duration = min(settings.block_minutes, pending[task], end - cursor - pause)
                if duration <= 0:
                    break
                if pause:
                    blocks.append(Block(cursor, pause))
                    cursor += pause
                blocks.append(Block(cursor, duration, task))
                cursor += duration
                pending[task] -= duration
            if pending[task] == 0:
                del pending[task]
            if cursor + settings.break_minutes >= end:
                break
        schedule.append(StudyDay(day, tuple(blocks)))
    return schedule, list(pending.items())


def schedule_ab(tasks: list[SchedulerTask], settings: SchedulerSettings) -> ScheduleResult:
    report = compute_feasibility(tasks, settings.start_date, settings.days, settings.daily_minutes)
    feasible = all(row.ok for row in report)

    def key_fn(task: SchedulerTask, remaining: int, day: date) -> tuple:
        slack = study_capacity_until(task.due, day, settings.daily_minutes) - remaining
        if feasible:
            return (slack, -task.importance, task.due, task.minutes, task.id or 0)
        return (-task.importance, slack, task.due, task.minutes, task.id or 0)

    days, pending = _planifica(tasks, settings, key_fn)
    return ScheduleResult(days=days, pending=pending, feasibility=report, feasible=feasible)


def detect_late(plan: list[StudyDay]) -> list[LateTask]:
    final: dict[SchedulerTask, date] = {}
    for day in plan:
        for block in day.blocks:
            if block.task is not None:
                final[block.task] = day.day
    return [
        LateTask(task=task, last_day=last_day, days_late=(last_day - task.due).days)
        for task, last_day in final.items()
        if last_day > task.due
    ]
