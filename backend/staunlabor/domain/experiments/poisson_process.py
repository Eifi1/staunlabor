"""Chance comes in clumps (the page ``poissonrain``): a year of accidents that know nothing of one another, sorted into its
52 weeks. Some weeks stay empty, others get three or more, and nothing is behind it but chance.

**The model.** ``n`` accidents, each in a week of its own drawing, every week as likely as any other. A single week's number
is then close to Poisson's, ``P(k) = λ^k·e^{−λ}/k!`` with ``λ = n/52`` (Wikipedia, "Poisson distribution"); exactly it is
binomial, as the year's total is given. How likely a whole year is to have no week with more than ``m`` accidents is counted
exactly (:func:`no_more_than`): the ways to deal ``n`` things into 52 boxes with at most ``m`` in each, over ``52^n``. For
``m = 1`` that is the birthday paradox's question with weeks for days.

**Spread out** is what many people take for chance: the year is cut into ``n`` equal stretches and each accident gets one of
them, its moment within it drawn. It is the page's own counter-example, not a model of anything found in nature.

**London, 1944.** R. D. Clarke (1946) laid 576 equal squares over 144 km² of south London and counted the flying bombs in each;
the counts and the chi-squared test's 0.88 are read in L. P. Shaw and L. F. Shaw, "The flying bomb and the actuary"
(*Significance* 16(5), 2019), who repeated it from the bomb maps. Clarke's own page was not read. He had chosen an area where
the bombs fell about equally densely; over all of London they did not, and there the fit is poor (0.02).

The draws are Mulberry32's (the birthday paradox's, written again here so that a change there unchecks nothing here).

**What it leaves out**: everything that makes real accidents more likely in some weeks (ice, holidays, dark evenings) and one
accident that causes another. Then weeks differ more than here, and that surplus is what a statistician looks for.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The boxes: the weeks of a year.
WEEKS = 52
#: The accidents in a year that the page allows: up to three a week.
ACCIDENTS = (5, 156)
MOST_SEED = 0xFFFFFFFF
#: A week with this many is the "three in one week" of the question.
TRIPLE = 3
#: The classes of the tally: 0 to 8 accidents, and nine or more.
CLASSES = 10
WAYS = ("chance", "spread")

#: Clarke's squares with 0, 1, 2, 3, 4 and with five or more hits, and the hits (Shaw and Shaw 2019, table 1).
LONDON_SQUARES = (229, 211, 93, 35, 7, 1)
LONDON_HITS = 537

#: The two fields of dots: as many small squares a side, one dot for each, from the year of Kahneman and Tversky's paper.
FIELD_SIDE = 15
FIELD_SEED = 1972

#: Terms of Poisson's law added up for the last class; with three on average the next is below 1e-30.
_REACH = 40
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    """The accidents in the year, how they come about (``WAYS``), and the draw."""

    accidents: int = 52
    way: str = "chance"
    seed: int = 1946

    def __post_init__(self) -> None:
        if not isinstance(self.accidents, int) or not ACCIDENTS[0] <= self.accidents <= ACCIDENTS[1]:
            raise ValueError("a year has 5 to 156 accidents, a whole number")
        if self.way not in WAYS:
            raise ValueError("the accidents come by chance or spread out")
        if not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError("the seed is a whole number from 0 to 4294967295")


@dataclass(frozen=True)
class YearFigures:
    """What the weeks gone by hold, and what chance would have."""

    accidents: int
    #: Weeks without any, the most in one week, weeks with three or more.
    empty: int
    busiest: int
    triples: int
    #: Weeks with 0, 1, … 8 and with nine or more accidents: seen, and by Poisson's law.
    seen: tuple[int, ...]
    expected: tuple[float, ...]
    #: Weeks with three or more, by the same law.
    expected_triples: float
    #: How many whole years by chance have, somewhere, a week with at least as many as the busiest.
    share: float


@dataclass(frozen=True)
class London:
    """Clarke's test: the squares Poisson's law expects, the misfit and how often chance gives one at least as large."""

    expected: tuple[float, ...]
    misfit: float
    share: float


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296


def year(setup: Setup) -> tuple[int, ...]:
    """The accidents in each of the 52 weeks."""
    weeks = [0] * WEEKS
    for i in range(setup.accidents):
        at = _draw(setup.seed, i)
        weeks[math.floor((at if setup.way == "chance" else (i + at) / setup.accidents) * WEEKS)] += 1
    return tuple(weeks)


def poisson(mean: float, classes: int) -> tuple[float, ...]:
    """Poisson's chances of 0, 1, … and, last of ``classes``, of that many or more."""
    chances = [math.exp(-mean)]
    for k in range(1, classes - 1):
        chances.append(chances[-1] * mean / k)
    more, k = 0.0, classes - 1
    term = chances[-1]
    while k < classes + _REACH:
        term *= mean / k
        more += term
        k += 1
    return (*chances, more)


