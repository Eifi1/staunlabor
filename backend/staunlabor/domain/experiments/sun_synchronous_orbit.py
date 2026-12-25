"""The satellite that keeps to the clock (the page ``sunsync``): a satellite on a low circle round the Earth, the plane of
that circle turned by the Earth's bulge, and the local time at which it passes over a place.

**The plane turns** (:func:`node_deg_day`). The Earth is thicker at the equator, so its pull on a tilted orbit points a
little beside the middle, towards the equator. That is a torque, and the orbit answers as a gyroscope does: it keeps its
tilt and turns about the Earth's axis, ``dΩ/dt = −(3/2)·J₂·(R/a)²·n·cos i`` for a circle of radius ``a``, tilted by ``i``
against the equator, run through at ``n = √(μ/a³)`` (Wikipedia, "Nodal precession"). Eastward tilts (``i`` below 90°) turn
the plane westward, tilts past the poles turn it eastward.

**The clock** (:func:`hour_after`). Local time is the angle to the Sun, 15° an hour, and the mean Sun goes once round the
stars in a sidereal year, 0.9856° a day eastward. The time at which the satellite crosses the equator therefore shifts by
the difference of the two. It stays where they are equal, ``cos i = −(a/12 352 km)^{7/2}`` (:func:`sync_tilt_deg`;
Wikipedia, "Sun-synchronous orbit"), which has an answer up to a height of 5974 km (:func:`sync_limit_km`).

**Over a place** (:func:`place`, :func:`pass_hours`). Going round, the satellite is ahead of or behind the meridian it
crossed the equator on, by ``sin Δ = −tan φ/tan i``: every latitude ``φ`` has its own two times, one on the way south, one
on the way north, and each of them stays if the equator's does. That an orbit's plane turns and the Earth turns about the
same axis is all this needs.

**Left out.** The bulge's effects of second order (the test integrates the pull itself: the formula is within half a per
cent), the finer unevenness of the Earth, the air's drag, the Moon's and the Sun's pull, which change height and tilt over
the years: a real satellite steers against them. Orbits that are no circles. Local time is mean solar time, a sundial's
runs up to a quarter of an hour ahead or behind. The height is reckoned from the equator's radius. Closed forms, no time
loop.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The Earth's pull (μ, km³/s²), its radius at the equator (km, WGS 84) and J₂, the measure of its bulge (Wikipedia,
#: "Nodal precession").
MU_KM3_S2 = 398_600.4418
EARTH_KM = 6378.137
J2 = 1.08262668e-3
#: The sidereal year, days, in which the mean Sun goes once round the stars.
YEAR_DAYS = 365.256363004
DAY_S = 86_400.0

#: The bounds: the height, km, the tilt against the equator, degrees, the local time, hours, a place's latitude, degrees.
HEIGHT_KM = (200.0, 6500.0)
TILT_DEG = (0.0, 180.0)
HOUR = (0.0, 24.0)
LATITUDE_DEG = (-90.0, 90.0)

#: The page's three orbits: straight over the poles, Sentinel-2's (Copernicus: 786 km, 98.62°), a space station's (about
#: the ISS's: 400 km, 51.6°).
ORBITS: dict[str, dict[str, float]] = {
    "polar": {"height_km": 786.0, "tilt_deg": 90.0},
    "sentinel": {"height_km": 786.0, "tilt_deg": 98.62},
    "station": {"height_km": 400.0, "tilt_deg": 51.6},
}

#: An orbit whose tilt's sine is below this lies in the equator: it crosses no latitude, not even the equator.
_FLAT = 1e-9


@dataclass(frozen=True)
class Orbit:
    #: The height over the equator, km.
    height_km: float = 786.0
    #: i: the tilt against the equator, degrees; above 90° the satellite goes round against the Earth's turning.
    tilt_deg: float = 90.0
    #: The local time under the satellite as it crosses the equator southwards, on the first day, hours.
    hour: float = 10.5

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("height", self.height_km, HEIGHT_KM),
            ("tilt", self.tilt_deg, TILT_DEG),
            ("local time", self.hour, HOUR),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the {name} is {low:g} to {high:g}")


def _motion(height_km: float) -> float:
    """``n``: the satellite's angular speed, rad/s."""
    return math.sqrt(MU_KM3_S2 / (EARTH_KM + height_km) ** 3)


