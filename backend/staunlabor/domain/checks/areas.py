"""Fast when near, slow when far, checked: Halley's comet's speed nearest and farthest and
its distance fourteen years after its return, against JPL's Horizons system; Mercury's top
speed, against NASA's fact sheet; the earth's winter half of the year, against Wikipedia's
"Season"; and the area of one piece, measured on the drawn path, against a twelfth of the
ellipse (derived).

The task's references were written from memory. Kepler's laws, his equation and Halley's comet
were read on Wikipedia, Newton's proof in the *Principia* itself (Motte's translation), the
fact sheets on NASA's pages, and the comet's real flight from Horizons, which reckons with the
planets' pull and the comet's own gas. The model has the sun alone: hence the tolerances on
the comet, up to a hundredth.

There is no time loop: the page draws the browser port (``simulate/areas.ts``), held to this
engine by ``engine-cases.json``. The expected values are the sources' numbers, worked by hand.
"""

from __future__ import annotations

import math
from itertools import pairwise

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import kepler_areas as engine

_HORIZONS = "https://ssd.jpl.nasa.gov/horizons/app.html"
_VECTORS = "JPL Horizons, state vectors of 1P/Halley about the Sun's centre (500@10), read 24 December 2026"

_ELEMENTS = Source(
    cite="JPL Horizons, osculating elements of 1P/Halley about the Sun's centre (500@10), read 24 December 2026",
    url=_HORIZONS,
    quote="Keplerian GM : 2.9591220828411951E-04 au^3/d^2 … 2446470.950000000 = A.D. 1986-Feb-09 10:48:00.0000 TDB "
    "EC= 9.672789993062739E-01 QR= 5.871034491031212E-01 … Tp= 2446470.958959587850 … A = 1.794271069514312E+01",
)
_NEAR = Source(
    cite=_VECTORS,
    url=_HORIZONS,
    quote="A.D. 1986-Feb-09 10:48:00.0000 TDB … VX=-4.271054191446938E+01 VY=-3.331830873888282E+01 "
    "VZ=-6.189271632371954E+00",
)
_FAR = Source(
    cite=_VECTORS,
    url=_HORIZONS,
    quote="A.D. 2023-Dec-09 00:00:00.0000 TDB … VX= 7.117469546512644E-01 VY= 5.575626296353711E-01 "
    "VZ= 1.069933572044638E-01",
)
_FAR_WIKI = Source(
    cite="Wikipedia, “Halley's Comet”",
    url="https://en.wikipedia.org/wiki/Halley%27s_Comet",
    quote="On 9 December 2023, Halley's Comet reached the farthest and slowest point in its orbit from the Sun, when "
    "it was travelling at 0.91 km/s (2,000 mph) with respect to the Sun.",
)
_IN_2000 = Source(
    cite=_VECTORS,
    url=_HORIZONS,
    quote="2451545.000000000 = A.D. 2000-Jan-01 12:00:00.0000 TDB … RG= 3.808113841459498E+09",
)
_EQUATION = Source(
    cite="Wikipedia, “Kepler's equation”, §Newton's method",
    url="https://en.wikipedia.org/wiki/Kepler%27s_equation",
    quote="For most applications, the inverse problem can be computed numerically by finding the root of the function: "
    "f(E)=E−e sin(E)−M(t)",
)
_MERCURY = Source(
    cite="NASA, “Mercury Fact Sheet”, Orbital parameters",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html",
    quote="Max. orbital velocity (km/s) 58.97 … Min. orbital velocity (km/s) 38.86 … Semimajor axis (AU) 0.38709893 "
    "Orbital eccentricity 0.20563069",
)
_SEASON = Source(
    cite="Wikipedia, “Season”",
    url="https://en.wikipedia.org/wiki/Season",
    quote="From the March equinox it currently takes 92.75 days until the June solstice, then 93.65 days until the "
    "September equinox, 89.85 days until the December solstice and finally 88.99 days until the March equinox.",
)
_EARTH = Source(
    cite="NASA, “Earth Fact Sheet”, Earth Mean Orbital Elements (J2000)",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html",
    quote="Orbital eccentricity 0.01671022 … Longitude of perihelion (deg) 102.94719",
)
_LAW = Source(
    cite="Wikipedia, “Kepler's laws of planetary motion”, §Second law",
    url="https://en.wikipedia.org/wiki/Kepler%27s_laws_of_planetary_motion",
    quote="A line joining a planet and the Sun sweeps out equal areas during equal intervals of time.",
)
_NEWTON = Source(
    cite="I. Newton, “The Mathematical Principles of Natural Philosophy”, transl. A. Motte (1846), book I, "
    "proposition I, p. 103",
    url="https://en.wikisource.org/wiki/The_Mathematical_Principles_of_Natural_Philosophy_(1846)/BookI-II",
    quote="The areas, which revolving bodies describe by radii drawn to an immovable centre of force do lie in the "
    "same immovable planes, and are proportional to the times in which they are described.",
)

