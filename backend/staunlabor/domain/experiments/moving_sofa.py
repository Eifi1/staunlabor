"""The sofa round the corner (the page ``sofa``): how large a flat shape gets round a right-angled bend in a corridor.

**The question** is Leo Moser's of 1966. The corridor has two arms of the same width that meet at a right angle; the sofa is a
flat, rigid shape, pushed and turned on the floor, never lifted. All lengths here are in corridor widths, so the area grows
with the square of the width; only :func:`figures` turns them into metres.

**The four shapes** (:func:`outline`). A square, which goes round without turning. A half disc of radius 1, which turns about
its centre while that rests on the inner corner. A handset, after Hammersley (1968): the half disc cut in two, the halves moved
apart by a middle piece as deep as the corridor, and a half disc cut out of the front. And Gerver's sofa (1992), 3 straight
pieces and 15 curved ones, in the form of D. Romik, "Differential equations and exact solutions in the moving sofa problem"
(arXiv:1606.08111, eqs. 9 to 12, theorem 3 and table 1).

**The way** (:func:`pose`). A sofa that turns slides along the first arm until it touches the outer wall, turns by a quarter
while both outer walls stay in touch with its back, and slides away. Seen from the sofa, the corridor turns, and its inner
corner draws a path (:func:`corner`). For the handset that path is the half circle over the middle piece (Romik, the example
in sect. 2). So the hole must hold that half disc: a sofa with a smaller hole is stopped in its turn. This does not hang on the way
chosen: at every angle the outer walls cannot come closer than to touch the two round ends, and any other place drives the
corner deeper in (derived).

Left out: height, tilting and standing the sofa on end, legs, cushions that give, skirting boards and any play between sofa
and wall: every shape here fits without a hair to spare. That no shape beats Gerver's is not computed here; J. Baek (2024,
arXiv:2411.19826) gives a proof in a preprint. Closed forms, the standard library only.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from itertools import pairwise

__all__ = ["SHAPES", "Figures", "Pose", "Setup", "corner", "figures", "outline", "pose"]

SHAPES = ("square", "halfdisc", "handset", "gerver")
#: The sliders' ends: the corridor's width, m; the handset's middle piece and its hole's radius, in corridor widths.
WIDTH_M = (0.6, 2.0)
MIDDLE = (0.0, 1.9)
HOLE = (0.0, 0.95)
#: How far a sofa that turns slides before and after its turn, how far the square does, in corridor widths, and the share of
#: the way each of the two slides of a turning sofa takes.
SLIDE = 0.6
SQUARE_SLIDE = 2.0
SLIDE_SHARE = 0.15
#: Steps in which a curved piece of an outline is drawn.
STEPS = 24

_QUARTER = math.pi / 2
#: Gerver's sofa, Romik's table 1: the two angles at which the touching points change, and the constants of the first three
#: pieces of the corner's path; the other two are their mirror image.
PHI = 0.039177364790083641
THETA = 0.681301509382724894
A1, A2 = 1.210322422072688751, -0.25
B1, B2 = -0.527624598026784624, 0.920258385160637622
C1, C2 = 0.626045522848465867, -0.944750803946430751
KAPPA = (
    (-0.210322422072688751, 0.25),
    (-0.919179292771593322, 0.472406619750805465),
    (-0.613763229430251668, 0.889626479003221860),
)

Point = tuple[float, float]


@dataclass(frozen=True)
class Setup:
    """The sofa's shape, the corridor's width, m, and for the handset the middle piece and the hole's radius, in corridor widths."""

    shape: str = "handset"
    width_m: float = 1.0
    middle: float = 0.8
    hole: float = 0.4

    def __post_init__(self) -> None:
        if self.shape not in SHAPES:
            raise ValueError("the sofa is a square, a half disc, a handset or Gerver's")
        for value, (low, high), what in (
            (self.width_m, WIDTH_M, "the corridor is 0.6 to 2 m wide"),
            (self.middle, MIDDLE, "the middle piece is 0 to 1.9 corridor widths long"),
            (self.hole, HOLE, "the hole's radius is 0 to 0.95 corridor widths"),
        ):
            if not low <= value <= high:
                raise ValueError(what)


@dataclass(frozen=True)
class Pose:
    """Where the sofa is: the corridor's inner corner as the sofa sees it, how far the sofa has turned, degrees clockwise, and how
    far it still is from the turn, or past it, along and across; lengths in corridor widths."""

    corner_x: float
    corner_y: float
    turn_deg: float
    slide_x: float
    slide_y: float


@dataclass(frozen=True)
class Figures:
    """The seat's area, m², and how many corridor squares that is; the sofa's length and its thickness at the middle, m; how deep the
    inner corner would cut into it, m, and whether it gets round."""

    area_m2: float
    squares: float
    length_m: float
    neck_m: float
    cut_m: float
    passes: bool


def _parts(s: Setup) -> tuple[float, float]:
    """The middle piece and the hole's radius; the half disc is a handset without either."""
    return (s.middle, s.hole) if s.shape == "handset" else (0.0, 0.0)


def _turned(t: float, along: float, across: float) -> Point:
    return along * math.cos(t) - across * math.sin(t), along * math.sin(t) + across * math.cos(t)


