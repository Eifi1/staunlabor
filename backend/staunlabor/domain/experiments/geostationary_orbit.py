"""The satellite that stands still (the page ``geostation``): a satellite on a circle round the Earth, the Earth turning
beneath it, and a dish on a roof screwed tight in the direction where the satellite stood at the start.

**The lap** (:func:`lap_s`). Kepler's third law for a circle of radius ``r = R + h``, ``T = 2π·√(r³/μ)``: the higher,
the longer. The lap grows with every kilometre, so just one height gives a lap of one turn of the Earth, a sidereal
day (:func:`height_km`): Wikipedia's "Geostationary orbit" derives it so and finds 35,786 km. ``μ`` = 398,600.4418
km³/s² and the 86,164.09054 s of the turn are that article's, the Earth's radius at the equator, 6378.137 km, WGS 84's.

**The satellite over the ground** (:func:`look`). The orbit's plane goes through the Earth's middle and is tilted
against the equator by ``i``; seen from the turning ground, the satellite's place is its place on the circle turned
back by the Earth's angle ``ω·t``. From the house at the latitude ``φ`` the difference of the two places, split into
east, north and up, gives the direction the dish needs: Soler and Eisemann ("Determination of look angles to
geostationary communication satellites", J. Surv. Eng. 120, 115, 1994, eqs. 7 to 11) reckon it so. The Earth is a ball
of the equator's radius here; for a satellite at the south that is off by 0.033° at most against WGS 84's flattened Earth,
near 48° of latitude (reckoned in the test; their own ball, of 6371 km, is off by 0.023° in their table).

**The dish** (:func:`sight_s`). It is aimed once, at the start. It hears the satellite within half its beam's width,
``½·70·λ/d`` (Wikipedia, "Parabolic antenna": half-power width ``kλ/d``, ``k`` about 70). **Assumed:** a dish of 60 cm
at 12 GHz, so 1.46° to either side, and that it hears nothing beyond, though a real beam fades gradually. How long the
satellite stays in the beam, and above the horizon, is found by walking on by the time it needs at the least to reach
the beam's edge, at most one turn of the Earth.

**The start.** The satellite stands ``east_deg`` east of the house, over the latitude nearest the house's that its orbit
reaches. The page's: the height of the day, no tilt, a house at 47.4° north and a satellite 10.7° further east, as Astra
19.2° East stands from Zurich.

**What it leaves out.** The Moon's and the Sun's pull and the Earth's bulge, which tilt such an orbit by some 0.85° in a
year (Wikipedia), the equator's slight oval, light's pressure; so all the steering that holds a real satellite in its
place. Orbits that are no circles (Molniya, Tundra). The air's bending of the signal, hills and houses in the way, the
time the electronics take.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The Earth's pull (μ, km³/s²), one turn against the stars (s), its radius at the equator (km); light (km/s).
MU_KM3_S2 = 398_600.4418
TURN_S = 86_164.09054
EARTH_KM = 6378.137
LIGHT_KM_S = 299_792.458
DAY_S = 86_400.0

#: The dish on the roof: across in metres, its band in GHz, and the degrees in ``k·λ/d``; half its beam's width.
DISH_M = 0.6
BAND_GHZ = 12.0
WIDTH_K = 70.0
BEAM_DEG = WIDTH_K * (LIGHT_KM_S / (BAND_GHZ * 1e6)) / DISH_M / 2

#: Over the ground slower than this, degrees a day, and without a tilt, the satellite counts as standing still.
STILL_DEG_DAY = 0.01
#: The bounds: the height, km, and the orbit's tilt, degrees.
HEIGHTS_KM = (300.0, 50_000.0)
MOST_TILT_DEG = 90.0

#: The least step of the walk to the beam's edge, as a share of the time the beam's half takes at the fastest.
_LEAST_STEP = 1e-3
#: Overhead, km: closer to the plumb line than this the satellite stands in no compass direction.
_OVERHEAD_KM = 1e-6


def height_km(lap: float) -> float:
    """``h = (μ·T²/4π²)^(1/3) − R``: the one height with a lap of ``lap`` seconds."""
    if not (math.isfinite(lap) and lap > 0):
        raise ValueError("a lap takes more than no time")
    return math.cbrt(MU_KM3_S2 * lap**2 / (4 * math.pi**2)) - EARTH_KM


#: The height with a lap of one turn of the Earth.
DAY_HEIGHT_KM = height_km(TURN_S)


@dataclass(frozen=True)
class Setup:
    #: h: the satellite's height above the ground, km.
    height_km: float = DAY_HEIGHT_KM
    #: i: the orbit's tilt against the equator, degrees.
    tilt_deg: float = 0.0
    #: φ: the house's latitude, degrees, north positive.
    lat_deg: float = 47.4
    #: Δλ: how far east of the house the satellite stands at the start, degrees.
    east_deg: float = 10.7

    def __post_init__(self) -> None:
        if not (math.isfinite(self.height_km) and HEIGHTS_KM[0] <= self.height_km <= HEIGHTS_KM[1]):
            raise ValueError("the satellite flies 300 to 50000 km up")
        if not (math.isfinite(self.tilt_deg) and 0 <= self.tilt_deg <= MOST_TILT_DEG):
            raise ValueError("the orbit is tilted by 0 to 90 degrees")
        if not (math.isfinite(self.lat_deg) and -90 <= self.lat_deg <= 90):
            raise ValueError("a latitude is -90 to 90 degrees")
        if not (math.isfinite(self.east_deg) and -180 <= self.east_deg <= 180):
            raise ValueError("the satellite stands at most 180 degrees east or west")


@dataclass(frozen=True)
class Look:
    #: Where the dish must point: above the horizon and from north by east, degrees; None straight overhead.
    elevation_deg: float
    azimuth_deg: float | None
    #: From the house to the satellite, km.
    distance_km: float
    #: The point beneath the satellite: its latitude, and its longitude counted from the house, degrees.
    under_lat_deg: float
    under_east_deg: float


def lap_s(height: float) -> float:
    """``T = 2π·√((R + h)³/μ)``: Kepler's third law."""
    return 2 * math.pi * math.sqrt((EARTH_KM + height) ** 3 / MU_KM3_S2)


