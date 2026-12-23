"""The island drifts away: the plate under the Pacific slides over a spot of hot rock
that keeps making volcanoes, and the row of islands tells how fast.

**The islands** (:data:`VOLCANOES`). Thirty-seven volcanoes of the Hawaiian-Emperor
chain, each with its distance from Kilauea along the chain and its potassium-argon age:
Table 1.4 of Clague and Dalrymple, "The Hawaiian-Emperor Volcanic Chain, Part I",
U.S. Geological Survey Professional Paper 1350 (1987), p. 16. Kilauea erupts today and
has the age nought here (the table: 0 to 0.4 million years). Kahoolawe's age is a least
age in the table and is taken as it stands, as the authors' own lines do. Where each lies
on the globe comes from Wikipedia's list of the chain's volcanoes; four of the table have
no place there of their own (three without a name, and southern Suiko), so they count for
the line but are not on the map.

**The slide** (:func:`place`). The plate is stiff and turns on the globe about an axis
through the earth's centre, so that the ground over the hot spot moves along a great
circle: with ``speed`` millimetres a year, which is as many kilometres in a million years,
towards ``azimuth``. Before :data:`TURN_MA` (43.1 million years ago, the authors' age of
the bend) it went ``turn`` degrees more to the north, at the same speed. The hot spot
stays where Kilauea is. A volcano is made over it and rides away. The map
(:func:`on_map`) keeps distance and direction from Kilauea true.

**The miss** (:func:`miss_km`). The root mean square of the distances between where the
slide puts the volcanoes and where they are; :func:`best` finds the whole numbers of
speed, direction and turn that make it least.

**The line** (:func:`line`). The authors' "simple regression … of age on distance,
unweighted data": ``v = 1/b`` with the slope ``b`` of the least-squares line, its error
``v·√((1/r² − 1)/(n − 2))``. It gives their Table 1.5 again.

**Today** (:func:`satellite`). East and north speed of the GPS stations on Mauna Kea and
at Zimmerwald near Bern in the frame IGS14, Nevada Geodetic Laboratory (MIDAS, Blewitt et
al. 2016), read on 2026-12-23; the file is renewed every week.

Left out: that the hot spot moved itself (the bend is laid to it, to the plate or to
both); newer ages, which put the bend at 47.5 million years or more; that the speed
changed; that the volcanoes stand scattered in a band some 200 to 300 km wide.
:func:`summit_m` only shapes the drawing: today's heights of seven summits by their ages.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from functools import cache
from typing import NamedTuple

EARTH_KM = 6371.0
#: When the plate turned, million years ago: "43.1 ± 1.4 Ma" (Clague & Dalrymple, 1987).
TURN_MA = 43.1


class Volcano(NamedTuple):
    """A volcano of the table: its distance from Kilauea along the chain, its age and the
    age's error in million years, and its place, degrees north and east."""

    name: str
    along_km: float
    age_ma: float
    error_ma: float
    lat: float | None
    lon: float | None


