"""How flat a spinning ball of fluid is, and what that tells about its inside (the page ``earthbulge``).

A ball of fluid held together by its own gravity turns once in ``T``. At the equator the turning takes a part of the
weight away, so the fluid stands higher there than at the poles until both weigh the same down to the middle: Newton's
two columns. The model here is one family of balls between two old answers:

* **evenly filled**, every bit pulling every other: Newton's ball, whose exact shape is Maclaurin's spheroid,
  ``ω²/(πGρ) = 2√(1−e²)/e³·(3−2e²)·asin e − 6/e²·(1−e²)`` (Wikipedia, "Maclaurin spheroid", after Chandrasekhar 1969);
* **all pull towards the middle**: the answer of the Cartesians in Clairaut's book of 1743, axes as 576 to 577 for the
  Earth against 230 to 231 for the even ball (I. Todhunter, *A History of the Mathematical Theories of Attraction and
  the Figure of the Earth*, 1873, vol. I, art. 297; Huygens had 577 to 578, art. 54).

**In between** a share ``κ`` of the mass sits in the middle as a point and the rest fills the ball evenly. The surface is
taken as a spheroid of flattening ``f = (a − c)/a`` whose pole and equator are on one level (:func:`spin`):
``ω²/(πGρ) = (1 − κ)·h(f) + κ·8f/3`` with Maclaurin's ``h``. For ``κ = 0`` this is exact all over the surface; for
``κ > 0`` a true surface of one level is no spheroid, and only pole and equator are held to it: exact as ``f → 0``, an
approximation for a strongly flattened ball. No source states this mixture; its two ends are the sources'.

**The limit** (:func:`limit_flattening`). An even ball holds up to ``ω²/(πGρ) = 0.449331`` (Wikipedia, as above); one
with much mass in the middle ends earlier, where nothing weighs anything at the equator any more. Beyond, no
such shape exists.

**Left out:** layers (a real core is a ball of its own, not a point), strength of rock, winds of the gas planets, that a
uniform ball turning fast enough would leave the round shape for one with three different axes from ``e = 0.812670`` on
(Jacobi's; :data:`STRETCH_E`, the page says so), and the ball's getting denser under its own weight: the mean density
and the volume stay as set. Closed forms and bisection, no time loop.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: The constant of gravitation, m³/(kg·s²) (CODATA 2018).
GRAVITY = 6.6743e-11

#: The sliders' and the engine's bounds.
RADIUS_KM = (100.0, 200_000.0)
DENSITY = (300.0, 10_000.0)
CORE = (0.0, 1.0)
DAY_H = (1.0, 100.0)

#: The page's planets: the radius of the sphere of the same volume, km, the mean density, kg/m³, one turn, h (NASA's fact
#: sheets), and the flattening measured (the Earth's of WGS 84, the others' at 1 bar, NASA's fact sheets).
PLANETS: dict[str, dict[str, float]] = {
    "earth": {"radius_km": 6371.0, "density": 5513.0, "day_h": 23.9345, "flattening": 1 / 298.257223563},
    "jupiter": {"radius_km": 69_911.0, "density": 1326.0, "day_h": 9.925, "flattening": 0.06487},
    "saturn": {"radius_km": 58_232.0, "density": 687.0, "day_h": 10.656, "flattening": 0.09796},
}

#: Maclaurin's eccentricity from which a ball of three unequal axes has less energy.
STRETCH_E = 0.812670
#: Below this ``t²`` the arc tangent's series is summed: the closed form loses its digits there.
SERIES_BELOW = 0.1
SERIES_TERMS = 20
#: The flattest shape looked at, and the halvings of each bisection.
FLATTEST = 0.95
HALVINGS = 60


@dataclass(frozen=True)
class Ball:
    #: The radius of the sphere of the same volume, km.
    radius_km: float = 6371.0
    #: ρ: the mean density, core included, kg/m³.
    density: float = 5513.0
    #: κ: the share of the mass that sits in the middle.
    core: float = 0.0
    #: T: one turn against the stars, hours.
    day_h: float = 23.9345

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("radius", self.radius_km, RADIUS_KM),
            ("mean density", self.density, DENSITY),
            ("share in the middle", self.core, CORE),
            ("day", self.day_h, DAY_H),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the {name} is {low:g} to {high:g}")


def _stretch(flattening: float) -> float:
    """``t² = (a/c)² − 1``."""
    return flattening * (2 - flattening) / (1 - flattening) ** 2


def _arc(t2: float) -> float:
    """``(t − atan t)/t³``, a third for a sphere."""
    if t2 < SERIES_BELOW:
        return sum((-t2) ** k / (2 * k + 3) for k in range(SERIES_TERMS))
    t = math.sqrt(t2)
    return (t - math.atan(t)) / (t * t2)


def _even(flattening: float) -> float:
    """``h(f)``: Maclaurin's ``ω²/(πGρ)`` for the evenly filled ball, written in ``t``."""
    t2 = _stretch(flattening)
    return 2 - 2 * _arc(t2) * (3 + t2)


