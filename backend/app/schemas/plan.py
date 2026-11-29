from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.task import TaskKind


class FeasibilityRow(BaseModel):
    deadline: date
    demand: int
    capacity: int
    deficit: int
    ok: bool


class PendingTask(BaseModel):
    id: UUID | None
    title: str
    kind: TaskKind
    due_date: date
    importance: int
    minutes: int
    remaining: int


class PlanGenerateRequest(BaseModel):
    start_date: date
    days: int = Field(ge=1, le=31)
    start_minute: int = Field(ge=0, le=1439)
    daily_minutes: int = Field(ge=1, le=1440)
    block_minutes: int = Field(ge=1, le=240)
    break_minutes: int = Field(ge=0, le=120)

    @model_validator(mode="after")
    def _validate_horizon(self) -> "PlanGenerateRequest":
        if self.daily_minutes > 1440 - self.start_minute:
            raise ValueError(
                "Bugetul zilnic trebuie să fie pozitiv, iar sesiunea să se termine până la miezul nopții."
            )
        if (date.max - self.start_date).days < self.days - 1:
            raise ValueError("Intervalul depășește ultima dată acceptată.")
        return self


class PlanBlockOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    position: int
    start_minute: int
    minutes: int
    kind: Literal["study", "break"]
    task_id: UUID | None
    title_snapshot: str | None
    due_snapshot: date | None
    late: bool


class PlanDayOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    day: date
    position: int
    study_minutes: int
    break_minutes: int
    blocks: list[PlanBlockOut]


class PlanSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    strategy: Literal["ab"]
    start_date: date
    days: int
    start_minute: int
    daily_minutes: int
    block_minutes: int
    break_minutes: int
    feasible: bool
    total_study_minutes: int
    total_break_minutes: int
    late_count: int
    created_at: datetime


class PlanDetail(PlanSummary):
    feasibility: list[FeasibilityRow]
    pending: list[PendingTask]
    schedule: list[PlanDayOut]
