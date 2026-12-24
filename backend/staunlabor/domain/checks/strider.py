"""The crank that walks, checked: the first and the last rod of the chain
against the angles S. Sünkün and others print for Jansen's lengths, and the
height of the foot's path against theirs; the width of that path against the
construction with ruler and compasses, worked here by the law of cosines
(derived); and how little the hip of a six-legged walker rises and falls,
worked the same way (derived).

Sünkün and others set the body's pivot 38 from the crank's axle at 11°, where
Jansen's 38 and 7.8 give 38.8 at 11.6°; their three cases take their body. That
alone lifts the foot 39 high instead of 22, which the page names.

The expected values are the source's numbers or this module's own construction
(:func:`_corner`, by angles, where the engine cuts circles by coordinates).
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import strandbeest_leg as engine

_CITE = (
    "S. Sünkün, B. O. Parlak, A. Yıldırım, H. A. Yavaşoğlu, “Design of a Toolbox for Kinematic Analysis of Jansen's "
    "Linkage”, Journal of Computer Science IDAP-2022, 112–119 (2022)"
)
_URL = "https://doi.org/10.53070/bbd.1173829"

_LENGTHS = Source(
    cite=f"{_CITE}, table 1, second input set",
    url=_URL,
    quote="m = 38.0 cm, L2 = 15.0 cm, L3 = 61.9 cm, L4 = 49.0 cm, L5 = 65.7 cm, L6 = 39.4 cm, L7 = 36.7 cm, "
    "L8 = 40.1 cm, L9 = 39.3 cm, L10 = 55.8 cm, L11 = 41.5 cm, L12 = 50.0 cm, α = 11°",
)
_ANGLES = Source(
    cite=f"{_CITE}, table 1, second output set",
    url=_URL,
    quote="Ѳ22 = 272.16° … Ѳ5 = 104.18° … Ѳ12 = 114.45° … Step height = 39.41 cm",
)
_JANSEN = Source(
    cite="Theo Jansen, strandbeest.com, “leg system” (as archived on 22 July 2018)",
    url="https://web.archive.org/web/20180722011601/http://www.strandbeest.com/beests_leg.php",
    quote="These, then, are the holy numbers: a = 38, b = 41.5, c = 39.3, d = 40.1, e = 55.8, f = 39.4, g = 36.7, "
    "h = 65.7, i = 49, j = 50, k = 61.9, l=7.8, m=15 .",
)
_COMPASSES = Source(
    cite="Wikibooks, “Comparison of crank based leg mechanism/draw the Jansen linkage”",
    url="https://en.wikibooks.org/wiki/Comparison_of_crank_based_leg_mechanism/draw_the_Jansen_linkage",
    quote="Note that when two points and two lengths are given, there are always two solutions, speak crossing points. "
    "Given that we already know the general shape of the mechanism, we know which one we need.",
)
_WHEEL = Source(
    cite="Theo Jansen, strandbeest.com, “leg system” (as archived on 22 July 2018)",
    url="https://web.archive.org/web/20180722011601/http://www.strandbeest.com/beests_leg.php",
    quote="The same holds for a wheel; the axle also describes a horizontal straight line. The beach animal doesn't "
    "lurch.",
)
_THREE = Source(
    cite="Wikibooks, “OpenSCAD User Manual/Example/Strandbeest”",
    url="https://en.wikibooks.org/wiki/OpenSCAD_User_Manual/Example/Strandbeest",
    quote="The strandbeest() module then draws a group of three leg pairs for the left side of the beast",
)

#: Their body: the pivot 38 away at 11°.
_THEIRS = engine.Walker(a=38 * math.cos(math.radians(11)), l=38 * math.sin(math.radians(11)), legs=1)
_THEIR_TURN = 272.16
_ONE = engine.Walker(legs=1)
_SIX = engine.Walker()

_Point = tuple[float, float]


def _direction(p: _Point, q: _Point) -> float:
    """The direction from ``p`` to ``q``, degrees."""
    return math.degrees(math.atan2(q[1] - p[1], q[0] - p[0]))


def _rod(start: str, end: str) -> float:
    """The direction of the rod between two joints of the engine's leg, set as theirs."""
    leg = engine.pose(_THEIRS, _THEIR_TURN)
    assert leg is not None
    return _direction(getattr(leg, start), getattr(leg, end))


