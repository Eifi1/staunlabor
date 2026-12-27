"""The pressure wave of a volcano round the earth: when it passes a barometer, again and again.

The exhibit is Krakatoa on 27 August 1883 and Hunga Tonga–Hunga Ha'apai on 15 January 2022: each sent a pressure wave along
the ground in all directions, which ran together at the antipode, came back, and was read off barometers some seven times.
The page is ``krakatoa``.

**The model.** The earth is a ball of 6371 km, the wave a ring round the volcano that runs along great circles. The air as a
whole may drift with the wind ``w`` along the great circle through volcano and station, as a rigid shell turns; along the
bearing ``b`` the ring then runs with ``c + w·cos(b − b₀)`` (:func:`front`), towards the station with ``c + w``, the other way
round with ``c − w``. A station at the angle ``d`` is passed by the outward wave after ``d``, ``360° + d``, ``720° + d`` …, by the
returning one after ``360° − d``, ``720° − d`` … (:func:`passages_h`). The ring's length is a small circle's, ``2πR·sin(s/R)``
(:func:`ring_km`). From recorded times the two speeds follow by least squares, one line through the origin each
(:func:`fit`).

**The records** (:data:`RECORDS`) are Strachey's, in the Royal Society's report of 1888 (Tables II, III and IV, read from the
scan of pages 62 and 65 to 67), counted from the 3 h 32 min GMT he found for the same phase of the wave at the volcano: the deep
fall after the first rise, 36 minutes behind the explosion itself. The two of 2022 are the German weather service's at
Hohenpeissenberg, 20:02 and 01:12 UTC, counted from the eruption at 04:14:45 UTC.

**Left out.** The earth's flattening (up to 0.5 % in a distance); winds and temperatures that change along the way, which bend the
ring; the wave's shape, its loss and its length in time of nearly two hours, so the strength at a station is not reckoned
at all. The audible bangs are not this wave: :data:`EAR_KM` only says how far they were reported.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Volcano = Literal["krakatau", "hunga"]
Station = Literal["kew", "toronto", "mauritius", "sydney", "zurich", "hohenpeissenberg"]

#: The earth's mean radius, km.
EARTH_KM = 6371.0
#: The passages reckoned: four outward, three returning, as many as were read in 1883 and in 2022.
PASSAGES = 7
#: The bounds of the inputs: the wave's speed and the wind along the way, m/s, and the clock, h (six days).
SPEED_M_S = (290.0, 340.0)
WIND_M_S = (-15.0, 15.0)
END_H = 144.0
#: The ring is drawn from so many bearings.
BEARINGS = 120

#: Latitude north and longitude east, degrees. Krakatoa and the first four stations as in Strachey's Table II.
VOLCANOES: dict[str, tuple[float, float]] = {
    "krakatau": (-(6 + 9 / 60), 105 + 22 / 60),
    "hunga": (-20.55, -175.39),
}
STATIONS: dict[str, tuple[float, float]] = {
    "kew": (51 + 28 / 60, -19 / 60),
    "toronto": (43 + 39 / 60, -(79 + 23 / 60)),
    "mauritius": (-(20 + 6 / 60), 57 + 33 / 60),
    "sydney": (-(33 + 54 / 60), 151 + 14 / 60),
    "zurich": (47.38, 8.54),
    "hohenpeissenberg": (47.80, 11.01),
}
#: The passages' recorded times, hours after the wave set out; None where none could be read.
RECORDS: dict[str, dict[str, tuple[float | None, ...]]] = {
    "krakatau": {
        "kew": tuple(
            (h * 60 + m - 212) / 60 for h, m in ((13, 48), (28, 5), (50, 12), (62, 42), (87, 10), (98, 0), (124, 10))
        ),
        "toronto": tuple(
            (h * 60 + m - 212) / 60 for h, m in ((17, 33), (25, 48), (55, 18), (57, 53), (92, 0), (91, 18), (127, 43))
        ),
        "mauritius": tuple(
            (h * 60 + m - 212) / 60 for h, m in ((8, 17), (34, 30), (42, 50), (70, 40), (77, 25), (105, 55), (112, 10))
        ),
        "sydney": (
            *((h * 60 + m - 212) / 60 for h, m in ((8, 24), (33, 55), (43, 18), (69, 25), (78, 39))),
            None,
            None,
        ),
    },
    "hunga": {
        "hohenpeissenberg": (
            *((h * 60 + m - 254.75) / 60 for h, m in ((20, 2), (25, 12))),
            *(None,) * 5,
        ),
    },
}
#: How far away the bangs were reported heard, km (Matoza and others, 2022).
EAR_KM: dict[str, float] = {"krakatau": 4800.0, "hunga": 10_000.0}

#: The speed of sound in dry air at 0 °C, m/s, and 0 °C in kelvin.
SOUND_0_M_S = 331.3
ZERO_K = 273.15


@dataclass(frozen=True)
class Setup:
    """The volcano, the barometer, the wave's speed in still air and the wind along the way to the barometer, m/s."""

    volcano: Volcano = "krakatau"
    station: Station = "kew"
    speed_m_s: float = 313.0
    wind_m_s: float = 0.0

    def __post_init__(self) -> None:
        if self.volcano not in VOLCANOES:
            raise ValueError("the volcano is krakatau or hunga")
        if self.station not in STATIONS:
            raise ValueError("there is no barometer of that name")
        if not (math.isfinite(self.speed_m_s) and SPEED_M_S[0] <= self.speed_m_s <= SPEED_M_S[1]):
            raise ValueError("the wave runs at 290 to 340 m/s")
        if not (math.isfinite(self.wind_m_s) and WIND_M_S[0] <= self.wind_m_s <= WIND_M_S[1]):
            raise ValueError("the wind along the way is -15 to 15 m/s")


