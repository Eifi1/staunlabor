"""the days' exhibits: which one each day shows

Revision ID: 0006
Revises: 0005
Create Date: 2026-12-25

One row per day of the experiment of the day: ``staunlabor.models.DailyExhibit``,
decided two weeks ahead and kept as the log of what was shown
(``staunlabor/daily_exhibit.py``). Written by hand;
``tests/api/test_migrations.py`` holds it to the models. An admin's choice
outlives the account (``SET NULL``).
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0006"
down_revision: str | None = "0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "daily_exhibits",
        sa.Column("day", sa.Date(), nullable=False),
        sa.Column("exhibit", sa.String(length=32), nullable=False),
        sa.Column("decided_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("chosen", sa.Boolean(), nullable=False),
        sa.Column("chosen_by_id", sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(
            ["chosen_by_id"], ["users.id"], name=op.f("fk_daily_exhibits_chosen_by_id_users"), ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("day", name=op.f("pk_daily_exhibits")),
    )
    op.create_index(op.f("ix_daily_exhibits_chosen_by_id"), "daily_exhibits", ["chosen_by_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_daily_exhibits_chosen_by_id"), table_name="daily_exhibits")
    op.drop_table("daily_exhibits")
