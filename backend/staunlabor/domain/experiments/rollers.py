"""Rollers of constant width: a board rides level on rollers that are not round.

The exhibit is a board on rollers whose cross-section is a curved triangle,
the Reuleaux triangle. Pushed, the board glides flat and level, as on round
rollers; yet the same shape would make a poor wheel on an axle, since its
centre goes up and down as it rolls.

**Constant width.** Between the ground and the board, a roller is held by two
parallel lines that touch it, one below and one above. Their distance is the
roller's width in that direction: ``h(θ) + h(θ + π)``, where ``h(θ)``, the
support function, is the distance from the roller's centre to the line that
touches it with its outward normal pointing along ``θ``. A curve of constant
width has the same width ``w`` in every direction, so the board lies ``w``
above the ground however the roller has turned. The circle is one; the
Reuleaux polygons, made from a regular polygon with an odd number ``n`` of
corners by joining neighbouring corners with arcs of radius ``w`` about the
opposite corner, are others. Their corners lie ``R = w/(2·cos(π/(2n)))`` from
the centre (``w/√3`` for the triangle); a corner points along each of ``n``
directions over an angle ``π/n``, an arc of radius ``w`` covers the ``n``
directions opposite them, so ``h = R·cos δ`` at a corner and ``w − R·cos δ`` on
an arc, ``δ`` the angle from the nearest corner's direction or its opposite.

**What follows.** The roller's centre stands ``h`` above the ground where the
normal points down: ``R`` with a corner straight down, ``w − R`` with the
middle of an arc on the ground, so it goes up and down by ``2R − w`` (about
15.5 % of the width for the triangle, 5.1 % for the pentagon), while the
board stays at ``w``. Rolled once round, a roller lays its whole outline on
the ground, ``π·w`` for every curve of width ``w`` (Barbier's theorem), and
the board goes twice as far.

**The rolling** (every roller rolls without slipping, on the ground and under
the board, and all stay parallel). It turns about the point where it touches
the ground, so the point where it touches the board, at the far end of the
normal through it, moves at ``ω`` times the roller's width straight up from
there: the board moves ``dX = b(ψ)·dψ`` while the roller turns by ``dψ``, ``b``
its width straight up. For constant width ``X = w·ψ``; for the oval,
``X = w·ψ − d·sin 2ψ``, turned back into ``ψ`` by Newton's method. The ground
contact moves on by the outline's length rolled, ``∫ ρ dθ`` with ``ρ = h + h″``
the radius of curvature (``w`` on an arc, naught at a corner), and the centre
stands ``h′`` behind it.

**The oval**, the counterexample: ``h(θ) = w/2 + d·cos 2θ``, ``d = 0.075·w``,
a smooth, convex, centrally symmetric curve whose width runs from
``w·(1 − 0.15)`` to ``w·(1 + 0.15)``. It rolls as smoothly as the others, and
the board on it goes up and down by ``4d``. Its perimeter is ``π·w`` as well
(``w`` its mean width), so Barbier's theorem cannot be turned round.

**What it leaves out.** Everything but the geometry: slipping, the give of
rollers, board and ground, the forces and the speed (the board goes where
the hand puts it). The rollers lie parallel; the constant-width ones may lie
turned against each other, but two ovals turned against each other would
tilt the board, which the model has no way to do, so the page lays them in
step. Nothing about the rollers' length or their ends.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The rollers the page offers: the circle, the Reuleaux triangle and pentagon
#: (all three of constant width), and an oval that is not.
SHAPES = ("circle", "triangle", "pentagon", "oval")

#: The corners of each Reuleaux polygon.
CORNERS = {"triangle": 3, "pentagon": 5}

#: The oval's widths run from ``w·(1 − OVAL_SPREAD)``, lying flat, to
#: ``w·(1 + OVAL_SPREAD)``, standing up: ``d = OVAL_SPREAD·w/2``.
OVAL_SPREAD = 0.15

#: Newton's steps that find the oval's turn for a push. The first guess,
#: ``ψ₀ + X/w``, is within ``d/w`` = 0.075 rad, and each step squares the error:
#: five reach the last bit, the rest keep it there.
NEWTON_STEPS = 12


@dataclass(frozen=True)
class Roller:
    #: Its cross-section, one of :data:`SHAPES`.
    shape: str = "triangle"
    #: ``w``: the width, the distance between two parallel lines that touch it.
    #: For the oval, its mean width.
    width_m: float = 0.20

    def __post_init__(self) -> None:
        if self.shape not in SHAPES:
            raise ValueError(f"a roller is one of {', '.join(SHAPES)}")
        if not 0.02 <= self.width_m <= 2.0:
            raise ValueError("a roller is between 2 cm and 2 m wide")


def constant_width(r: Roller) -> bool:
    """Whether the roller has the same width in every direction."""
    return r.shape != "oval"


def corner_m(r: Roller) -> float:
    """``R = w/(2·cos(π/(2n)))``: from a Reuleaux polygon's centre to a corner.
    The polygon's longest diagonal, from a corner to the far one, is the width."""
    n = CORNERS.get(r.shape)
    if n is None:
        raise ValueError("only a Reuleaux polygon has corners")
    return r.width_m / (2 * math.cos(math.pi / (2 * n)))