_COMET = engine.Orbit()
_MERCURY_PATH = engine.Orbit(*engine.BODIES["mercury"])
_EARTH_PATH = engine.Orbit(*engine.BODIES["earth"])

#: From 9 February 1986, 11:00, to noon of 1 January 2000: Horizons' two Julian days subtracted.
_DAYS_TO_2000 = 2451545.0 - 2446470.958959587850
_SHARE_2000 = _DAYS_TO_2000 / engine.period_d(_COMET)


def _setting(orbit: engine.Orbit) -> dict[str, float | str]:
    return {"a_au": orbit.a_au, "e": orbit.e, "parts": orbit.parts}


def _area_of_the_first_piece() -> float:
    """The fan from the sun over the drawn path, triangle by triangle."""
    places = engine.sweep(_COMET, 0.0, 1 / _COMET.parts, 2001)
    return sum(p[0] * q[1] - q[0] * p[1] for p, q in pairwise(places)) / 2


CASES: tuple[Case, ...] = (
    Case(
        key="nearest",
        unit="km/s",
        # √(42.711² + 33.318² + 6.189²) = 54.52.
        expected=lambda: math.hypot(42.71054191446938, 33.31830873888282, 6.189271632371954),
        measured=lambda: engine.figures(_COMET).near_km_s,
        # The page's rounded elements: 0.04 %.
        tolerance=1e-3,
        sources=(_NEAR, _ELEMENTS),
        setting={**_setting(_COMET), "share": 0.0},
    ),
    Case(
        key="farthest",
        unit="km/s",
        # √(0.7117² + 0.5576² + 0.1070²) = 0.910.
        expected=lambda: math.hypot(0.7117469546512644, 0.5575626296353711, 0.1069933572044638),
        measured=lambda: engine.figures(_COMET).far_km_s,
        # The planets' pull over 38 years, left out: 0.4 %.
        tolerance=0.01,
        sources=(_FAR, _FAR_WIKI, _ELEMENTS),
        setting={**_setting(_COMET), "share": 0.5},
    ),
    Case(
        key="millennium",
        unit="au",
        # 3 808 113 841 km / 149 597 870.7 km = 25.456.
        expected=lambda: 3.808113841459498e9 / 149_597_870.7,
        measured=lambda: engine.at(_COMET, _SHARE_2000).r_au,
        # As before: 0.08 %.
        tolerance=0.01,
        sources=(_IN_2000, _EQUATION, _ELEMENTS),
        setting={**_setting(_COMET), "share": _SHARE_2000},
    ),
    Case(
        key="mercury",
        unit="km/s",
        expected=lambda: 58.97,
        measured=lambda: engine.figures(_MERCURY_PATH).near_km_s,
        # The sheet's last digit: ±0.005 of 58.97.
        tolerance=1e-4,
        sources=(_MERCURY,),
        setting={**_setting(_MERCURY_PATH), "share": 0.0},
    ),
    Case(
        key="winter",
        unit="d",
        # 89.85 + 88.99 = 178.84.
        expected=lambda: 89.85 + 88.99,
        measured=lambda: engine.days_between(
            _EARTH_PATH, 360 - engine.EARTH_PERIHELION_DEG, 540 - engine.EARTH_PERIHELION_DEG
        ),
        # Two figures rounded to a hundredth of a day; the earth's nearest point drifts, 0.01 days in the page's century.
        tolerance=1e-4,
        sources=(_SEASON, _EARTH),
        setting=_setting(_EARTH_PATH),
    ),
    Case(
        key="piece",
        unit="au²",
        # π·17.94²·√(1 − 0.9673²)/12 = π·321.84·0.25364/12 = 21.37.
        expected=lambda: math.pi * 17.94**2 * math.sqrt(1 - 0.9673**2) / 12,
        measured=_area_of_the_first_piece,
        # Two thousand straight strokes in the place of the curve.
        tolerance=1e-5,
        sources=(_LAW, _NEWTON),
        derived=True,
        setting={**_setting(_COMET), "share": 1 / 12},
    ),
)