def _corner(p: _Point, r: float, q: _Point, s: float, side: int) -> _Point:
    """The third corner of a triangle, ``r`` from ``p`` and ``s`` from ``q``: by the law of cosines."""
    apart = math.dist(p, q)
    angle = math.radians(_direction(p, q)) + side * math.acos((r * r + apart * apart - s * s) / (2 * r * apart))
    return p[0] + r * math.cos(angle), p[1] + r * math.sin(angle)


def _foot(turn_deg: float) -> _Point:
    """Jansen's foot, built up triangle by triangle from his numbers."""
    turn = math.radians(turn_deg)
    pivot, pin = (-38.0, -7.8), (15 * math.cos(turn), 15 * math.sin(turn))
    upper = _corner(pivot, 41.5, pin, 50.0, 1)
    outer = _corner(pivot, 40.1, upper, 55.8, 1)
    knee = _corner(pivot, 39.3, pin, 61.9, -1)
    heel = _corner(knee, 36.7, outer, 39.4, 1)
    return _corner(knee, 49.0, heel, 65.7, 1)


def _width() -> float:
    xs = [_foot(t / 4)[0] for t in range(1440)]
    return max(xs) - min(xs)


def _wobble() -> float:
    """Three cranks 120° apart, two mirrored legs on each: the lowest of the six feet, over a turn."""
    y = [_foot(t / 4)[1] for t in range(1440)]
    lowest = [min(min(y[(t + n * 480) % 1440], y[(720 - t - n * 480) % 1440]) for n in range(3)) for t in range(1440)]
    return max(lowest) - min(lowest)


def _figure(w: engine.Walker, name: str) -> float:
    value = getattr(engine.figures(w), name)
    assert value is not None
    return float(value)


def _setting(w: engine.Walker, turn_deg: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {**{name: float(value) for name, value in asdict(w).items()}, "turn_deg": turn_deg}


CASES: tuple[Case, ...] = (
    Case(
        key="first_rod",
        unit="°",
        expected=lambda: 114.45,
        measured=lambda: _rod("pin", "upper"),
        # Two decimals printed, in the angles and in the crank's.
        tolerance=2e-4,
        sources=(_ANGLES, _LENGTHS),
        setting=_setting(_THEIRS, _THEIR_TURN),
    ),
    Case(
        key="last_rod",
        unit="°",
        expected=lambda: 104.18,
        measured=lambda: _rod("foot", "heel"),
        tolerance=2e-4,
        sources=(_ANGLES, _LENGTHS),
        setting=_setting(_THEIRS, _THEIR_TURN),
    ),
    Case(
        key="step_height",
        unit="cm",
        expected=lambda: 39.41,
        measured=lambda: _figure(_THEIRS, "lift"),
        # The path has a sharp tip at the top, which a coarser row of angles cuts off; theirs is not given.
        tolerance=0.01,
        sources=(_ANGLES, _LENGTHS),
        setting=_setting(_THEIRS, 0.0),
    ),
    Case(
        key="path_width",
        unit="cm",
        expected=_width,
        measured=lambda: _figure(_ONE, "width"),
        # The engine looks every half degree, this module every quarter.
        tolerance=1e-4,
        sources=(_JANSEN, _COMPASSES),
        derived=True,
        setting=_setting(_ONE, 0.0),
    ),
    Case(
        key="quiet_hip",
        unit="cm",
        expected=_wobble,
        measured=lambda: _figure(_SIX, "wobble"),
        # Less than a millimetre, found at every half degree and at every quarter.
        tolerance=0.01,
        sources=(_WHEEL, _JANSEN, _THREE),
        derived=True,
        setting=_setting(_SIX, 0.0),
    ),
)
