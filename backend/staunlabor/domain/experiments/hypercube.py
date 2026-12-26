"""The shadow of a four-dimensional cube (the page ``tesseract``): what a lamp makes of a cube with one direction more than ours.

**The body** (:data:`CORNERS`, :data:`EDGES`). A cube of four directions x, y, z and w, each at a right angle to the other three,
edge 1, its centre at 0: 16 corners ``(±½, ±½, ±½, ±½)``; two corners that differ in one coordinate are joined by an edge, 32 in
all. Its sides, the cells, are 8 cubes of our kind. The page follows two of them: A (``w = +½``), nearest the lamp before
anything is turned, and B (``w = −½``) opposite. Wikipedia, "Tesseract" and "Hypercube".

**The turn** (:func:`turned`). In four dimensions a body turns in a plane and leaves a whole plane at rest (Wikipedia, "Rotations
in 4-dimensional Euclidean space"). Three turns are set, one after the other, in the planes x–w, y–w and z–w; together they bring
any direction of the body under the lamp. The turns within our own x, y, z only turn the shadow, and are left to the viewer.

**The shadow** (:func:`shadow`). The lamp is a point at height ``D`` over the centre along w, the shadow falls into the space
``w = 0`` through the centre: similar triangles make every corner ``D/(D − w)`` times as far from the middle (as in Wikipedia,
"Pinhole camera model"). A space further down would only enlarge it. Sunlight is the lamp infinitely far off: the factor is 1.

**The cells' shadows** (:func:`figures`). A cell's shadow has flat faces and eight corners, so six tetrahedra fill it exactly. Its
volume is counted positive while the cell's outer side faces the lamp and negative while it is turned away. On its way from one to
the other it passes through naught, the lamp then lying in the cell's own space, and comes out as its own mirror image: turned
inside out. For A that is at ``cos α·cos β·cos γ = 1/(2D)``. The whole shadow is convex, and the cells that face the lamp fill it once: its volume is their
sum (derived).

**One dimension lower** (:func:`cube`). A common cube (x, y and w) with the same first two turns under the same lamp, its shadow
on a flat sheet.

Left out: the lamp's size and brightness and the light's own width; the fourth direction is one more of space, not time. That
light runs straight in four dimensions is supposed: this is geometry, nobody has such a body. Closed forms, the standard library.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import permutations

__all__ = ["CORNERS", "EDGES", "POSES", "Figures", "Setup", "cube", "figures", "shadow", "turned"]

LIGHTS = ("lamp", "sun")
#: The sliders' ends: the first turn and the other two, degrees; the lamp's height over the centre, in edges.
TURN_DEG = (0.0, 360.0)
TILT_DEG = (0.0, 90.0)
LAMP = (1.5, 4.0)
#: The three turns, degrees, that bring a cell, a face, an edge or a corner of the body under the lamp.
POSES = {
    "cell": (0.0, 0.0, 0.0),
    "face": (45.0, 0.0, 0.0),
    "edge": (45.0, math.degrees(math.asin(1 / math.sqrt(3))), 0.0),
    "corner": (45.0, math.degrees(math.asin(1 / math.sqrt(3))), 30.0),
}

Point3 = tuple[float, float, float]
Point4 = tuple[float, float, float, float]

#: The corners; bit 0 of a corner's number is x, bit 1 y, bit 2 z, bit 3 w. A has the numbers from 8 on, B those below.
CORNERS: tuple[Point4, ...] = tuple(
    ((n & 1) - 0.5, (n >> 1 & 1) - 0.5, (n >> 2 & 1) - 0.5, (n >> 3 & 1) - 0.5) for n in range(16)
)
#: The edges: two corners whose numbers differ in one bit.
EDGES: tuple[tuple[int, int], ...] = tuple(
    (n, n | 1 << axis) for axis in range(4) for n in range(16) if not n >> axis & 1
)
#: A cube cut into six tetrahedra along its diagonal: the order in which each walks the three directions, and its sense.
_WALKS = tuple((walk, 1 if walk in ((0, 1, 2), (1, 2, 0), (2, 0, 1)) else -1) for walk in permutations(range(3)))
#: Below this a cell counts as neither facing the lamp nor turned away.
_EDGE_ON = 1e-9


@dataclass(frozen=True)
class Setup:
    """The three turns, degrees, in the planes x–w, y–w and z–w; the lamp's height, in edges; and the light: lamp or sun."""

    turn_deg: float = 0.0
    second_deg: float = 0.0
    third_deg: float = 0.0
    lamp: float = 1.5
    light: str = "lamp"

    def __post_init__(self) -> None:
        if self.light not in LIGHTS:
            raise ValueError("the light is a lamp or the sun")
        if not TURN_DEG[0] <= self.turn_deg <= TURN_DEG[1]:
            raise ValueError("the first turn is 0 to 360 degrees")
        if not all(TILT_DEG[0] <= tilt <= TILT_DEG[1] for tilt in (self.second_deg, self.third_deg)):
            raise ValueError("the second and the third turn are 0 to 90 degrees")
        if not LAMP[0] <= self.lamp <= LAMP[1]:
            raise ValueError("the lamp is 1.5 to 4 edges above the centre")


