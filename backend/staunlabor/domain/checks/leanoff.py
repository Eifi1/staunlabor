"""Leaning out of the bend, checked: the lean of a bike without a tyre's width in Wikipedia's bend; what tyres 12 and 6
inches wide add to a lean of 25° in its example; the fastest a grip of 1.2 lets a motorcycle round a flat bend of 250 feet,
against Carter, Rose and Pentecost; and, derived, the lean of a hanging rider's bike and the speed at which he leans it as
one in line does, both from the turning moments of bike and rider about the tyre's foot, found by halving.

The task named Wikipedia's "Bicycle and motorcycle dynamics" and "Lean angle"; the second only leads to the first. The
paper (SAE Int. J. Trans. Safety 3(2), 2015) was read whole, in the copy on the site of J. S. Held (jsheld.com). Cossalter's book,
the source of the tyre's formula, and Lambourn and Wesley's measurement were not read themselves. No source read
states a figure for a hanging rider that names its bike: the thesis of M. Evertse (Delft, 2010) gives "about 1°" for a
rider 5 cm to the inside in Cossalter's model, without the masses; the page says so and does not check against it.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lean_angle as engine

_URL_WIKI = "https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_dynamics"
_CITE_WIKI = "Wikipedia, “Bicycle and motorcycle dynamics”, §Leaning"
_URL_SAE = "https://doi.org/10.4271/2015-01-1422"
_CITE_SAE = "N. Carter, N. A. Rose, D. Pentecost, SAE Int. J. Trans. Safety 3(2), 2015-01-1422"

_BEND = Source(
    cite=_CITE_WIKI,
    url=_URL_WIKI,
    quote="For example, a bike in a 10 m (33 ft) radius steady-state turn at 10 m/s (36 km/h, 22 mph) must be at an angle "
    "of 45.6°.",
)
_TYRE = Source(
    cite=_CITE_WIKI,
    url=_URL_WIKI,
    quote="For example, a motorcycle with a 12 inch wide rear tire will have t = 6 inches. If the combined bike and rider "
    "center of mass is at a height of 26 inches, then a 25° lean must be increased by 7.28°: a nearly 30% increase. If "
    "the tires are only 6 inches wide, then the lean angle increase is only 3.16°, just under half.",
)
_GRIP = Source(
    cite=_CITE_SAE + ", Introduction",
    url=_URL_SAE,
    quote="Lambourn examined friction coefficients between motorcycle tires and dry asphalt roadways and found peak "
    "friction coefficients of 1.2 [Lambourn, 2010]. With this level of friction, a motorcycle traversing a flat, 250-foot "
    "radius curve would have a friction limited speed of 67 mph.",
)
_LINE = Source(
    cite=_CITE_SAE + ", §Motorcycle Lean on a Curve",
    url=_URL_SAE,
    quote="In order to remain in equilibrium as it traverses the curve, the resultant of the normal and friction forces must "
    "act along the line connecting the tire contact patch to the center of mass of the motorcycle and rider.",
)
_HANG = Source(
    cite="Wikipedia, “Motorcycle tyre”, §History",
    url="https://en.wikipedia.org/wiki/Motorcycle_tyre",
    quote="… in which the rider moves their body far off centre for the purpose of changing the combined centre of gravity of "
    "the rider plus bike, in order to turn at a given radius and speed at less of a lean angle.",
)

_G = 9.80665
_INCH_CM = 2.54
_FOOT_M = 0.3048
_PAGE: dict[str, float] = {"speed_kmh": 90.0, "radius_m": 70.0, "shift_cm": 15.0, "tyre_cm": 16.0, "height_m": 0.6}
#: The speed at which the line slants by 25° in a bend of 50 m.
_AT_25 = 3.6 * math.sqrt(_G * 50 * math.tan(math.radians(25)))


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {key: float(value) for key, value in {**_PAGE, **values}.items()}


def _shown(**values: float) -> engine.LeanFigures:
    return engine.figures(engine.Setup(**{**_PAGE, **values}))


def _example(inches: float) -> dict[str, float]:
    """Wikipedia's example, the rider in line."""
    return {
        "speed_kmh": _AT_25,
        "radius_m": 50.0,
        "shift_cm": 0.0,
        "tyre_cm": inches * _INCH_CM,
        "height_m": 26 * _INCH_CM / 100,
    }


