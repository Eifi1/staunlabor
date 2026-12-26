"""Corners minus edges plus faces (the page ``eulersolid``): a solid is cut and built upon, its corners, edges and faces are counted
anew each time, and the balance ``V − E + F`` stays: 2 without a hole, 0 for a ring.

**The solids** (:func:`_start`). The five regular ones, edges of 1 (corners and faces from :mod:`space_filling`), and a square ring:
a beam of square section led round a square hole and mitred at its four corners, 16 corners, 32 edges, 16 faces. Its top is four
faces and not one with a hole in it: the count holds only for faces without holes (Wikipedia, "Euler characteristic": the faces are
"topologically equivalent to disks").

**A cut** (:func:`_cut`). A plane takes one corner off, at a third of the shortest way along the edges that meet there. Where ``q``
edges met there are ``q`` new corners for one old, ``q`` new edges and one new face: ``(q − 1) − q + 1 = 0`` (derived). All twelve
corners of the icosahedron cut off at a third give the football, the truncated icosahedron (Wikipedia under that name). On the
ring only the eight outer corners can be cut by a plane.

**A roof** (:func:`_roof`). A flat pyramid on a face of ``n`` corners: one corner more, ``n`` edges more, ``n`` faces for one:
``1 − n + (n − 1) = 0`` (derived). It rises 20° at the face's nearest edge, so low that a solid without a hole stays convex.

**The counts** (:func:`figures`) are taken from the body itself, never from those two rules.

**The shares** (:func:`shares`). Where three faces meet at every corner, a face with ``n`` corners owns ``n/3`` corners and ``n/2``
edges and adds ``n/3 − n/2 + 1 = 1 − n/6`` to the balance: a pentagon a sixth, a hexagon nothing. To come to 2 it takes twelve
pentagons (Wikipedia, "Euler characteristic", Football, there for all faces at once).

Left out: a proof for every solid (the page tells Cauchy's), solids with several holes or a cavity (the page gives ``2 − 2g`` from
the source), bodies whose faces pass through one another. Closed forms, the standard library.
"""

from __future__ import annotations

import math
from collections import Counter
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.space_filling import SOLIDS

__all__ = ["MOST", "Body", "Face", "Figures", "Setup", "Share", "body", "figures", "shares"]

Point = tuple[float, float, float]

#: The solids to choose from, and how many corners and faces of each can be worked on.
MOST: dict[str, tuple[int, int]] = {
    "tetrahedron": (4, 4),
    "cube": (8, 6),
    "octahedron": (6, 8),
    "dodecahedron": (20, 12),
    "icosahedron": (12, 20),
    "ring": (8, 16),
}
#: How far along the shortest edge a cut goes.
CUT_AT = 1 / 3
#: How steep a roof is at the face's nearest edge, degrees.
ROOF_DEG = 20.0
#: The ring: half its width outside, half the hole's, half its height, in the regular solids' edges.
RING = (1.5, 0.6, 0.45)


@dataclass(frozen=True)
class Setup:
    """The solid, how many of its corners are cut off and on how many of its faces a roof stands."""

    solid: str = "cube"
    cuts: int = 1
    roofs: int = 0

    def __post_init__(self) -> None:
        if self.solid not in MOST:
            raise ValueError("there is no such solid")
        corners, faces = MOST[self.solid]
        if self.cuts != int(self.cuts) or not 0 <= self.cuts <= corners:
            raise ValueError(f"of this solid 0 to {corners} corners can be cut off")
        if self.roofs != int(self.roofs) or not 0 <= self.roofs <= faces:
            raise ValueError(f"on this solid there is room for 0 to {faces} roofs")


@dataclass(frozen=True)
class Face:
    """Its corners' numbers, counter-clockwise as seen from outside; whether it is the solid's ``own``, a ``cut`` or a ``roof``;
    and whether it lies in the ring's hole."""

    ring: tuple[int, ...]
    made: str = "own"
    inside: bool = False


@dataclass(frozen=True)
class Body:
    """What is left after cutting and building: the corners' places and the faces."""

    corners: tuple[Point, ...]
    faces: tuple[Face, ...]


