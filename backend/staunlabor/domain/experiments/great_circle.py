"""To Tokyo by way of Greenland? (the page ``shortestflight``): a string on a globe between two towns, held aside by a finger, against
the straight line on Mercator's map.

The Earth is a ball of 6371 km. The string runs from the start to the finger and on to the goal, each part the shortest way there is,
an arc of a great circle; the finger slides along the meridian halfway between the two towns' longitudes. Pulled tight, the string is
one great circle (:func:`figures`' ``great_km``), and where it then crosses the finger's meridian is ``best_deg``. The straight line on
Mercator's map is the way of one compass course, the rhumb line.

**Sources:** Wikipedia, "Great-circle navigation" (courses, central angle, the highest latitude, a worked example from Valparaíso to
Shanghai, "within 1 %" of the flattened Earth); Wikipedia, "Rhumb line" (course and length, the passage at 60° north); the airports'
places from their Wikipedia articles.

**Left out:** the Earth's flattening, winds, closed airspace, the airways and how high the plane flies.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

Point = tuple[float, float]

#: The Earth as a ball, km.
EARTH_KM = 6371.0
#: The towns, degrees north and east: their airports, but Valparaíso and Shanghai as in the source's worked example.
PLACES: dict[str, Point] = {
    "zurich": (47 + 27 / 60 + 53 / 3600, 8 + 32 / 60 + 57 / 3600),
    "tokyo": (35 + 45 / 60 + 55 / 3600, 140 + 23 / 60 + 8 / 3600),
    "san_francisco": (37 + 37 / 60 + 8 / 3600, -(122 + 22 / 60 + 30 / 3600)),
    "new_york": (40 + 38 / 60 + 23 / 3600, -(73 + 46 / 60 + 44 / 3600)),
    "sydney": (-(33 + 56 / 60 + 46 / 3600), 151 + 10 / 60 + 38 / 3600),
    "valparaiso": (-33.0, -71.6),
    "shanghai": (31.4, 121.8),
}
#: How far from the equator a town and the finger may lie, degrees.
TOWN_DEG = 70.0
FINGER_DEG = 80.0
#: The most degrees of longitude between the towns: at 180 the shortest way leads over a pole and the finger's meridian is lost.
APART_DEG = 175.0


@dataclass(frozen=True, slots=True)
class Flight:
    """Two towns, degrees north and east, and the latitude the finger holds the string at."""

    start_lat: float = PLACES["zurich"][0]
    start_lon: float = PLACES["zurich"][1]
    goal_lat: float = PLACES["tokyo"][0]
    goal_lon: float = PLACES["tokyo"][1]
    finger_deg: float = 41.9

    def __post_init__(self) -> None:
        if not (abs(self.start_lat) <= TOWN_DEG and abs(self.goal_lat) <= TOWN_DEG):
            raise ValueError(f"a town lies within {TOWN_DEG:g} degrees of the equator")
        if not (abs(self.start_lon) <= 180 and abs(self.goal_lon) <= 180):
            raise ValueError("a longitude is -180 to 180 degrees")
        if not abs(self.finger_deg) <= FINGER_DEG:
            raise ValueError(f"the finger stays within {FINGER_DEG:g} degrees of the equator")
        if abs(_apart(self)) > APART_DEG:
            raise ValueError(f"the towns lie at most {APART_DEG:g} degrees of longitude apart")
        if self.start_lat == self.goal_lat and self.start_lon == self.goal_lon:
            raise ValueError("start and goal are two places")


def _apart(f: Flight) -> float:
    """From the start's longitude to the goal's the short way round, degrees, east positive."""
    return (f.goal_lon - f.start_lon + 180) % 360 - 180


def _height(lat_deg: float) -> float:
    """How far above the equator Mercator's map draws a latitude, in radii of its globe."""
    return math.asinh(math.tan(math.radians(lat_deg)))


def _arc(a: Point, b: Point) -> float:
    """The angle between two places seen from the Earth's middle, radians."""
    (phi1, lam1), (phi2, lam2) = [(math.radians(lat), math.radians(lon)) for lat, lon in (a, b)]
    along = math.cos(phi1) * math.sin(phi2) - math.sin(phi1) * math.cos(phi2) * math.cos(lam2 - lam1)
    aside = math.cos(phi2) * math.sin(lam2 - lam1)
    inward = math.sin(phi1) * math.sin(phi2) + math.cos(phi1) * math.cos(phi2) * math.cos(lam2 - lam1)
    return math.atan2(math.hypot(along, aside), inward)


def _course(a: Point, b: Point) -> float:
    """The course at ``a`` on the shortest way to ``b``, radians from north, clockwise."""
    (phi1, lam1), (phi2, lam2) = [(math.radians(lat), math.radians(lon)) for lat, lon in (a, b)]
    along = math.cos(phi1) * math.sin(phi2) - math.sin(phi1) * math.cos(phi2) * math.cos(lam2 - lam1)
    return math.atan2(math.cos(phi2) * math.sin(lam2 - lam1), along)


