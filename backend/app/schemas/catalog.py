from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class BacWorkOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    author: str
    minutes: int


class ImportBacRequest(BaseModel):
    titles: list[str] = Field(min_length=1, max_length=50)
    due_date: date

    @field_validator("titles")
    @classmethod
    def _clean_titles(cls, value: list[str]) -> list[str]:
        cleaned = [title.strip() for title in value]
        if any(not title for title in cleaned):
            raise ValueError("Titlurile nu pot fi goale.")
        return cleaned


class ImportBacResponse(BaseModel):
    added: int
    skipped: int
