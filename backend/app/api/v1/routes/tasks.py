from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, Response, status
from sqlalchemy import select

from app.core.deps import CurrentUser, SessionDep
from app.models.bac_work import BacWork
from app.models.task import Task
from app.schemas.catalog import ImportBacRequest, ImportBacResponse
from app.schemas.task import TaskCreate, TaskKind, TaskOut, TaskStatus, TaskUpdate

router = APIRouter(prefix="/tasks", tags=["tasks"])


async def _get_owned_task(session: SessionDep, user_id: UUID, task_id: UUID) -> Task:
    task = await session.scalar(select(Task).where(Task.id == task_id, Task.user_id == user_id))
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return task


@router.get("", response_model=list[TaskOut])
async def list_tasks(
    user: CurrentUser,
    session: SessionDep,
    task_status: Annotated[TaskStatus, Query(alias="status")] = TaskStatus.all,
    kind: Annotated[TaskKind | None, Query()] = None,
    q: Annotated[str | None, Query(max_length=200)] = None,
) -> list[Task]:
    statement = select(Task).where(Task.user_id == user.id)
    if task_status == TaskStatus.remaining:
        statement = statement.where(Task.done.is_(False))
    elif task_status == TaskStatus.done:
        statement = statement.where(Task.done.is_(True))
    elif task_status == TaskStatus.late:
        statement = statement.where(Task.done.is_(False), Task.due_date < date.today())
    if kind is not None:
        statement = statement.where(Task.kind == kind.value)
    if q:
        cleaned = q.strip()
        if cleaned:
            statement = statement.where(Task.title.ilike(f"%{cleaned}%"))
    statement = statement.order_by(Task.due_date, Task.created_at, Task.id)
    return list((await session.scalars(statement)).all())


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(payload: TaskCreate, user: CurrentUser, session: SessionDep) -> Task:
    task = Task(
        user_id=user.id,
        title=payload.title,
        kind=payload.kind.value,
        due_date=payload.due_date,
        importance=payload.importance,
        minutes=payload.minutes,
    )
    session.add(task)
    await session.flush()
    await session.refresh(task)
    await session.commit()
    return task


@router.post("/import-bac", response_model=ImportBacResponse)
async def import_bac(
    payload: ImportBacRequest, user: CurrentUser, session: SessionDep
) -> ImportBacResponse:
    catalog = (
        await session.scalars(select(BacWork).where(BacWork.title.in_(payload.titles)))
    ).all()
    works = {work.title: work for work in catalog}
    existing = set(
        (
            await session.scalars(
                select(Task.title).where(
                    Task.user_id == user.id,
                    Task.kind == TaskKind.bac_work.value,
                    Task.title.in_(payload.titles),
                )
            )
        ).all()
    )

    added = 0
    skipped = 0
    for title in payload.titles:
        work = works.get(title)
        if work is None or title in existing:
            skipped += 1
            continue
        session.add(
            Task(
                user_id=user.id,
                title=work.title,
                kind=TaskKind.bac_work.value,
                due_date=payload.due_date,
                importance=2,
                minutes=work.minutes,
            )
        )
        existing.add(title)
        added += 1

    await session.commit()
    return ImportBacResponse(added=added, skipped=skipped)


@router.get("/{task_id}", response_model=TaskOut)
async def get_task(task_id: UUID, user: CurrentUser, session: SessionDep) -> Task:
    return await _get_owned_task(session, user.id, task_id)


@router.patch("/{task_id}", response_model=TaskOut)
async def update_task(
    task_id: UUID, payload: TaskUpdate, user: CurrentUser, session: SessionDep
) -> Task:
    task = await _get_owned_task(session, user.id, task_id)
    updates = payload.model_dump(exclude_unset=True)
    if updates.get("kind") is not None:
        updates["kind"] = payload.kind.value
    for field, value in updates.items():
        setattr(task, field, value)
    await session.flush()
    await session.refresh(task)
    await session.commit()
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(task_id: UUID, user: CurrentUser, session: SessionDep) -> Response:
    task = await _get_owned_task(session, user.id, task_id)
    await session.delete(task)
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
