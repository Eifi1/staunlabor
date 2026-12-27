"""The experiment of the day: which exhibit each day shows, kept in the database.

The rule picks (``staunlabor.domain.daily_pick``), the table remembers (Marcel,
2026-12-25). A day is decided :data:`AHEAD` days before it comes and then
stands, whatever ships in between: a post about a day can be prepared, and a day
already shown never changes, however the exhibits' topics or start days do.

* **Who decides the days:** the daily call (``accounts.jobs_deps``), and any
  request that finds one missing, so a call that failed costs nothing.
* **What the public sees:** today and the days before it, never the days to come.
* **What an admin may do:** see the days to come and give one another exhibit. An
  exhibit planned for a later day already changes places with it.

What this module deliberately does not do: touch a day that has begun. When the
database does not answer, the page reckons the day itself (``daily.ts``); a day
an admin changed may then show the rule's exhibit instead.
"""

from __future__ import annotations

import logging
import time
from datetime import UTC, date, datetime, timedelta
from typing import Annotated, Any
from zoneinfo import ZoneInfo

from eifi1_server_kit.auth.router import AuthDeps, account_request_window, app_admin
from eifi1_server_kit.database import Database
from eifi1_server_kit.database.dependencies import RequestSession
from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from staunlabor.domain.daily_pick import catalogue, next_exhibit
from staunlabor.models import DailyExhibit
from staunlabor.security import limit_run

logger = logging.getLogger(__name__)

#: Whose calendar a day is: one day, one exhibit, whoever asks from wherever.
ZONE = ZoneInfo("Europe/Zurich")
#: How many days after today are decided.
AHEAD = 14
#: How many days before today the overview shows.
PAST = 7
#: How long a process keeps the public answer, as the checks' list.
KEEP_S = 60.0


class DayOut(BaseModel):
    model_config = ConfigDict(frozen=True)

    day: date
    exhibit: str


class DailyOut(BaseModel):
    today: DayOut
    #: The days before, the latest first; fewer in the first week.
    past: list[DayOut]


class PlannedOut(DayOut):
    #: Whether an admin chose it, not the rule.
    chosen: bool


class PlanOut(BaseModel):
    #: Today and the days decided after it.
    days: list[PlannedOut]


class ChoiceIn(BaseModel):
    exhibit: str = Field(min_length=1, max_length=32)


def today() -> date:
    return datetime.now(ZONE).date()


async def _days(session: AsyncSession, first: date, last: date) -> list[DailyExhibit]:
    found = await session.execute(
        select(DailyExhibit)
        .where(DailyExhibit.day >= first, DailyExhibit.day <= last)
        .order_by(DailyExhibit.day)
        .execution_options(populate_existing=True)
    )
    return list(found.scalars())


async def plan(session: AsyncSession, now: date) -> int:
    """Decide the days from ``now`` to :data:`AHEAD` days on that are not yet, and
    say how many were. Two processes at once decide alike, and the first one's
    row stands (``ON CONFLICT DO NOTHING``)."""
    known = [(row.day, row.exhibit) for row in (await session.execute(select(DailyExhibit))).scalars()]
    taken = {day for day, _ in known}
    site = catalogue()
    shown = [*((monday, exhibit) for monday, exhibit in site.weeks), *known]
    fresh = []
    for day in (now + timedelta(days=n) for n in range(AHEAD + 1)):
        if day not in taken:
            exhibit = next_exhibit(site.members, shown, day)
            shown.append((day, exhibit))
            fresh.append({"day": day, "exhibit": exhibit, "decided_at": datetime.now(UTC)})
    if fresh:
        await session.execute(insert(DailyExhibit).values(fresh).on_conflict_do_nothing())
    return len(fresh)


