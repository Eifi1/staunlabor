"""The best schools are small, and the worst too: a league that is all luck. The page ``smallvillages``.

A hundred schools, every pupil passes a test with one and the same chance. The share that passes scatters by ``√(p(1 − p)/n)``, so the
small schools fill both ends of the ranking. The equation is de Moivre's; H. Wainer, "The Most Dangerous Equation", American Scientist
95 (2007), 249, tells what came of not knowing it, among other things of schools and of counties with little cancer.

* :func:`league` — the schools: their sizes, from the smallest one's to a thousand in even steps of the logarithm, and each one's true
  chance, the same for all or scattered by a real difference that has nothing to do with the size.
* :func:`year` — one year's test: how many pass in each school (the binomial distribution, exact), and the ranking.
* :func:`gather` — many years: from which fifth of the sizes the ten best and the ten worst came, and how many schools lay outside the
  funnel of three spreads (:func:`spread`), the control limits that C. P. Gale and others, BMC Cardiovasc. Disord. 6 (2006), 34, use.
* :func:`extremes` — the chance that a school lies ten points or more above its true chance, or below it, by luck alone.

The hundred schools, their sizes, the start and the size of the real differences are this page's choice.

Left out: that pupils of one school resemble one another, that the same children sit the test again, and every advantage or drawback
that comes with the size itself. The first makes real schools scatter more; the second makes a school's years more alike.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from functools import lru_cache

SCHOOLS = 100
#: So many stand at each end of the ranking.
PICKED = 10
#: The schools in order of size are counted in groups of so many: fifths.
GROUP = 20
#: The largest school's pupils, and the smallest's, at least and at most.
LARGEST = 1000
SMALLEST = (10, 1000)
#: The chance to pass, and the spread of the real differences.
CHANCE = (0.1, 0.9)
DIFFER = (0.0, 0.1)
#: The funnel's half width, in spreads.
LIMIT = 3
#: "Far off" is so many points from the true chance.
POINTS = 10

#: A school's true chance stays off 0 and 1 by so much.
_EDGE = 0.01
#: A count less likely than this share of the likeliest one is left out.
_FAINT = 1e-17
#: The years' dice are this far apart.
_YEAR_STEP = 7919


@dataclass(frozen=True)
class Setup:
    """The page's start: everyone's chance to pass, the spread of the schools' real differences, the smallest school, the dice."""

    chance: float = 0.6
    differ: float = 0.0
    smallest: int = 20
    seed: int = 3


@dataclass(frozen=True)
class School:
    """How many pupils, and the chance with which each of them passes."""

    size: int
    chance: float


@dataclass(frozen=True)
class Year:
    """How many passed in each school, the schools from the best to the worst, and how many lay outside the funnel."""

    passed: list[int]
    ranking: list[int]
    outside: int


@dataclass(frozen=True)
class Tally:
    """Over some years: how many of the ten best came from each fifth of the sizes, from the smallest on; the same for the ten worst;
    and how many schools lay outside the funnel."""

    best: list[int]
    worst: list[int]
    outside: int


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


def league(setup: Setup) -> list[School]:
    """The schools, from the smallest to the largest. The real differences are drawn once, normal, and know nothing of the size."""
    if not (
        CHANCE[0] <= setup.chance <= CHANCE[1]
        and DIFFER[0] <= setup.differ <= DIFFER[1]
        and SMALLEST[0] <= setup.smallest <= SMALLEST[1]
    ):
        raise ValueError(
            f"a chance from {CHANCE[0]} to {CHANCE[1]}, differences from 0 to {DIFFER[1]}, "
            f"the smallest school from {SMALLEST[0]} to {SMALLEST[1]}"
        )
    draw = _mulberry(setup.seed)
    out = []
    for i in range(SCHOOLS):
        size = math.floor(setup.smallest * (LARGEST / setup.smallest) ** (i / (SCHOOLS - 1)) + 0.5)
        normal = math.sqrt(-2 * math.log(1 - draw())) * math.cos(2 * math.pi * draw())
        out.append(School(size, min(1 - _EDGE, max(_EDGE, setup.chance + setup.differ * normal))))
    return out


def spread(pupils: int, chance: float) -> float:
    """The spread (standard deviation) of the share that passes: ``√(p(1 − p)/n)``."""
    return math.sqrt(chance * (1 - chance) / pupils)


@lru_cache(maxsize=2 * SCHOOLS)
def odds(pupils: int, chance: float) -> tuple[int, list[float]]:
    """The binomial distribution: the first count that is not hopelessly rare, and from there on every count's chance. Built from the
    likeliest count outwards, so that no factor is too large or too small for a float."""
    if not (pupils >= 1 and 0 < chance < 1):
        raise ValueError("at least one pupil, and a chance between 0 and 1")
    ratio = chance / (1 - chance)
    likeliest = min(pupils, math.floor((pupils + 1) * chance))
    up = [1.0]
    while likeliest + len(up) <= pupils and up[-1] > _FAINT:
        k = likeliest + len(up)
        up.append(up[-1] * ratio * (pupils - k + 1) / k)
    down = [1.0]
    while likeliest - len(down) >= 0 and down[-1] > _FAINT:
        k = likeliest - len(down)
        down.append(down[-1] * (k + 1) / (ratio * (pupils - k)))
    weights = down[:0:-1] + up
    total = sum(weights)
    return likeliest - len(down) + 1, [weight / total for weight in weights]


def at_least(pupils: int, chance: float, count: int) -> float:
    """The chance that so many pupils pass, or more."""
    first, chances = odds(pupils, chance)
    return sum(chances[max(0, count - first) :])


def extremes(pupils: int, chance: float) -> tuple[float, float]:
    """The chance of a share ten points or more below the true chance (a whole per cent), and of one ten points or more above it."""
    percent = math.floor(100 * chance + 0.5)
    low = pupils * (percent - POINTS) // 100
    high = -(-pupils * (percent + POINTS) // 100)
    return 1 - at_least(pupils, chance, low + 1), at_least(pupils, chance, high)


def _passed(school: School, drawn: float) -> int:
    first, chances = odds(school.size, school.chance)
    for i, chance in enumerate(chances):
        drawn -= chance
        if drawn < 0:
            return first + i
    return first + len(chances) - 1


def year(setup: Setup, schools: list[School], number: int) -> Year:
    """The test of one year. Schools with the same share stand in an order drawn by lot."""
    draw = _mulberry(setup.seed * 1_000_003 + number * _YEAR_STEP)
    passed, lots = [], []
    for school in schools:
        passed.append(_passed(school, draw()))
        lots.append(draw())
    share = [k / school.size for k, school in zip(passed, schools, strict=True)]
    ranking = sorted(range(len(schools)), key=lambda i: (-share[i], lots[i]))
    outside = sum(
        abs(part - setup.chance) > LIMIT * spread(school.size, setup.chance)
        for part, school in zip(share, schools, strict=True)
    )
    return Year(passed, ranking, outside)


def gather(setup: Setup, first: int, years: int) -> Tally:
    """So many years from the ``first`` on, added up."""
    schools = league(setup)
    best, worst = [0] * (SCHOOLS // GROUP), [0] * (SCHOOLS // GROUP)
    outside = 0
    for number in range(first, first + years):
        now = year(setup, schools, number)
        for i in now.ranking[:PICKED]:
            best[i // GROUP] += 1
        for i in now.ranking[-PICKED:]:
            worst[i // GROUP] += 1
        outside += now.outside
    return Tally(best, worst, outside)
