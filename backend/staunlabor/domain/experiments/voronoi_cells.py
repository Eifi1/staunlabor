"""Whose field is this: every spot of a square piece of land belongs to its nearest well (the page ``voronoi``).

**Sharing out.** The spots nearer to well ``p`` than to well ``q`` lie on ``p``'s side of the line midway between them, at right angles to the
line that joins them (Wikipedia, "Voronoi diagram"). So a well's cell is the whole land cut once by the line towards every other well
(:func:`cells`): a polygon with straight sides and no dent. Along a side two wells are equally near, at a corner three or more.

**Centring.** S. P. Lloyd's rule (Wikipedia, "Lloyd's algorithm"): move every well to the middle of its cell, its centroid, share out anew, and
so on (:func:`course`). Measured by the mean of the squared distances from every spot to its nearest well, no round makes it worse: for a fixed
cell its centroid is the best place, and sharing out anew sends every spot to a well at least as near. :func:`after` lets the wells glide
straight from one round's places to the next.

**How good it can get.** Fejes Tóth's theorem on sums of moments (P. M. Gruber, "A short analytic proof of Fejes Tóth's theorem on sums of
moments"): however ``n`` wells lie in a square, that mean is no less than if every cell were a regular hexagon of an ``n``-th of the area.

**The wells**: anywhere by lot, but no two nearer than ``APART_M``; a square grid; or London in 1854, the thirteen pumps of John Snow's map,
digitised by R. Dodson in 1992 (the R package HistData, ``Snow.pumps``, in units of 100 m), here with their corner at ``LONDON_CORNER``.

**What it leaves out**: roads, hills, how much water a well gives, how many live where; wells beyond the land's edge, which would take their share
of the cells at the border. Snow measured along the nearest road, not as the crow flies. The seam that :func:`cells` can
leave between two cells is for the giraffe's coat, which the page only draws; how a real giraffe comes by its patches is not modelled.

The draws are Mulberry32's, as elsewhere on the site, written again here so that a change there unchecks nothing here.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

Point = tuple[float, float]

#: The land's side, m.
SIDE_M = 1500.0
STARTS = ("scattered", "grid", "london")
#: How many wells may be scattered, and how many stand in a row of the square grid.
WELLS = (2, 30)
GRID_ROW = 4
MOST_SEED = 0xFFFFFFFF
#: The most rounds of centring the page goes.
MOST_ROUNDS = 60
#: No two wells are nearer than this, m.
APART_M = 90.0
#: Two ways that differ by less than this, m, count as equal.
TIE_M = 1.0
#: The pumps of Snow's map, 100 m each unit; the seventh is the one in Broad Street.
LONDON = (
    (8.6512012, 17.8915997),
    (10.9847803, 18.5178509),
    (13.37819, 17.3945408),
    (14.8798304, 17.8099194),
    (8.694768, 14.9054699),
    (8.8644161, 12.75354),
    (12.5713596, 11.72717),
    (10.6609697, 7.428647),
    (13.5214596, 7.95825),
    (16.4348907, 9.2521296),
    (18.9143906, 9.7378187),
    (16.0051098, 5.0468378),
    (8.9994402, 5.1010232),
)
#: The land's lower left corner on that map.
LONDON_CORNER = (6.0, 4.3)
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    """How the wells start (``STARTS``), how many are scattered and by which draw, how often they have been centred, and where the house
    stands, m from the land's lower left corner."""

    start: str = "scattered"
    count: int = 20
    seed: int = 12
    rounds: float = 0.0
    house_x: float = 700.0
    house_y: float = 700.0

    def __post_init__(self) -> None:
        if self.start not in STARTS:
            raise ValueError(f"the wells start as one of {', '.join(STARTS)}")
        if not isinstance(self.count, int) or not WELLS[0] <= self.count <= WELLS[1]:
            raise ValueError("2 to 30 wells are scattered, a whole number")
        if not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError("the seed is a whole number from 0 to 4294967295")
        if not 0 <= self.rounds <= MOST_ROUNDS:
            raise ValueError(f"the wells are centred for 0 to {MOST_ROUNDS} rounds")
        if not (0 <= self.house_x <= SIDE_M and 0 <= self.house_y <= SIDE_M):
            raise ValueError("the house stands on the land")


@dataclass(frozen=True)
class LandFigures:
    """Every cell's area, the largest and the smallest, ha; from a spot to its well: the typical way (the root of the mean square) and the
    farthest, m; and the least typical way that so many wells allow by the hexagon's bound."""

    areas_ha: tuple[float, ...]
    largest_ha: float
    smallest_ha: float
    typical_m: float
    farthest_m: float
    hexagon_m: float


@dataclass(frozen=True)
class Household:
    """The house's nearest well and the next one, counted from 0, the ways there, m, and how many wells are as near as the nearest."""

    well: int
    near_m: float
    second: int
    far_m: float
    ties: int


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296


def _way(a: Point, b: Point) -> float:
    # Not math.hypot: the browser's differs from it in the last digit.
    dx, dy = b[0] - a[0], b[1] - a[1]
    return math.sqrt(dx * dx + dy * dy)