async def plan_quietly(database: Database) -> None:
    """The daily call's part, in a transaction of its own: a failure is logged and
    stops none of the call's other jobs, since the next request makes up for it."""
    try:
        async with database.sessions() as session, session.begin():
            decided = await plan(session, today())
        logger.info("experiment of the day: %d days decided", decided)
    except Exception:
        logger.exception("experiment of the day: no day decided")


async def _public(session: AsyncSession, now: date) -> DailyOut:
    rows = await _days(session, now - timedelta(days=PAST), now)
    if not rows or rows[-1].day != now:
        await plan(session, now)
        rows = await _days(session, now - timedelta(days=PAST), now)
    days = [DayOut(day=row.day, exhibit=row.exhibit) for row in rows]
    return DailyOut(today=days[-1], past=days[-2::-1])


async def _planned(session: AsyncSession, now: date) -> PlanOut:
    await plan(session, now)
    rows = await _days(session, now, now + timedelta(days=AHEAD))
    return PlanOut(days=[PlannedOut(day=row.day, exhibit=row.exhibit, chosen=row.chosen) for row in rows])


async def _choose(session: AsyncSession, now: date, day: date, exhibit: str, admin_id: int) -> None:
    """Give ``day`` the exhibit; one planned for another day to come changes places."""
    if not now < day <= now + timedelta(days=AHEAD):
        raise ValueError(f"only the {AHEAD} days after today can be changed")
    if not any(member.exhibit == exhibit and member.since <= day for member in catalogue().members):
        raise ValueError(f"no exhibit {exhibit!r} on {day}")
    await plan(session, now)
    rows = {row.day: row for row in await _days(session, now, now + timedelta(days=AHEAD))}
    if rows[now].exhibit == exhibit:
        raise ValueError(f"{exhibit!r} is today's")
    row = rows[day]
    if row.exhibit == exhibit:
        return
    stamp = datetime.now(UTC)
    for other in rows.values():
        if other.exhibit == exhibit:
            other.exhibit, other.chosen, other.chosen_by_id, other.decided_at = row.exhibit, True, admin_id, stamp
    row.exhibit, row.chosen, row.chosen_by_id, row.decided_at = exhibit, True, admin_id, stamp
    await session.flush()


class _Kept:
    """The public answer, kept :data:`KEEP_S` per process and never past its day."""

    def __init__(self) -> None:
        self.value: DailyOut | None = None
        self.at = 0.0

    def fresh(self, now: date) -> DailyOut | None:
        if self.value is not None and self.value.today.day == now and time.monotonic() - self.at < KEEP_S:
            return self.value
        return None

    def keep(self, value: DailyOut) -> None:
        self.value, self.at = value, time.monotonic()


def daily_exhibit_router(accounts: AuthDeps) -> APIRouter:
    """``GET /experiments/daily`` for every visitor, and an admin's
    ``GET /admin/experiments/daily`` and ``PUT /admin/experiments/daily/{day}``."""
    router = APIRouter(tags=["experiments"])
    kept = _Kept()

    @router.get("/experiments/daily", response_model=DailyOut, dependencies=[Depends(limit_run)])
    async def daily(session: RequestSession) -> DailyOut:
        now = today()
        value = kept.fresh(now)
        if value is None:
            value = await _public(session, now)
            kept.keep(value)
        return value

    # The admin's two spend the account window, as every admin route does.
    budget = [Depends(account_request_window(accounts))]

    @router.get("/admin/experiments/daily", response_model=PlanOut, dependencies=budget)
    async def planned(session: RequestSession, _user: Annotated[Any, Depends(app_admin)]) -> PlanOut:
        return await _planned(session, today())

    @router.put("/admin/experiments/daily/{day}", response_model=PlanOut, dependencies=budget)
    async def choose(
        day: date, choice: ChoiceIn, session: RequestSession, user: Annotated[Any, Depends(app_admin)]
    ) -> PlanOut:
        now = today()
        await _choose(session, now, day, choice.exhibit, user.id)
        return await _planned(session, now)

    return router
