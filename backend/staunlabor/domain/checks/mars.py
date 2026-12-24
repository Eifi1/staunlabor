"""The bus to Mars, checked: the sparing flight's 259 days, its push of 2.945 km/s and the 454
days of waiting for the way back, against NASA's "From Stargazers to Starships", which works all
three by hand; Mars's 44 degrees ahead of the earth, against Wikipedia's formula; the days from one
passing to the next, against NASA's fact sheet; and a faster flight's days, against Kepler's second
law, the areas added up by hand (derived).

The task's references were written from memory. NASA JPL's lesson on launch windows answered 403
and was not read; NASA's older course, by D. P. Stern, has the same reckoning in full. It rounds
on the way, hence tolerances of a few ten-thousandths. Its page 21d prints 2.545 km/s for the
braking at Mars where 21c works out 2.649, the engine's value: a slip of the pen, taken as such.

There is no time loop: the page draws the browser port (``simulate/mars.ts``), held to this
engine by ``engine-cases.json``. The expected values are the sources' numbers, worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mars_transfer as engine

_STERN = "D. P. Stern, “From Stargazers to Starships” (NASA Goddard)"
_WIKI = "https://en.wikipedia.org/wiki/Hohmann_transfer_orbit"

_TIME = Source(
    cite=f"{_STERN}, #21b, “Flight to Mars: How Long? Along what Path?”",
    url="https://pwg.gsfc.nasa.gov/stargaze/Smars1.htm",
    quote="That is the time for going from P to A and back to P. The one-way transit time to Mars is half that, "
    "i.e.0.70873 years or about 8.5 months.",
)
_PUSH = Source(
    cite=f"{_STERN}, #21c, “Flight to Mars: The Calculation”",
    url="https://pwg.gsfc.nasa.gov/stargaze/Smars2.htm",
    quote="showing we need add just 2.945 km/s, a shade short of 3 km/s or 10% of the orbital velocity.",
)
_WAIT = Source(
    cite=f"{_STERN}, #21d, “Flight to Mars: the Return Trip”",
    url="https://pwg.gsfc.nasa.gov/stargaze/Smars3.htm",
    quote="To advance by 3600 [meant: 360°] takes 2.13353 years, so to advance by the above angle takes "
    "(209.72 / 360)( 2.13353) = 1.2429 years = 454 days … A more accurate calculation gives 459 days (ours contains approximations).",
)
_ALIGNED = Source(
    cite="Wikipedia, “Hohmann transfer orbit”, §Calculation",
    url=_WIKI,
    quote="angular alignment α (in radians) at the time of start between the source object and the target object shall "
    "be α = π − ω₂ t_H = π(1 − (1/(2√2)) √((r₁/r₂ + 1)³)).",
)
_TABLE = Source(
    cite="Wikipedia, “Hohmann transfer orbit”, §Application to interplanetary travel",
    url=_WIKI,
    quote="The delta-v needed is only 3.6 km/s, only about 0.4 km/s more than needed to escape Earth, even though this "
    "results in the spacecraft going 2.9 km/s faster than the Earth as it heads off for Mars",
)
_FACTS = Source(
    cite="NASA NSSDCA, “Mars Fact Sheet”",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html",
    quote="Semimajor axis (10⁶ km) 227.956 149.598 1.524 / Sidereal orbit period (days) 686.980 365.256 1.881 … "
    "Synodic period (days) 779.94",
)
_AREAS = Source(
    cite="Wikipedia, “Kepler's laws of planetary motion”",
    url="https://en.wikipedia.org/wiki/Kepler%27s_laws_of_planetary_motion",
    quote="A line segment joining a planet and the Sun sweeps out equal areas during equal intervals of time.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_EARTH = 149.598
_MARS = 227.956
_LAP = 365.256
_JULIAN_YEAR = 365.25

#: The faster flight's push, km/s, and the strips its area is cut into.
_FAST = 4.0
_STRIPS = 2000

#: The day the sparing flight has to start, before Mars is nearest.
_BUS = engine.next_launch(engine.DAYS[0], engine.figures(engine.Launch()).lead_deg or 0.0)


def _by_areas() -> float:
    """The days to Mars's circle as the area swept, by Simpson's rule, over the area swept in a day."""
    speed = 2 * math.pi * _EARTH / _LAP + _FAST * 86_400 / 1e6
    e = speed**2 / ((2 * math.pi * _EARTH / _LAP) ** 2) - 1
    p = _EARTH * (1 + e)
    step = math.acos((p / _MARS - 1) / e) / _STRIPS
    heights = [(p / (1 + e * math.cos(k * step))) ** 2 / 2 for k in range(_STRIPS + 1)]
    area = step / 3 * (heights[0] + heights[-1] + 4 * sum(heights[1::2]) + 2 * sum(heights[2:-1:2]))
    return area / (_EARTH * speed / 2)


def _flight(push_km_s: float) -> float:
    flight = engine.figures(engine.Launch(push_km_s=push_km_s)).flight
    return flight.days if flight else math.nan


def _setting(day: float = _BUS, push_km_s: float = engine.LEAST_KM_S) -> dict[str, float | str]:
    return {"day": day, "push_km_s": push_km_s}


CASES: tuple[Case, ...] = (
    Case(
        key="flight",
        unit="d",
        # 0.70873 · 365.25 = 258.86 days.
        expected=lambda: 0.70873 * _JULIAN_YEAR,
        measured=lambda: _flight(engine.LEAST_KM_S),
        # The source counts Mars's distance as 1.523691 au, the fact sheet's two give 1.523790.
        tolerance=5e-4,
        sources=(_TIME, _FACTS),
        setting=_setting(),
    ),
    Case(
        key="lead",
        unit="°",
        expected=lambda: 180 * (1 - math.sqrt((_EARTH / _MARS + 1) ** 3) / (2 * math.sqrt(2))),
        measured=lambda: engine.figures(engine.Launch()).lead_deg or math.nan,
        tolerance=1e-9,
        sources=(_ALIGNED, _FACTS),
        setting=_setting(),
    ),
    Case(
        key="push",
        unit="km/s",
        expected=lambda: 2.945,
        measured=lambda: engine.LEAST_KM_S,
        # The source's three decimals.
        tolerance=5e-4,
        sources=(_PUSH, _TABLE),
        setting=_setting(),
    ),
    Case(
        key="window",
        unit="d",
        expected=lambda: 779.94,
        measured=lambda: engine.WINDOW_D,
        # Mars's lap by Kepler's law from the rounded distances, 687.05 days, not the measured 686.98.
        tolerance=5e-4,
        sources=(_FACTS,),
        setting=_setting(day=_BUS + engine.WINDOW_D),
    ),
    Case(
        key="wait",
        unit="d",
        # 1.2429 · 365.25 = 453.97 days.
        expected=lambda: 1.2429 * _JULIAN_YEAR,
        measured=lambda: engine.figures(engine.Launch()).wait_d or math.nan,
        # The source rounds its angles and laps on the way; its "more accurate" 459 is one part in a hundred more.
        tolerance=1e-3,
        sources=(_WAIT,),
        setting=_setting(),
    ),
    Case(
        key="fast",
        unit="d",
        expected=_by_areas,
        measured=lambda: _flight(_FAST),
        # Simpson's rule over 2000 strips.
        tolerance=1e-9,
        sources=(_AREAS, _FACTS),
        setting=_setting(day=-90.0, push_km_s=_FAST),
        derived=True,
    ),
)