def no_more_than(accidents: int, most: int) -> float:
    """The chance that none of the 52 weeks gets more than ``most`` of the accidents: ``n!/52^n`` times the coefficient of
    ``x^n`` in ``(1 + x + x²/2! + … + x^m/m!)^52``, multiplied out week by week."""
    terms = [1.0]
    for j in range(1, most + 1):
        terms.append(terms[-1] / j)
    ways = [1.0] + [0.0] * accidents
    for _ in range(WEEKS):
        ways = [sum(terms[j] * ways[n - j] for j in range(min(most, n) + 1)) for n in range(accidents + 1)]
    chance = ways[accidents]
    for i in range(1, accidents + 1):
        chance *= i / WEEKS
    return chance


def figures(setup: Setup, weeks: tuple[int, ...], passed: int) -> YearFigures:
    """The page's numbers once ``passed`` weeks (0 to 52) have gone by; ``weeks`` are :func:`year`'s."""
    if not isinstance(passed, int) or not 0 <= passed <= WEEKS:
        raise ValueError("a year has 0 to 52 whole weeks gone by")
    gone = weeks[:passed]
    seen = [0] * CLASSES
    for k in gone:
        seen[min(k, CLASSES - 1)] += 1
    expected = tuple(passed * p for p in poisson(setup.accidents / WEEKS, CLASSES))
    busiest = max(gone, default=0)
    return YearFigures(
        accidents=sum(gone),
        empty=seen[0],
        busiest=busiest,
        triples=sum(seen[TRIPLE:]),
        seen=tuple(seen),
        expected=expected,
        expected_triples=sum(expected[TRIPLE:]),
        share=1.0 if busiest == 0 else 1 - no_more_than(setup.accidents, busiest - 1),
    )


def london() -> London:
    """Clarke's 576 squares against Poisson's law. The chi-squared test has four degrees of freedom (six classes, less one for
    the total and one for the mean), for which its tail is ``e^{−x/2}·(1 + x/2)``."""
    squares = sum(LONDON_SQUARES)
    expected = tuple(squares * p for p in poisson(LONDON_HITS / squares, len(LONDON_SQUARES)))
    misfit = sum((o - e) ** 2 / e for o, e in zip(LONDON_SQUARES, expected, strict=True))
    return London(expected=expected, misfit=misfit, share=math.exp(-misfit / 2) * (1 + misfit / 2))


def field(way: str) -> tuple[tuple[float, float], ...]:
    """225 dots on a field of 15 by 15 small squares: anywhere (``chance``), or one in each square (``spread``)."""
    dots = []
    for i in range(FIELD_SIDE**2):
        x, y = _draw(FIELD_SEED, 2 * i), _draw(FIELD_SEED, 2 * i + 1)
        if way == "chance":
            dots.append((x * FIELD_SIDE, y * FIELD_SIDE))
        else:
            dots.append((i % FIELD_SIDE + x, i // FIELD_SIDE + y))
    return tuple(dots)
