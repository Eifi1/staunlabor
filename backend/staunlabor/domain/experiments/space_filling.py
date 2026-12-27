"""Which solids fill space (the page ``spacefill``): pieces set round one edge, the crack they leave, and what a gapless division
of space costs in walls.

**The solids** (:data:`SOLIDS`). The five regular solids, the rhombic dodecahedron and the truncated octahedron, all with edges of
length 1. Each is given by its corners and the directions of its faces; a face is the corners furthest out in its direction.

**The angle at an edge** (:func:`dihedral_deg`). Two faces with outward unit normals ``n₁`` and ``n₂`` enclose ``θ`` inside the
solid, ``cos θ = −n₁·n₂`` (Wikipedia, "Dihedral angle" and "Table of polyhedron dihedral angles").

**The test** (:func:`figures`). Pieces that share an edge take ``θ₁ + θ₂ + …`` of the full turn round it. If they are to fill space
that has to be 360° exactly, or 180° where the edge lies on a neighbour's face (derived: any other piece at an ordinary point of the
edge has there either an edge or the flat of a face). None of the tetrahedron's, the octahedron's, the dodecahedron's and the
icosahedron's angles divides 360° or 180°. So of the regular solids only the cube is left. The test rules out; it proves nothing.

**The proof for the others** (:func:`pieces` with ``build="block"``). The cube, the rhombic dodecahedron and the truncated octahedron
fill space by being shifted only (Wikipedia, "Honeycomb (geometry)"): each neighbour is the middle piece moved through a face, by twice
the way from its centre to the face's. Regular octahedra with a regular tetrahedron on every face go on in the same way (the
tetrahedral-octahedral honeycomb); the page shows one octahedron with its eight tetrahedra.

**The walls** (:data:`KELVIN_SURFACE`, :data:`WEAIRE_PHELAN_SURFACE`). A cell's surface when its volume is 1 is ``A/V^(2/3)``. For the
two foams with curved faces it was reckoned numerically elsewhere; the values are the sources' (arXiv:1610.09286), not worked out here.

Left out: tilings in which pieces of other shapes share the edge, solids that fill space only when turned or mirrored, how
densely tetrahedra can be packed at best, glue and rounded corners. Closed
forms, the standard library.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise, product

__all__ = [
    "KITS",
    "SOLIDS",
    "Figures",
    "Piece",
    "Setup",
    "Solid",
    "dihedral_deg",
    "figures",
    "pieces",
    "surface",
    "walls",
]

Point = tuple[float, float, float]

_PHI = (1 + math.sqrt(5)) / 2
#: How far the pieces can be pulled apart, in edges.
PULL = (0.0, 0.6)
#: The surface of a cell of volume 1 in Kelvin's foam and, on average, in Weaire and Phelan's.
KELVIN_SURFACE = 5.306
WEAIRE_PHELAN_SURFACE = 5.288
#: Below this many degrees nothing is left open: rounding.
_CLOSED_DEG = 1e-9


def _dot(a: Point, b: Point) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _cross(a: Point, b: Point) -> Point:
    return a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]


def _less(a: Point, b: Point) -> Point:
    return a[0] - b[0], a[1] - b[1], a[2] - b[2]


def _plus(a: Point, b: Point, k: float = 1.0) -> Point:
    return a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]


def _unit(a: Point) -> Point:
    size = math.sqrt(_dot(a, a))
    return a[0] / size, a[1] / size, a[2] / size


def _middle(points: list[Point]) -> Point:
    n = len(points)
    return sum(p[0] for p in points) / n, sum(p[1] for p in points) / n, sum(p[2] for p in points) / n


@dataclass(frozen=True)
class Solid:
    """Its corners, its centre at 0; its faces' outward unit normals; and each face's corners in order, counter-clockwise as seen
    from outside, beginning with the lowest number."""

    corners: tuple[Point, ...]
    normals: tuple[Point, ...]
    faces: tuple[tuple[int, ...], ...]


def _face(corners: list[Point], normal: Point) -> tuple[int, ...]:
    reach = [_dot(normal, corner) for corner in corners]
    on = [n for n, r in enumerate(reach) if r > max(reach) - 1e-9]
    middle = _middle([corners[n] for n in on])
    first = _less(corners[on[0]], middle)
    side = _cross(normal, first)

    def round_from_first(n: int) -> float:
        away = _less(corners[n], middle)
        return math.atan2(_dot(away, side), _dot(away, first)) % (2 * math.pi)

    return (on[0], *sorted(on[1:], key=round_from_first))


def _solid(corners: list[Point], directions: list[Point], edge: float) -> Solid:
    """The solid with those corners, whose edges are ``edge`` long, brought to edges of 1."""
    placed = [(x / edge, y / edge, z / edge) for x, y, z in corners]
    normals = [_unit(direction) for direction in directions]
    return Solid(tuple(placed), tuple(normals), tuple(_face(placed, normal) for normal in normals))


def _signs(x: float, y: float, z: float) -> list[Point]:
    """The point with every choice of signs, each once."""
    ways = [(value, -value) if value else (0.0,) for value in (x, y, z)]
    return [(a, b, c) for a, b, c in product(*ways)]


def _turns(x: float, y: float, z: float) -> list[Point]:
    """The same with the three places moved round."""
    return _signs(x, y, z) + _signs(y, z, x) + _signs(z, x, y)


_AXES = _turns(1.0, 0.0, 0.0)
_CUBE = _signs(1.0, 1.0, 1.0)
_TETRA = [p for p in _CUBE if p[0] * p[1] * p[2] > 0]
_ICOSA = _turns(0.0, 1.0, _PHI)
_DODECA = _CUBE + _turns(0.0, _PHI, 1 / _PHI)
_DIAGONALS = _turns(1.0, 1.0, 0.0)

SOLIDS: dict[str, Solid] = {
    "tetrahedron": _solid(_TETRA, [(-x, -y, -z) for x, y, z in _TETRA], 2 * math.sqrt(2)),
    "cube": _solid(_CUBE, _AXES, 2.0),
    "octahedron": _solid(_AXES, _CUBE, math.sqrt(2)),
    "dodecahedron": _solid(_DODECA, _ICOSA, 2 / _PHI),
    "icosahedron": _solid(_ICOSA, _DODECA, 2.0),
    "rhombic": _solid(_CUBE + _turns(2.0, 0.0, 0.0), _DIAGONALS, math.sqrt(3)),
    "truncated": _solid(_turns(0.0, 1.0, 2.0) + _turns(0.0, 2.0, 1.0), _AXES + _CUBE, math.sqrt(2)),
}


@dataclass(frozen=True)
class Kit:
    """What is set round the edge, piece after piece: the solid and how many corners its two faces at the edge have, the one it
    begins with and the one it ends with. ``fills``: whether the kit fills space."""

    ring: tuple[tuple[str, int, int], ...]
    fills: bool


KITS: dict[str, Kit] = {
    "tetrahedron": Kit((("tetrahedron", 3, 3),) * 5, False),
    "cube": Kit((("cube", 4, 4),) * 4, True),
    "octahedron": Kit((("octahedron", 3, 3),) * 3, False),
    "dodecahedron": Kit((("dodecahedron", 5, 5),) * 3, False),
    "icosahedron": Kit((("icosahedron", 3, 3),) * 2, False),
    "rhombic": Kit((("rhombic", 4, 4),) * 3, True),
    "truncated": Kit((("truncated", 6, 6), ("truncated", 6, 4), ("truncated", 4, 6)), True),
    "mixed": Kit((("tetrahedron", 3, 3), ("octahedron", 3, 3)) * 2, True),
}


@dataclass(frozen=True)
class Setup:
    """The kit; how many of its pieces stand round the edge; how far they are pulled apart, in edges; and what is built: the ring
    round one edge, or a block, one piece with a neighbour on every face."""

    kit: str = "tetrahedron"
    count: int = 5
    pull: float = 0.0
    build: str = "ring"

    def __post_init__(self) -> None:
        if self.kit not in KITS:
            raise ValueError("there is no such kit")
        most = len(KITS[self.kit].ring)
        if self.count != int(self.count) or not 1 <= self.count <= most:
            raise ValueError(f"round this edge there is room for 1 to {most} pieces")
        if not PULL[0] <= self.pull <= PULL[1]:
            raise ValueError("the pieces are 0 to 0.6 edges apart")
        if self.build not in ("ring", "block"):
            raise ValueError("a ring or a block is built")
        if self.build == "block" and not KITS[self.kit].fills:
            raise ValueError("only solids that fill space make a block")


@dataclass(frozen=True)
class Piece:
    """A solid in its place, its corners numbered as the solid's; the direction it was pulled in; and for a piece of the ring where
    round the edge it begins and ends, degrees."""

    solid: str
    corners: tuple[Point, ...]
    away: Point
    from_deg: float
    to_deg: float


@dataclass(frozen=True)
class Figures:
    """How much of the full turn the pieces take and leave, degrees; the angle the next piece needs, or would need; how many
    fit; and the surface of one piece brought to volume 1 (none where there are two kinds)."""

    filled_deg: float
    left_deg: float
    next_deg: float
    fits: int
    surface: float | None


def _edge(solid: Solid, first: int, second: int) -> tuple[int, int, int, int]:
    """An edge between a face of ``first`` and one of ``second`` corners: the two faces, and the edge's lower and upper corner if
    the solid stands upright on it with the second face counter-clockwise of the first, seen from above. An edge of the
    rhombic dodecahedron has unlike ends; the upper one is where four faces meet, so that neighbours fit."""
    for one, ring in enumerate(solid.faces):
        if len(ring) != first:
            continue
        for at, high in enumerate(ring):
            low = ring[(at + 1) % len(ring)]
            for other, across in enumerate(solid.faces):
                if other == one or len(across) != second or low not in across or high not in across:
                    continue
                meeting = [sum(corner in face for face in solid.faces) for corner in (low, high)]
                if meeting[1] >= meeting[0]:
                    return one, other, low, high
    raise ValueError("the solid has no such edge")


def dihedral_deg(name: str, first: int, second: int) -> float:
    """The angle inside the solid between two faces that meet, one of ``first`` corners and one of ``second``."""
    solid = SOLIDS[name]
    one, other, _, _ = _edge(solid, first, second)
    return math.degrees(math.acos(-_dot(solid.normals[one], solid.normals[other])))


def _angles(kit: str) -> list[float]:
    return [dihedral_deg(*piece) for piece in KITS[kit].ring]


def _upright(name: str, first: int, second: int, from_deg: float, pull: float) -> Piece:
    """The solid with the edge upright through 0, its first face at ``from_deg`` round it, pulled outwards by ``pull``."""
    solid = SOLIDS[name]
    one, _, low, high = _edge(solid, first, second)
    up = _less(solid.corners[high], solid.corners[low])
    # Into the first face, at right angles to the edge; and across, into the solid.
    along = _cross(up, solid.normals[one])
    inward = _cross(up, along)
    middle = _middle([solid.corners[low], solid.corners[high]])
    angle = dihedral_deg(name, first, second)
    turn, half = math.radians(from_deg), math.radians(from_deg + angle / 2)
    away = (math.cos(half), math.sin(half), 0.0)
    corners = []
    for corner in solid.corners:
        place = _less(corner, middle)
        x, y = _dot(place, along), _dot(place, inward)
        turned = (x * math.cos(turn) - y * math.sin(turn), x * math.sin(turn) + y * math.cos(turn), _dot(place, up))
        corners.append(_plus(turned, away, pull))
    return Piece(name, tuple(corners), away, from_deg, from_deg + angle)


def _block(kit: str, pull: float) -> list[Piece]:
    """One piece, and a neighbour on each of its faces, pulled straight away from it."""
    name = "octahedron" if kit == "mixed" else kit
    solid = SOLIDS[name]
    out = [Piece(name, solid.corners, (0.0, 0.0, 0.0), 0.0, 0.0)]
    for normal, face in zip(solid.normals, solid.faces, strict=True):
        middle = _middle([solid.corners[n] for n in face])
        if kit == "mixed":
            # A tetrahedron stands on the face: its fourth corner is as high over it as a regular one's.
            tip = _plus(middle, normal, math.sqrt(2 / 3))
            corners = [solid.corners[n] for n in face] + [tip]
            out.append(Piece("tetrahedron", _as_numbered(corners, pull, normal), normal, 0.0, 0.0))
            continue
        moved = tuple(_plus(_plus(corner, middle, 2.0), normal, pull) for corner in solid.corners)
        out.append(Piece(name, moved, normal, 0.0, 0.0))
    return out


def _as_numbered(corners: list[Point], pull: float, normal: Point) -> tuple[Point, ...]:
    """A tetrahedron's corners in an order in which the solid's faces look outwards: a right-handed one, as the solid's own."""
    own = SOLIDS["tetrahedron"].corners

    def sense(points: list[Point] | tuple[Point, ...]) -> float:
        a, b, c = (_less(p, points[3]) for p in points[:3])
        return _dot(a, _cross(b, c))

    if sense(corners) * sense(own) < 0:
        corners = [corners[1], corners[0], corners[2], corners[3]]
    return tuple(_plus(corner, normal, pull) for corner in corners)