def _oval_d(r: Roller) -> float:
    return OVAL_SPREAD * r.width_m / 2


def _key(n: int, theta: float) -> tuple[int, float]:
    """The direction nearest ``θ`` among the ``2n`` that a Reuleaux polygon's
    corners point along and the opposite ones, numbered from straight up (a
    corner) by ``π/n``: even numbers are corners, odd ones the middles of
    arcs; and ``θ`` from it."""
    step = math.pi / n
    m = math.floor((theta - math.pi / 2) / step + 0.5)
    return m, theta - math.pi / 2 - m * step


def support(r: Roller, theta: float) -> tuple[float, float]:
    """``h(θ)`` and ``h′(θ)``: how far from the centre the line lies that touches
    the roller with its outward normal along ``θ`` (from the roller's own
    axis, straight up as it is laid), and how that changes with ``θ``."""
    w = r.width_m
    if r.shape == "circle":
        return w / 2, 0.0
    if r.shape == "oval":
        d = _oval_d(r)
        return w / 2 + d * math.cos(2 * theta), -2 * d * math.sin(2 * theta)
    big_r = corner_m(r)
    m, delta = _key(CORNERS[r.shape], theta)
    if m % 2 == 0:
        # A corner touches: h = R·cos δ.
        return big_r * math.cos(delta), -big_r * math.sin(delta)
    # An arc of radius w about the opposite corner touches.
    return w - big_r * math.cos(delta), big_r * math.sin(delta)


def width_m(r: Roller, theta: float) -> float:
    """The roller's width across the direction ``θ``: ``h(θ) + h(θ + π)``."""
    return support(r, theta)[0] + support(r, theta + math.pi)[0]


