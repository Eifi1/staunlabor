"""The bird that keeps its home clock, checked: the shortest way of Greenland's wheatears, the same flight by three
compasses against the paper's own table, how fast a course by the clock of home turns, and the push of a steady wind.

Read on 2026-12-26: R. Muheim, H. Schmaljohann, T. Alerstam (Movement Ecology 6, 8, 2018), whole; its table 1 gives
the flights as multiples of the shortest way, for a start on 1 August and nights of 200 km, rounded to two decimals:
half a percent of room. J. D. McLaren, H. Schmaljohann, B. Blasius (Communications Biology 5, 1058, 2022) give the
sun's pace close to sunset as an approximation, so its case leaves one percent. T. Alerstam and S.-G. Pettersson's own
paper of 1991 was not read; both quote it. No source joins the wind to a course by the stars: that case is derived.

The page draws the browser port (``simulate/migrationbird.ts``), held to this engine.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sun_compass_route as engine

_M_CITE = (
    "R. Muheim, H. Schmaljohann, T. Alerstam, “Feasibility of sun and magnetic compass mechanisms in avian "
    "long-distance migration”, Movement Ecology 6, 8 (2018)"
)
_M_URL = "https://doi.org/10.1186/s40462-018-0126-4"

_TABLE = Source(
    cite=f"{_M_CITE}, table 1, northern wheatear",
    url=_M_URL,
    quote="70° N, 54° W | 15° N, 15° W | 6672 | [Rhumbline route] 1.01 | […] | [Autumn: Time-comp. sunset compass "
    "route] 1.00 | [Fixed (menotactic) sunset compass route] 1.09",
)
_STARS = Source(
    cite=f"{_M_CITE}, the five routes",
    url=_M_URL,
    quote="rhumbline (loxodrome) route, which birds may follow if they use a star compass",
)
_CLOCK = Source(
    cite=f"{_M_CITE}, time-compensated sunset compass",
    url=_M_URL,
    quote="Hence, orientation at the next flight step will change because of the combined effects of the change in "
    "sunset azimuth at the new site compared to the initial site and the change in the bird’s orientation in relation "
    "to the sun position because of the time difference from the initial departure site.",
)
_FIXED = Source(
    cite=f"{_M_CITE}, fixed sunset compass",
    url=_M_URL,
    quote="Birds following fixed (menotactic) sunset compass routes are assumed to orient at a fixed angle in relation "
    "to the local sunset azimuth throughout the migratory journey",
)
_COSINES = Source(
    cite="Wikipedia, “Great-circle navigation”, a simpler formula",
    url="https://en.wikipedia.org/wiki/Great-circle_navigation",
    quote="cos σ₁₂ = sin φ₁ sin φ₂ + cos φ₁ cos φ₂ cos λ₁₂",
)
_PACE = Source(
    cite="J. D. McLaren, H. Schmaljohann, B. Blasius, “Predicting performance of naïve migratory animals, from many "
    "wrongs to self-correction”, Communications Biology 5, 1058 (2022), eq. (11)",
    url="https://doi.org/10.1038/s42003-022-03995-5",
    quote="∂θₛ/∂h ≅ 2π sin ϕ / 24, resulting in a “time-compensated” offset in heading on departure ( Δᾱ ≅ Δλ sin ϕ",
)
_RHUMB = Source(
    cite="Wikipedia, “Rhumb line”, mathematical description",
    url="https://en.wikipedia.org/wiki/Rhumb_line",
    quote="λ(φ | β, λ₀, φ₀) = tan β · (gd⁻¹φ − gd⁻¹φ₀) + λ₀ […] gd⁻¹φ = arsinh(tan φ)",
)

#: By hand, not the engine's: Greenland's wheatears and their goal, degrees; the ball; a night's flight, km.
_NORTH, _WEST, _SOUTH, _GOAL = 70.0, -54.0, 15.0, -15.0
_BALL_KM, _NIGHT_KM = 6371.0, 200.0


def _between_km(lat1: float, lat2: float, east: float) -> float:
    a, b, lam = math.radians(lat1), math.radians(lat2), math.radians(east)
    return _BALL_KM * math.acos(math.sin(a) * math.sin(b) + math.cos(a) * math.cos(b) * math.cos(lam))


def _drawn_km() -> float:
    """The shortest way as the page draws it, its stretches added up."""
    way = engine.great_circle("greenland", 12)
    return sum(_between_km(p[1], q[1], q[0] - p[0]) for p, q in itertools.pairwise(way))


def _blown_km() -> float:
    """On Mercator's map the bird under a steady wind flies a straight line too, of another slope."""
    course = math.radians(155.2)
    slope = (_NIGHT_KM * math.sin(course) + 20) / (_NIGHT_KM * math.cos(course))
    high = [math.asinh(math.tan(math.radians(lat))) for lat in (_NORTH, _SOUTH)]
    reached = _WEST + math.degrees(slope * (high[1] - high[0]))
    return _between_km(_SOUTH, _SOUTH, reached - _GOAL)


_BY_STARS = engine.Setup(compass="stars", course_deg=155.2)
_BY_SUNSET = engine.Setup(compass="sunset", course_deg=195.7)
_BY_CLOCK = engine.Setup(compass="home_clock", course_deg=133.7)
_BLOWN = engine.Setup(compass="stars", course_deg=155.2, wind_km=20.0)


def _times(compass: engine.Compass) -> float:
    """The detour on the course the engine finds to the goal, the one its setting above has."""
    f = engine.figures(engine.Setup(compass=compass, course_deg=engine.best_course("greenland", compass)))
    return f.flown_km / f.shortest_km


def _turn_deg() -> float:
    """An hour's worth of longitude further east on the latitude of home, on the evening of departure."""
    here = engine.sight(_BY_CLOCK, (_WEST + 15, _NORTH), 0)
    return here.course_deg - _BY_CLOCK.course_deg


CASES: tuple[Case, ...] = (
    Case(
        key="shortest",
        unit="km",
        expected=lambda: _between_km(_NORTH, _SOUTH, _GOAL - _WEST),
        measured=_drawn_km,
        tolerance=1e-6,
        sources=(_COSINES, _TABLE),
        setting=asdict(_BY_CLOCK),
    ),
    Case(
        key="stars",
        unit="",
        expected=lambda: 1.01,
        measured=lambda: _times("stars"),
        tolerance=0.005,
        sources=(_TABLE, _STARS),
        setting=asdict(_BY_STARS),
    ),
    Case(
        key="clock",
        unit="",
        expected=lambda: 1.00,
        measured=lambda: _times("home_clock"),
        tolerance=0.005,
        sources=(_TABLE, _CLOCK),
        setting=asdict(_BY_CLOCK),
    ),
    Case(
        key="sunset",
        unit="",
        expected=lambda: 1.09,
        measured=lambda: _times("sunset"),
        tolerance=0.005,
        sources=(_TABLE, _FIXED),
        setting=asdict(_BY_SUNSET),
    ),
    Case(
        key="turn",
        unit="°",
        expected=lambda: 15 * math.sin(math.radians(_NORTH)),
        measured=_turn_deg,
        tolerance=0.01,
        sources=(_PACE,),
        setting=asdict(_BY_CLOCK),
    ),
    Case(
        key="wind",
        unit="km",
        expected=_blown_km,
        measured=lambda: engine.figures(_BLOWN).beside_km or 0.0,
        tolerance=1e-6,
        sources=(_RHUMB, _COSINES),
        setting=asdict(_BLOWN),
        derived=True,
    ),
)
