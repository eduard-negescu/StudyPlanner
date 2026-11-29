"""seed bac works

Revision ID: 0002_seed_bac_works
Revises: 0001_initial
Create Date: 2026-11-29

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op
from app.data.bac_works import BAC_WORKS

revision: str = "0002_seed_bac_works"
down_revision: str | None = "0001_initial"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

bac_works = sa.table(
    "bac_works",
    sa.column("title", sa.String),
    sa.column("author", sa.String),
    sa.column("minutes", sa.Integer),
)


def upgrade() -> None:
    op.bulk_insert(
        bac_works,
        [
            {"title": title, "author": author, "minutes": minutes}
            for title, author, minutes in BAC_WORKS
        ],
    )


def downgrade() -> None:
    op.execute(
        bac_works.delete().where(bac_works.c.title.in_([title for title, _, _ in BAC_WORKS]))
    )
