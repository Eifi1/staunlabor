"""The moon shakes its head (the page ``libration``): why one sees more than
half of the moon, though it always turns the same face to us.

**Turning and going round.** The moon turns once on its axis while it goes once
round the earth, and it turns evenly (Cassini's first law). It does not go
round evenly: on its ellipse it is fast near the earth and slow far away. So it
gets ahead of its own turning and falls behind it, by the true anomaly less the
mean one, ``ν − M`` (:func:`true_anomaly`, Kepler's equation), up to 6.29° at
the mean eccentricity 0.0549, and we see round its eastern and its western edge
by turns: the libration in longitude.

**The sun** adds two terms (Wikipedia, "Lunar theory"): the evection,
``4586″·sin(2D − l)``, and the variation, ``2370″·sin 2D``, ``D`` the moon's
mean way from the sun and ``l`` its mean anomaly. The evection comes from the
eccentricity being pulled up and down, so it is taken in proportion to the
eccentricity set: an assumption of this page, exact at the moon's own.

**The tilt.** The moon's axis leans by 6.688° against its path (5.145° of the
path against the ecliptic and 1.543° of the axis, the two always opposite:
Cassini's laws), so we look now over its north and now over its south pole. The
crossing line of path and equator is the path's own node, so with ``u`` the
moon's angle from the ascending node the earth stands over the latitude
``sin b = −sin J·sin u`` and the longitude ``atan2(cos J·sin u, cos u)`` less
the even turning (:func:`_earth_over`).

**What has been seen** (:func:`figures`). At one moment the earth sees a cap of
the moon a little under a hemisphere. In each of :data:`DIRECTIONS` directions
from the middle of the mean face, the farthest place seen so far lies where the
hemispheres looked at reach farthest: for a hemisphere whose middle is the unit
vector ``(x, y, z)`` the edge in the direction ``φ`` is ``atan((y cos φ + z sin
φ)/x)`` beyond 90°. From the earth's middle the edge lies ``asin(R_m/d)`` nearer;
over all places on the earth ``asin((R_e − R_m)/d)`` farther (the tangent common
to both globes). The share is the mean of ``(1 − cos θ)/2`` over the directions.
Adding the horizon's 0.7° to the edge afterwards is exact to 0.01° on the moon's own path.

**The clock** starts with everything at naught: the moon nearest the earth, at
the node, and new. That is a choice, not a date. It runs six years, in which
the round from node to node gains a whole turn on the round from nearest to
nearest, so every pairing of sideways and up-and-down has come.

**What it leaves out.** The sun's smaller terms and the planets'; the path's
tilt swinging by 0.15°; the moon's real wobble (some 100″); the changing
distance, which moves the horizon by some hundredths of a degree; mountains at
the edge; the phases: a place counts as seen even if it was dark then.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: The mean eccentricity of the moon's path (Wikipedia, "Orbit of the Moon").
ECCENTRICITY = 0.0549
#: The moon's axis against its path, degrees: 5.145 + 1.543 (the same; Cassini's laws).
TILT_DEG = 6.688
#: From nearest to nearest, from node to node and from new moon to new moon, days ("Lunar month").
ANOMALISTIC_D = 27.554551
DRACONIC_D = 27.212220
SYNODIC_D = 29.530588
#: The sun's two largest terms, degrees: 4586″ and 2370″ ("Lunar theory").
EVECTION_DEG = 4586 / 3600
VARIATION_DEG = 2370 / 3600
#: The mean distance, the earth's and the moon's radius, km.
MOON_KM = 384_400.0
EARTH_RADIUS_KM = 6378.14
MOON_RADIUS_KM = 1737.4
#: What the page offers; the clock's end is six years of 365.25 days.
ECCENTRICITIES = (0.0, 0.1)
TILTS_DEG = (0.0, 15.0)
LAST_D = 2191.5
#: How often the edge is looked at, days, and in how many directions.
STEP_D = 0.5
DIRECTIONS = 72
#: Seas and their places on the moon: latitude, longitude (east positive), diameter in km
#: (Wikipedia, after the USGS Gazetteer of Planetary Nomenclature).
SEAS: dict[str, tuple[float, float, float]] = {
    "imbrium": (32.8, -15.6, 1145.0),
    "serenitatis": (28.0, 17.5, 674.0),
    "tranquillitatis": (8.5, 31.4, 876.0),
    "crisium": (17.0, 59.1, 556.0),
    "fecunditatis": (-7.8, 51.3, 840.0),
    "nectaris": (-15.2, 34.6, 340.0),
    "nubium": (-21.3, -16.6, 715.0),
    "humorum": (-24.4, -38.6, 420.0),
    "humboldtianum": (56.9, 81.5, 230.0),
    "marginis": (13.3, 86.1, 358.0),
    "smythii": (1.3, 87.5, 373.0),
    "orientale": (-19.4, -92.8, 294.0),
}


@dataclass(frozen=True)
class Setup:
    #: The path's eccentricity; 0 is a circle.
    eccentricity: float = ECCENTRICITY
    #: The moon's axis against the upright on its path, degrees.
    tilt_deg: float = TILT_DEG
    #: Whether the sun disturbs the moon's path.
    sun: bool = True
    #: Days since the clock's start.
    days: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.eccentricity) and ECCENTRICITIES[0] <= self.eccentricity <= ECCENTRICITIES[1]):
            raise ValueError("the path's eccentricity is 0 to 0.1")
        if not (math.isfinite(self.tilt_deg) and TILTS_DEG[0] <= self.tilt_deg <= TILTS_DEG[1]):
            raise ValueError("the moon's axis leans 0 to 15 degrees")
        if not (math.isfinite(self.days) and 0 <= self.days <= LAST_D):
            raise ValueError("the clock runs from 0 to six years")


@dataclass(frozen=True)
class LibrationFigures:
    #: How far the moon has turned and gone round since it was nearest, degrees in [0, 360).
    turned_deg: float
    gone_deg: float
    #: The place on the moon over which the earth stands: east and north positive, degrees.
    lon_deg: float
    lat_deg: float
    #: The farthest it has stood from the mean middle so far, sideways and up or down.
    most_lon_deg: float
    most_lat_deg: float
    #: The farthest place seen so far from all over the earth, in each direction from the
    #: middle of the mean face, counterclockwise from the moon's east, degrees.
    edge_deg: tuple[float, ...]
    #: The share of the moon's surface seen so far, from the earth's middle and from all over it.
    share_middle: float
    share_earth: float
    #: How far the middle of Mare Crisium is from the edge, as a share of the disc's radius.
    crisium_gap: float
    #: How high the earth stands over the horizon in the middle of Mare Orientale, degrees.
    orientale_deg: float


def true_anomaly(mean: float, eccentricity: float) -> float:
    """``ν`` from ``M`` (rad), near ``M``: Kepler's equation ``M = E − e sin E`` by Newton's steps."""
    e = eccentricity
    anomaly = mean
    for _ in range(5):
        anomaly -= (anomaly - e * math.sin(anomaly) - mean) / (1 - e * math.cos(anomaly))
    # ν − E, written so that it does not wrap.
    beta = e / (1 + math.sqrt(1 - e * e))
    return anomaly + 2 * math.atan2(beta * math.sin(anomaly), 1 - beta * math.cos(anomaly))


def _ahead(setup: Setup, day: float) -> float:
    """How far the moon has got ahead of its own turning along its path, rad."""
    mean = 2 * math.pi * day / ANOMALISTIC_D
    ahead = true_anomaly(mean, setup.eccentricity) - mean
    if setup.sun:
        elongation = 2 * math.pi * day / SYNODIC_D
        evection = EVECTION_DEG * setup.eccentricity / ECCENTRICITY
        ahead += math.radians(evection) * math.sin(2 * elongation - mean)
        ahead += math.radians(VARIATION_DEG) * math.sin(2 * elongation)
    return ahead


def _earth_over(setup: Setup, day: float) -> tuple[float, float]:
    """The place on the moon over which the earth stands: longitude and latitude, rad."""
    turned = 2 * math.pi * day / DRACONIC_D
    u = turned + _ahead(setup, day)
    tilt = math.radians(setup.tilt_deg)
    lon = math.atan2(math.cos(tilt) * math.sin(u), math.cos(u)) - turned
    return math.atan2(math.sin(lon), math.cos(lon)), -math.asin(math.sin(tilt) * math.sin(u))


def _unit(lon: float, lat: float) -> tuple[float, float, float]:
    """Towards the middle of the mean face, the moon's east and its north."""
    return math.cos(lat) * math.cos(lon), math.cos(lat) * math.sin(lon), math.sin(lat)