def pieces(s: Setup) -> list[Piece]:
    """Every piece in its place. The ring's crack, if there is one, is centred on the direction of x."""
    if s.build == "block":
        return _block(s.kit, s.pull)
    at = max(0.0, 360 - sum(_angles(s.kit))) / 2
    out = []
    for name, first, second in KITS[s.kit].ring[: s.count]:
        piece = _upright(name, first, second, at, s.pull)
        at = piece.to_deg
        out.append(piece)
    return out


def surface(name: str) -> float:
    """The surface of the solid brought to volume 1: ``A/V^(2/3)``."""
    solid = SOLIDS[name]
    area = volume = 0.0
    for normal, face in zip(solid.normals, solid.faces, strict=True):
        first = solid.corners[face[0]]
        size = 0.0
        for b, c in pairwise(face[1:]):
            size += _dot(normal, _cross(_less(solid.corners[b], first), _less(solid.corners[c], first))) / 2
        area += size
        volume += size * _dot(normal, first) / 3
    return area / volume ** (2 / 3)


def walls() -> list[tuple[str, float]]:
    """The surface of a cell of volume 1, from the dearest to the cheapest: three solids that fill space, the two foams, and a ball,
    which has the least of all but leaves gaps."""
    solids = [(name, surface(name)) for name in ("cube", "rhombic", "truncated")]
    foams = [("kelvin", KELVIN_SURFACE), ("weaire", WEAIRE_PHELAN_SURFACE)]
    return [*solids, *foams, ("ball", (36 * math.pi) ** (1 / 3))]


def figures(s: Setup) -> Figures:
    """The page's numbers."""
    angles = _angles(s.kit)
    filled = sum(angles[: s.count])
    left = 360 - filled
    return Figures(
        filled_deg=filled,
        left_deg=left if left > _CLOSED_DEG else 0.0,
        next_deg=angles[s.count % len(angles)],
        fits=len(angles),
        surface=None if s.kit == "mixed" else surface(s.kit),
    )
