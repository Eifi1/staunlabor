"""The banked curve, checked: the tilt that fits a motorway bend and the grip a slow driver needs on a steep one, against
OpenStax's College Physics; the speed that fits a railway curve and how far its tilt falls short for a faster train, against
Wikipedia's "Cant deficiency"; and, derived, the highest speed that holds, from the forces by halving, and the time a slip
takes, in small steps.

The task named Wikipedia's "Banked turn" and "Cant (road/rail)". The first has the formulas without a number worked out; the
second the railways' largest cants. No measurement of a car on a banked road was found.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import banked_curve as engine

_PROBLEMS = "https://openstax.org/books/college-physics-2e/pages/6-problems-exercises"
_ANSWERS = "https://openstax.org/books/college-physics-2e/pages/chapter-6"
_HIGHWAY = Source(
    cite="OpenStax, College Physics 2e, chapter 6, problem 25",
    url=_PROBLEMS,
    quote="What is the ideal banking angle for a gentle turn of 1.20 km radius on a highway with a 105 km/h speed limit (about "
    "65 mi/h), assuming everyone travels at the limit?",
)
_HIGHWAY_ANSWER = Source(cite="OpenStax, College Physics 2e, answer key, 25", url=_ANSWERS, quote="4.14º")
_SLOW = Source(
    cite="OpenStax, College Physics 2e, chapter 6, problem 30",
    url=_PROBLEMS,
    quote="(a) Calculate the ideal speed to take a 100 m radius curve banked at 15.0º. (b) What is the minimum coefficient of "
    "friction needed for a frightened driver to take the same curve at 20.0 km/h?",
)
_SLOW_ANSWER = Source(cite="OpenStax, College Physics 2e, answer key, 30", url=_ANSWERS, quote="a) 16.2 m/s b) 0.234")
_CITE_RAIL = "Wikipedia, “Cant deficiency”, §Example"
_URL_RAIL = "https://en.wikipedia.org/wiki/Cant_deficiency"
_RAIL = Source(
    cite=_CITE_RAIL,
    url=_URL_RAIL,
    quote="Taking an example, a curve with curvature 1.0 degree per 100 ft chord (radius 1,746.40 m = 5,729.65 ft), GE = "
    "1511.3 mm (59.5 inches), and SE = 152.4 mm (6.0 inches) will have … = 41.6638 m/s = 149.99 km/h = 93.20 mph",
)
_SHORT = Source(
    cite=_CITE_RAIL,
    url=_URL_RAIL,
    quote="If a vehicle traverses that curve at a speed of 55.880 m/s (= 201.17 km/h = 125 mph), then the cant deficiency "
    "will be … = 118.7 mm (= 4.67 in)",
)
_FORCES = Source(
    cite="Wikipedia, “Banked turn”, §Banked turn with friction",
    url="https://en.wikipedia.org/wiki/Banked_turn",
    quote="When calculating a maximum velocity for our automobile, friction will point down the incline and towards the center "
    "of the circle. Therefore, we must add the horizontal component of friction to that of the normal force.",
)

_G = 9.80665
_PAGE: dict[str, float] = {"speed_kmh": 60.0, "radius_m": 100.0, "bank_deg": 15.0, "grip": 0.1}
#: The railway curve: the width the cant is measured over and the cant, mm; the tilt they make, degrees.
_WIDE_MM, _CANT_MM = 1511.3, 152.4
_TILT = math.degrees(math.asin(_CANT_MM / _WIDE_MM))


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {key: float(value) for key, value in {**_PAGE, **values}.items()}


def _shown(**values: float) -> engine.CurveFigures:
    return engine.figures(engine.Setup(**{**_PAGE, **values}))


def _root(rising: Callable[[float], float], low: float, high: float) -> float:
    """Where a rising function is naught, by halving."""
    for _ in range(100):
        middle = (low + high) / 2
        low, high = (low, middle) if rising(middle) > 0 else (middle, high)
    return (low + high) / 2


def _short_of_circle(speed_ms: float) -> float:
    """What the page's bend asks for towards its middle less what road and tyres give there at most, per kilogram: the road's
    push from the balance up and down, friction at its limit and down the slope."""
    tilt = math.radians(15)
    push = _G / (math.cos(tilt) - 0.1 * math.sin(tilt))
    return speed_ms**2 / 100 - push * (math.sin(tilt) + 0.1 * math.cos(tilt))


def _slip_by_steps() -> float:
    """The time for 2.5 m up the page's slope at 80 km/h, in steps of a tenth of a millisecond."""
    tilt = math.radians(15)
    outwards = (80 / 3.6) ** 2 / 100
    pull = outwards * math.cos(tilt) - _G * math.sin(tilt) - 0.1 * (_G * math.cos(tilt) + outwards * math.sin(tilt))
    speed = way = seconds = 0.0
    step = 1e-4
    while True:
        after = speed + pull * step
        further = way + (speed + after) / 2 * step
        if further >= 2.5:
            return seconds + step * (2.5 - way) / (further - way)
        speed, way, seconds = after, further, seconds + step


