from dataclasses import dataclass
from datetime import date, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.task import Task
from app.models.user import User
from app.schemas.plan import PlanGenerateRequest
from app.services.plans import generate_plan


@dataclass(frozen=True)
class SampleTask:
    title: str
    kind: str
    due_offset: int
    importance: int
    minutes: int
    done: bool = False


SAMPLE_TASKS: tuple[SampleTask, ...] = (
    SampleTask("Examen Matematică", "exam", 2, 3, 120),
    SampleTask("Temă Informatică — sortare", "homework", 3, 2, 60),
    SampleTask("Referat Istorie", "other", 6, 1, 45),
    SampleTask("Recapitulare „Luceafărul”", "bac_work", 4, 3, 90),
    SampleTask("Recapitulare „Enigma Otiliei”", "bac_work", 7, 2, 100),
    SampleTask("Recapitulare „Moara cu noroc”", "bac_work", -1, 3, 90),
    SampleTask("Recapitulare „Ion”", "bac_work", -3, 2, 120, done=True),
    SampleTask("Temă Română — eseu", "homework", -5, 2, 50, done=True),
)


async def seed_test_data(session: AsyncSession, user: User) -> None:
    today = date.today()
    session.add_all(
        [
            Task(
                user_id=user.id,
                title=item.title,
                kind=item.kind,
                due_date=today + timedelta(days=item.due_offset),
                importance=item.importance,
                minutes=item.minutes,
                done=item.done,
            )
            for item in SAMPLE_TASKS
        ]
    )
    await session.flush()
    await generate_plan(
        session,
        user,
        PlanGenerateRequest(
            start_date=today,
            days=7,
            start_minute=9 * 60,
            daily_minutes=180,
            block_minutes=50,
            break_minutes=10,
        ),
        commit=False,
    )