def _piece(t: float) -> tuple[Point, Point, Point]:
    """Gerver's path up to its middle: Romik's solution 1, 2 or 3 before it is turned, how fast that changes, and its shift."""
    if t < PHI:
        c, d = math.cos(t), math.sin(t)
        return (A1 * c + A2 * d - 1, -A2 * c + A1 * d - 0.5), (-A1 * d + A2 * c, A2 * d + A1 * c), KAPPA[0]
    if t < THETA:
        return (-t * t / 4 + B1 * t + B2, t / 2 - B1 - 1), (-t / 2 + B1, 0.5), KAPPA[1]
    return (C1 - t, C2 + t), (-1.0, 1.0), KAPPA[2]


def _mirrored(p: Point) -> Point:
    """The other half of Gerver's sofa: it is the same left and right of its middle."""
    return 2 * KAPPA[2][0] - p[0], p[1]


def _path(t: float) -> Point:
    """Where the inner corner is once Gerver's sofa has turned by ``t``."""
    if t > math.pi / 4:
        return _mirrored(_path(_QUARTER - t))
    (along, across), _, (kx, ky) = _piece(t)
    x, y = _turned(t, along, across)
    return x + kx, y + ky


def _touch(t: float, wall: float) -> Point:
    """Where Gerver's sofa touches the first arm's far wall (``wall`` 1) or near wall (0) as it turns by ``t`` (Romik, eqs. 9, 10)."""
    if t <= math.pi / 4:
        (_, across), (pace, _), _ = _piece(t)
        push = pace - across
    else:
        (along, _), (_, pace), _ = _piece(_QUARTER - t)
        push = -(pace + along)
    x, y = _path(t)
    dx, dy = _turned(t, wall, push)
    return x + dx, y + dy


def _curve(place: Callable[[float], Point], ends: tuple[float, ...], steps: int) -> list[Point]:
    """The points of a curve from piece to piece, so that every joint is a point of its own."""
    points = [place(ends[0])]
    for start, end in pairwise(ends):
        points += [place(start + (end - start) * i / steps) for i in range(1, steps + 1)]
    return points


def _arc(x: float, radius: float, start: float, end: float, steps: int) -> list[Point]:
    return _curve(lambda t: (x + radius * math.cos(t), radius * math.sin(t)), (start, end), steps)


def _gerver(steps: int) -> list[Point]:
    late, last = _QUARTER - THETA, _QUARTER - PHI
    back = _curve(lambda t: _touch(t, 1.0), (0.0, PHI, THETA, late, last, _QUARTER), steps)
    front = _curve(lambda t: _touch(t, 0.0), (late, last, _QUARTER), steps)
    hole = _curve(_path, (last, late, THETA, PHI), steps)
    left = [_mirrored(p) for p in reversed(back)]
    return back + left + [_mirrored(p) for p in reversed(front)] + hole + front


def outline(s: Setup, steps: int = STEPS) -> list[Point]:
    """The sofa's corners in order, against the clock, in corridor widths: its back is at height 1, its front at 0."""
    if s.shape == "square":
        return [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    if s.shape == "gerver":
        return _gerver(steps)
    middle, hole = _parts(s)
    points = _arc(0.0, 1.0, 0.0, _QUARTER, steps) + _arc(-middle, 1.0, _QUARTER, math.pi, steps)
    return points + (_arc(-middle / 2, hole, math.pi, 0.0, 2 * steps) if hole > 0 else [])


def corner(s: Setup, turn_deg: float) -> Point:
    """The corridor's inner corner as the sofa sees it once it has turned so far, in corridor widths."""
    if not 0 <= turn_deg <= 90:
        raise ValueError("the sofa turns by 0 to 90 degrees")
    if s.shape == "square":
        return 0.0, 0.0
    t = math.radians(turn_deg)
    if s.shape == "gerver":
        return _path(t)
    reach = _parts(s)[0] / 2
    return reach * (math.cos(2 * t) - 1), reach * math.sin(2 * t)


def pose(s: Setup, way: float) -> Pose:
    """Where the sofa is after a share ``way`` (0 to 1) of its way round the corner."""
    if not 0 <= way <= 1:
        raise ValueError("the way runs from 0 to 1")
    if s.shape == "square":
        return Pose(0.0, 0.0, 0.0, -SQUARE_SLIDE * max(0.0, 1 - 2 * way), -SQUARE_SLIDE * max(0.0, 2 * way - 1))
    before = max(0.0, 1 - way / SLIDE_SHARE)
    after = max(0.0, 1 - (1 - way) / SLIDE_SHARE)
    turn = 90 * min(1.0, max(0.0, (way - SLIDE_SHARE) / (1 - 2 * SLIDE_SHARE)))
    return Pose(*corner(s, turn), turn, -SLIDE * before, -SLIDE * after)


def _area(points: list[Point]) -> float:
    """The area inside the corners, the surveyor's sum."""
    return sum(x * v - u * y for (x, y), (u, v) in zip(points, points[1:] + points[:1], strict=True)) / 2


def figures(s: Setup) -> Figures:
    """The page's numbers. The area is that of the outline; the error of its straight steps is taken out with twice as many."""
    area = (4 * _area(outline(s, 2 * STEPS)) - _area(outline(s))) / 3
    points = outline(s)
    middle, hole = _parts(s)
    deep = _path(math.pi / 4)[1] if s.shape == "gerver" else hole
    cut = max(0.0, middle / 2 - hole)
    return Figures(
        area_m2=area * s.width_m**2,
        squares=area,
        length_m=(max(x for x, _ in points) - min(x for x, _ in points)) * s.width_m,
        neck_m=(1 - deep) * s.width_m,
        cut_m=cut * s.width_m,
        # A hair is let pass: the best middle and hole are not whole numbers.
        passes=cut < 1e-9,
    )
