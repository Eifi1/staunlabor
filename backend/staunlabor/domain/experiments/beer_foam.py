"""Foam that falls by the clock (the page ``beerfoam``): three beers' measured foam, and two laws laid through it.

**What was measured** (:data:`BEERS`). Arnd Leike (*Eur. J. Phys.* 23, 2002, 21, Table 1) poured freshly opened beer at 19 °C into a
cylindrical mug 7.2 cm across and read the height of the foam 15 times in six minutes: Erdinger Weissbier (the mean of seven
pourings), Augustinerbräu München and Budweiser Budvar (four each). The heights and their errors are his.

**Two laws** (:func:`height_cm`), both with one free number, the time ``T½`` until half is gone. In ``halves`` what goes in a moment is
a fixed share of what is there: ``h₀·2^(−t/T½)``, Leike's ``h₀·e^(−t/τ)`` with ``τ = T½/ln 2``. In ``same`` a fixed amount goes in every
second, his model of linear decay: ``h₀·(1 − t/(2·T½))`` until nothing is left. The height at the start is taken as measured.

**How well a law fits** (:func:`misfit`): his ``χ²``, the squared distances of the 14 later points from the curve, each in units of its
own error. One number is fitted, so 13 are free, and ``χ²`` of a good fit lies at about ``13 ± √26``. :func:`best_half_s` looks for the
smallest by halving the span in which the slope of ``χ²`` changes its sign; it finds Leike's own ``τ`` and ``χ²`` again.

**What it leaves out.** Everything that makes foam go: liquid running out of it, gas passing from small bubbles to large ones, films
that burst. The law of halves is a description, not a derivation. The first seconds, while the foam still rises, are not in it. And
another group (Sauerbrei, Haß and Plath 2006) found that their beer foam did not follow the simple exponential.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: When the foam was read, s.
SECONDS = (0, 15, 30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 300, 360)
#: The heights and their errors, cm, at those times.
BEERS = {
    "erdinger": (
        (17.0, 16.1, 14.9, 14.0, 13.2, 12.5, 11.9, 11.2, 10.7, 9.7, 8.9, 8.3, 7.5, 6.3, 5.2),
        (0.0, 0.3, 0.4, 0.4, 0.4, 0.6, 0.4, 0.4, 0.4, 0.4, 0.3, 0.4, 0.4, 0.5, 0.5),
    ),
    "augustiner": (
        (14.0, 11.8, 10.5, 9.3, 8.5, 7.7, 7.1, 6.5, 6.0, 5.3, 4.4, 3.5, 2.9, 1.3, 0.7),
        (0.0, 0.3, 0.3, 0.5, 0.6, 0.6, 0.7, 0.8, 0.8, 1.1, 1.2, 0.9, 1.1, 0.7, 0.5),
    ),
    "budvar": (
        (14.0, 12.1, 10.9, 10.0, 9.3, 8.6, 8.0, 7.5, 7.0, 6.2, 5.5, 4.5, 3.5, 2.0, 0.9),
        (0.0, 0.4, 0.4, 0.4, 0.4, 0.4, 0.3, 0.3, 0.3, 0.3, 0.4, 0.4, 0.5, 0.5, 0.4),
    ),
}
LAWS = ("halves", "same")
#: The slider's ends: the time until half is gone, s; and how long it was measured, s.
HALF_S = (40.0, 300.0)
TIME_S = (0.0, 360.0)
#: The free readings: 14 points after the start, one number fitted.
FREE = 13


@dataclass(frozen=True)
class Setup:
    """The beer, the law laid through its points, the time until half of the foam is gone, and the moment looked at, both s."""

    beer: str = "erdinger"
    law: str = "halves"
    half_s: float = 191.0
    time_s: float = 0.0


@dataclass(frozen=True)
class Figures:
    #: The height at the start, as measured, and the law's height at the moment looked at, cm.
    start_cm: float
    height_cm: float
    #: The share of the start's height left.
    left: float
    #: Leike's lifetime ``τ`` that belongs to the half time, s: after it 1/e is left in the law of halves.
    lifetime_s: float
    #: ``χ²`` with this half time, and whether it is at most ``13 + √26``.
    misfit: float
    fits: bool
    #: The half time with the smallest ``χ²`` for this beer and law, s, and that ``χ²``.
    best_half_s: float
    best_misfit: float


def _checked(beer: str, law: str, half_s: float) -> None:
    if beer not in BEERS:
        raise ValueError("the beer is one of the three measured")
    if law not in LAWS:
        raise ValueError("the law is halves or same")
    if not HALF_S[0] <= half_s <= HALF_S[1]:
        raise ValueError("half of the foam is gone after 40 to 300 seconds")


def _height(law: str, start_cm: float, half_s: float, time_s: float) -> float:
    if law == "halves":
        return start_cm * 2 ** (-time_s / half_s)
    return start_cm * max(0.0, 1 - time_s / (2 * half_s))


def height_cm(s: Setup, time_s: float) -> float:
    """The law's height of the foam, ``time_s`` seconds after the start."""
    _checked(s.beer, s.law, s.half_s)
    if not TIME_S[0] <= time_s <= TIME_S[1]:
        raise ValueError("the foam was watched from 0 to 360 seconds")
    return _height(s.law, BEERS[s.beer][0][0], s.half_s, time_s)


def misfit(beer: str, law: str, half_s: float) -> float:
    """``χ²``: the squared distances of the points after the start from the curve, each in units of its error."""
    _checked(beer, law, half_s)
    heights, errors = BEERS[beer]
    points = list(zip(SECONDS, heights, errors, strict=True))[1:]
    return sum(((read - _height(law, heights[0], half_s, t)) / error) ** 2 for t, read, error in points)


def _too_low(beer: str, law: str, half_s: float) -> bool:
    """Whether ``χ²`` still falls with a longer half time: the curve lies, weighed point by point, below the readings."""
    heights, errors = BEERS[beer]
    pull = 0.0
    for t, read, error in list(zip(SECONDS, heights, errors, strict=True))[1:]:
        here = _height(law, heights[0], half_s, t)
        # How the height moves with the rate: with itself in the law of halves, evenly in the other until the foam is gone.
        moves = here if law == "halves" else (heights[0] if here > 0 else 0.0)
        pull += (read - here) * t * moves / error**2
    return pull > 0


def best_half_s(beer: str, law: str) -> float:
    """The half time whose curve passes the readings most closely."""
    low, high = HALF_S
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if _too_low(beer, law, middle) else (low, middle)
    return (low + high) / 2


def figures(s: Setup) -> Figures:
    """The page's numbers for ``s``."""
    here = height_cm(s, s.time_s)
    start = BEERS[s.beer][0][0]
    off = misfit(s.beer, s.law, s.half_s)
    best = best_half_s(s.beer, s.law)
    return Figures(
        start_cm=start,
        height_cm=here,
        left=here / start,
        lifetime_s=s.half_s / math.log(2),
        misfit=off,
        fits=off <= FREE + math.sqrt(2 * FREE),
        best_half_s=best,
        best_misfit=misfit(s.beer, s.law, best),
    )
