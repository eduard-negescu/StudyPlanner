from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.plan import Plan, PlanBlock, PlanDay
from app.models.task import Task
from app.models.user import User
from app.schemas.plan import (
    FeasibilityRow,
    PendingTask,
    PlanBlockOut,
    PlanDayOut,
    PlanDetail,
    PlanGenerateRequest,
    PlanSummary,
)
from app.services.scheduler import (
    SchedulerSettings,
    SchedulerTask,
    detect_late,
    schedule_ab,
)


def _to_scheduler_task(task: Task) -> SchedulerTask:
    return SchedulerTask(
        id=str(task.id),
        title=task.title,
        kind=task.kind,
        due=task.due_date,
        importance=task.importance,
        minutes=task.minutes,
        done=task.done,
    )


async def generate_plan(
    session: AsyncSession, user: User, payload: PlanGenerateRequest, *, commit: bool = True
) -> PlanDetail:
    tasks = (
        await session.scalars(
            select(Task)
            .where(Task.user_id == user.id, Task.done.is_(False))
            .order_by(Task.due_date, Task.created_at, Task.id)
        )
    ).all()

    scheduler_tasks = [_to_scheduler_task(task) for task in tasks]
    settings = SchedulerSettings(
        start_date=payload.start_date,
        days=payload.days,
        start_minute=payload.start_minute,
        daily_minutes=payload.daily_minutes,
        block_minutes=payload.block_minutes,
        break_minutes=payload.break_minutes,
    )
    result = schedule_ab(scheduler_tasks, settings)

    total_study = 0
    total_break = 0
    for day in result.days:
        for block in day.blocks:
            if block.task is None:
                total_break += block.minutes
            else:
                total_study += block.minutes

    plan = Plan(
        user_id=user.id,
        strategy="ab",
        start_date=payload.start_date,
        days=payload.days,
        start_minute=payload.start_minute,
        daily_minutes=payload.daily_minutes,
        block_minutes=payload.block_minutes,
        break_minutes=payload.break_minutes,
        feasible=result.feasible,
        feasibility=[
            {
                "deadline": row.deadline.isoformat(),
                "demand": row.demand,
                "capacity": row.capacity,
                "deficit": row.deficit,
                "ok": row.ok,
            }
            for row in result.feasibility
        ],
        pending=[
            {
                "id": str(task.id) if task.id is not None else None,
                "title": task.title,
                "kind": task.kind,
                "due_date": task.due.isoformat(),
                "importance": task.importance,
                "minutes": task.minutes,
                "remaining": remaining,
            }
            for task, remaining in result.pending
        ],
        total_study_minutes=total_study,
        total_break_minutes=total_break,
        late_count=len(detect_late(result.days)),
    )
    session.add(plan)
    await session.flush()

    for day_position, day in enumerate(result.days):
        study_minutes = sum(block.minutes for block in day.blocks if block.task is not None)
        break_minutes = sum(block.minutes for block in day.blocks if block.task is None)
        plan_day = PlanDay(
            plan_id=plan.id,
            day=day.day,
            position=day_position,
            study_minutes=study_minutes,
            break_minutes=break_minutes,
        )
        plan_day.blocks_relation = [
            PlanBlock(
                position=block_position,
                start_minute=block.start,
                minutes=block.minutes,
                kind="study" if block.task is not None else "break",
                task_id=UUID(block.task.id)
                if block.task is not None and block.task.id is not None
                else None,
                title_snapshot=block.task.title if block.task is not None else None,
                due_snapshot=block.task.due if block.task is not None else None,
                late=block.task is not None and day.day > block.task.due,
            )
            for block_position, block in enumerate(day.blocks)
        ]
        session.add(plan_day)

    if commit:
        await session.commit()
    else:
        await session.flush()
    detail = await get_plan_detail(session, user.id, plan.id)
    if detail is None:
        raise RuntimeError("Plan snapshot disappeared after commit")
    return plan_to_detail(detail)


async def get_plan_detail(session: AsyncSession, user_id: UUID, plan_id: UUID) -> Plan | None:
    statement = (
        select(Plan)
        .where(Plan.id == plan_id, Plan.user_id == user_id)
        .options(selectinload(Plan.days_relation).selectinload(PlanDay.blocks_relation))
    )
    return await session.scalar(statement)


async def list_plans(session: AsyncSession, user_id: UUID, limit: int, offset: int) -> list[Plan]:
    statement = (
        select(Plan)
        .where(Plan.user_id == user_id)
        .order_by(Plan.created_at.desc(), Plan.id.desc())
        .limit(limit)
        .offset(offset)
    )
    return list((await session.scalars(statement)).all())


def plan_to_summary(plan: Plan) -> PlanSummary:
    return PlanSummary.model_validate(plan)


def plan_to_detail(plan: Plan) -> PlanDetail:
    return PlanDetail(
        id=plan.id,
        strategy=plan.strategy,
        start_date=plan.start_date,
        days=plan.days,
        start_minute=plan.start_minute,
        daily_minutes=plan.daily_minutes,
        block_minutes=plan.block_minutes,
        break_minutes=plan.break_minutes,
        feasible=plan.feasible,
        total_study_minutes=plan.total_study_minutes,
        total_break_minutes=plan.total_break_minutes,
        late_count=plan.late_count,
        created_at=plan.created_at,
        feasibility=[FeasibilityRow(**row) for row in plan.feasibility],
        pending=[PendingTask(**row) for row in plan.pending],
        schedule=[
            PlanDayOut(
                id=day.id,
                day=day.day,
                position=day.position,
                study_minutes=day.study_minutes,
                break_minutes=day.break_minutes,
                blocks=[PlanBlockOut.model_validate(block) for block in day.blocks_relation],
            )
            for day in plan.days_relation
        ],
    )