def rolled_m(r: Roller, theta: float) -> float:
    """``S(θ) = ∫ ρ dθ``: the length of outline from a fixed point on to where
    its normal points along ``θ``, counted anticlockwise. Its difference over
    a turn of the normal is the outline rolled out on a line."""
    w = r.width_m
    if r.shape == "circle":
        return w / 2 * theta
    if r.shape == "oval":
        return w / 2 * theta - 1.5 * _oval_d(r) * math.sin(2 * theta)
    n = CORNERS[r.shape]
    step = math.pi / n
    m, delta = _key(n, theta)
    # The whole arcs (odd numbers) from number 0 on, and the share of the one
    # the direction is on; a corner adds no length.
    part = delta / step + 0.5 if m % 2 == 1 else 0.0
    return w * step * (m // 2 + part)


def boundary(r: Roller, theta: float) -> tuple[float, float]:
    """The point of the outline whose normal points along ``θ``, from the
    centre: ``h·n + h′·t``, ``t`` the normal turned a quarter anticlockwise."""
    h, dh = support(r, theta)
    c, s = math.cos(theta), math.sin(theta)
    return (h * c - dh * s, h * s + dh * c)


def turn_rad(r: Roller, start_rad: float, push_m: float) -> float:
    """``ψ``: how far the roller has turned, clockwise, after the board has been
    pushed ``push_m`` to the right, from where it was turned by ``start_rad``.
    The board moves ``b(ψ)·dψ``: ``X = w·ψ`` for constant width, ``w·ψ − d·sin 2ψ``
    for the oval (``b = w − 2d·cos 2ψ``)."""
    w = r.width_m
    if constant_width(r):
        return start_rad + push_m / w
    d = _oval_d(r)
    target = w * start_rad - d * math.sin(2 * start_rad) + push_m
    psi = start_rad + push_m / w
    for _ in range(NEWTON_STEPS):
        psi -= (w * psi - d * math.sin(2 * psi) - target) / (w - 2 * d * math.cos(2 * psi))
    return psi


@dataclass(frozen=True)
class Pose:
    #: How far the board has been pushed, to the right.
    push_m: float
    #: How far the roller has turned, clockwise, from its own axis straight up.
    turn_rad: float
    #: Its centre: along the ground, and its height above it.
    centre_x_m: float
    centre_m: float
    #: Where it touches the ground, and where it touches the board.
    contact_x_m: float
    top_x_m: float
    #: The board's underside above the ground at this roller: the roller's
    #: width straight up.
    board_m: float


def pose(r: Roller, push_m: float, start_rad: float = 0.0, place_m: float = 0.0) -> Pose:
    """The roller, its centre ``place_m`` along the ground and turned by
    ``start_rad`` before the push, after the board has been pushed ``push_m``."""
    psi = turn_rad(r, start_rad, push_m)
    # The roller turned clockwise by ψ: its own direction θ points along θ − ψ
    # in the room, so the one pointing straight down is −π/2 + ψ.
    down_at_start = -math.pi / 2 + start_rad
    down = -math.pi / 2 + psi
    _, slope_at_start = support(r, down_at_start)
    height, slope = support(r, down)
    above, slope_above = support(r, down + math.pi)
    # The contact lies h′ ahead of the centre; rolling lays the outline down.
    contact = place_m + slope_at_start + rolled_m(r, down) - rolled_m(r, down_at_start)
    centre = contact - slope
    return Pose(
        push_m=push_m,
        turn_rad=psi,
        centre_x_m=centre,
        centre_m=height,
        contact_x_m=contact,
        # On top the tangent t points backwards: the board's contact lies h′(θ + π) behind.
        top_x_m=centre - slope_above,
        board_m=height + above,
    )


def outline(r: Roller, points: int) -> tuple[tuple[float, float], ...]:
    """About ``points`` points of the outline, from the centre, anticlockwise,
    in the roller's own frame (straight up its axis): evenly by direction
    round the circle and the oval; on a Reuleaux polygon evenly along each
    arc, each starting at a corner, so every corner is a point."""
    if points < 8:
        raise ValueError("an outline needs at least 8 points")
    if r.shape in ("circle", "oval"):
        return tuple(boundary(r, 2 * math.pi * k / points) for k in range(points))
    n = CORNERS[r.shape]
    step = math.pi / n
    per = points // n
    out = []
    for arc in range(n):
        start = math.pi / 2 + (2 * arc + 0.5) * step
        out.extend(boundary(r, start + step * i / per) for i in range(per))
    return tuple(out)


def placed(p: Pose, points: tuple[tuple[float, float], ...]) -> tuple[tuple[float, float], ...]:
    """Points of the roller's own frame where they stand in the room as it
    stands in ``p``: turned clockwise by ``ψ`` about its centre."""
    c, s = math.cos(p.turn_rad), math.sin(p.turn_rad)
    return tuple((p.centre_x_m + x * c + y * s, p.centre_m - x * s + y * c) for x, y in points)


def area_m2(r: Roller) -> float:
    """The cross-section's area, ``½∫(h² − h′²)dθ``: ``πw²/4`` for the circle,
    ``n·R²·sin(π/n) + πw²/2 − 2n·w·R·sin(π/(2n))`` for a Reuleaux polygon
    (``(π − √3)·w²/2`` for the triangle), ``πw²/4 − (3/2)π·d²`` for the oval."""
    w = r.width_m
    if r.shape == "circle":
        return math.pi * w * w / 4
    if r.shape == "oval":
        d = _oval_d(r)
        return math.pi * w * w / 4 - 1.5 * math.pi * d * d
    n = CORNERS[r.shape]
    big_r = corner_m(r)
    return (
        n * big_r * big_r * math.sin(math.pi / n)
        + math.pi * w * w / 2
        - 2 * n * w * big_r * math.sin(math.pi / (2 * n))
    )


@dataclass(frozen=True)
class RollerFigures:
    width_m: float
    constant: bool
    #: The outline's length, as rolled out on the ground in one turn.
    perimeter_m: float
    area_m2: float
    #: The centre's height while the roller rolls: lowest, highest, and their
    #: difference, also as a share of the width.
    centre_low_m: float
    centre_high_m: float
    centre_bob_m: float
    centre_bob_share: float
    #: The board's height on the roller: lowest, highest, difference.
    board_low_m: float
    board_high_m: float
    board_bob_m: float
    #: In one turn of the rollers: how far the board goes.
    board_per_turn_m: float
    #: From the centre to a corner, for a Reuleaux polygon.
    corner_m: float | None


def figures(r: Roller) -> RollerFigures:
    w = r.width_m
    if r.shape == "circle":
        low, high, board_low, board_high, corner = w / 2, w / 2, w, w, None
    elif r.shape == "oval":
        d = _oval_d(r)
        low, high, board_low, board_high, corner = w / 2 - d, w / 2 + d, w - 2 * d, w + 2 * d, None
    else:
        corner = corner_m(r)
        low, high, board_low, board_high = w - corner, corner, w, w
    return RollerFigures(
        width_m=w,
        constant=constant_width(r),
        perimeter_m=rolled_m(r, 1.5 * math.pi) - rolled_m(r, -0.5 * math.pi),
        area_m2=area_m2(r),
        centre_low_m=low,
        centre_high_m=high,
        centre_bob_m=high - low,
        centre_bob_share=(high - low) / w,
        board_low_m=board_low,
        board_high_m=board_high,
        board_bob_m=board_high - board_low,
        board_per_turn_m=2 * math.pi * w,
        corner_m=corner,
    )
