from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, Response, status
from sqlalchemy import select

from app.core.deps import CurrentUser, SessionDep
from app.models.plan import Plan
from app.schemas.plan import PlanDetail, PlanGenerateRequest, PlanSummary
from app.services.plans import (
    generate_plan,
    get_plan_detail,
    list_plans,
    plan_to_detail,
    plan_to_summary,
)

router = APIRouter(prefix="/plans", tags=["plans"])


@router.post("", response_model=PlanDetail, status_code=status.HTTP_201_CREATED)
async def create_plan(
    payload: PlanGenerateRequest, user: CurrentUser, session: SessionDep
) -> PlanDetail:
    return await generate_plan(session, user, payload)


@router.get("", response_model=list[PlanSummary])
async def get_plans(
    user: CurrentUser,
    session: SessionDep,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[PlanSummary]:
    plans = await list_plans(session, user.id, limit, offset)
    return [plan_to_summary(plan) for plan in plans]


@router.get("/{plan_id}", response_model=PlanDetail)
async def get_plan(plan_id: UUID, user: CurrentUser, session: SessionDep) -> PlanDetail:
    plan = await get_plan_detail(session, user.id, plan_id)
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")
    return plan_to_detail(plan)


@router.delete("/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_plan(plan_id: UUID, user: CurrentUser, session: SessionDep) -> Response:
    plan = await session.scalar(select(Plan).where(Plan.id == plan_id, Plan.user_id == user.id))
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")
    await session.delete(plan)
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
