"""The clock-keeping satellite's checks: the tilt of Sentinel-2 and of Wikipedia's example, a lap out of JPL's table, the
plane of an eastward orbit turning westward, the last height that has a tilt, and the time over a latitude.

The expected values are the sources' own or worked out here from their formulas, not by the engine's functions."""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sun_synchronous_orbit as engine

_WIKI = "https://en.wikipedia.org/wiki/Sun-synchronous_orbit"
_CITE_WIKI = "Wikipedia, “Sun-synchronous orbit”, §Technical details"

_SENTINEL = Source(
    cite="Copernicus, SentiWiki, “S2 Mission”",
    url="https://sentiwiki.copernicus.eu/web/s2-mission",
    quote="Sentinel-2 satellites occupy the same 10-days cycle, sun-synchronous orbit, having a 786 km mean altitude, a "
    "98.62° inclination, and a 10:30 (am) Mean Local Solar Time (MLST) at the descending node",
)
_EXAMPLE = Source(
    cite=_CITE_WIKI,
    url=_WIKI,
    quote="As an example, with a = 7200 km, i.e., for an altitude a − R_E ≈ 800 km of the spacecraft over Earth's "
    "surface, this formula gives a Sun-synchronous inclination of 98.7°.",
)
_LIMIT = Source(
    cite=_CITE_WIKI,
    url=_WIKI,
    quote="Note that according to this approximation cos i equals −1 when the semi-major axis equals 12352 km, which "
    "means that only lower orbits can be Sun-synchronous.",
)
_TABLE = Source(
    cite="R. J. Boain, “A-B-Cs of Sun-Synchronous Orbit Mission Design”, AAS/AIAA Space Flight Mechanics Conference 2004 "
    "(JPL), “Orbit Parameters for SS-Os with an Integer Number of Revs in One-Day”",
    url="https://web.archive.org/web/20071025153116/http://trs-new.jpl.nasa.gov/dspace/bitstream/2014/37901/1/04-0327.pdf",
    quote="Revs per Day … Orbital Period, sec … Equator Altitude, km … 6171.43 893.79",
)
_NODAL = Source(
    cite="Wikipedia, “Nodal precession”, §Equation",
    url="https://en.wikipedia.org/wiki/Nodal_precession",
    quote="For a satellite in a circular (e = 0) 800 km altitude orbit at 56° inclination about Earth … This is "
    "equivalent to −3.683° per day, so the orbit plane will make one complete turn (in inertial space) in 98 days.",
)
_NAPIER = Source(
    cite="Wikipedia, “Spherical trigonometry”, §Napier's rules for right spherical triangles (R4)",
    url="https://en.wikipedia.org/wiki/Spherical_trigonometry",
    quote="tan a = tan A sin b",
)


def _page(height_km: float, tilt_deg: float) -> engine.OrbitFigures:
    return engine.figures(engine.Orbit(height_km=height_km, tilt_deg=tilt_deg))


def _over_47() -> float:
    """10.5 h, and the arc of the equator between the crossing and the meridian of the place, 15° an hour."""
    arc = math.asin(math.tan(math.radians(47)) / math.tan(math.radians(180 - 98.62)))
    return 10.5 + math.degrees(arc) / 15


def _page_over_47() -> float:
    passes = engine.pass_hours(98.62, 47.0)
    return 10.5 + passes[0] if passes else math.nan


CASES: tuple[Case, ...] = (
    Case(
        key="sentinel",
        unit="°",
        expected=lambda: 98.62,
        # The page 98.54.
        measured=lambda: _page(786.0, 98.62).sync_tilt_deg or math.nan,
        # The model knows the bulge to its first order alone; the real tilt is set for a finer Earth.
        tolerance=0.002,
        sources=(_SENTINEL,),
        setting={"height_km": 786.0, "tilt_deg": 98.62, "hour": 10.5},
    ),
    Case(
        key="wikipedia",
        unit="°",
        expected=lambda: 98.7,
        # The page 98.696.
        measured=lambda: _page(7200 - engine.EARTH_KM, 98.7).sync_tilt_deg or math.nan,
        # The source's one decimal.
        tolerance=0.0005,
        sources=(_EXAMPLE,),
        setting={"height_km": 822.0, "tilt_deg": 98.7, "hour": 10.5},
    ),
    Case(
        key="lap",
        unit="s",
        expected=lambda: 6171.43,
        measured=lambda: _page(893.79, 99.0).lap_min * 60,
        # The source's height to 10 m.
        tolerance=5e-6,
        sources=(_TABLE,),
        setting={"height_km": 894.0, "tilt_deg": 99.0, "hour": 10.5},
    ),
    Case(
        key="westward",
        unit="°/d",
        expected=lambda: -3.683,
        # The page −3.6845.
        measured=lambda: _page(800.0, 56.0).node_deg_day,
        # The source reckons with 0.001038 rad/s, rounded, and gives four digits.
        tolerance=0.0006,
        sources=(_NODAL,),
        setting={"height_km": 800.0, "tilt_deg": 56.0, "hour": 10.5},
    ),
    Case(
        key="limit",
        unit="km",
        expected=lambda: 12_352.0,
        # The page 12 352.6.
        measured=lambda: engine.EARTH_KM + engine.sync_limit_km(),
        # The source's J₂ and radius have fewer digits.
        tolerance=0.0001,
        sources=(_LIMIT,),
        setting={"height_km": 5974.0, "tilt_deg": 179.0, "hour": 10.5},
    ),
    Case(
        key="latitude",
        unit="h",
        # sin Δ = tan 47°/tan 81.38° = 0.1626: Δ = 9.36° = 0.624 h, so 11.12 h.
        expected=_over_47,
        measured=_page_over_47,
        # The same triangle by another way.
        tolerance=1e-9,
        sources=(_NAPIER, _SENTINEL),
        derived=True,
        setting={"height_km": 786.0, "tilt_deg": 98.62, "hour": 10.5, "latitude_deg": 47.0},
    ),
)