def _fastest_deg_day(height_km: float) -> float:
    """How far the plane of an orbit lying nearly in the equator turns in a day at this height."""
    flattened = 1.5 * J2 * (EARTH_KM / (EARTH_KM + height_km)) ** 2
    return math.degrees(flattened * _motion(height_km) * DAY_S)


def node_deg_day(orbit: Orbit) -> float:
    """dΩ/dt: how far the orbit's plane turns against the stars in a day, eastward positive."""
    return -_fastest_deg_day(orbit.height_km) * math.cos(math.radians(orbit.tilt_deg))


def sync_tilt_deg(height_km: float) -> float | None:
    """The tilt at which the plane keeps up with the Sun, or none where no tilt does."""
    share = 360 / YEAR_DAYS / _fastest_deg_day(height_km)
    return math.degrees(math.acos(-share)) if share <= 1 else None


def sync_limit_km() -> float:
    """The greatest height at which some tilt still keeps up with the Sun."""
    surface = _fastest_deg_day(0.0) * YEAR_DAYS / 360
    return EARTH_KM * (surface ** (2 / 7) - 1)


@dataclass(frozen=True)
class OrbitFigures:
    #: One lap, minutes, and the laps in a day.
    lap_min: float
    laps_day: float
    #: How far the plane turns against the stars in a day, eastward positive, degrees.
    node_deg_day: float
    #: How much later the satellite passes from day to day, minutes, and in a year, hours; earlier is negative.
    slip_min_day: float
    slip_h_year: float
    #: The tilt that would keep the time, degrees; none where no tilt does.
    sync_tilt_deg: float | None


def figures(orbit: Orbit) -> OrbitFigures:
    """The page's numbers for ``orbit``."""
    lap = 2 * math.pi / _motion(orbit.height_km)
    node = node_deg_day(orbit)
    slip = node - 360 / YEAR_DAYS
    return OrbitFigures(
        lap_min=lap / 60,
        laps_day=DAY_S / lap,
        node_deg_day=node,
        slip_min_day=slip * 4,
        slip_h_year=slip * YEAR_DAYS / 15,
        sync_tilt_deg=sync_tilt_deg(orbit.height_km),
    )


def hour_after(orbit: Orbit, days: float) -> float:
    """The local time of the crossing southwards after so many days, from 0 up to 24 hours."""
    return (orbit.hour + figures(orbit).slip_min_day * days / 60) % 24


def place(tilt_deg: float, along_deg: float) -> tuple[float, float]:
    """The latitude, degrees, over which the satellite is ``along_deg`` after its crossing southwards, and by how many
    hours the local time there is ahead of the crossing's, −12 to 12."""
    tilt, along = math.radians(tilt_deg), math.radians(along_deg)
    south = max(-1.0, min(1.0, math.sin(tilt) * math.sin(along)))
    ahead = math.atan2(math.cos(tilt) * math.sin(along), math.cos(along))
    return -math.degrees(math.asin(south)), math.degrees(ahead) / 15


def pass_hours(tilt_deg: float, latitude_deg: float) -> tuple[float, float] | None:
    """By how many hours the local time of the two passes over ``latitude_deg`` is ahead of the equator's crossing
    southwards: on the way south, on the way north. None where the satellite never crosses that latitude."""
    if not LATITUDE_DEG[0] <= latitude_deg <= LATITUDE_DEG[1]:
        raise ValueError(f"the latitude is {LATITUDE_DEG[0]:g} to {LATITUDE_DEG[1]:g}")
    reach, asked = math.sin(math.radians(tilt_deg)), math.sin(math.radians(latitude_deg))
    if reach < _FLAT or abs(asked) >= reach:
        return None
    south = place(tilt_deg, -math.degrees(math.asin(asked / reach)))[1]
    return south, 12 - south
