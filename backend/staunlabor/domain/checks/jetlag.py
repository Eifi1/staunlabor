"""The clock in the head, checked: how far it falls behind, the flight that turns it round, how much longer east takes than west,
the days east against the source's own equation for many cells; a clock of exactly 24 hours and the days west by hand (derived).

The page's equation is the source's with every cell in step. ``crowd`` integrates the source's own equation (5) here, with its
numbers and its mark for "recovered", so it says how much that simplification costs. Expected values never come from the engine.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import circadian_clock as engine

_CITE = "Z. Lu, K. Klein-Cardeña, S. Lee, T. M. Antonsen, M. Girvan, E. Ott, “Resynchronization of circadian oscillators and the "
_CITE += "east-west asymmetry of jet-lag”, Chaos 26, 094811 (2016)"
_URL = "https://doi.org/10.1063/1.4954275"

_NUMBERS = Source(
    cite=f"{_CITE}, eqs. (7) to (10)",
    url=_URL,
    quote="Δ = 3.8 × 10⁻³ (rad h⁻¹); Ω = 1.4Δ = 2π/24 − 2π/24.5; K = 4.5Δ; F = 3.5Δ, as our reference parameter set.",
)
_BORDER = Source(
    cite=f"{_CITE}, section III B",
    url=_URL,
    quote="9-h eastward travel typically corresponds to the border between jet-lag recovery by phase advancing or delaying, "
    "and thus is considered most disruptive.",
)
_SPEEDS = Source(
    cite=f"{_CITE}, section III B",
    url=_URL,
    quote="it is sometimes claimed that, on average, an individual approximately retrains his/her phase by 1 h per day after an "
    "eastward travel and retrains his/her phase by 1.5 h per day after a westward travel.",
)
_EQUATION = Source(
    cite=f"{_CITE}, eq. (5) and Fig. 3",
    url=_URL,
    quote="ż = ½[(Kz + F) − z²(Kz + F)*] − (Δ + iΩ)z […] We define recovery from jet-lag to have occurred when |z(t) − z_st| "
    "drops below 0.2",
)

_PAGE = engine.Clock()
_NINE = engine.Clock(zones=9)
_EVEN = engine.Clock(period_h=24.0)

_SPREAD = 3.8e-3
_SLOWER = 1.4 * _SPREAD
_RAD_H = 2 * math.pi / 24


def _setting(clock: engine.Clock) -> dict[str, float | str]:
    return dict(asdict(clock))


def _flow(z: complex) -> complex:
    pull = 4.5 * _SPREAD * z + 3.5 * _SPREAD
    return (pull - z * z * pull.conjugate()) / 2 - (_SPREAD + 1j * _SLOWER) * z


def _step(z: complex, h: float) -> complex:
    a = _flow(z)
    b = _flow(z + h / 2 * a)
    c = _flow(z + h / 2 * b)
    return z + h / 6 * (a + 2 * b + 2 * c + _flow(z + h * c))


def _crowd_days(zones: int) -> float:
    """The source's equation (5), an hour a step: 400 days at home, then the flight, until ``|z − z_st| < 0.2``."""
    home: complex = 1.0
    for _ in range(9600):
        home = _step(home, 1.0)
    z, hours = home * cmath.exp(-1j * zones * _RAD_H), 0
    while abs(z - home) >= 0.2:
        z, hours = _step(z, 1.0), hours + 1
    return hours / 24


def _west_by_strips() -> float:
    """Hours over hours a day, summed from six hours ahead to one hour ahead of the habit, by Simpson's rule."""
    drift = 24 * (1 - 24 / 24.5)
    habit = math.asin(drift / 1.22)
    strips = 2000
    width = 5 / strips

    def slowness(ahead: float) -> float:
        return 1 / (drift + 1.22 * math.sin(ahead * _RAD_H - habit))

    inner = sum((4 if i % 2 else 2) * slowness(1 + i * width) for i in range(1, strips))
    return width / 3 * (slowness(1) + inner + slowness(6))


CASES: tuple[Case, ...] = (
    Case(
        key="drift",
        unit="h/d",
        expected=lambda: _SLOWER / _RAD_H * 24,
        measured=lambda: engine.figures(_PAGE).drift_h,
        # The source gives Δ to two digits.
        tolerance=0.01,
        sources=(_NUMBERS,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="turn",
        unit="h",
        expected=lambda: 9.0,
        measured=lambda: engine.figures(_NINE).turn_h,
        # "Typically", in whole time zones.
        tolerance=0.05,
        sources=(_BORDER, _NUMBERS),
        setting=_setting(_NINE),
    ),
    Case(
        key="ratio",
        unit="",
        expected=lambda: 1.5,
        measured=lambda: (engine.days_needed(_PAGE, 6) or 0.0) / (engine.days_needed(_PAGE, -6) or 1.0),
        # "Approximately", and it depends on the flight and on what counts as adjusted.
        tolerance=0.1,
        sources=(_SPEEDS,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="crowd",
        unit="d",
        expected=lambda: _crowd_days(6),
        measured=lambda: engine.figures(_PAGE).east_days or 0.0,
        # Two models and two marks for "adjusted": 0.2 there, an hour here.
        tolerance=0.05,
        sources=(_EQUATION, _NUMBERS),
        setting=_setting(_PAGE),
    ),
    Case(
        key="even",
        unit="d",
        expected=lambda: math.log(math.tan(math.pi / 4) / math.tan(math.pi / 24)) / (1.22 * _RAD_H),
        measured=lambda: engine.figures(_EVEN).east_days or 0.0,
        tolerance=1e-9,
        sources=(_EQUATION,),
        setting=_setting(_EVEN),
        derived=True,
    ),
    Case(
        key="west",
        unit="d",
        expected=_west_by_strips,
        measured=lambda: engine.figures(_PAGE).west_days or 0.0,
        tolerance=1e-9,
        sources=(_EQUATION,),
        setting=_setting(_PAGE),
        derived=True,
    ),
)
