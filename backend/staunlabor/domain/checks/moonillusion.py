"""The big moon on the horizon, checked: the moon's width overhead against NASA's fact sheet and, at its nearest, against
Wikipedia's largest; how much farther it is at the horizon, against a NASA scientist's 1.5 per cent; the air's lift at 5° and
how much it flattens a disc standing on the horizon, against Wikipedia; and the disc that covers the moon at arm's length,
by similar triangles (derived).

How big the moon *looks* is not checked: the page predicts nothing there. The flattening is quoted for the sun, whose disc is
half a minute of arc wider than the page's moon.

There is no time loop: the page draws the browser port (``simulate/moonillusion.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' numbers, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import moon_illusion as engine

_SHEET = Source(
    cite="NASA, NSSDCA, “Moon Fact Sheet”",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html",
    quote="Volumetric mean radius (km) 1737.4 … 6371.0 … Mean values at opposition from Earth: Distance from Earth (equator, "
    "km) 378,000; Apparent diameter (seconds of arc) 1896",
)
_MOON = Source(
    cite="Wikipedia, “Moon”, the table beside the article",
    url="https://en.wikipedia.org/wiki/Moon",
    quote="Angular diameter 29.3 to 34.1 arcminutes",
)
_ORBIT = Source(
    cite="Wikipedia, “Orbit of the Moon”, the table beside the article",
    url="https://en.wikipedia.org/wiki/Orbit_of_the_Moon",
    quote="363,300 km, avg. (356400–370400 km) … 405,507 km, avg. (404000–406700 km)",
)
_NASA = Source(
    cite="NASA, “Why Does the Moon Look Larger at the Horizon? We Asked a NASA Scientist: Episode 50”, 12 February 2025",
    url="https://www.nasa.gov/general/why-does-the-moon-look-larger-at-the-horizon-we-asked-a-nasa-scientist-episode-50/",
    quote="The atmosphere isn’t magnifying the Moon. If anything, atmospheric refraction squashes it a little bit. And the "
    "Moon’s not closer to us at the horizon. It’s about 1.5 percent farther away.",
)
_REFRACTION = "https://en.wikipedia.org/wiki/Atmospheric_refraction"
_LIFT = Source(
    cite="Wikipedia, “Atmospheric refraction”, §Astronomical refraction",
    url=_REFRACTION,
    quote="reaching 9.9′ at 5° altitude, 18.4′ at 2° altitude, and 35.4′ at the horizon; all values are for 10 °C and "
    "1013.25 hPa in the visible part of the spectrum.",
)
_FLAT = Source(
    cite="Wikipedia, “Atmospheric refraction”, §Astronomical refraction",
    url=_REFRACTION,
    quote="Because atmospheric refraction is nominally 34′ on the horizon, but only 29′ at 0.5° above it, the setting or "
    "rising sun seems to be flattened by about 5′ (about 1/6 of its apparent diameter).",
)
_ANGLE = Source(
    cite="Wikipedia, “Angular diameter”, §Formulation",
    url="https://en.wikipedia.org/wiki/Angular_diameter",
    quote="δ = 2 arctan(d/2D), in which δ is the angular diameter …, d is the linear diameter of the object …, and D is the "
    "distance to the object … For a spherical object whose linear diameter equals d and where D is the distance to the "
    "center of the sphere, the angular diameter can be found by the following modified formula δ = 2 arcsin(d/2D)",
)
_PEBBLE = Source(
    cite="Wikipedia, “Moon illusion”, §Proof of illusion",
    url="https://en.wikipedia.org/wiki/Moon_illusion",
    quote="hold a small pebble (say, 0.33 inches or 8.4 millimetres wide) at arm's length (25 inches or 64 centimetres) with "
    "one eye closed, positioning the pebble so that it covers (eclipses) the full Moon when high in the night sky. Then, "
    "when the seemingly very large Moon is on the horizon, the same pebble will also cover it",
)

_LOW = engine.Moon()
_HIGH = engine.Moon(altitude_deg=90.0)
_NEAREST = engine.Moon(altitude_deg=90.0, distance_km=engine.DISTANCE_KM[0])
_AT_FIVE = engine.Moon(altitude_deg=5.0)


def _setting(moon: engine.Moon) -> dict[str, float | str]:
    return {"altitude_deg": moon.altitude_deg, "distance_km": moon.distance_km}


def _flattened() -> float:
    seen = engine.figures(_LOW)
    return seen.width_arcmin - seen.height_arcmin


def _covering_mm() -> float:
    """Two right triangles with one angle at the eye: the moon's radius over the way to its edge, and the small disc's radius
    over the arm. The way to the edge is ``√(D² − r²)``."""
    away = 384_400.0 - 6371.0
    return 640.0 * 2 * 1737.4 / math.sqrt(away**2 - 1737.4**2)


CASES: tuple[Case, ...] = (
    Case(
        key="overhead",
        unit="′",
        # 1896 seconds of arc from 378,000 km; the page's moon overhead is 378,029 km away.
        expected=lambda: 1896 / 60,
        measured=lambda: engine.figures(_HIGH).width_arcmin,
        tolerance=0.02,
        sources=(_SHEET,),
        setting=_setting(_HIGH),
    ),
    Case(
        key="nearest",
        unit="′",
        # The largest of "29.3 to 34.1 arcminutes".
        expected=lambda: 34.1,
        measured=lambda: engine.figures(_NEAREST).width_arcmin,
        tolerance=0.05,
        sources=(_MOON, _ORBIT),
        setting=_setting(_NEAREST),
    ),
    Case(
        key="farther",
        unit="%",
        # "about 1.5 percent"; one earth's radius in 378,000 km is 1.7.
        expected=lambda: 1.5,
        measured=lambda: engine.figures(_LOW).farther_pct,
        tolerance=0.25,
        sources=(_NASA,),
        setting=_setting(_LOW),
    ),
    Case(
        key="lift",
        unit="′",
        # 9.9 at 5°.
        expected=lambda: 9.9,
        measured=lambda: engine.figures(_AT_FIVE).lift_arcmin,
        tolerance=0.05,
        sources=(_LIFT,),
        setting=_setting(_AT_FIVE),
    ),
    Case(
        key="squash",
        unit="′",
        # "about 5′", said of the sun.
        expected=lambda: 5.0,
        measured=_flattened,
        tolerance=0.5,
        sources=(_FLAT, _NASA),
        setting=_setting(_LOW),
    ),
    Case(
        key="cover",
        unit="mm",
        # 640 · 2 · 1737.4/√(378029² − 1737.4²) = 5.883
        expected=_covering_mm,
        measured=lambda: engine.figures(_HIGH).cover_mm,
        tolerance=1e-9,
        sources=(_ANGLE, _PEBBLE, _SHEET),
        derived=True,
        setting=_setting(_HIGH),
    ),
)