def _place(s: Setup, t: float) -> tuple[float, float, float]:
    """The satellite ``t`` seconds after the start in axes that turn with the ground, km: the house's meridian, east of
    it and north."""
    i, r = math.radians(s.tilt_deg), EARTH_KM + s.height_km
    phi = math.radians(s.lat_deg)
    # The point of the lap nearest the house's latitude, and how far along the equator it lies from the node.
    first = math.asin(max(-1.0, min(1.0, math.sin(phi) / math.sin(i)))) if i > 0 else 0.0
    along = math.atan2(math.sin(first) * math.cos(i), math.cos(first))
    u = first + 2 * math.pi * t / lap_s(s.height_km)
    turned = math.radians(s.east_deg) - along - 2 * math.pi * t / TURN_S
    x, y, z = r * math.cos(u), r * math.sin(u) * math.cos(i), r * math.sin(u) * math.sin(i)
    return (x * math.cos(turned) - y * math.sin(turned), x * math.sin(turned) + y * math.cos(turned), z)


def _from_house(s: Setup, t: float) -> tuple[float, float, float]:
    """The way from the house to the satellite, split into east, north and up, km."""
    x, y, z = _place(s, t)
    phi = math.radians(s.lat_deg)
    return (y, z * math.cos(phi) - x * math.sin(phi), x * math.cos(phi) + z * math.sin(phi) - EARTH_KM)


def look(s: Setup, t: float) -> Look:
    """Where the satellite stands ``t`` seconds after the start, from the house and over the ground."""
    if not math.isfinite(t):
        raise ValueError("a time is a number")
    east, north, up = _from_house(s, t)
    flat = math.hypot(east, north)
    x, y, z = _place(s, t)
    return Look(
        elevation_deg=math.degrees(math.atan2(up, flat)),
        azimuth_deg=math.degrees(math.atan2(east, north)) % 360 if flat > _OVERHEAD_KM else None,
        distance_km=math.hypot(flat, up),
        under_lat_deg=math.degrees(math.atan2(z, math.hypot(x, y))),
        under_east_deg=math.degrees(math.atan2(y, x)),
    )


def off_deg(s: Setup, t: float) -> float:
    """The angle between the dish, aimed at the start, and the satellite ``t`` seconds later, degrees."""
    a, b = _from_house(s, 0.0), _from_house(s, t)
    cross = math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
    return math.degrees(math.atan2(cross, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))


def _fastest_deg_s(s: Setup) -> float:
    """More than the satellite's direction can turn in a second, degrees: its fastest over the turning ground, at the
    least distance."""
    n, w = 2 * math.pi / lap_s(s.height_km), 2 * math.pi / TURN_S
    r = EARTH_KM + s.height_km
    speed = r * math.sqrt((n - w) ** 2 + 2 * n * w * (1 - math.cos(math.radians(s.tilt_deg))))
    return math.degrees(speed / s.height_km)


def sight_s(s: Setup) -> float | None:
    """How long the satellite stays in the beam of the dish aimed at it at the start, s: naught where it is below the
    horizon then, None where it is still there after one turn of the Earth."""
    fastest = _fastest_deg_s(s)
    t = 0.0
    while t < TURN_S:
        left = min(BEAM_DEG - off_deg(s, t), look(s, t).elevation_deg)
        if left <= 0:
            return t
        if fastest == 0:
            return None
        t += max(left, BEAM_DEG * _LEAST_STEP) / fastest
    return None


@dataclass(frozen=True)
class GeostationFigures:
    #: T, and how fast the satellite moves round the Earth's axis over the ground on average, degrees a day (24 h), east
    #: positive; None for an orbit over the poles, which goes neither east nor west.
    lap_s: float
    drift_deg_day: float | None
    #: v: the speed on the circle, km/s.
    speed_km_s: float
    #: Whether it stands still over the ground.
    still: bool
    #: The dish's direction at the start and the way to the satellite.
    elevation_deg: float
    azimuth_deg: float | None
    distance_km: float
    #: From the house up to the satellite and back down to the house at the start, ms; None below the horizon.
    delay_ms: float | None
    #: How far from the point beneath it the satellite is above the horizon, degrees; that cap's share of the Earth.
    reach_deg: float
    share: float
    #: How long the fixed dish hears it: see :func:`sight_s`.
    sight_s: float | None


def figures(s: Setup) -> GeostationFigures:
    """The page's numbers for ``s``, the directions at the start."""
    lap, r = lap_s(s.height_km), EARTH_KM + s.height_km
    drift = 360 * DAY_S * (1 / lap - 1 / TURN_S)
    at = look(s, 0.0)
    return GeostationFigures(
        lap_s=lap,
        drift_deg_day=drift if s.tilt_deg < MOST_TILT_DEG else None,
        speed_km_s=2 * math.pi * r / lap,
        still=s.tilt_deg == 0 and abs(drift) < STILL_DEG_DAY,
        elevation_deg=at.elevation_deg,
        azimuth_deg=at.azimuth_deg,
        distance_km=at.distance_km,
        delay_ms=2000 * at.distance_km / LIGHT_KM_S if at.elevation_deg > 0 else None,
        reach_deg=math.degrees(math.acos(EARTH_KM / r)),
        share=(1 - EARTH_KM / r) / 2,
        sight_s=sight_s(s),
    )
