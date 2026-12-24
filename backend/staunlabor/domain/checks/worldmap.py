"""Greenland is not that big, checked: Mercator's scale at 35 degrees against Snyder's worked example; its area
scale over Greenland and the Equal Earth map's stretch at the equator against Wikipedia's figures; how often
Greenland fits into Africa against the two areas as they are given; the shortest way from Zurich to Los
Angeles by the law of cosines; and the way of one course by its own formula.

Snyder was read in the machine reading of the U.S. Geological Survey's scan, which garbles the formulas; the
quotes keep his words and figures and set the signs as the page prints them.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import map_projection as engine

_SNYDER = "https://pubs.usgs.gov/pp/1395/report.pdf"
_BOOK = "J. P. Snyder, Map Projections: A Working Manual (U.S. Geological Survey Professional Paper 1395, 1987)"

_EXAMPLE = Source(
    cite=f"{_BOOK}, p. 266",
    url=_SNYDER,
    quote="Given: Radius of sphere: R = 1.0 unit; Central meridian: λ₀ = 180° W. long.; Point: φ = 35° N. lat., "
    "λ = 75° W. long. … h = k = sec 35° = 1/cos 35° = 1/0.8191520 = 1.2207746",
)
_AREA = Source(
    cite="Wikipedia, “Mercator projection”",
    url="https://en.wikipedia.org/wiki/Mercator_projection",
    quote="The area scale factor is the product of the parallel and meridian scales hk = sec²φ. For Greenland, taking "
    "73° as a median latitude, hk ≈ 11.7.",
)
_GREENLAND = Source(
    cite="Wikipedia, “Greenland”",
    url="https://en.wikipedia.org/wiki/Greenland",
    quote="The total area is 2,166,086 km² (including other offshore minor islands)",
)
_AFRICA = Source(
    cite="Wikipedia, “Africa” (the table's area)",
    url="https://en.wikipedia.org/wiki/Africa",
    quote="30,370,000 km²",
)
_EQUAL = Source(
    cite="Wikipedia, “Equal Earth projection”",
    url="https://en.wikipedia.org/wiki/Equal_Earth_projection",
    quote="At locations closer to the equator than this, shapes are elongated in the north-south direction and "
    "compressed in the east-west direction, reaching a maximum shape distortion of 1.35.",
)
_GREAT = Source(
    cite=f"{_BOOK}, p. 30",
    url=_SNYDER,
    quote="equation (5-2) becomes the following for great circle distance: "
    "cos c = sin φ₁ sin φ + cos φ₁ cos φ cos (λ − λ₀)",
)
_RHUMB = Source(
    cite="Wikipedia, “Rhumb line”",
    url="https://en.wikipedia.org/wiki/Rhumb_line",
    quote="The distance between two points Δs, measured along a loxodrome, is simply the absolute value of the secant "
    "of the bearing (azimuth) times the north–south distance (except for circles of latitude for which the distance "
    "becomes infinite)",
)

_LON, _LAT = engine.HOME["greenland"]


def _setting(name: str, lon: float, lat: float, show: str) -> dict[str, float | str]:
    """What "Set it up" sets: the map, Greenland at a place, and what is drawn beside it."""
    return {"map": name, "piece": "greenland", "lon_deg": lon, "lat_deg": lat, "show": show}


def _cosines() -> float:
    """The shortest way by Snyder's (5-3), the engine's being his (5-3a)."""
    (lam1, phi1), (lam2, phi2) = (tuple(map(math.radians, p)) for p in (engine.ZURICH, engine.LOS_ANGELES))
    cosine = math.sin(phi1) * math.sin(phi2) + math.cos(phi1) * math.cos(phi2) * math.cos(lam2 - lam1)
    return math.acos(cosine) * 6371.0


def _one_course() -> float:
    """The way of one course: the course from the map's straight line, ``y = ln tan(45° + φ/2)``."""
    (lam1, phi1), (lam2, phi2) = (tuple(map(math.radians, p)) for p in (engine.ZURICH, engine.LOS_ANGELES))
    up = math.log(math.tan(math.pi / 4 + phi2 / 2)) - math.log(math.tan(math.pi / 4 + phi1 / 2))
    return 6371.0 * abs(phi2 - phi1) * math.hypot(lam2 - lam1, up) / abs(up)


CASES: tuple[Case, ...] = (
    Case(
        key="scale",
        unit="",
        expected=lambda: 1.2207746,
        measured=lambda: engine.ellipse("mercator", _LON, 35.0).long,
        tolerance=1e-7,
        sources=(_EXAMPLE,),
        setting=_setting("mercator", _LON, 35.0, "circles"),
    ),
    Case(
        key="area",
        unit="",
        expected=lambda: 11.7,
        measured=lambda: engine.ellipse("mercator", _LON, _LAT).area,
        # The source rounds to a tenth.
        tolerance=0.005,
        sources=(_AREA,),
        setting=_setting("mercator", _LON, _LAT, "circles"),
    ),
    Case(
        key="africa",
        unit="",
        expected=lambda: 30_370_000 / 2_166_086,
        measured=lambda: engine.figures("equal_earth", "greenland", _LON, _LAT).africa_true,
        # The page's coastlines are coarse, and most of Africa's islands are left out.
        tolerance=0.02,
        sources=(_AFRICA, _GREENLAND),
        setting=_setting("equal_earth", _LON, _LAT, "none"),
    ),
    Case(
        key="stretch",
        unit="",
        expected=lambda: 1.35,
        measured=lambda: engine.ellipse("equal_earth", 0.0, 0.0).long / engine.ellipse("equal_earth", 0.0, 0.0).short,
        # The source rounds to a hundredth.
        tolerance=0.004,
        sources=(_EQUAL,),
        setting=_setting("equal_earth", 0.0, 0.0, "circles"),
    ),
    Case(
        key="great",
        unit="km",
        expected=_cosines,
        measured=lambda: engine.flight(1).great_km,
        tolerance=1e-9,
        sources=(_GREAT,),
        setting=_setting("winkel", _LON, _LAT, "flight"),
    ),
    Case(
        key="rhumb",
        unit="km",
        expected=_one_course,
        measured=lambda: engine.flight(1).rhumb_km,
        tolerance=1e-9,
        sources=(_RHUMB,),
        setting=_setting("mercator", _LON, _LAT, "flight"),
    ),
)
