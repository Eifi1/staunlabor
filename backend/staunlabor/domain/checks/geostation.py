"""The satellite that stands still, checked: the height of the day against Wikipedia's 35,786 km; the dish's angle above
the horizon and its compass direction against two rows of Soler and Eisemann's tables for a round Earth; the signal's way
up and down at the equator against Wikipedia's 240 ms; the latitude beyond which no such satellite rises against the same
paper's 81.326°; and the slip of a satellite 100 km too high, derived from Kepler's third law.

Soler and Eisemann take round numbers for the ball (6371 km) and the orbit (42,200 km), the page the Earth's radius at the
equator and Kepler's 42,164 km: so their heights above the horizon differ from the page's by a few hundredths of a degree,
their compass direction, which depends on neither, by nothing. The expected values are the sources' own numbers; what is
measured is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import geostationary_orbit as engine

_URL_GEO = "https://en.wikipedia.org/wiki/Geostationary_orbit"
_URL_SOLER = "https://www.ngs.noaa.gov/CORS/Articles/SolerEisemannJSE.pdf"
_CITE_SOLER = (
    "T. Soler, D. W. Eisemann, “Determination of Look Angles to Geostationary Communication Satellites”, "
    "J. Surv. Eng. 120 (1994) 115"
)

_ORBIT = Source(
    cite="Wikipedia, “Geostationary orbit”, §Derivation",
    url=_URL_GEO,
    quote="where T is the orbital period (i.e. one sidereal day), and is equal to 86164.09054 s. … it is known as the "
    "geocentric gravitational constant μ = 398600.4418±0.0008 km3 s−2. … The resulting orbital radius is 42,164 "
    "kilometres (26,199 miles). Subtracting the Earth's equatorial radius, 6,378 kilometres (3,963 miles), gives the "
    "altitude of 35,786 kilometres (22,236 miles).",
)
_ONLY = Source(
    cite="Wikipedia, “Geostationary orbit”, §Stability",
    url=_URL_GEO,
    quote="A geostationary orbit can be achieved only at an altitude very close to 35,786 kilometres (22,236 miles) and "
    "directly above the equator.",
)
_TILTS = Source(
    cite="Wikipedia, “Geostationary orbit”, §Stability",
    url=_URL_GEO,
    quote="A combination of lunar gravity, solar gravity, and the flattening of the Earth at its poles causes a "
    "precession motion of the orbital plane of any geostationary object, with an orbital period of about 53 years and "
    "an initial inclination gradient of about 0.85° per year",
)
_DELAY = Source(
    cite="Wikipedia, “Geostationary orbit”, §Communications",
    url=_URL_GEO,
    quote="However, latency becomes significant as it takes about 240 ms for a signal to pass from a ground based "
    "transmitter on the equator to the satellite and back again.",
)
_KEPLER = Source(
    cite="Wikipedia, “Orbital period”, §Small body orbiting a central body",
    url="https://en.wikipedia.org/wiki/Orbital_period",
    quote="According to Kepler's Third Law, the orbital period T of two point masses orbiting each other in a circular "
    "or elliptic orbit is",
)
_WGS = Source(
    cite="Wikipedia, “World Geodetic System”, §WGS 84",
    url="https://en.wikipedia.org/wiki/World_Geodetic_System",
    quote="The WGS 84 ellipsoid is an oblate spheroid with equatorial radius a = 6378137 m at the equator",
)
_TABLE_1 = Source(
    cite=f"{_CITE_SOLER}, table 1 (pointing angles assuming a spherical Earth; satellite on the station's meridian)",
    url=_URL_SOLER,
    quote="45 180 38.1935",
)
_TABLE_2 = Source(
    cite=f"{_CITE_SOLER}, table 2 (station at 45° north; subsatellite point longitude, azimuth, vertical angle, "
    "assuming a spherical Earth)",
    url=_URL_SOLER,
    quote="30 140.7685 30.2785",
)
_BALL = Source(
    cite=f"{_CITE_SOLER}, §Spherical approximation",
    url=_URL_SOLER,
    quote="stationary satellite is constant, r = 42,200 km; and R = a “mean value” for the radius of the earth; the "
    "radius of a sphere that has the same volume as the earth ellipsoid; hence, R = 6,371 km",
)
_EDGE = Source(
    cite=f"{_CITE_SOLER}, table 1, the row where the vertical angle is naught",
    url=_URL_SOLER,
    quote="81.326 180 0",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_MU = 398_600.4418
_TURN = 86_164.09054
_EARTH = 6378.137
#: How much too high the last case's satellite flies, km.
_TOO_HIGH = 100.0


def _slip() -> float:
    """Degrees over the equator in 24 h: the laps by Kepler's third law less the Earth's turns."""
    r = (_MU * (_TURN / (2 * math.pi)) ** 2) ** (1 / 3) + _TOO_HIGH
    lap = 2 * math.pi * math.sqrt(r**3 / _MU)
    return 360 * 86_400 / lap - 360 * 86_400 / _TURN


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes."""
    return {"height_km": engine.DAY_HEIGHT_KM, "tilt_deg": 0.0, "lat_deg": 47.4, "east_deg": 10.7, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="height",
        unit="km",
        expected=lambda: 35_786.0,
        measured=lambda: engine.Setup().height_km,
        # The source rounds to a kilometre, 3 in 100,000; the page has 35,786.03.
        tolerance=2e-5,
        sources=(_ORBIT, _ONLY),
        setting=_setting(),
    ),
    Case(
        key="elevation",
        unit="°",
        expected=lambda: 38.1935,
        measured=lambda: engine.figures(engine.Setup(lat_deg=45.0, east_deg=0.0)).elevation_deg,
        # The paper's rounder radii make 0.024° of it, 6 in 10,000.
        tolerance=1e-3,
        sources=(_TABLE_1, _BALL),
        setting=_setting(lat_deg=45.0, east_deg=0.0),
    ),
    Case(
        key="azimuth",
        unit="°",
        expected=lambda: 140.7685,
        measured=lambda: engine.figures(engine.Setup(lat_deg=45.0, east_deg=30.0)).azimuth_deg or 0.0,
        # The compass direction depends on neither radius: the table's last digit.
        tolerance=1e-6,
        sources=(_TABLE_2,),
        setting=_setting(lat_deg=45.0, east_deg=30.0),
    ),
    Case(
        key="delay",
        unit="ms",
        expected=lambda: 240.0,
        measured=lambda: engine.figures(engine.Setup(lat_deg=0.0, east_deg=0.0)).delay_ms or 0.0,
        # The source says "about 240 ms", to ten; the page has 238.7.
        tolerance=0.02,
        sources=(_DELAY,),
        setting=_setting(lat_deg=0.0, east_deg=0.0),
    ),
    Case(
        key="edge",
        unit="°",
        expected=lambda: 81.326,
        measured=lambda: engine.figures(engine.Setup(lat_deg=81.0, east_deg=0.0)).reach_deg,
        # The paper's rounder radii again: 0.026°.
        tolerance=1e-3,
        sources=(_EDGE, _BALL),
        setting=_setting(lat_deg=81.0, east_deg=0.0),
    ),
    Case(
        key="slip",
        unit="°/d",
        # 42,264.17 km from the middle: a lap of 86,470.80 s, 306.7 s more than a turn: 1.2804° west a day.
        expected=_slip,
        measured=lambda: engine.figures(engine.Setup(height_km=engine.DAY_HEIGHT_KM + _TOO_HIGH)).drift_deg_day,
        # A difference of two rates a hundred times as large: some digits go, not the ninth.
        tolerance=1e-9,
        sources=(_KEPLER, _ORBIT, _WGS, _TILTS),
        derived=True,
        setting=_setting(height_km=engine.DAY_HEIGHT_KM + _TOO_HIGH),
    ),
)