def _added(inches: float) -> float:
    f = _shown(**_example(inches))
    return f.inline_deg - f.ideal_deg


def _moment(lean: float, speed_ms: float, shift_m: float) -> float:
    """The turning moment inwards about the tyre's foot of a bike of 160 kg, its centre 0.5 m up, and a rider of 80 kg, his
    0.8 m up and moved inwards: their weights turn them in, their inertia in the bend of 70 m out. Tyres 16 cm wide."""
    total = 0.0
    for mass, height, aside in ((160.0, 0.5, 0.0), (80.0, 0.8, shift_m)):
        along = height - 0.08
        inwards = along * math.sin(lean) + aside * math.cos(lean)
        upwards = 0.08 + along * math.cos(lean) - aside * math.sin(lean)
        total += mass * (_G * inwards - speed_ms**2 / 70 * upwards)
    return total


def _root(rising: Callable[[float], float], low: float, high: float) -> float:
    """Where a rising function is naught, by halving."""
    for _ in range(200):
        middle = (low + high) / 2
        low, high = (low, middle) if rising(middle) > 0 else (middle, high)
    return (low + high) / 2


def _lean_by_hand(shift_m: float) -> float:
    return _root(lambda lean: _moment(lean, 25.0, shift_m), -0.5, 1.4)


def _faster_by_hand() -> float:
    lean = _lean_by_hand(0.0)
    return 3.6 * _root(lambda v: -_moment(lean, v, 0.15), 1.0, 60.0)


CASES: tuple[Case, ...] = (
    Case(
        key="lean",
        unit="°",
        expected=lambda: 45.6,
        measured=lambda: _shown(speed_kmh=36, radius_m=10, shift_cm=0, tyre_cm=0).lean_deg,
        # Printed to a tenth of a degree: half of one in 45.6.
        tolerance=0.05 / 45.6,
        sources=(_BEND,),
        setting=_setting(speed_kmh=36, radius_m=10, shift_cm=0, tyre_cm=0),
    ),
    Case(
        key="wide_tyre",
        unit="°",
        expected=lambda: 7.28,
        measured=lambda: _added(12),
        # Printed to a hundredth.
        tolerance=0.005 / 7.28,
        sources=(_TYRE,),
        setting=_setting(**_example(12)),
    ),
    Case(
        key="narrow_tyre",
        unit="°",
        expected=lambda: 3.16,
        measured=lambda: _added(6),
        tolerance=0.005 / 3.16,
        sources=(_TYRE,),
        setting=_setting(**_example(6)),
    ),
    Case(
        key="grip",
        unit="km/h",
        # 67 mph.
        expected=lambda: 67 * 1.609344,
        measured=lambda: _shown(speed_kmh=120, radius_m=250 * _FOOT_M).hold_kmh,
        # Printed to the whole mile per hour: half of one in 67.
        tolerance=0.5 / 67,
        sources=(_GRIP,),
        setting=_setting(speed_kmh=120, radius_m=250 * _FOOT_M),
    ),
    Case(
        key="hang",
        unit="°",
        expected=lambda: math.degrees(_lean_by_hand(0.15)),
        measured=lambda: _shown().lean_deg,
        # Halving against the closed form: rounding only.
        tolerance=1e-9,
        sources=(_LINE, _HANG),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="faster",
        unit="km/h",
        expected=_faster_by_hand,
        measured=lambda: _shown().faster_kmh,
        tolerance=1e-9,
        sources=(_LINE, _HANG),
        derived=True,
        setting=_setting(),
    ),
)
