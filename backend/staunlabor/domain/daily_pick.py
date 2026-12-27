"""Which exhibit a day shows: next, the one from what has been shown least.

One exhibit a day (Marcel, 2026-12-25; a week before that, since 2026-11-20). Of
the exhibits shipped by the day, the pick is

1. one **shown the fewest times** so far, and not the day before's while another
   has as few;
2. of those, one whose **least shown topic** has been shown least often;
3. of those, one whose topics were **shown longest ago**, by the one shown last;
4. of those, one whose **most shown topic** has been shown least often;
5. a tie goes by a hash of the day and the exhibit: nobody's order.

The rule is the weeks' (Marcel, 2026-12-21 and 2026-12-23, ``docs/experiments.md``),
and the browser has it too, for the hours the server does not answer
(``features/experiments/daily.ts``); ``tests/unit/test_daily_pick.py`` and
``daily.test.ts`` hold the two to the same days (``daily-cases.json``).

What this module deliberately does not do: remember. What was shown is handed in,
from the table (``staunlabor/daily_exhibit.py``), and nothing here reads a clock.
"""

from __future__ import annotations

import json
from collections import Counter
from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass
from datetime import date
from functools import cache
from pathlib import Path


@dataclass(frozen=True)
class Member:
    """An exhibit the days may show: the day it ships and what it is about."""

    exhibit: str
    since: date
    topics: tuple[str, ...]


@dataclass(frozen=True)
class Catalogue:
    #: The first day with an exhibit of its own, and the weeks shown before it.
    start: date
    weeks: tuple[tuple[date, str], ...]
    members: tuple[Member, ...]


@cache
def catalogue() -> Catalogue:
    """The site's exhibits (``exhibits.json``, written by ``scripts/write-catalogue.mjs``)."""
    raw = json.loads((Path(__file__).parent / "exhibits.json").read_text(encoding="utf-8"))
    return Catalogue(
        start=date.fromisoformat(raw["from"]),
        weeks=tuple((date.fromisoformat(monday), exhibit) for monday, exhibit in raw["weeks"]),
        members=tuple(
            Member(entry["exhibit"], date.fromisoformat(entry["since"]), tuple(entry["topics"]))
            for entry in raw["exhibits"]
        ),
    )


def _hash(text: str) -> int:
    """FNV-1a, as the browser's: the same tie-break everywhere."""
    h = 0x811C9DC5
    for byte in text.encode("ascii"):
        h = ((h ^ byte) * 0x01000193) & 0xFFFFFFFF
    return h


def next_exhibit(members: Sequence[Member], shown: Iterable[tuple[date, str]], day: date) -> str:
    """The exhibit of ``day``, after the days and exhibits ``shown``."""
    before = sorted(shown)
    open_now = [member for member in members if member.since <= day]
    if not open_now:
        raise ValueError(f"no exhibit had shipped by {day}")
    topics_of: Mapping[str, tuple[str, ...]] = {member.exhibit: member.topics for member in members}
    times = Counter(exhibit for _, exhibit in before)
    about: Counter[str] = Counter()
    last: dict[str, int] = {}
    for turn, (_, exhibit) in enumerate(before):
        for topic in topics_of.get(exhibit, ()):
            about[topic] += 1
            last[topic] = turn
    previous = max((entry for entry in before if entry[0] < day), default=(day, ""))[1]

    def rank(member: Member) -> tuple[int, ...]:
        counts = [about[topic] for topic in member.topics] or [0]
        return (
            times[member.exhibit],
            int(member.exhibit == previous),
            min(counts),
            max((last.get(topic, -1) for topic in member.topics), default=-1),
            max(counts),
            _hash(f"{day.isoformat()}:{member.exhibit}"),
        )

    return min(open_now, key=rank).exhibit
