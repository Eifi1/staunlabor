"""The experiment of the day, on PostgreSQL: decided two weeks ahead, kept as the
log of what was shown, public up to today, and an admin's to change after it."""

from __future__ import annotations

from datetime import date, timedelta

import pytest
from httpx import AsyncClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from staunlabor import daily_exhibit
from staunlabor.models import DailyExhibit
from tests.api.helpers import API, bearer, first_admin, join
from tests.conftest import JOBS_TOKEN

pytestmark = pytest.mark.api

DAILY = f"{API}/experiments/daily"
ADMIN = f"{API}/admin/experiments/daily"
TODAY = date(2027, 3, 10)


class Calendar:
    def __init__(self) -> None:
        self.day = TODAY


@pytest.fixture
def calendar(monkeypatch: pytest.MonkeyPatch) -> Calendar:
    kept = Calendar()
    monkeypatch.setattr(daily_exhibit, "today", lambda: kept.day)
    return kept


async def _rows(session: AsyncSession) -> list[tuple[date, str]]:
    session.expunge_all()
    found = await session.execute(select(DailyExhibit).order_by(DailyExhibit.day))
    return [(row.day, row.exhibit) for row in found.scalars()]


async def test_the_first_visitor_gets_today_s_exhibit_and_two_weeks_are_decided(
    accounts: AsyncClient, session: AsyncSession, calendar: Calendar
) -> None:
    answer = await accounts.get(DAILY)
    assert answer.status_code == 200, answer.text
    rows = await _rows(session)
    assert [day for day, _ in rows] == [TODAY + timedelta(days=n) for n in range(15)]
    assert len({exhibit for _, exhibit in rows}) == 15
    assert answer.json() == {"today": {"day": "2027-03-10", "exhibit": rows[0][1]}, "past": []}


async def test_a_new_day_shows_what_was_decided_for_it_and_lists_the_days_before(
    accounts: AsyncClient, session: AsyncSession, calendar: Calendar
) -> None:
    await accounts.get(DAILY)
    decided = dict(await _rows(session))
    calendar.day = TODAY + timedelta(days=9)
    answer = (await accounts.get(DAILY)).json()
    assert answer["today"] == {"day": "2027-03-19", "exhibit": decided[calendar.day]}
    assert [entry["day"] for entry in answer["past"]] == [f"2027-03-{n}" for n in range(18, 11, -1)]
    assert all(entry["exhibit"] == decided[date.fromisoformat(entry["day"])] for entry in answer["past"])


async def test_the_public_answer_says_nothing_of_the_days_to_come(accounts: AsyncClient, calendar: Calendar) -> None:
    answer = (await accounts.get(DAILY)).json()
    assert set(answer) == {"today", "past"}
    assert (await accounts.get(ADMIN)).status_code == 401


async def test_the_daily_call_decides_the_days(
    accounts: AsyncClient, session: AsyncSession, calendar: Calendar
) -> None:
    answer = await accounts.post(f"{API}/ops/accounts/daily", headers={"X-Jobs-Token": JOBS_TOKEN})
    assert answer.status_code == 200, answer.text
    first = await _rows(session)
    assert len(first) == 15
    calendar.day = TODAY + timedelta(days=1)
    await accounts.post(f"{API}/ops/accounts/daily", headers={"X-Jobs-Token": JOBS_TOKEN})
    second = await _rows(session)
    assert second[:15] == first
    assert len(second) == 16


async def test_a_failure_to_decide_does_not_stop_the_daily_call(
    accounts: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    async def fails(*_: object) -> int:
        raise RuntimeError("no plan today")

    monkeypatch.setattr(daily_exhibit, "plan", fails)
    answer = await accounts.post(f"{API}/ops/accounts/daily", headers={"X-Jobs-Token": JOBS_TOKEN})
    assert answer.status_code == 200, answer.text


async def test_deciding_twice_changes_nothing(session: AsyncSession, database: object) -> None:
    assert await daily_exhibit.plan(session, TODAY) == 15
    rows = await _rows(session)
    assert await daily_exhibit.plan(session, TODAY) == 0
    assert await _rows(session) == rows


async def test_an_admin_gives_a_day_another_exhibit(
    accounts: AsyncClient, session: AsyncSession, calendar: Calendar
) -> None:
    token = bearer((await first_admin(accounts))["access_token"])
    plan = (await accounts.get(ADMIN, headers=token)).json()["days"]
    assert len(plan) == 15 and not any(entry["chosen"] for entry in plan)
    planned = {entry["exhibit"] for entry in plan}
    other = next(m.exhibit for m in daily_exhibit.catalogue().members if m.exhibit not in planned)
    done = await accounts.put(f"{ADMIN}/2027-03-12", headers=token, json={"exhibit": other})
    assert done.status_code == 200, done.text
    days = done.json()["days"]
    assert days[2] == {"day": "2027-03-12", "exhibit": other, "chosen": True}
    assert [entry for n, entry in enumerate(days) if n != 2] == [entry for n, entry in enumerate(plan) if n != 2]


async def test_an_exhibit_already_planned_changes_places(accounts: AsyncClient, calendar: Calendar) -> None:
    token = bearer((await first_admin(accounts))["access_token"])
    plan = (await accounts.get(ADMIN, headers=token)).json()["days"]
    done = await accounts.put(f"{ADMIN}/2027-03-12", headers=token, json={"exhibit": plan[6]["exhibit"]})
    days = done.json()["days"]
    assert days[2]["exhibit"] == plan[6]["exhibit"]
    assert days[6]["exhibit"] == plan[2]["exhibit"]
    assert len({entry["exhibit"] for entry in days}) == 15


@pytest.mark.parametrize("day", ["2027-03-09", "2027-03-10", "2027-03-25"])
async def test_a_day_that_has_begun_or_is_not_decided_cannot_be_changed(
    accounts: AsyncClient, session: AsyncSession, calendar: Calendar, day: str
) -> None:
    token = bearer((await first_admin(accounts))["access_token"])
    refused = await accounts.put(f"{ADMIN}/{day}", headers=token, json={"exhibit": "sphere"})
    assert refused.status_code == 400, refused.text


async def test_a_day_takes_neither_an_unknown_exhibit_nor_today_s(accounts: AsyncClient, calendar: Calendar) -> None:
    token = bearer((await first_admin(accounts))["access_token"])
    now = (await accounts.get(DAILY)).json()["today"]["exhibit"]
    for exhibit in ("orrery", now):
        refused = await accounts.put(f"{ADMIN}/2027-03-12", headers=token, json={"exhibit": exhibit})
        assert refused.status_code == 400, refused.text


async def test_a_member_and_a_stranger_neither_see_nor_change_the_days_to_come(
    accounts: AsyncClient, session: AsyncSession, calendar: Calendar
) -> None:
    admin = await first_admin(accounts)
    member = await join(accounts, admin["access_token"], "grace@example.com", first_name="Grace", last_name="Hopper")
    for headers, status in ((bearer(member["access_token"]), 403), ({}, 401)):
        assert (await accounts.get(ADMIN, headers=headers)).status_code == status
        asked = await accounts.put(f"{ADMIN}/2027-03-12", headers=headers, json={"exhibit": "sphere"})
        assert asked.status_code == status
    assert (await session.execute(select(func.count()).select_from(DailyExhibit))).scalar_one() == 0