def _looks(setup: Setup) -> Iterator[tuple[float, float]]:
    """Where the earth stood at each step up to now, and where it stands now."""
    for k in range(math.floor(setup.days / STEP_D) + 1):
        yield _earth_over(setup, k * STEP_D)
    yield _earth_over(setup, setup.days)


def _seen_from(sea: str, earth: tuple[float, float, float]) -> float:
    """The cosine of the angle at the moon's middle between a sea's middle and the earth."""
    lat, lon, _ = SEAS[sea]
    x, y, z = _unit(math.radians(lon), math.radians(lat))
    return x * earth[0] + y * earth[1] + z * earth[2]


def figures(setup: Setup) -> LibrationFigures:
    """Everything the page shows at one moment."""
    ways = [(math.cos(2 * math.pi * k / DIRECTIONS), math.sin(2 * math.pi * k / DIRECTIONS)) for k in range(DIRECTIONS)]
    slopes = [0.0] * DIRECTIONS
    lon = lat = most_lon = most_lat = 0.0
    for lon, lat in _looks(setup):
        most_lon = max(most_lon, abs(lon))
        most_lat = max(most_lat, abs(lat))
        x, y, z = _unit(lon, lat)
        for k, (c, s) in enumerate(ways):
            slopes[k] = max(slopes[k], (y * c + z * s) / x)
    middle = -math.asin(MOON_RADIUS_KM / MOON_KM)
    earth = math.asin((EARTH_RADIUS_KM - MOON_RADIUS_KM) / MOON_KM)
    beyond = [math.atan(slope) for slope in slopes]
    turned = math.degrees(2 * math.pi * setup.days / ANOMALISTIC_D)
    here = _unit(lon, lat)
    crisium = _seen_from("crisium", here)
    return LibrationFigures(
        turned_deg=turned % 360,
        gone_deg=(turned + math.degrees(_ahead(setup, setup.days))) % 360,
        lon_deg=math.degrees(lon),
        lat_deg=math.degrees(lat),
        most_lon_deg=math.degrees(most_lon),
        most_lat_deg=math.degrees(most_lat),
        edge_deg=tuple(90 + math.degrees(b + earth) for b in beyond),
        share_middle=sum(1 + math.sin(b + middle) for b in beyond) / (2 * DIRECTIONS),
        share_earth=sum(1 + math.sin(b + earth) for b in beyond) / (2 * DIRECTIONS),
        crisium_gap=1 - math.sqrt(1 - crisium * crisium),
        orientale_deg=math.degrees(math.asin(_seen_from("orientale", here))),
    )
