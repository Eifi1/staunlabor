"""The slide drawn by hand (the page ``fastestslide``): five corners pulled up and down between a start and a finish, the block's
time on that track, and the fastest track of all beside it.

The race of the curves (:mod:`race`) lets balls go on six given tracks. Here the track is the visitor's own, and the question is
what makes one fast. The sources are English Wikipedia's "Brachistochrone curve" (the energy's speed ``v = √(2·g·y)``, the cycloid
``x = r·(φ − sin φ)``, ``y = r·(1 − cos φ)``, the block's ``φ = √(g/r)·t``, and Bernoulli's law ``sin θ/v = 1/v_m`` borrowed
from the refraction of light), "Tautochrone curve" and "Equations of motion" (the mean of two speeds times the time is the way).

**The track.** The finish lies :data:`DROP_M` below the start and ``run_m`` along. Between them stand five corners at fixed shares
of the run (:data:`SHARES`), closer together at the start, where the block is slow. The pieces between are straight, so on each the
block's acceleration is constant and its time is exact: twice the piece's length over the sum of the speeds at its two ends. No
integral, no time step.

**The fastest track** (:func:`turn_rad`). The cycloid through both points: the turn ``φ`` of its wheel at the finish solves
``(φ − sin φ)/(1 − cos φ) = run/drop``, found by halving; its time is ``φ·√(r/g)``.

**The price of a way across** (:func:`_price`). With the heights of a piece's ends kept, making it a metre longer across costs
``Δx/(L·v̄)`` seconds, ``v̄`` the mean speed on it: that is the derivative of ``L/v̄``. If one piece's price is higher than
another's, way across moved from the first to the second saves time; on the fastest track the price is the same everywhere,
``1/√(4·g·r)``, which is Bernoulli's law.

**Left out**: friction and air, the block's size, a ball's rolling (every time longer by one factor, see :mod:`race`). The block
hangs on the track like a bead on a wire, so it never flies off, and the corners are taken as rounded so tightly that they cost no
speed and no way; a real block would lose speed at a sharp one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

from staunlabor.domain.experiments.constants import G

#: The finish's depth below the start, m.
DROP_M = 1.0
#: The corners' places, as shares of the run, with the start and the finish.
SHARES = (0.0, 0.05, 0.2, 0.4, 0.6, 0.8, 1.0)
#: The run's bounds, m, and the least depth of a corner, m: at the start's height the block would stand still.
RUN_M = (1.0, 6.0)
SHALLOWEST_M = 0.01
#: Halvings of the wheel's turn: past 60 a double has no more digits.
HALVINGS = 60
#: The least turn sought: a cycloid as steep as a fall. A full turn would lead back to the start's height.
LEAST_TURN = 1e-6


def deepest_m(run_m: float) -> float:
    """How deep a corner may be pulled: deeper than the fastest track ever goes on this run."""
    return DROP_M + 0.4 * run_m


@dataclass(frozen=True)
class Slide:
    #: How far along the finish lies, m, and the five corners' depths below the start, m. The page starts on a straight slide.
    run_m: float = 3.0
    depths_m: tuple[float, float, float, float, float] = (0.05, 0.2, 0.4, 0.6, 0.8)

    def __post_init__(self) -> None:
        _check_run(self.run_m)
        if len(self.depths_m) != len(SHARES) - 2:
            raise ValueError("the slide has five corners")
        if not all(SHALLOWEST_M <= d <= deepest_m(self.run_m) for d in self.depths_m):
            raise ValueError("a corner lies at least 1 cm below the start and not deeper than the frame")


@dataclass(frozen=True)
class Place:
    #: Where the block is, m along and m below the start, and how fast, m/s.
    x_m: float
    y_m: float
    speed_m_s: float


@dataclass(frozen=True)
class SlideFigures:
    #: The times, s: this track, the straight one, the fastest; and how much longer than the fastest this one takes, %.
    time_s: float
    line_s: float
    best_s: float
    excess_pct: float
    #: The ways, m.
    length_m: float
    line_m: float
    best_m: float
    #: The speed at the finish, the same on every track, m/s; the fastest track's deepest point below the start, m.
    finish_m_s: float
    best_deepest_m: float
    #: What a centimetre more across costs on each piece, ms, and on the fastest track.
    prices: tuple[float, ...]
    best_price: float


def _check_run(run_m: float) -> None:
    if not RUN_M[0] <= run_m <= RUN_M[1]:
        raise ValueError("the finish lies 1 to 6 m along")


def _speed(y_m: float) -> float:
    """The block's speed ``y_m`` below the start, m/s: energy, whatever the way."""
    return math.sqrt(2 * G * y_m)


