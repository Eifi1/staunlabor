"""The hole in the pavement (the page ``streetpainting``): a pit or a block painted flat on the floor, for one eye.

**The model.** ``x`` to the right, ``y`` away from the painter's spot, ``z`` up, the pavement at ``z = 0``. The solid is a
box, :data:`WIDTH_M` wide and :data:`LENGTH_M` long, its front edge :attr:`Painting.near_m` from the point ``S`` under the
painter's eye: a pit of depth ``T``, or a block of height ``H``. Every point is moved along its line of sight onto the
pavement: a central projection from the eye, ``h`` above ``S``. By similar triangles ``P' = S + (P − S)·h/(h + T)`` for a
point ``T`` under the pavement, and ``h/(h − H)`` for one ``H`` above it (:func:`stretch`). So the upright edges of both
become lines through ``S``; a pit's picture is drawn in towards ``S`` and stays inside its rim, a block's runs out past it.
The teaching text "Anamorphosis" of the Math4U project (rwp.math4u.vsb.cz) builds a cone, a cube and a cylinder the same
way with ruler and compass.

**From another place.** The painting stays; the eye goes to ``S*``, ``h*`` high. The box with the painted rim and a level
floor of its true size that gives this very picture is then ``T* = T·h*/h`` deep and its floor is shifted by
``−(S* − S)·T/h`` (:func:`read_corners`), so its upright edges lean by ``arctan(|S* − S|/h*)``. H. A. Sedgwick derived both
effects for pictures on a wall ("The Effects of Viewpoint on the Virtual Space of Pictures", NASA, N90-22932): a shift
along the picture shears the space behind it, a nearer eye compresses it.

:func:`painting` is what lies on the pavement, :func:`real` what a true pit or block would cover of it for the eye that has
moved: the page draws both through the same eye.

**What it leaves out.** What a person makes of the picture: the second eye, the moving head, the slabs' joints and the
shade all say how things lie, and the model holds none of them. The eye is a point, the paint has no thickness.

Closed forms and one polygon clipping; the standard library only.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Kind = Literal["pit", "block"]
Flat = tuple[float, float]
Solid = tuple[float, float, float]

#: The box, across and away from the painter, m: the page's own.
WIDTH_M = 1.8
LENGTH_M = 2.0
#: The bands an upright face is painted in, so that its depth can be read.
BANDS = 4

#: What the sliders reach. A block stays well under every eye, or its top would never come down to the pavement.
PIT_M = (0.2, 4.0)
BLOCK_M = (0.2, 1.0)
NEAR_M = (1.0, 4.0)
EYE_M = (1.4, 2.0)
ASIDE_M = (-3.0, 3.0)
BACK_M = (-0.5, 3.0)
VIEWER_M = (1.1, 2.0)


@dataclass(frozen=True)
class Painting:
    kind: Kind = "pit"
    #: The pit's depth or the block's height.
    size_m: float = 1.0
    #: From the point under the painter's eye to the front edge.
    near_m: float = 2.0
    #: The eye it is painted for, above the pavement.
    eye_m: float = 1.6
    #: Where the onlooker stands, from that point: to the right, and back.
    aside_m: float = 0.0
    back_m: float = 0.0
    #: The onlooker's eye above the pavement.
    viewer_m: float = 1.6

    def __post_init__(self) -> None:
        if self.kind not in ("pit", "block"):
            raise ValueError("a pit or a block")
        lowest, highest = PIT_M if self.kind == "pit" else BLOCK_M
        if not lowest <= self.size_m <= highest:
            raise ValueError("a pit of 0.2 to 4 m, a block of 0.2 to 1 m")
        if not NEAR_M[0] <= self.near_m <= NEAR_M[1]:
            raise ValueError("1 to 4 m to the front edge")
        if not EYE_M[0] <= self.eye_m <= EYE_M[1]:
            raise ValueError("a painter's eye 1.4 to 2 m up")
        if not ASIDE_M[0] <= self.aside_m <= ASIDE_M[1]:
            raise ValueError("at most 3 m aside")
        if not BACK_M[0] <= self.back_m <= BACK_M[1]:
            raise ValueError("0.5 m nearer to 3 m further back")
        if not VIEWER_M[0] <= self.viewer_m <= VIEWER_M[1]:
            raise ValueError("an onlooker's eye 1.1 to 2 m up")


@dataclass(frozen=True)
class Patch:
    """One painted piece of a face: its corners on the pavement."""

    face: str
    corners: tuple[Flat, ...]


@dataclass(frozen=True)
class StreetpaintingFigures:
    #: How far from ``S`` a point at the solid's far level is painted, over how far it is.
    stretch: float
    #: How long a block's upright front is painted; none for a pit, whose front wall nobody in front of it sees.
    front_m: float | None
    #: How long the painting is, away from the painter.
    length_m: float
    #: How wide the back edge at that level is painted; none where the pit hides it.
    far_width_m: float | None
    #: The depth from which on the pit's floor is hidden behind the front edge; none for a block.
    floor_limit_m: float | None
    #: The solid that gives the same picture to the onlooker: its depth or height, the shift of its far level, its lean.
    read_size_m: float
    shift_m: float
    lean_deg: float


def _level(p: Painting) -> float:
    """The height of the solid's far level: a pit's floor, a block's top."""
    return -p.size_m if p.kind == "pit" else p.size_m


