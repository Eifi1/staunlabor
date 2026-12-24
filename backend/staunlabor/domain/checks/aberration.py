"""The stars that nod together, checked: the constant of aberration, 20.49552″, from the
earth's mean speed; Bradley's own two stars, 40″ and 19″ between March and September;
his 8 minutes 12 seconds for light from the sun, and today's 8 minutes 19; and the day
γ Draconis stands furthest south (derived), the March that was no parallax's.

Read in place of Bradley's paper of 1729 (Philosophical Transactions 35, 637–661), which
was not found in full text: Wikipedia's account of it, whose 20.2″, 10,210 and 8 minutes
12 seconds agree with one another. Its "10,066 times" for today does not quite follow
from its 29.789 km/s, which gives 10,064, and is not used.

The page draws the browser port (``simulate/aberration.ts``), held to this engine by
``engine-cases.json``; what is measured is the engine's :func:`figures`.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stellar_aberration as engine

_WIKI = "https://en.wikipedia.org/wiki/"
_URL = _WIKI + "Aberration_(astronomy)"

_CONSTANT = Source(
    cite="Wikipedia, “Aberration (astronomy)”, §Annual aberration",
    url=_URL,
    quote="It may be calculated using the relation κ=θ−ϕ≈v/c substituting the Earth's average speed in the Sun's frame "
    "for v and the speed of light c. Its accepted value is 20.49552 arcseconds (sec) or 0.000099365 radians (rad) (at "
    "J2000).",
)
_SPEED = Source(
    cite="Wikipedia, “Aberration (astronomy)”, §Solar annual aberration",
    url=_URL,
    quote="In the Earth's frame, the Sun moves, at a mean velocity v = 29.789 km/s, by a distance Δx=vt ≈ 14,864.7 km "
    "in the time it takes light to reach Earth, t=R/c ≈ 499 sec for the orbit of mean radius R = 1 AU = "
    "149,597,870.7 km.",
)
_MINUTES = Source(
    cite="Wikipedia, “Aberration (astronomy)”, §Solar annual aberration",
    url=_URL,
    quote="The relation with κ is: [0.000099365 rad / 2 π rad] x [365.25 d x 24 h/d x 60 min/h] = 8.3167 min ≈ 8 min "
    "19 sec = 499 sec.",
)
_STARS = Source(
    cite="Wikipedia, “Aberration (astronomy)”, §James Bradley's observations",
    url=_URL,
    quote="The star was observed to move 40″ southwards between September and March, and then reversed its course from "
    "March to September. At the same time, 35 Camelopardalis, a star with a right ascension nearly exactly opposite to "
    'that of Eltanin, was 19" more northerly at the beginning of March than in September.',
)
_SHAPE = Source(
    cite="Wikipedia, “Aberration (astronomy)”, §Annual aberration",
    url=_URL,
    quote="A star that is precisely at one of the ecliptic poles (at 90° from the ecliptic plane) will appear to move "
    "in a circle of radius κ about its true position, and stars at intermediate ecliptic latitudes will appear to move "
    "along a small ellipse.",
)
_BRADLEY = Source(
    cite="Wikipedia, “Aberration (astronomy)”, §Development of the theory of aberration",
    url=_URL,
    quote="Thus, the speed of light to the speed of the Earth's annual motion in its orbit is 10,210 to one, from "
    "whence it would follow, that light moves, or is propagated as far as from the Sun to the Earth in 8 minutes 12 "
    "seconds.",
)
_MARCH = Source(
    cite="Wikipedia, “James Bradley”, §Works",
    url=_WIKI + "James_Bradley",
    quote="What Bradley found instead was an apparent motion that reached its most southerly point in March, and its "
    "most northerly point in September; and that could not be accounted for by parallax",
)
_TOWARDS = Source(
    cite="Wikipedia, “Aberration (astronomy)”",
    url=_URL,
    quote="It causes objects to appear to be displaced towards the observer's direction of motion.",
)
_TURNED = Source(
    cite="Wikipedia, “Ecliptic coordinate system”, §Converting Cartesian vectors",
    url=_WIKI + "Ecliptic_coordinate_system",
    quote="[x y z]ecliptic = [1 0 0; 0 cos ε sin ε; 0 −sin ε cos ε][x y z]equatorial where ε is the obliquity of the "
    "ecliptic.",
)
_ELTANIN = Source(
    cite="Wikipedia, “Gamma Draconis”, the data of the star",
    url=_WIKI + "Gamma_Draconis",
    quote="Right ascension 17h 56m 36.36988s Declination +51° 29′ 20.0242″",
)

_NOW = engine.star("eltanin")
_CAMEL = engine.star("camel")
#: The earth's speed Bradley's 10,210 stands for, with today's speed of light.
_THEN = replace(_NOW, speed_km_s=299_792.458 / 10_210)


def _south() -> float:
    """The sun 90° past the star's ecliptic longitude, counted from the spring point on day 79."""
    ra = math.radians(15 * (17 + 56 / 60 + 36.36988 / 3600))
    dec = math.radians(51 + 29 / 60 + 20.0242 / 3600)
    tilt = math.radians(23.44)
    east = math.cos(tilt) * math.cos(dec) * math.sin(ra) + math.sin(tilt) * math.sin(dec)
    lon = math.degrees(math.atan2(east, math.cos(dec) * math.cos(ra))) % 360
    return 79 + (lon + 90 - 360) / 360 * 365.25