@dataclass(frozen=True)
class Figures:
    """Volumes in cubed edges, so a cell itself has 1: the shadows of A and B, negative where turned away from the lamp, and the
    whole shadow; how many of the 8 cells face the lamp; how far A's middle is above the centre, as a share of what it can be; and the
    first turn at which A's shadow is flat with the other two left as they are, degrees, if there is one."""

    cell_a: float
    cell_b: float
    whole: float
    facing: int
    height_a: float
    flat_deg: float | None


def _spun(u: float, w: float, deg: float) -> tuple[float, float]:
    angle = math.radians(deg)
    return u * math.cos(angle) - w * math.sin(angle), u * math.sin(angle) + w * math.cos(angle)


def _turn(s: Setup, point: Point4) -> Point4:
    x, y, z, w = point
    x, w = _spun(x, w, s.turn_deg)
    y, w = _spun(y, w, s.second_deg)
    z, w = _spun(z, w, s.third_deg)
    return x, y, z, w


def _spread(s: Setup, w: float) -> float:
    """How many times as far from the middle the shadow of a point at height ``w`` lies."""
    return 1.0 if s.light == "sun" else s.lamp / (s.lamp - w)


def turned(s: Setup) -> list[Point4]:
    """The sixteen corners after the three turns."""
    return [_turn(s, corner) for corner in CORNERS]


def shadow(s: Setup) -> list[Point3]:
    """The shadows of the sixteen corners, in the space through the body's centre."""
    out: list[Point3] = []
    for x, y, z, w in turned(s):
        spread = _spread(s, w)
        out.append((x * spread, y * spread, z * spread))
    return out


def cube(s: Setup) -> tuple[list[Point3], list[tuple[float, float]]]:
    """A common cube under the same light with the first two turns: its corners (x, y, height; bit 2 of the number is the height)
    and their shadows on a sheet through its centre."""
    body: list[Point3] = []
    for n in range(8):
        x, w = _spun((n & 1) - 0.5, (n >> 2 & 1) - 0.5, s.turn_deg)
        y, w = _spun((n >> 1 & 1) - 0.5, w, s.second_deg)
        body.append((x, y, w))
    return body, [(x * _spread(s, w), y * _spread(s, w)) for x, y, w in body]


def _tetrahedron(a: Point3, b: Point3, c: Point3, d: Point3) -> float:
    """Its volume, positive if the ways from a to b, c and d are a right-handed system in this order."""
    u, v, w = ([p[i] - a[i] for i in range(3)] for p in (b, c, d))
    across = (v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0])
    return (u[0] * across[0] + u[1] * across[1] + u[2] * across[2]) / 6


def _cell(places: list[Point3], axis: int, side: int) -> float:
    """The signed volume of a cell's shadow: the cell at the end ``side`` (0 or 1) of the direction ``axis``."""
    others = [1 << other for other in range(4) if other != axis]
    total = 0.0
    for walk, sense in _WALKS:
        n = side << axis
        path = [places[n]]
        for step in walk:
            n += others[step]
            path.append(places[n])
        total += sense * _tetrahedron(path[0], path[1], path[2], path[3])
    # The three directions left over are a right- or a left-handed system by turns, and the two ends look opposite ways.
    return total if (axis + side) % 2 == 0 else -total


def _flat_deg(s: Setup) -> float | None:
    """The first turn at which the lamp lies in A's own space."""
    lean = math.cos(math.radians(s.second_deg)) * math.cos(math.radians(s.third_deg))
    needed = 0.0 if s.light == "sun" else 1 / (2 * s.lamp)
    return math.degrees(math.acos(needed / lean)) if needed < lean and lean > _EDGE_ON else None


def figures(s: Setup) -> Figures:
    """The page's numbers."""
    places = shadow(s)
    cells = {(axis, side): _cell(places, axis, side) for axis in range(4) for side in (0, 1)}
    facing = [volume for volume in cells.values() if volume > _EDGE_ON]
    return Figures(
        cell_a=cells[3, 1],
        cell_b=cells[3, 0],
        whole=sum(facing),
        facing=len(facing),
        height_a=2 * _turn(s, (0.0, 0.0, 0.0, 0.5))[3],
        flat_deg=_flat_deg(s),
    )