@dataclass(frozen=True)
class Figures:
    """Corners, edges and faces counted, their balance; how many faces have five and six corners; at how many corners five and six
    edges meet; and the ``kind``: a ``ring``, a ``ball`` (pentagons and hexagons only, three at every corner), a ``dome`` (triangles
    only, five or six at every corner) or any other ``solid``."""

    corners: int
    edges: int
    faces: int
    balance: int
    pentagons: int
    hexagons: int
    fives: int
    sixes: int
    kind: str


@dataclass(frozen=True)
class Share:
    """What a face with so many corners adds to the balance where three faces meet at every corner, in sixths, and how many of them
    make 2 (none if it adds nothing or takes away)."""

    corners: int
    sixths: int
    needed: int | None


def _less(a: Point, b: Point) -> Point:
    return a[0] - b[0], a[1] - b[1], a[2] - b[2]


def _dot(a: Point, b: Point) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _toward(a: Point, b: Point, share: float) -> Point:
    """The place that share of the way from a to b."""
    return a[0] + share * (b[0] - a[0]), a[1] + share * (b[1] - a[1]), a[2] + share * (b[2] - a[2])


def _normal(points: list[Point]) -> Point:
    """Of a flat face's corners in order, from all of them: three in a row may lie on one line."""
    x = y = z = 0.0
    for a, b in zip(points, points[1:] + points[:1], strict=True):
        x += a[1] * b[2] - a[2] * b[1]
        y += a[2] * b[0] - a[0] * b[2]
        z += a[0] * b[1] - a[1] * b[0]
    out = x, y, z
    size = math.sqrt(_dot(out, out))
    return out[0] / size, out[1] / size, out[2] / size


def _ring() -> Body:
    """Four corners round, each with an outer and an inner place at the top and at the bottom, in this order."""
    outer, inner, high = RING
    round_ = ((1, 1), (-1, 1), (-1, -1), (1, -1))
    corners = [(x * half, y * half, z) for x, y in round_ for half in (outer, inner) for z in (high, -high)]
    tops, bottoms, outsides, insides = [], [], [], []
    for one in range(4):
        a, b = 4 * one, 4 * ((one + 1) % 4)
        tops.append(Face((a, b, b + 2, a + 2)))
        outsides.append(Face((a + 1, b + 1, b, a)))
        insides.append(Face((a + 2, b + 2, b + 3, a + 3), inside=True))
        bottoms.append(Face((a + 3, b + 3, b + 1, a + 1)))
    return Body(tuple(corners), (*tops, *outsides, *insides, *bottoms))


def _start(name: str) -> Body:
    if name == "ring":
        return _ring()
    solid = SOLIDS[name]
    return Body(solid.corners, tuple(Face(ring) for ring in solid.faces))


def _from_the_top(heights: list[float]) -> list[int]:
    """Numbers in the order of their heights, the highest first; equal ones, but for rounding, as they stand."""
    return sorted(range(len(heights)), key=lambda n: -round(heights[n] * 1e6))


def _plane(whole: Body, corner: int, ring: bool) -> tuple[Point, float]:
    """The cut at a corner of the whole solid: its direction, the way out from the middle (for the ring the corner's own diagonal),
    and how deep it goes, a third of the shortest way along the edges."""
    place = whole.corners[corner]
    x, y, z = place
    out = (math.copysign(1.0, x), math.copysign(1.0, y), math.copysign(1.0, z)) if ring else place
    drops = [
        _dot(out, _less(place, whole.corners[other]))
        for face in whole.faces
        if corner in face.ring
        for other in (face.ring[face.ring.index(corner) - 1],)
    ]
    return out, CUT_AT * min(drops)


