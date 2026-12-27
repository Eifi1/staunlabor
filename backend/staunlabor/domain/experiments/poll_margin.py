"""A thousand for eight million: how far a poll can be trusted, and why the size of the country hardly counts. The page ``polling``.

People of one country answer yes or no. A poll asks some of them and gives the share of yes with a margin that should hold the true
share in 95 of 100 polls: ``1.96·√(q(1 − q)/n)``, times ``√((N − n)/(N − 1))`` where the sample is no longer small beside the country
(Wikipedia, "Margin of error").

* :func:`margin` — that margin.
* :func:`poll` — one poll. If everyone answers equally readily, the number of yes is hypergeometric, exact, nobody asked twice. If
  those who would say no answer more readily, it follows Fisher's noncentral hypergeometric distribution: everyone answers or not on
  their own, and so many answers are in (Wikipedia, the article of that name).
* :func:`gather` — how many of many polls have the true share within their margin.
* :func:`outlook` — what such polls do in the long run: how far they lean, how far they scatter, and how few people drawn by lot would
  err as much on average.

The countries, the shares and the readiness are this page's choice. In 1936 the *Literary Digest* counted more than two million
ballots and missed Roosevelt's share by some twenty points; the figures are in ``checks/polling.py``.

Left out: how a pollster finds people by lot at all, those who do not know or do not say the truth, more than two answers, minds that
change until the election day, and the weights with which real polls try to right a lopsided sample.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from collections.abc import Callable
from dataclasses import dataclass
from functools import lru_cache

#: The bounds: the true share of yes, the people of the country, the people asked, how much more readily the no side answers.
SHARE = (0.3, 0.7)
PEOPLE = (1000, 1_000_000_000)
ASKED = (100, 2_500_000)
EAGER = (1.0, 2.5)
#: So many standard deviations either way hold 95 % of a bell curve.
Z95 = 1.96

#: A count less likely than this share of the likeliest one is left out.
_FAINT = 1e-17
#: The polls' dice are this far apart.
_POLL_STEP = 7919


@dataclass(frozen=True)
class Setup:
    """The page's start: the true share of yes, the country's people, how many are asked, how much more readily those answer who say no,
    and the dice."""

    share: float = 0.55
    people: int = 8_000_000
    asked: int = 1000
    eager: float = 1.0
    seed: int = 4


@dataclass(frozen=True)
class Poll:
    """How many said yes, their share of those asked, the margin that goes with it, and whether the true share lies within it."""

    yes: int
    result: float
    margin: float
    hit: bool


@dataclass(frozen=True)
class Outlook:
    """The mean result less the true share, the results' standard deviation, and how many people drawn by lot err as much."""

    lean: float
    scatter: float
    worth: float


@dataclass(frozen=True)
class _Odds:
    """The first count of yes that is not hopelessly rare, the running sum of the chances from there on, and their mean and spread."""

    first: int
    running: list[float]
    mean: float
    deviation: float


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32: draws in [0, 1), the same numbers here and in the browser."""
    state = seed & 0xFFFFFFFF

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        return (t ^ (t >> 14)) / 4294967296

    return draw


def _yes_people(setup: Setup) -> int:
    """How many in the country would say yes."""
    if not (
        SHARE[0] <= setup.share <= SHARE[1]
        and PEOPLE[0] <= setup.people <= PEOPLE[1]
        and ASKED[0] <= setup.asked <= min(ASKED[1], setup.people)
        and EAGER[0] <= setup.eager <= EAGER[1]
    ):
        raise ValueError(
            f"a share from {SHARE[0]} to {SHARE[1]}, a country of {PEOPLE[0]} to {PEOPLE[1]}, {ASKED[0]} to {ASKED[1]} asked "
            f"and no more than live there, an eagerness from 1 to {EAGER[1]}"
        )
    return math.floor(setup.share * setup.people + 0.5)


def margin(share: float, asked: int, people: int) -> float:
    """The margin of 95 %: ``1.96·√(q(1 − q)/n)·√((N − n)/(N − 1))``."""
    if not (0 <= share <= 1 and 1 <= asked <= people and people > 1):
        raise ValueError("a share from 0 to 1, and at least one person asked, but no more than there are")
    return Z95 * math.sqrt(share * (1 - share) / asked * (people - asked) / (people - 1))


@lru_cache(maxsize=16)
def _odds(setup: Setup) -> _Odds:
    """The chances of every count of yes, built from the likeliest outwards, so that no factor is too large or too small for a float."""
    yes, asked = _yes_people(setup), setup.asked
    no = setup.people - yes
    weight = 1 / setup.eager
    low, high = max(0, asked - no), min(asked, yes)
    # The likeliest count solves a quadratic, written so that it holds for equal readiness too.
    a = 1 - weight
    b = no - asked + weight * (yes + asked + 2)
    c = weight * (yes + 1) * (asked + 1)
    likeliest = min(high, max(low, math.floor(2 * c / (b + math.sqrt(b * b + 4 * a * c)))))
    up = [1.0]
    while likeliest + len(up) <= high and up[-1] > _FAINT:
        k = likeliest + len(up)
        up.append(up[-1] * weight * ((yes - k + 1) / k) * ((asked - k + 1) / (no - asked + k)))
    down = [1.0]
    while likeliest - len(down) >= low and down[-1] > _FAINT:
        k = likeliest - len(down) + 1
        down.append(down[-1] / weight * (k / (yes - k + 1)) * ((no - asked + k) / (asked - k + 1)))
    first = likeliest - len(down) + 1
    running, total, moment, square = [], 0.0, 0.0, 0.0
    for i, part in enumerate(down[:0:-1] + up):
        # Counted from the likeliest, so that the mean loses no digits.
        off = first + i - likeliest
        total += part
        moment += part * off
        square += part * off * off
        running.append(total)
    mean = moment / total
    return _Odds(first, running, likeliest + mean, math.sqrt(max(0.0, square / total - mean * mean)))


def poll(setup: Setup, number: int) -> Poll:
    """The poll of this number."""
    odds, truth = _odds(setup), _yes_people(setup) / setup.people
    drawn = _mulberry(setup.seed * 1_000_003 + number * _POLL_STEP)() * odds.running[-1]
    yes = odds.first + min(len(odds.running) - 1, bisect_right(odds.running, drawn))
    result = yes / setup.asked
    wide = margin(result, setup.asked, setup.people)
    return Poll(yes, result, wide, abs(result - truth) <= wide)


def gather(setup: Setup, first: int, polls: int) -> int:
    """Of so many polls from the ``first`` on, how many have the true share within their margin."""
    return sum(poll(setup, number).hit for number in range(first, first + polls))


def outlook(setup: Setup) -> Outlook:
    """The long run. The root mean square error ``E`` joins lean and scatter; ``m`` people drawn by lot have the same if
    ``p(1 − p)/m·(N − m)/(N − 1) = E²``."""
    odds, truth = _odds(setup), _yes_people(setup) / setup.people
    lean, scatter = odds.mean / setup.asked - truth, odds.deviation / setup.asked
    error = lean * lean + scatter * scatter
    return Outlook(lean, scatter, setup.people / (1 + (setup.people - 1) * error / (truth * (1 - truth))))