VOLCANOES: tuple[Volcano, ...] = (
    Volcano("Kilauea", 0.0, 0.0, 0.4, 19.4167, -155.2833),
    Volcano("Mauna Kea", 54.0, 0.375, 0.05, 19.8206, -155.4681),
    Volcano("Kohala", 100.0, 0.43, 0.02, 20.0861, -155.7172),
    Volcano("Haleakala", 182.0, 0.75, 0.04, 20.7097, -156.2533),
    Volcano("Kahoolawe", 185.0, 1.03, 0.18, 20.55, -156.6),
    Volcano("West Maui", 221.0, 1.32, 0.04, 20.9, -156.6167),
    Volcano("Lanai", 226.0, 1.28, 0.04, 20.8333, -156.9333),
    Volcano("East Molokai", 256.0, 1.76, 0.07, 21.1167, -156.85),
    Volcano("West Molokai", 280.0, 1.9, 0.06, 21.15, -157.2333),
    Volcano("Koolau", 339.0, 2.6, 0.1, 21.3167, -157.7667),
    Volcano("Waianae", 374.0, 3.7, 0.1, 21.5, -158.15),
    Volcano("Kauai", 519.0, 5.1, 0.2, 22.0833, -159.5),
    Volcano("Niihau", 565.0, 4.89, 0.11, 21.9, -160.1667),
    Volcano("Kaula", 600.0, 4.0, 0.2, 21.65, -160.5333),
    Volcano("Nihoa", 780.0, 7.2, 0.3, 23.05, -161.9167),
    Volcano("20", 913.0, 9.2, 0.8, None, None),
    Volcano("Necker", 1058.0, 10.3, 0.4, 23.5764, -164.7),
    Volcano("La Perouse", 1209.0, 12.0, 0.4, 23.8689, -166.286),
    Volcano("Brooks", 1256.0, 13.0, 0.6, 24.1167, -166.8167),
    Volcano("Gardner", 1435.0, 12.3, 1.0, 25.0167, -167.9833),
    Volcano("Laysan", 1818.0, 19.9, 0.3, 25.7675, -171.7334),
    Volcano("Northampton", 1841.0, 26.6, 2.7, 25.5, -172.4),
    Volcano("Pearl and Hermes", 2281.0, 20.6, 0.5, 27.8, -175.85),
    Volcano("Midway", 2432.0, 27.7, 0.6, 28.2, -177.35),
    Volcano("57", 2600.0, 28.0, 0.4, None, None),
    Volcano("63", 2825.0, 27.4, 0.5, None, None),
    Volcano("Colahan", 3128.0, 38.6, 0.3, 31.25, 176.0),
    Volcano("Abbott", 3280.0, 38.7, 0.9, 31.8, 174.3),
    Volcano("Daikakuji", 3493.0, 42.4, 2.3, 32.0833, 172.3),
    Volcano("Yuryaku", 3520.0, 43.4, 1.6, 32.67, 172.27),
    Volcano("Kimmei", 3668.0, 39.9, 1.2, 33.6833, 171.6333),
    Volcano("Koko", 3758.0, 48.1, 0.8, 35.25, 171.5833),
    Volcano("Ojin", 4102.0, 55.2, 0.7, 37.97, 170.38),
    Volcano("Jingu", 4175.0, 55.4, 0.9, 38.8333, 171.25),
    Volcano("Nintoku", 4452.0, 56.2, 0.6, 41.08, 170.57),
    Volcano("South Suiko", 4794.0, 59.6, 0.6, None, None),
    Volcano("Suiko", 4860.0, 64.7, 1.1, 44.5833, 170.3333),
)

#: What the page looks at, by the nearest and the farthest volcano along the chain, km:
#: the main islands to Kaula, the Hawaiian chain to Abbott, all of it to Suiko, and the
#: Emperor chain alone, from Daikakuji on.
REACHES = {"islands": (0.0, 600.0), "hawaiian": (0.0, 3280.0), "whole": (0.0, 4860.0), "emperor": (3493.0, 4860.0)}
#: Those the page offers.
VIEWS = ("islands", "hawaiian", "whole")

SLOWEST, FASTEST = 20.0, 160.0
LEAST_AZIMUTH, MOST_AZIMUTH = 270.0, 360.0
MOST_TURN = 90.0

#: A person's life and a fingernail's growth: 3.47 mm a month (Yaemsiri et al., 2010).
LIFE_YR = 80.0
NAIL_MM_YR = 12 * 3.47

#: East and north speed, mm a year, and their errors, by station.
STATIONS = {
    "MKEA": (-62.696, 35.177, 0.170, 0.146),
    "ZIMM": (19.729, 16.352, 0.103, 0.099),
}

#: Heights above the sea by age, metres: Mauna Kea, Haleakala, Kauai, Necker, Gardner
#: Pinnacles, Midway, Suiko (Wikipedia). A volcano comes out of the sea at the age nought here.
SUMMITS = (
    (0.0, 0.0),
    (0.375, 4207.0),
    (0.75, 3055.0),
    (5.1, 1598.0),
    (10.3, 84.0),
    (12.3, 52.0),
    (27.7, 13.0),
    (64.7, -951.0),
)


@dataclass(frozen=True)
class Slide:
    """What the reader sets: the plate's speed, mm a year; where it goes, degrees from
    north round by east; how far it turned at the bend, degrees; and how much of the
    chain is looked at."""

    speed_mm_yr: float = 50.0
    azimuth_deg: float = 320.0
    turn_deg: float = 0.0
    reach: str = "hawaiian"

    def __post_init__(self) -> None:
        if self.reach not in VIEWS:
            raise ValueError(f"a view is one of {', '.join(VIEWS)}")
        if not SLOWEST <= self.speed_mm_yr <= FASTEST:
            raise ValueError("a plate goes 20 to 160 mm a year")
        if not LEAST_AZIMUTH <= self.azimuth_deg <= MOST_AZIMUTH:
            raise ValueError("a direction lies 270 to 360 degrees from north")
        if not 0.0 <= self.turn_deg <= MOST_TURN:
            raise ValueError("a turn is 0 to 90 degrees")