def _points(s: Slide) -> list[tuple[float, float]]:
    return list(zip((share * s.run_m for share in SHARES), (0.0, *s.depths_m, DROP_M), strict=True))


def _length(a: tuple[float, float], b: tuple[float, float]) -> float:
    return math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)


def _mean_speed(a: tuple[float, float], b: tuple[float, float]) -> float:
    return (_speed(a[1]) + _speed(b[1])) / 2


def _price(a: tuple[float, float], b: tuple[float, float]) -> float:
    """What a centimetre more across costs on a straight piece whose ends keep their heights, ms (s/m are tenths of ms/cm)."""
    return 10 * (b[0] - a[0]) / (_length(a, b) * _mean_speed(a, b))


def turn_rad(run_m: float) -> float:
    """How far the wheel that draws the cycloid has turned at the finish, by halving."""
    _check_run(run_m)
    low, high = LEAST_TURN, 2 * math.pi - LEAST_TURN
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if (middle - math.sin(middle)) * DROP_M < run_m * (1 - math.cos(middle)):
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _radius_m(turn: float) -> float:
    return DROP_M / (1 - math.cos(turn))


def best_depths(run_m: float) -> tuple[float, ...]:
    """The five corners laid on the fastest track."""
    radius = _radius_m(turn_rad(run_m))
    found = []
    for share in SHARES[1:-1]:
        low, high = 0.0, 2 * math.pi
        for _ in range(HALVINGS):
            middle = (low + high) / 2
            if radius * (middle - math.sin(middle)) < share * run_m:
                low = middle
            else:
                high = middle
        found.append(radius * (1 - math.cos((low + high) / 2)))
    return tuple(found)


def arc_depths(run_m: float) -> tuple[float, ...]:
    """The five corners laid on a circle that is level at the finish: on a run of 1 m Galileo's quarter circle."""
    _check_run(run_m)
    radius = (run_m**2 + DROP_M**2) / (2 * DROP_M)
    return tuple(DROP_M - radius + math.sqrt(radius**2 - ((1 - share) * run_m) ** 2) for share in SHARES[1:-1])


def place(s: Slide, t: float) -> Place:
    """Where the block is ``t`` seconds after the start; after its time it stays at the finish."""
    left = max(0.0, t)
    for a, b in pairwise(_points(s)):
        length = _length(a, b)
        takes = length / _mean_speed(a, b)
        if left < takes:
            along = G * (b[1] - a[1]) / length
            share = (_speed(a[1]) * left + along * left**2 / 2) / length
            y = a[1] + share * (b[1] - a[1])
            return Place(a[0] + share * (b[0] - a[0]), y, _speed(max(0.0, y)))
        left -= takes
    return Place(s.run_m, DROP_M, _speed(DROP_M))


def best_place(run_m: float, t: float) -> Place:
    """Where a block on the fastest track is ``t`` seconds after the start: its wheel turns evenly."""
    end = turn_rad(run_m)
    radius = _radius_m(end)
    turn = min(end, max(0.0, t) * math.sqrt(G / radius))
    y = radius * (1 - math.cos(turn))
    return Place(radius * (turn - math.sin(turn)), y, _speed(y))


def figures(s: Slide) -> SlideFigures:
    """Everything the page says about a slide."""
    pieces = list(pairwise(_points(s)))
    time = sum(_length(a, b) / _mean_speed(a, b) for a, b in pieces)
    line = _length((0.0, 0.0), (s.run_m, DROP_M))
    turn = turn_rad(s.run_m)
    radius = _radius_m(turn)
    best = turn * math.sqrt(radius / G)
    return SlideFigures(
        time_s=time,
        line_s=2 * line / _speed(DROP_M),
        best_s=best,
        excess_pct=100 * (time / best - 1),
        length_m=sum(_length(a, b) for a, b in pieces),
        line_m=line,
        best_m=4 * radius * (1 - math.cos(turn / 2)),
        finish_m_s=_speed(DROP_M),
        best_deepest_m=2 * radius if turn > math.pi else DROP_M,
        prices=tuple(_price(a, b) for a, b in pieces),
        best_price=10 / math.sqrt(4 * G * radius),
    )