def _towns(f: Flight) -> tuple[Point, Point, Point]:
    """Start, finger and goal; the longitudes run on past 180 the short way."""
    half = _apart(f) / 2
    return (f.start_lat, f.start_lon), (f.finger_deg, f.start_lon + half), (f.goal_lat, f.start_lon + 2 * half)


def _compass(radians: float) -> float:
    return math.degrees(radians) % 360


@dataclass(frozen=True, slots=True)
class Figures:
    """The lengths of the string, of the shortest way and of the map's straight line, km; the finger's latitude at which the string is
    shortest and the one on the map's straight line; the shortest way's place furthest from the equator, degrees north; its course at the
    start and on arrival, and the course of the map's straight line, degrees from north, clockwise."""

    string_km: float
    great_km: float
    line_km: float
    best_deg: float
    line_deg: float
    furthest_deg: float
    start_course_deg: float
    goal_course_deg: float
    line_course_deg: float


def string_km(f: Flight) -> float:
    """The string from the start to the finger and on to the goal."""
    start, finger, goal = _towns(f)
    return EARTH_KM * (_arc(start, finger) + _arc(finger, goal))


def _furthest(f: Flight, leave: float, arrive: float) -> float:
    """The latitude furthest from the equator on the shortest way: a town's, or the turning point's if the way passes it, where
    ``cos φ·sin α``, the same all along the way, is ``cos φ`` itself."""
    lats = [f.start_lat, f.goal_lat]
    if math.cos(leave) * math.cos(arrive) < 0:
        turn = math.degrees(math.acos(min(1.0, math.cos(math.radians(f.start_lat)) * abs(math.sin(leave)))))
        lats.append(math.copysign(turn, math.cos(leave)))
    return max(lats, key=abs)


def _line(f: Flight) -> tuple[float, float]:
    """The straight line on Mercator's map: its length, km, and its course, radians."""
    lam, phi = math.radians(_apart(f)), math.radians(f.goal_lat - f.start_lat)
    up = _height(f.goal_lat) - _height(f.start_lat)
    # Along a parallel the map's stretch is 1/cos φ all the way: φ/up would be 0/0.
    shrink = phi / up if abs(phi) > 1e-9 else math.cos(math.radians(f.start_lat))
    return EARTH_KM * math.hypot(phi, shrink * lam), math.atan2(lam, up)


def figures(f: Flight) -> Figures:
    start, _, goal = _towns(f)
    leave, arrive = _course(start, goal), _course(goal, start) + math.pi
    slopes = math.tan(math.radians(f.start_lat)) + math.tan(math.radians(f.goal_lat))
    line_km, line_course = _line(f)
    return Figures(
        string_km=string_km(f),
        great_km=EARTH_KM * _arc(start, goal),
        line_km=line_km,
        best_deg=math.degrees(math.atan(slopes / (2 * math.cos(math.radians(_apart(f) / 2))))),
        line_deg=math.degrees(math.atan(math.sinh((_height(f.start_lat) + _height(f.goal_lat)) / 2))),
        furthest_deg=_furthest(f, leave, arrive),
        start_course_deg=_compass(leave),
        goal_course_deg=_compass(arrive),
        line_course_deg=_compass(line_course),
    )


@dataclass(frozen=True, slots=True)
class Ways:
    """Places along the string and along the map's straight line, degrees north and east (the east runs on past 180), and the middle of
    the shortest way, over which the globe is seen."""

    string: list[Point]
    line: list[Point]
    middle: Point


def _along(a: Point, b: Point, share: float) -> Point:
    """The place a share of the shortest way from ``a`` to ``b``, its longitude within half a turn of ``a``'s."""
    arc = _arc(a, b)
    if arc < 1e-12:
        return a
    u, v = math.sin((1 - share) * arc) / math.sin(arc), math.sin(share * arc) / math.sin(arc)
    phi1, phi2, lam = math.radians(a[0]), math.radians(b[0]), math.radians(b[1] - a[1])
    x = u * math.cos(phi1) + v * math.cos(phi2) * math.cos(lam)
    y = v * math.cos(phi2) * math.sin(lam)
    z = u * math.sin(phi1) + v * math.sin(phi2)
    return math.degrees(math.atan2(z, math.hypot(x, y))), a[1] + math.degrees(math.atan2(y, x))


def ways(f: Flight, steps: int) -> Ways:
    """Both ways in equal steps, ``steps`` for each half of the string and for the line."""
    if not 1 <= steps <= 1000:
        raise ValueError("a way is drawn in 1 to 1000 steps")
    start, finger, goal = _towns(f)
    shares = [i / steps for i in range(steps + 1)]
    low, high = _height(f.start_lat), _height(f.goal_lat)
    return Ways(
        string=[_along(start, finger, s) for s in shares] + [_along(finger, goal, s) for s in shares[1:]],
        line=[
            (math.degrees(math.atan(math.sinh(low + s * (high - low)))), start[1] + s * (goal[1] - start[1]))
            for s in shares
        ],
        middle=_along(start, goal, 0.5),
    )