@dataclass(frozen=True)
class PulseFigures:
    """The way from the volcano to the barometer, degrees and km, and the way over the antipode, km; the passages, h; how long
    a round takes the outward and the returning wave, h; the air in which sound is as fast, °C; how far away the bangs were
    reported heard, km; and how far the reckoned times are from the recorded ones, h, as a root mean square, None without a
    record."""

    away_deg: float
    away_km: float
    back_km: float
    passages_h: tuple[float, ...]
    round_out_h: float
    round_back_h: float
    air_c: float
    ear_km: float
    miss_h: float | None


def seen_from(volcano: Volcano, lat_deg: float, lon_deg: float) -> tuple[float, float, float]:
    """A place on a ball of radius 1 as seen from above the volcano: to the right (east there), up (north there) and
    towards the eye; behind the ball's edge the last is below naught."""
    lat0, lon0 = (math.radians(v) for v in VOLCANOES[volcano])
    lat, turn = math.radians(lat_deg), math.radians(lon_deg) - lon0
    return (
        math.cos(lat) * math.sin(turn),
        math.cos(lat0) * math.sin(lat) - math.sin(lat0) * math.cos(lat) * math.cos(turn),
        math.sin(lat0) * math.sin(lat) + math.cos(lat0) * math.cos(lat) * math.cos(turn),
    )


def away(setup: Setup) -> tuple[float, float]:
    """The barometer's distance from the volcano as an angle, and the bearing it lies on, both in radians."""
    x, y, z = seen_from(setup.volcano, *STATIONS[setup.station])
    return math.atan2(math.hypot(x, y), z), math.atan2(x, y)


def ways_rad(setup: Setup) -> tuple[float, ...]:
    """How far the wave has run at each passage, as an angle: outward, returning, outward …"""
    angle, _ = away(setup)
    return tuple(math.pi * k + angle if k % 2 == 0 else math.pi * (k + 1) - angle for k in range(PASSAGES))


def hours(way_rad: float, speed_m_s: float) -> float:
    """How long the wave takes for a way given as an angle."""
    return way_rad * EARTH_KM / (3.6 * speed_m_s)


def passages_h(setup: Setup) -> tuple[float, ...]:
    """When the wave passes the barometer, hours after it set out: by turns the outward and the returning one. The list is
    in the order of the way; close to the antipode a strong wind can swap two neighbours in time."""
    c, w = setup.speed_m_s, setup.wind_m_s
    return tuple(hours(way, c - w if k % 2 else c + w) for k, way in enumerate(ways_rad(setup)))


def records(setup: Setup) -> tuple[float | None, ...]:
    """What was read at the barometer, h; empty without a record."""
    return RECORDS[setup.volcano].get(setup.station, ())


def miss_h(setup: Setup) -> float | None:
    """The root mean square of reckoned minus recorded, h."""
    off = [t - seen for t, seen in zip(passages_h(setup), records(setup), strict=False) if seen is not None]
    return math.sqrt(sum(x * x for x in off) / len(off)) if off else None


def fit(setup: Setup) -> tuple[float, float] | None:
    """The speed and the wind that meet the barometer's record best, m/s: for the outward and the returning wave each the
    slowness ``Σ way·time / Σ way²``; the speed is their mean, the wind half their difference."""
    seen = records(setup)
    if not seen:
        return None
    speeds = []
    for first in (0, 1):
        pairs = [(way, t) for way, t in zip(ways_rad(setup)[first::2], seen[first::2], strict=True) if t is not None]
        slow = sum(way * t for way, t in pairs) / sum(way * way for way, _ in pairs)
        speeds.append(EARTH_KM / (3.6 * slow))
    out, back = speeds
    return (out + back) / 2, (out - back) / 2


def ring_km(way_km: float) -> float:
    """How long the ring is once the wave has run ``way_km`` in still air."""
    if not (math.isfinite(way_km) and way_km >= 0):
        raise ValueError("the way is naught or more")
    return 2 * math.pi * EARTH_KM * abs(math.sin(way_km / EARTH_KM))


def front(setup: Setup, at_h: float) -> list[tuple[float, float, float]]:
    """The ring after ``at_h`` hours, bearing by bearing, as :func:`seen_from` sees it."""
    if not (math.isfinite(at_h) and 0 <= at_h <= END_H):
        raise ValueError("the clock runs from 0 to 144 hours")
    _, towards = away(setup)
    points = []
    for k in range(BEARINGS):
        turn = 2 * math.pi * k / BEARINGS
        way = 3.6 * at_h * (setup.speed_m_s + setup.wind_m_s * math.cos(turn)) / EARTH_KM
        bearing = towards + turn
        points.append((math.sin(way) * math.sin(bearing), math.sin(way) * math.cos(bearing), math.cos(way)))
    return points


def figures(setup: Setup) -> PulseFigures:
    """What the page shows of a setup."""
    angle, _ = away(setup)
    c, w = setup.speed_m_s, setup.wind_m_s
    return PulseFigures(
        away_deg=math.degrees(angle),
        away_km=EARTH_KM * angle,
        back_km=EARTH_KM * (2 * math.pi - angle),
        passages_h=passages_h(setup),
        round_out_h=hours(2 * math.pi, c + w),
        round_back_h=hours(2 * math.pi, c - w),
        air_c=ZERO_K * ((c / SOUND_0_M_S) ** 2 - 1),
        ear_km=EAR_KM[setup.volcano],
        miss_h=miss_h(setup),
    )
