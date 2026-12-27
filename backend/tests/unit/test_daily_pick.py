"""The experiment of the day's rule: which exhibit comes after what was shown."""

from __future__ import annotations

import json
from collections import Counter
from datetime import date, timedelta
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.daily_pick import Member, catalogue, next_exhibit

START = date(2027, 3, 1)
CASES = Path(__file__).parents[3] / "frontend/src/features/experiments/daily-cases.json"


def _walk(members: tuple[Member, ...], days: int, shown: list[tuple[date, str]] | None = None) -> list[str]:
    log = list(shown or [])
    before = len(log)
    for n in range(days):
        day = START + timedelta(days=n)
        log.append((day, next_exhibit(members, log, day)))
    return [exhibit for _, exhibit in log[before:]]


def _member(exhibit: str, *topics: str, since: date = date(2026, 1, 1)) -> Member:
    return Member(exhibit, since, topics)


def test_every_exhibit_has_its_day_before_any_has_a_second() -> None:
    members = catalogue().members[:60]
    shown = _walk(members, 61)
    assert len(set(shown[:60])) == 60
    assert shown[60] in shown[:60]


def test_the_topic_shown_least_comes_next() -> None:
    members = (_member("a", "light"), _member("b", "light"), _member("c", "sound"))
    log = [(START - timedelta(days=1), "a")]
    assert next_exhibit(members, log, START) == "c"


def test_an_exhibit_waits_for_the_day_it_ships() -> None:
    late = _member("late", "new", since=START + timedelta(days=2))
    members = (_member("a", "light"), _member("b", "light"), _member("c", "light"), late)
    shown = _walk(members, 3)
    assert "late" not in shown[:2]
    assert shown[2] == "late"


def test_no_exhibit_comes_two_days_running_however_few_there_are() -> None:
    for count in (2, 3, 4):
        shown = _walk(catalogue().members[:count], 20 * count)
        assert all(a != b for a, b in pairwise(shown))


def test_an_exhibit_an_admin_brought_forward_counts_as_shown() -> None:
    members = catalogue().members[:30]
    chosen = members[17].exhibit
    shown = _walk(members, 29, [(START - timedelta(days=1), chosen)])
    assert chosen not in shown
    assert len(set(shown)) == 29


def test_before_the_first_exhibit_there_is_no_pick() -> None:
    with pytest.raises(ValueError, match="no exhibit had shipped"):
        next_exhibit(catalogue().members, [], date(2020, 1, 1))


def test_the_topics_stay_close_together_over_the_first_months() -> None:
    site = catalogue()
    topics = {member.exhibit: member.topics for member in site.members}
    every = {topic for member in site.members for topic in member.topics}
    log = [(monday, exhibit) for monday, exhibit in site.weeks]
    about: Counter[str] = Counter(topic for _, exhibit in log for topic in topics[exhibit])
    for n in range(100):
        day = site.start + timedelta(days=n)
        exhibit = next_exhibit(site.members, log, day)
        log.append((day, exhibit))
        about.update(topics[exhibit])
    counts = [about[topic] for topic in every]
    assert max(counts) - min(counts) <= 2


def test_the_browser_reckons_the_same_days() -> None:
    """The file ``scripts/write-daily-cases.py`` wrote and ``daily.test.ts`` reads. Of the
    first two hundred exhibits, so that a new one does not make it stale."""
    cases = json.loads(CASES.read_text(encoding="utf-8"))
    assert cases["start"] == START.isoformat()
    assert _walk(catalogue().members[: cases["members"]], len(cases["days"])) == cases["days"]
