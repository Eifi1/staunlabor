"""One knob between beat and chaos (the page ``perioddoubling``): the logistic map, x → r·x·(1 − x), told as insects that live for one summer.

``x`` is this year's number as a share of the largest the model allows, ``r`` how many times as many hatch next year while there is plenty of
room. R. M. May made the map known in ecology (Nature 261, 459, 1976). Whatever the start, for almost every one, the years settle: up to
r = 3 on one number, then on two that take turns, on four, eight and so on, each stage some 4.67 times shorter than the one before
(Wikipedia, "Logistic map" and "Feigenbaum constants"). From r = 3.56995 on there is mostly no beat, with windows in between.

How the beat is found: the years run on until they have settled, then Newton's method looks for a number that comes back after 1, 2, 3 … years;
the first whose slopes multiply to at most 1 in size is the beat, since only such a cycle draws the years near it. Counting equal numbers would
fail near a fork, where the years take for ever to settle. Beats of more than ``MOST_BEAT`` years are not looked for and count as none.

Left out: what real insects do (weather, enemies, food that varies, more than one generation a year), whole animals (a share may be any number)
and what a computer's rounding does to a single chaotic course: after some fifty years the figures drawn are one possible course, not the course.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: How far the knob turns: the growth factor r.
KNOB = (2.4, 4.0)
#: The share the years drawn begin with.
FIRST = 0.2
#: How many years the page draws after the first.
YEARS = 60
#: How many years pass before a course counts as settled, and how many are then watched.
SETTLE = 10_000
WATCH = 1000
#: The longest beat that is looked for, years.
MOST_BEAT = 64
#: How many forks the page lists: the last one ends the longest beat's stage.
FORKS = 7
#: How far a cycle's slope may pass 1 by rounding, and when Newton's method has arrived.
_ROUNDING = 1e-9
_ARRIVED = 1e-13


@dataclass(frozen=True)
class Setup:
    """Where the knob stands: the growth factor r."""

    growth: float = 2.8

    def __post_init__(self) -> None:
        if not KNOB[0] <= self.growth <= KNOB[1]:
            raise ValueError(f"the growth factor is {KNOB[0]} to {KNOB[1]}")


@dataclass(frozen=True)
class Beat:
    """After how many years the same numbers come back (naught: not within ``MOST_BEAT``); the numbers in turn from the smallest on; the smallest
    and the largest share in the long run; and by how much a tiny difference between two courses is multiplied in a year, on average."""

    years: int
    shares: tuple[float, ...]
    low: float
    high: float
    spread: float


def _next(growth: float, share: float) -> float:
    return growth * share * (1 - share)


def course(s: Setup) -> list[float]:
    """The share in the first year and in each of the ``YEARS`` after it."""
    out = [FIRST]
    for _ in range(YEARS):
        out.append(_next(s.growth, out[-1]))
    return out


def seen(s: Setup) -> list[float]:
    """The shares of ``WATCH`` years, long after the start."""
    share = FIRST
    for _ in range(SETTLE):
        share = _next(s.growth, share)
    out = []
    for _ in range(WATCH):
        share = _next(s.growth, share)
        out.append(share)
    return out


def _round(growth: float, share: float, years: int) -> tuple[float, float]:
    """The share so many years on, and the slope of that many years as one step: the product of the slopes on the way."""
    slope = 1.0
    for _ in range(years):
        slope *= growth * (1 - 2 * share)
        share = _next(growth, share)
    return share, slope


def _cycle(growth: float, near: float, years: int) -> tuple[float, float] | None:
    """A share that comes back after so many years and the slope there, by Newton's method from ``near``; none if it does not arrive."""
    share = near
    for _ in range(30):
        after, slope = _round(growth, share, years)
        if abs(after - share) < _ARRIVED:
            return share, slope
        if slope == 1:
            return None
        share -= (after - share) / (slope - 1)
        if not 0 < share < 1:
            return None
    return None


def beat(s: Setup) -> Beat:
    """What the years settle on."""
    watched = seen(s)
    for years in range(1, MOST_BEAT + 1):
        found = _cycle(s.growth, watched[-1], years)
        if found is None or abs(found[1]) > 1 + _ROUNDING:
            continue
        shares = [found[0]]
        for _ in range(years - 1):
            shares.append(_next(s.growth, shares[-1]))
        first = shares.index(min(shares))
        turned = (*shares[first:], *shares[:first])
        return Beat(years, turned, min(shares), max(shares), abs(found[1]) ** (1 / years))
    logs = sum(math.log(abs(s.growth * (1 - 2 * share))) for share in watched)
    return Beat(0, (), min(watched), max(watched), math.exp(logs / WATCH))


def forks() -> list[float]:
    """The growth factors at which the beat doubles: from 1 to 2, from 2 to 4 and on, ``FORKS`` of them, by halving the span in question."""
    out: list[float] = []
    for k in range(FORKS):
        # Every fork lies beyond the last one, and all before 3.57, where the forks pile up.
        low, high = out[-1] if out else KNOB[0], 3.57
        while high - low > 1e-10:
            middle = (low + high) / 2
            if 0 < beat(Setup(middle)).years <= 2**k:
                low = middle
            else:
                high = middle
        out.append((low + high) / 2)
    return out