class Line(NamedTuple):
    """The least-squares line through ages and distances: the speed it means and its error,
    mm a year; where it cuts the distance at the age nought, km; the correlation; how many
    volcanoes; and the speed of the line held to pass through Kilauea today."""

    speed_mm_yr: float
    error_mm_yr: float
    start_km: float
    r: float
    volcanoes: int
    through_mm_yr: float


class Figures(NamedTuple):
    """The page's figures: the typical miss and the least one any slide reaches here, km;
    the way in a life, m; and the plate's speed in fingernails'."""

    miss_km: float
    least_km: float
    life_m: float
    nails: float


_Vec = tuple[float, float, float]


def _vector(lat: float, lon: float) -> _Vec:
    a, b = math.radians(lat), math.radians(lon)
    return math.cos(a) * math.cos(b), math.cos(a) * math.sin(b), math.sin(a)


_LAT, _LON = 19.4167, -155.2833
_HOT = _vector(_LAT, _LON)
_EAST: _Vec = (-math.sin(math.radians(_LON)), math.cos(math.radians(_LON)), 0.0)


def _cross(a: _Vec, b: _Vec) -> _Vec:
    return a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]


def _dot(a: _Vec, b: _Vec) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


_NORTH = _cross(_HOT, _EAST)


def _carried(p: _Vec, azimuth_deg: float, way_km: float) -> _Vec:
    """``p`` after the plate has moved ``way_km`` over the hot spot towards ``azimuth_deg``
    (Rodrigues' rotation about the axis across that direction)."""
    a = math.radians(azimuth_deg)
    ahead: _Vec = tuple(math.cos(a) * n + math.sin(a) * e for n, e in zip(_NORTH, _EAST, strict=True))  # type: ignore[assignment]
    k = _cross(_HOT, ahead)
    c, s = math.cos(way_km / EARTH_KM), math.sin(way_km / EARTH_KM)
    kp, kxp = _dot(k, p) * (1 - c), _cross(k, p)
    return p[0] * c + kxp[0] * s + k[0] * kp, p[1] * c + kxp[1] * s + k[1] * kp, p[2] * c + kxp[2] * s + k[2] * kp


def _apart_km(a: _Vec, b: _Vec) -> float:
    n = _cross(a, b)
    return EARTH_KM * math.atan2(math.sqrt(_dot(n, n)), _dot(a, b))


def _flat(p: _Vec) -> tuple[float, float]:
    """A place on the map: km east and north, distance and direction from Kilauea true."""
    x, y, far = _dot(p, _EAST), _dot(p, _NORTH), _apart_km(_HOT, p)
    across = math.hypot(x, y)
    return (0.0, 0.0) if across < 1e-12 else (far * x / across, far * y / across)


def _spot(slide: Slide, age_ma: float, now_ma: float) -> _Vec:
    older = max(0.0, age_ma - max(now_ma, TURN_MA))
    newer = max(0.0, min(age_ma, TURN_MA) - now_ma)
    p = _carried(_HOT, slide.azimuth_deg + slide.turn_deg, slide.speed_mm_yr * older)
    return _carried(p, slide.azimuth_deg, slide.speed_mm_yr * newer)


def place(slide: Slide, age_ma: float, now_ma: float = 0.0) -> tuple[float, float]:
    """Where a volcano made ``age_ma`` ago stood ``now_ma`` ago, km east and north of the hot spot."""
    return _flat(_spot(slide, age_ma, now_ma))


def on_map(lat: float, lon: float) -> tuple[float, float]:
    """Where a place on the globe lies today, km east and north of Kilauea: distance and
    direction from there are true."""
    return _flat(_vector(lat, lon))


def inside(reach: str) -> tuple[Volcano, ...]:
    """The volcanoes of a stretch of the chain."""
    near, far = REACHES[reach]
    return tuple(v for v in VOLCANOES if near <= v.along_km <= far)


def oldest_ma(reach: str) -> float:
    """The oldest volcano's age in a stretch: how far back its clock goes."""
    return max(v.age_ma for v in inside(reach))


def miss_km(slide: Slide) -> float:
    """The root mean square of the distances between the slide's volcanoes and the real ones."""
    pairs = [(v.age_ma, _vector(v.lat, v.lon)) for v in inside(slide.reach) if v.lat is not None and v.lon is not None]
    return math.sqrt(sum(_apart_km(_spot(slide, age, 0.0), p) ** 2 for age, p in pairs) / len(pairs))