def _cut(shape: Body, corner: int, out: Point, depth: float) -> Body:
    """The corner taken off by that plane."""
    place = shape.corners[corner]
    after: dict[int, int] = {}
    for face in shape.faces:
        if corner in face.ring:
            at = face.ring.index(corner)
            after[face.ring[(at + 1) % len(face.ring)]] = face.ring[at - 1]
    corners = list(shape.corners)
    new = {}
    for other in after:
        drop = _dot(out, _less(place, shape.corners[other]))
        new[other] = len(corners)
        corners.append(_toward(place, shape.corners[other], depth / drop))
    faces = []
    for face in shape.faces:
        if corner in face.ring:
            at = face.ring.index(corner)
            before, behind = face.ring[at - 1], face.ring[(at + 1) % len(face.ring)]
            face = replace(face, ring=(*face.ring[:at], new[before], new[behind], *face.ring[at + 1 :]))
        faces.append(face)
    # Round the gap the other way than the faces beside it run.
    first = other = next(iter(after))
    gap = [new[first]]
    while (other := after[other]) != first:
        gap.append(new[other])
    return Body(tuple(corners), (*faces, Face(tuple(gap), "cut")))


def _reach(a: Point, b: Point, point: Point) -> float:
    """How far the point is from the line through a and b."""
    along, there = _less(b, a), _less(point, a)
    return math.sqrt(max(0.0, _dot(there, there) - _dot(along, there) ** 2 / _dot(along, along)))


def _roof(shape: Body, number: int) -> Body:
    """A flat pyramid on that face."""
    face = shape.faces[number]
    points = [shape.corners[n] for n in face.ring]
    size = len(points)
    middle = sum(p[0] for p in points) / size, sum(p[1] for p in points) / size, sum(p[2] for p in points) / size
    rise = math.tan(math.radians(ROOF_DEG)) * min(_reach(points[n - 1], points[n], middle) for n in range(size))
    up = _normal(points)
    tip = middle[0] + rise * up[0], middle[1] + rise * up[1], middle[2] + rise * up[2]
    top = len(shape.corners)
    sides = [Face((face.ring[n - 1], face.ring[n], top), "roof", face.inside) for n in range(size)]
    faces = [other for n, other in enumerate(shape.faces) if n != number]
    return Body((*shape.corners, tip), (*faces, *sides))


def body(s: Setup) -> Body:
    """The solid with its corners cut off, from the top downwards, and then the roofs on its own faces, from the top too. Corners cut
    off keep their number, though no face has them any more."""
    shape = whole = _start(s.solid)
    # The ring's outer corners stand first and second of each four.
    outer = [n for n in range(len(shape.corners)) if s.solid != "ring" or n % 4 < 2]
    order = [outer[n] for n in _from_the_top([shape.corners[n][2] for n in outer])]
    heights = [_normal([shape.corners[n] for n in face.ring])[2] for face in shape.faces]
    for corner in order[: s.cuts]:
        shape = _cut(shape, corner, *_plane(whole, corner, s.solid == "ring"))
    # From the last number down, so that a roof does not move the numbers still to come.
    for number in sorted(_from_the_top(heights)[: s.roofs], reverse=True):
        shape = _roof(shape, number)
    return shape


def figures(s: Setup) -> Figures:
    """The body's corners, edges and faces, counted."""
    faces = [face.ring for face in body(s).faces]
    edges = {(min(a, b), max(a, b)) for ring in faces for a, b in zip(ring, ring[1:] + ring[:1], strict=True)}
    meeting = Counter(n for edge in edges for n in edge)
    pentagons, hexagons = (sum(len(ring) == size for ring in faces) for size in (5, 6))
    fives, sixes = (sum(many == size for many in meeting.values()) for size in (5, 6))
    kind = "solid"
    if s.solid == "ring":
        kind = "ring"
    elif pentagons + hexagons == len(faces) and set(meeting.values()) == {3}:
        kind = "ball"
    elif sixes and fives + sixes == len(meeting) and all(len(ring) == 3 for ring in faces):
        kind = "dome"
    return Figures(
        corners=len(meeting),
        edges=len(edges),
        faces=len(faces),
        balance=len(meeting) - len(edges) + len(faces),
        pentagons=pentagons,
        hexagons=hexagons,
        fives=fives,
        sixes=sixes,
        kind=kind,
    )


def shares() -> list[Share]:
    """From the triangle to the heptagon."""
    return [Share(n, 6 - n, 12 // (6 - n) if n < 6 else None) for n in range(3, 8)]