def wells(s: Setup) -> list[Point]:
    """Where the wells stand before the first round."""
    if s.start == "london":
        return [(100 * (x - LONDON_CORNER[0]), 100 * (y - LONDON_CORNER[1])) for x, y in LONDON]
    if s.start == "grid":
        pitch = SIDE_M / GRID_ROW
        return [((i % GRID_ROW + 0.5) * pitch, (i // GRID_ROW + 0.5) * pitch) for i in range(GRID_ROW * GRID_ROW)]
    points: list[Point] = []
    index = 0
    while len(points) < s.count:
        at = (SIDE_M * _draw(s.seed, index), SIDE_M * _draw(s.seed, index + 1))
        index += 2
        if all(_way(at, other) >= APART_M for other in points):
            points.append(at)
    return points


def _cut(polygon: list[Point], p: Point, q: Point, seam: float) -> list[Point]:
    """What of the polygon is nearer to ``p`` than to ``q``, less half a seam."""
    dx, dy = q[0] - p[0], q[1] - p[1]
    edge = (dx * (p[0] + q[0]) + dy * (p[1] + q[1])) / 2 - (seam / 2) * math.sqrt(dx * dx + dy * dy)
    beyond = [x * dx + y * dy - edge for x, y in polygon]
    kept: list[Point] = []
    for k, a in enumerate(polygon):
        m = (k + 1) % len(polygon)
        b = polygon[m]
        if beyond[k] <= 0:
            kept.append(a)
        if beyond[k] * beyond[m] < 0:
            t = beyond[k] / (beyond[k] - beyond[m])
            kept.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
    return kept


def cells(points: list[Point], seam: float) -> list[list[Point]]:
    """Every well's cell, its corners counterclockwise, with a seam so wide left between two cells."""
    land: list[Point] = [(0.0, 0.0), (SIDE_M, 0.0), (SIDE_M, SIDE_M), (0.0, SIDE_M)]
    out = []
    for i, p in enumerate(points):
        polygon = land
        for j, q in enumerate(points):
            if j != i:
                polygon = _cut(polygon, p, q, seam)
        out.append(polygon)
    return out


def _moments(polygon: list[Point], p: Point) -> tuple[float, float, float, float]:
    """The polygon's area, how far its centroid lies from ``p`` in both directions, and the sum of the squared distances from ``p``: over the
    triangles that ``p`` makes with every side."""
    area = east = north = square = 0.0
    for k, a in enumerate(polygon):
        b = polygon[(k + 1) % len(polygon)]
        ax, ay, bx, by = a[0] - p[0], a[1] - p[1], b[0] - p[0], b[1] - p[1]
        cross = ax * by - bx * ay
        area += cross / 2
        east += cross * (ax + bx) / 6
        north += cross * (ay + by) / 6
        square += cross * (ax * ax + ax * bx + bx * bx + ay * ay + ay * by + by * by) / 12
    return area, east / area, north / area, square


def centres(points: list[Point]) -> list[Point]:
    """The middle of every well's cell."""
    out = []
    for p, polygon in zip(points, cells(points, 0.0), strict=True):
        _, east, north, _ = _moments(polygon, p)
        out.append((p[0] + east, p[1] + north))
    return out


def course(points: list[Point]) -> list[list[Point]]:
    """Where the wells stand at the start and after every round of centring."""
    out = [points]
    for _ in range(MOST_ROUNDS):
        out.append(centres(out[-1]))
    return out


def after(way: list[list[Point]], rounds: float) -> list[Point]:
    """Where the wells are so many rounds along their course; between two rounds they glide straight on."""
    whole = min(math.floor(rounds), MOST_ROUNDS - 1)
    share = rounds - whole
    return [
        (a[0] + share * (b[0] - a[0]), a[1] + share * (b[1] - a[1]))
        for a, b in zip(way[whole], way[whole + 1], strict=True)
    ]


def figures(points: list[Point]) -> LandFigures:
    """The land as these wells share it out."""
    land = cells(points, 0.0)
    moments = [_moments(polygon, p) for polygon, p in zip(land, points, strict=True)]
    areas = tuple(m[0] / 10_000 for m in moments)
    share = SIDE_M * SIDE_M / len(points)
    return LandFigures(
        areas_ha=areas,
        largest_ha=max(areas),
        smallest_ha=min(areas),
        typical_m=math.sqrt(sum(m[3] for m in moments) / (SIDE_M * SIDE_M)),
        farthest_m=max(_way(p, corner) for p, polygon in zip(points, land, strict=True) for corner in polygon),
        hexagon_m=math.sqrt(5 * share / (18 * math.sqrt(3))),
    )


def household(points: list[Point], house: Point) -> Household:
    """Whose the house is, and how nearly it is another's."""
    ways = [_way(house, p) for p in points]
    order = sorted(range(len(points)), key=lambda i: ways[i])
    well, second = order[0], order[1]
    ties = sum(1 for way in ways if way - ways[well] < TIE_M)
    return Household(well=well, near_m=ways[well], second=second, far_m=ways[second], ties=ties)