#: Where the search starts, and its steps.
_START = (80.0, 300.0)
_STEPS = (8.0, 4.0, 2.0, 1.0)


@cache
def best(reach: str) -> Slide:
    """The whole numbers of speed, direction and turn that miss least: from a rough start to
    the best neighbour as long as one is better, with ever smaller steps. Where the view
    ends before the bend the turn has nothing to say and stays nought."""
    turns = (-1.0, 0.0, 1.0) if reach == "whole" else (0.0,)
    slide = Slide(*_START, 60.0 if reach == "whole" else 0.0, reach)
    least = miss_km(slide)
    for step in _STEPS:
        better = True
        while better:
            better = False
            middle = slide
            for i in (-1.0, 0.0, 1.0):
                for j in (-1.0, 0.0, 1.0):
                    for k in turns:
                        turned = min(MOST_TURN, max(0.0, middle.turn_deg + k * step))
                        tried = replace(
                            middle,
                            speed_mm_yr=middle.speed_mm_yr + i * step,
                            azimuth_deg=middle.azimuth_deg + j * step,
                            turn_deg=turned,
                        )
                        missed = miss_km(tried)
                        if missed < least - 1e-9:
                            slide, least, better = tried, missed, True
    return slide


#: From how far off the best on the page says what is wrong: a share of the speed, degrees of
#: the direction and of the turn.
SPEED_OFF = 0.1
AZIMUTH_OFF = 5.0
#: The turn is known loosely: at 60 degrees the typical miss is but a twelfth more than at the best.
TURN_OFF = 20.0


def verdict(slide: Slide) -> str:
    """What to change first: ``turn``, ``slow``, ``fast``, ``south`` or ``north`` (the row
    runs too far that way), or that it ``fits``."""
    aim = best(slide.reach)
    if slide.reach == "whole" and abs(slide.turn_deg - aim.turn_deg) > TURN_OFF:
        return "turn"
    if slide.speed_mm_yr < (1 - SPEED_OFF) * aim.speed_mm_yr:
        return "slow"
    if slide.speed_mm_yr > (1 + SPEED_OFF) * aim.speed_mm_yr:
        return "fast"
    if abs(slide.azimuth_deg - aim.azimuth_deg) > AZIMUTH_OFF:
        return "north" if slide.azimuth_deg > aim.azimuth_deg else "south"
    return "fits"


def figures(slide: Slide) -> Figures:
    """The page's figures for a slide."""
    return Figures(
        miss_km=miss_km(slide),
        least_km=miss_km(best(slide.reach)),
        life_m=slide.speed_mm_yr * LIFE_YR / 1000,
        nails=slide.speed_mm_yr / NAIL_MM_YR,
    )


def line(reach: str) -> Line:
    """The line of age over distance through a stretch's volcanoes, and the speed it means."""
    rows = [(v.along_km, v.age_ma) for v in inside(reach)]
    n = len(rows)
    d_mean, a_mean = sum(d for d, _ in rows) / n, sum(a for _, a in rows) / n
    s_dd = sum((d - d_mean) ** 2 for d, _ in rows)
    s_aa = sum((a - a_mean) ** 2 for _, a in rows)
    s_da = sum((d - d_mean) * (a - a_mean) for d, a in rows)
    speed, r = s_dd / s_da, s_da / math.sqrt(s_dd * s_aa)
    return Line(
        speed_mm_yr=speed,
        error_mm_yr=speed * math.sqrt((1 / r**2 - 1) / (n - 2)),
        start_km=d_mean - a_mean * speed,
        r=r,
        volcanoes=n,
        through_mm_yr=sum(d * d for d, _ in rows) / sum(d * a for d, a in rows),
    )


def satellite(station: str) -> tuple[float, float, float]:
    """A station's speed over the ground today, its error, mm a year, and its direction,
    degrees from north round by east."""
    east, north, de, dn = STATIONS[station]
    speed = math.hypot(east, north)
    return speed, math.hypot(east * de, north * dn) / speed, math.degrees(math.atan2(east, north)) % 360


def summit_m(age_ma: float) -> float:
    """How high a volcano of an age stands over the sea in the drawing, m, below it where
    negative: straight between today's summits."""
    if age_ma >= SUMMITS[-1][0]:
        return SUMMITS[-1][1]
    i = next(i for i in range(1, len(SUMMITS)) if SUMMITS[i][0] > age_ma)
    (a, low), (b, high) = SUMMITS[i - 1], SUMMITS[i]
    return low + (high - low) * (max(age_ma, 0.0) - a) / (b - a)