CASES: tuple[Case, ...] = (
    Case(
        key="highway",
        unit="°",
        expected=lambda: 4.14,
        measured=lambda: _shown(speed_kmh=105, radius_m=1200, bank_deg=4.14).lean_deg,
        # Printed to a hundredth of a degree, with g = 9.80 in the book: that takes 0.003 more.
        tolerance=0.008 / 4.14,
        sources=(_HIGHWAY, _HIGHWAY_ANSWER),
        setting=_setting(speed_kmh=105, radius_m=1200, bank_deg=4.14),
    ),
    Case(
        key="timid",
        unit="",
        expected=lambda: 0.234,
        # The tyres hold the car up the slope: below naught in the engine.
        measured=lambda: -_shown(speed_kmh=20, grip=0.3).grip_needed,
        # Printed to a thousandth, and cut there: 0.2345.
        tolerance=0.0006 / 0.234,
        sources=(_SLOW, _SLOW_ANSWER),
        setting=_setting(speed_kmh=20, grip=0.3),
    ),
    Case(
        key="train",
        unit="km/h",
        expected=lambda: 149.99,
        measured=lambda: _shown(speed_kmh=149.99, radius_m=1746.4, bank_deg=_TILT).neutral_kmh,
        # Printed to a hundredth.
        tolerance=0.005 / 149.99,
        sources=(_RAIL,),
        setting=_setting(speed_kmh=149.99, radius_m=1746.4, bank_deg=_TILT),
    ),
    Case(
        key="deficiency",
        unit="mm",
        expected=lambda: 118.7,
        # The cant that would fit the faster train, less the one there is.
        measured=lambda: (
            _WIDE_MM * math.sin(math.radians(_shown(speed_kmh=201.168, radius_m=1746.4, bank_deg=_TILT).lean_deg))
            - _CANT_MM
        ),
        # Printed to a tenth.
        tolerance=0.05 / 118.7,
        sources=(_RAIL, _SHORT),
        setting=_setting(speed_kmh=201.168, radius_m=1746.4, bank_deg=_TILT),
    ),
    Case(
        key="fastest",
        unit="km/h",
        expected=lambda: 3.6 * _root(_short_of_circle, 1.0, 60.0),
        measured=lambda: _shown().fastest_kmh,
        # Halving against the closed form: rounding only.
        tolerance=1e-9,
        sources=(_FORCES,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="slip",
        unit="s",
        expected=_slip_by_steps,
        measured=lambda: _shown(speed_kmh=80).edge_s,
        # The last step is cut off in proportion: a few billionths of a second.
        tolerance=1e-6,
        sources=(_FORCES,),
        derived=True,
        setting=_setting(speed_kmh=80),
    ),
)
