from fastapi import APIRouter
from sqlalchemy import select

from app.core.deps import CurrentUser, SessionDep
from app.models.bac_work import BacWork
from app.schemas.catalog import BacWorkOut

router = APIRouter(prefix="/catalog", tags=["catalog"])


@router.get("", response_model=list[BacWorkOut])
async def list_catalog(user: CurrentUser, session: SessionDep) -> list[BacWork]:
    del user
    statement = select(BacWork).order_by(BacWork.title)
    return list((await session.scalars(statement)).all())