def _rim(p: Painting) -> tuple[Flat, ...]:
    """The box's corners on the pavement: front left, front right, back right, back left."""
    half, far = WIDTH_M / 2, p.near_m + LENGTH_M
    return ((-half, p.near_m), (half, p.near_m), (half, far), (-half, far))


def onto_floor(point: Solid, foot: Flat, eye_m: float) -> Flat:
    """Where the line of sight from the eye over ``foot`` through ``point`` meets the pavement."""
    k = eye_m / (eye_m - point[2])
    return (foot[0] + (point[0] - foot[0]) * k, foot[1] + (point[1] - foot[1]) * k)


def _cut(corners: list[Flat], axis: int, limit: float, sign: float) -> list[Flat]:
    """The part of a polygon on one side of a line along an axis (Sutherland and Hodgman)."""
    kept: list[Flat] = []
    for i, b in enumerate(corners):
        a = corners[i - 1]
        da, db = sign * (a[axis] - limit), sign * (b[axis] - limit)
        if (da >= 0) != (db >= 0):
            t = da / (da - db)
            kept.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
        if db >= 0:
            kept.append(b)
    return kept


def _area(corners: list[Flat]) -> float:
    return abs(sum(corners[i - 1][0] * b[1] - b[0] * corners[i - 1][1] for i, b in enumerate(corners))) / 2


def _faces(p: Painting, foot_x: float) -> list[tuple[str, list[Solid]]]:
    """The faces an eye in front of the box sees, the upright ones in bands from the pavement on. Into a pit one sees
    its back wall and the walls one is not outside of; of a block its front and the side one stands beside."""
    rim, level, half = _rim(p), _level(p), WIDTH_M / 2
    pit = p.kind == "pit"
    walls = [("back", 3, 2)] if pit else [("front", 0, 1)]
    if (foot_x > -half) if pit else (foot_x < -half):
        walls.append(("left", 0, 3))
    if (foot_x < half) if pit else (foot_x > half):
        walls.append(("right", 1, 2))
    faces: list[tuple[str, list[Solid]]] = []
    for name, i, j in walls:
        for band in range(BANDS):
            upper, lower = level * band / BANDS, level * (band + 1) / BANDS
            faces.append((name, [(*rim[i], upper), (*rim[j], upper), (*rim[j], lower), (*rim[i], lower)]))
    faces.append(("level", [(*corner, level) for corner in rim]))
    return faces


def _patches(p: Painting, foot: Flat, eye_m: float) -> list[Patch]:
    """What the solid covers of the pavement for one eye; a pit shows only through its opening."""
    half = WIDTH_M / 2
    patches = []
    for name, solid in _faces(p, foot[0]):
        corners = [onto_floor(point, foot, eye_m) for point in solid]
        if p.kind == "pit":
            for axis, limit, sign in (
                (0, -half, 1.0),
                (0, half, -1.0),
                (1, p.near_m, 1.0),
                (1, p.near_m + LENGTH_M, -1.0),
            ):
                corners = _cut(corners, axis, limit, sign)
        if _area(corners) > 1e-9:
            patches.append(Patch(name, tuple(corners)))
    return patches


def painting(p: Painting) -> list[Patch]:
    """What lies on the pavement, for the painter's eye."""
    return _patches(p, (0.0, 0.0), p.eye_m)


def real(p: Painting) -> list[Patch]:
    """What the true pit or block covers of the pavement for the onlooker's eye."""
    return _patches(p, (p.aside_m, -p.back_m), p.viewer_m)


def read_corners(p: Painting) -> tuple[Solid, ...]:
    """The far level's corners of the box that gives the onlooker the painting's picture: painted rim, level floor of
    the true size. The painted corners, carried back along the onlooker's lines of sight until they are that far
    apart again."""
    k = stretch(p)
    level = p.viewer_m * (1 - 1 / k)
    foot = (p.aside_m, -p.back_m)
    painted = [onto_floor((*corner, _level(p)), (0.0, 0.0), p.eye_m) for corner in _rim(p)]
    return tuple((foot[0] + (x - foot[0]) / k, foot[1] + (y - foot[1]) / k, level) for x, y in painted)


def stretch(p: Painting) -> float:
    """``h/(h + T)`` for a pit's floor, ``h/(h − H)`` for a block's top."""
    return p.eye_m / (p.eye_m - _level(p))


def figures(p: Painting) -> StreetpaintingFigures:
    """The painting's measures, and what the onlooker's place makes of it."""
    k, far = stretch(p), p.near_m + LENGTH_M
    pit = p.kind == "pit"
    limit = p.eye_m * LENGTH_M / p.near_m if pit else None
    corner, rim = read_corners(p)[0], _rim(p)[0]
    shift = math.hypot(corner[0] - rim[0], corner[1] - rim[1])
    return StreetpaintingFigures(
        stretch=k,
        front_m=None if pit else p.near_m * (k - 1),
        length_m=LENGTH_M if pit else far * k - p.near_m,
        far_width_m=WIDTH_M * k if limit is None or p.size_m < limit else None,
        floor_limit_m=limit,
        read_size_m=abs(corner[2]),
        shift_m=shift,
        lean_deg=math.degrees(math.atan2(shift, abs(corner[2]))),
    )