def _setting(star: str, setup: engine.Setup) -> dict[str, float | str]:
    """What the page's "Set it up" sets: one of its stars, the day and the earth's speed."""
    return {"star": star, "day": setup.day, "speed_km_s": setup.speed_km_s}


CASES: tuple[Case, ...] = (
    Case(
        key="constant",
        unit="″",
        expected=lambda: 20.49552,
        measured=lambda: engine.figures(_NOW).kappa_arcsec,
        # The speed is rounded to its fifth figure.
        tolerance=2e-5,
        sources=(_CONSTANT, _SPEED),
        setting=_setting("eltanin", _NOW),
    ),
    Case(
        key="eltanin",
        unit="″",
        expected=lambda: 40.0,
        measured=lambda: engine.figures(_NOW).height_arcsec,
        # The source gives whole seconds of arc, some 2.5 % at this size.
        tolerance=0.02,
        sources=(_STARS, _SHAPE),
        setting=_setting("eltanin", _NOW),
    ),
    Case(
        key="camel",
        unit="″",
        expected=lambda: 19.0,
        measured=lambda: engine.figures(_CAMEL).height_arcsec,
        # Whole seconds of arc again, half of one in nineteen.
        tolerance=0.027,
        sources=(_STARS, _SHAPE),
        setting=_setting("camel", _CAMEL),
    ),
    Case(
        key="bradley",
        unit="min",
        expected=lambda: 8 + 12 / 60,
        measured=lambda: engine.figures(_THEN).light_min or 0.0,
        # Whole seconds, half of one in 492.
        tolerance=1e-3,
        sources=(_BRADLEY,),
        setting=_setting("eltanin", _THEN),
    ),
    Case(
        key="sunlight",
        unit="min",
        expected=lambda: 8.3167,
        measured=lambda: engine.figures(_NOW).light_min or 0.0,
        # The source rounds to 499 seconds, a thousandth of itself in half a second.
        tolerance=1e-3,
        sources=(_MINUTES, _SPEED),
        setting=_setting("eltanin", _NOW),
    ),
    Case(
        key="march",
        unit="d",
        expected=_south,
        measured=lambda: engine.figures(_NOW).south_day or 0.0,
        tolerance=1e-9,
        sources=(_MARCH, _TOWARDS, _TURNED, _ELTANIN),
        derived=True,
        setting=_setting("eltanin", replace(_NOW, day=77.0)),
    ),
)