def spin(core: float, flattening: float) -> float:
    """``ω²/(πGρ)`` that holds a ball at ``flattening``, pole and equator on one level."""
    return (1 - core) * _even(flattening) + core * 8 * flattening / 3


def _spin_grows(core: float, flattening: float) -> bool:
    """Whether a flatter ball still turns faster: the sign of :func:`spin`'s slope."""
    t2 = _stretch(flattening)
    t = math.sqrt(t2)
    arc = _arc(t2)
    arc_slope = 1 / (t * (1 + t2)) - 3 * arc / t
    even_slope = -2 * arc_slope * (3 + t2) - 4 * arc * t
    return (1 - core) * even_slope / (t * (1 - flattening) ** 3) + core * 8 / 3 > 0


def _weights(core: float, flattening: float) -> tuple[float, float]:
    """The weight at the equator and at the pole, both over ``(4/3)πGρ·a``."""
    t2 = _stretch(flattening)
    slim = 1 - flattening
    # The even part's pull at the pole over πGρ·c: 2(1 + t²)·2·arc.
    pull = 4 * (1 + t2) * _arc(t2)
    pole = (1 - core) * 0.75 * pull * slim + core / slim
    pulled = (1 - core) * 0.75 * (2 - pull / 2) + core * slim
    return pulled - 0.75 * spin(core, flattening), pole


def _last(holds: Callable[[float], bool], high: float) -> float:
    """The largest flattening up to ``high`` at which ``holds``, true below it and false above."""
    low = 0.0
    if holds(high):
        return high
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        low, high = (middle, high) if holds(middle) else (low, middle)
    return low


def limit_flattening(core: float) -> float:
    """The flattest shape the turning can hold: at the fastest spin, or where the equator's weight is gone."""
    weighs = _last(lambda f: _weights(core, f)[0] > 0, FLATTEST)
    return _last(lambda f: _spin_grows(core, f), weighs)


def day_h(ball: Ball, flattening: float) -> float:
    """The length of the day that holds ``ball`` at ``flattening``."""
    if not 0 < flattening <= FLATTEST:
        raise ValueError(f"the flattening is above naught, up to {FLATTEST:g}")
    omega = math.sqrt(spin(ball.core, flattening) * math.pi * GRAVITY * ball.density)
    return 2 * math.pi / omega / 3600


def core_for(ball: Ball, flattening: float) -> float:
    """The share in the middle that gives ``ball``'s day the ``flattening`` measured; the ball's own share is not
    looked at. Below naught or above one where no share does."""
    even, middle = _even(flattening), 8 * flattening / 3
    return (_wanted(ball) - even) / (middle - even)


def _wanted(ball: Ball) -> float:
    omega = 2 * math.pi / (ball.day_h * 3600)
    return omega**2 / (math.pi * GRAVITY * ball.density)


@dataclass(frozen=True)
class BulgeFigures:
    #: Whether a shape exists at this day; where none does, all below are the last shape's.
    holds: bool
    #: f = (a − c)/a.
    flattening: float
    #: a and c, and their difference, km.
    equator_km: float
    pole_km: float
    bulge_km: float
    #: By what share a thing weighs less at the equator than at the pole.
    lighter: float
    #: How fast the equator goes round, m/s.
    speed_m_s: float
    #: The flattest shape and the shortest day.
    limit_flattening: float
    limit_day_h: float
    #: Whether an even ball would by now rather have three unequal axes.
    stretches: bool


def figures(ball: Ball) -> BulgeFigures:
    """The page's numbers for ``ball``."""
    limit = limit_flattening(ball.core)
    wanted = _wanted(ball)
    holds = wanted <= spin(ball.core, limit)
    f = _last(lambda x: spin(ball.core, x) <= wanted, limit) if holds else limit
    equator = ball.radius_km * (1 - f) ** (-1 / 3)
    at_equator, at_pole = _weights(ball.core, f)
    shortest = day_h(ball, limit)
    day = ball.day_h if holds else shortest
    return BulgeFigures(
        holds=holds,
        flattening=f,
        equator_km=equator,
        pole_km=equator * (1 - f),
        bulge_km=equator * f,
        lighter=1 - at_equator / at_pole,
        speed_m_s=2 * math.pi * equator / (day * 3.6),
        limit_flattening=limit,
        limit_day_h=shortest,
        stretches=ball.core == 0 and math.sqrt(f * (2 - f)) > STRETCH_E,
    )
