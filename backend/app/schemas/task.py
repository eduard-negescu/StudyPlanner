from datetime import date, datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class TaskKind(StrEnum):
    exam = "exam"
    homework = "homework"
    other = "other"
    bac_work = "bac_work"


class TaskStatus(StrEnum):
    all = "all"
    remaining = "remaining"
    done = "done"
    late = "late"


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    kind: TaskKind
    due_date: date
    importance: int = Field(default=2, ge=1, le=3)
    minutes: int = Field(ge=1, le=10080)

    @field_validator("title")
    @classmethod
    def _clean_title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Introdu un titlu.")
        return cleaned


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=300)
    kind: TaskKind | None = None
    due_date: date | None = None
    importance: int | None = Field(default=None, ge=1, le=3)
    minutes: int | None = Field(default=None, ge=1, le=10080)
    done: bool | None = None

    @field_validator("title")
    @classmethod
    def _clean_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Introdu un titlu.")
        return cleaned

    @model_validator(mode="after")
    def _reject_explicit_nulls(self) -> "TaskUpdate":
        for field in self.model_fields_set:
            if getattr(self, field) is None:
                raise ValueError(f"Câmpul {field} nu poate fi gol.")
        return self


class TaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    kind: TaskKind
    due_date: date
    importance: int
    minutes: int
    done: bool
    created_at: datetime
    updated_at: datetime
