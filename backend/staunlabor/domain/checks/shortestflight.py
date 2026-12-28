"""The shortest flight (the page ``shortestflight``), checked: the worked example of Wikipedia's "Great-circle navigation" from
Valparaíso to Shanghai, its distance and its first course; the passage over 90 degrees of longitude at 60° north of "Rhumb line", both
ways round; the place furthest from the equator on the way from Valparaíso, from the example's own node (derived); and the string from
Zurich to Tokyo held at 60° north, by the cosine formula twice (derived).

"Rhumb line" calls the difference at 60° "8.5%"; its own two lengths make 8.7 %, which is what the page says. Its lengths come from
nautical miles, 60 to a degree, so its Earth is a ball of 6366.7 km: the page's of 6371 km has 0.07 % more, hence the tolerance.

What is measured is the engine's :func:`figures`, the numbers the page shows; the expected values are worked from the sources' numbers
and formulas, never from the engine.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import great_circle as engine

_URL_GREAT = "https://en.wikipedia.org/wiki/Great-circle_navigation"
_URL_RHUMB = "https://en.wikipedia.org/wiki/Rhumb_line"

_EXAMPLE = Source(
    cite="Wikipedia, “Great-circle navigation”, §Example",
    url=_URL_GREAT,
    quote="Compute the great circle route from Valparaíso, φ1 = −33°, λ1 = −71.6°, to Shanghai, φ2 = 31.4°, λ2 = 121.8°. "
    "The formulas for course and distance give λ12 = −166.6°, α1 = −94.41°, α2 = −78.42°, and σ12 = 168.56°. "
    "Taking the earth radius to be R = 6371 km, the distance is s12 = 18743 km.",
)
_NODE = Source(
    cite="Wikipedia, “Great-circle navigation”, §Example",
    url=_URL_GREAT,
    quote="To compute points along the route, first find α0 = −56.74°, σ01 = −96.76°, σ02 = 71.8°, λ01 = 98.07°, and λ0 = −169.67°.",
)
_VERTEX = Source(
    cite="Wikipedia, “Great-circle navigation”, §Finding way-points",
    url=_URL_GREAT,
    quote="Likewise, the vertex, the point on the great circle with greatest latitude, is found by substituting σ = 1/2π.",
)
_SINE = Source(
    cite="Wikipedia, “Great-circle navigation”, §Finding way-points, note",
    url=_URL_GREAT,
    quote="A simpler formula is sin φ = cos α0 sin σ; however, this is less accurate when φ ≈ ±1/2π",
)
_COSINE = Source(
    cite="Wikipedia, “Great-circle navigation”, §Course, note",
    url=_URL_GREAT,
    quote="A simpler formula is cos σ12 = sin φ1 sin φ2 + cos φ1 cos φ2 cos λ12; however, this is numerically less accurate if σ12 small.",
)
_SIXTY = Source(
    cite="Wikipedia, “Rhumb line”, §Application",
    url=_URL_RHUMB,
    quote="The point can be illustrated with an east–west passage over 90 degrees of longitude along the equator, for which the great "
    "circle and rhumb line distances are the same, at 10,000 kilometres (5,400 nautical miles). … But at 60 degrees north the great circle "
    "distance is 4,602 km (2,485 nmi) while the rhumb line is 5,000 km (2,700 nmi), a difference of 8.5%.",
)

#: The sources' numbers, written out again by hand. A nautical mile is 1.852 km.
_NMI_KM = 1.852
_EARTH_KM = 6371.0
#: Zurich's and Tokyo's airports, degrees north and east.
_ZURICH = (47 + 27 / 60 + 53 / 3600, 8 + 32 / 60 + 57 / 3600)
_TOKYO = (35 + 45 / 60 + 55 / 3600, 140 + 23 / 60 + 8 / 3600)
_FINGER = 60.0

_SAILING = engine.Flight(-33.0, -71.6, 31.4, 121.8, 0.0)
_PARALLEL = engine.Flight(60.0, 0.0, 60.0, 90.0, 60.0)
_HELD = engine.Flight(finger_deg=_FINGER)


def _cosine_km(lat1: float, lat2: float, apart: float) -> float:
    """``R·arccos(sin φ1·sin φ2 + cos φ1·cos φ2·cos λ12)``."""
    a, b, lam = math.radians(lat1), math.radians(lat2), math.radians(apart)
    return _EARTH_KM * math.acos(math.sin(a) * math.sin(b) + math.cos(a) * math.cos(b) * math.cos(lam))


def _held_km() -> float:
    """From Zurich to 60° north on the meridian halfway, and on to Tokyo."""
    half = (_TOKYO[1] - _ZURICH[1]) / 2
    return _cosine_km(_ZURICH[0], _FINGER, half) + _cosine_km(_FINGER, _TOKYO[0], half)


def _setting(flight: engine.Flight) -> dict[str, float | str]:
    """What the page's "Set it up" sets: both towns and the finger."""
    return {
        "start_lat": flight.start_lat,
        "start_lon": flight.start_lon,
        "goal_lat": flight.goal_lat,
        "goal_lon": flight.goal_lon,
        "finger_deg": flight.finger_deg,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="distance",
        unit="km",
        expected=lambda: 18_743.0,
        measured=lambda: engine.figures(_SAILING).great_km,
        # The source rounds to whole kilometres: half of one in 18,743.
        tolerance=3e-5,
        sources=(_EXAMPLE,),
        setting=_setting(_SAILING),
    ),
    Case(
        key="course",
        unit="°",
        # −94.41°, counted clockwise from north: 265.59°.
        expected=lambda: 360 - 94.41,
        measured=lambda: engine.figures(_SAILING).start_course_deg,
        # The source rounds to a hundredth of a degree.
        tolerance=3e-5,
        sources=(_EXAMPLE,),
        setting=_setting(_SAILING),
    ),
    Case(
        key="sixty_great",
        unit="km",
        expected=lambda: 2485 * _NMI_KM,
        measured=lambda: engine.figures(_PARALLEL).great_km,
        # The source's ball is 0.07 % smaller, and it rounds to a nautical mile, 0.02 %.
        tolerance=1e-3,
        sources=(_SIXTY,),
        setting=_setting(_PARALLEL),
    ),
    Case(
        key="sixty_line",
        unit="km",
        expected=lambda: 2700 * _NMI_KM,
        measured=lambda: engine.figures(_PARALLEL).line_km,
        # As above.
        tolerance=1e-3,
        sources=(_SIXTY,),
        setting=_setting(_PARALLEL),
    ),
    Case(
        key="furthest",
        unit="°",
        # From σ = −96.76° at the start to 71.8° the way passes σ = −90°: sin φ = −cos 56.74°, φ = −33.26°.
        expected=lambda: -math.degrees(math.asin(math.cos(math.radians(56.74)))),
        measured=lambda: engine.figures(_SAILING).furthest_deg,
        # α0 is rounded to a hundredth of a degree: 0.005 in 33.26.
        tolerance=2e-4,
        sources=(_NODE, _VERTEX, _SINE),
        derived=True,
        setting=_setting(_SAILING),
    ),
    Case(
        key="string",
        unit="km",
        # 4348 km from Zurich to the finger and 5315 km on to Tokyo.
        expected=_held_km,
        measured=lambda: engine.figures(_HELD).string_km,
        # The same angles by another formula: rounding only.
        tolerance=1e-9,
        sources=(_COSINE,),
        derived=True,
        setting=_setting(_HELD),
    ),
)
