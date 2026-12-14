"""The hollow face (the page ``mask``): the inside of a mask looks like a raised
face, and as the visitor walks past it, it turns after them, twice as far.

The exhibit is a mask seen from its hollow side: the inside of a face, its
nose a dip and its cheeks two hollows. From a few steps away it looks like an
ordinary raised face. Walk past it, and it turns its head after you, faster
than you walk, so it looks a little ahead of you (Gregory: "at twice the
speed"). Close up, with both eyes, it is hollow again.

**Why.** From far off a picture does not tell near from far: the hollow mask
seen from one side gives the very picture of a raised face seen from the other
side. The eye knows faces to be raised, so it takes the raised one; and a
raised face whose picture is the one from the other side must have turned.

**The model.** A face of the site's own, a relief ``z(x, y)`` over an ellipse
``2a`` wide and ``2b`` tall: a dome ``c·(1 − r²)^{3/2}`` with bumps on it for
the nose, the brows, the eyes in their sockets, the cheeks, the lips and the
chin (:func:`relief_m`), sampled on a grid of :data:`ROWS` by :data:`COLUMNS`
cells (:func:`mesh`); ``x`` to the right, ``y`` up, ``z`` out of the face
towards the visitor. The mask is the same relief turned inside out,
``(x, y, −z)`` (:func:`hollow`). The visitor stands on a circle round the
mask's middle, ``θ`` to the right of its axis and ``D`` from it, and looks at
the middle. From far off the picture is the parallel projection onto a plane
square on the line of sight, ``u = x·cos θ − z·sin θ``, ``v = y``
(:func:`parallel_picture`). The hollow mask's is ``u = x·cos θ + z·sin θ``,
the raised face's at ``−θ``: one picture, point for point. A raised face turned
by ``φ`` (:func:`turned`) and seen from ``θ`` gives the picture of the face
seen from ``θ − φ``; so the hollow mask's picture is that of the raised face
turned by ``φ = 2θ``: towards the visitor and past them.

The true picture, from ``D``, is the central projection onto a pane ``f``
before the eye (:func:`perspective_picture`); there the two differ, by about
a percent of the face's width from 2 m, less the farther (:func:`gap_rad`).
How the eye reads a picture (:func:`apparent_turn_rad`): it takes the raised
face it knows and finds the turn, and a scale, whose parallel picture comes
nearest to the picture's places across, by least squares, a closed form. For
the hollow mask's parallel picture that is ``2θ`` exactly; for its true
picture from 1 m, within a tenth of a degree.

Lit by a lamp far off, the face is shaded as Lambert's law has it,
``B = max(0, n·L)`` (:func:`brightness`). Where the raised face faces ``n``, the
mask's inside faces ``(−n_x, −n_y, n_z)``; so the mask lit from ``L`` is shaded
as the raised face lit from ``(−L_x, −L_y, L_z)``: a lamp below the mask lights
the face the eye sees from above. Closed forms, no time loop.

Within the visitor's arc (:data:`ARC_DEG` either side) no part of the face
hides another, the raised face's or the mask's (:func:`steepest_slope`): the
identity holds for every point of the picture, and the drawing needs no order.

**What it leaves out.** The second eye, which sees the true depths and close
up shows the mask hollow (Gregory: until "a metre or so"); the visitor's own
movement, of which the model knows only the pictures along the way; the
mask's colour, its edge and its outside; shadows one part casts on another,
and light thrown back inside the hollow; a lamp near the face. Angles beyond
the arc, where the nose begins to hide a cheek and the two pictures part. How
strongly people see the face raised, which depends on the face and the light
too: the model takes the raised reading as given and asks only how that face
must be turned.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cache

#: The face's half width and half height, m: an ellipse 15 cm wide, 21 cm tall.
HALF_WIDTH_M = 0.075
HALF_HEIGHT_M = 0.105
#: The dome the features sit on: its height in the middle, m.
DOME_M = 0.040
#: The features, bumps on the dome, each ``(height m, across, up, width
#: across, width up)``, places and widths as shares of the half width and
#: half height: the nose's bridge and tip, its wings, the eye sockets (a
#: negative height, a hollow) and the eyes in them, the brows, the cheeks, the
#: upper and the lower lip, the chin.
FEATURES: tuple[tuple[float, float, float, float, float], ...] = (
    (0.009, 0.0, 0.02, 0.13, 0.24),
    (0.011, 0.0, -0.17, 0.16, 0.09),
    (0.003, -0.19, -0.21, 0.09, 0.06),
    (0.003, 0.19, -0.21, 0.09, 0.06),
    (-0.012, -0.38, 0.14, 0.17, 0.09),
    (-0.012, 0.38, 0.14, 0.17, 0.09),
    (0.007, -0.38, 0.13, 0.09, 0.055),
    (0.007, 0.38, 0.13, 0.09, 0.055),
    (0.006, -0.38, 0.32, 0.2, 0.05),
    (0.006, 0.38, 0.32, 0.2, 0.05),
    (0.006, -0.5, -0.15, 0.17, 0.15),
    (0.006, 0.5, -0.15, 0.17, 0.15),
    (0.007, 0.0, -0.47, 0.22, 0.05),
    (0.006, 0.0, -0.56, 0.18, 0.045),
    (0.007, 0.0, -0.8, 0.22, 0.09),
)
#: The eyes' middles, where the drawing puts the pupils, as shares.
EYES: tuple[tuple[float, float], ...] = ((-0.38, 0.13), (0.38, 0.13))
#: The nose's tip, as shares: the second feature's middle.
NOSE_TIP: tuple[float, float] = (0.0, -0.17)
#: The grid the face is sampled on: cells up and across. Each row runs across
#: the ellipse at its height, so the outline is the ellipse.
ROWS = 40
COLUMNS = 30
#: The row the view from above draws: the face cut across just below the
#: nose's tip, where the wings are.
PROFILE_ROW = 17
#: The pane the true picture is drawn on, m before the eye.
PANE_M = 1.0
#: How far either side of the mask's axis the visitor walks, degrees; the
#: turn curve's step, degrees.
ARC_DEG = 35.0
PATH_STEP_DEG = 1.0
#: The lamp's direction, this far above or below the face's axis, degrees.
LIGHT_DEG = 45.0
LIGHTS = ("above", "below")
#: The eye's distance from the mask, m; the gap's curve over the page's
#: distances, from the nearest in steps of a tenth of a metre.
DISTANCE_MIN_M = 1.0
DISTANCE_MAX_M = 20.0
GAP_STEPS = 40

Vec = tuple[float, float, float]


@dataclass(frozen=True)
class Mask:
    #: From the visitor's eye to the mask's middle, m.
    distance_m: float = 2.0
    #: The mask's inside (True), or a raised face to compare.
    hollow: bool = True
    #: Where the lamp stands: above or below the face's axis.
    light: str = "below"

    def __post_init__(self) -> None:
        if not DISTANCE_MIN_M <= self.distance_m <= DISTANCE_MAX_M:
            raise ValueError("the eye is 1 to 20 m from the mask")
        if self.light not in LIGHTS:
            raise ValueError("the lamp stands above or below the face")


def _shares(x_m: float, y_m: float) -> tuple[float, float]:
    across, up = x_m / HALF_WIDTH_M, y_m / HALF_HEIGHT_M
    if across * across + up * up > 1 + 1e-9:
        raise ValueError("the point is outside the face")
    return across, up


def relief_m(x_m: float, y_m: float) -> float:
    """How far the raised face stands out at ``(x, y)``, m: the dome
    ``c·(1 − r²)^{3/2}`` and the features' bumps on it."""
    across, up = _shares(x_m, y_m)
    out = DOME_M * max(0.0, 1 - across * across - up * up) ** 1.5
    for height, at_x, at_y, wide, tall in FEATURES:
        out += height * math.exp(-((across - at_x) ** 2) / (2 * wide * wide) - (up - at_y) ** 2 / (2 * tall * tall))
    return out


def point_at(across: float, up: float) -> Vec:
    """The raised face's point at a place given as shares of the half width
    and half height."""
    x, y = across * HALF_WIDTH_M, up * HALF_HEIGHT_M
    return x, y, relief_m(x, y)


@cache
def mesh() -> tuple[Vec, ...]:
    """The raised face's grid points, row by row from the chin up, each row
    from the left: ``(ROWS + 1)·(COLUMNS + 1)`` points. A row at the height
    ``y`` runs across the ellipse, so the first and the last row are a point."""
    out: list[Vec] = []
    for j in range(ROWS + 1):
        up = -1 + 2 * j / ROWS
        half = math.sqrt(max(0.0, 1 - up * up))
        out.extend(point_at((-1 + 2 * i / COLUMNS) * half, up) for i in range(COLUMNS + 1))
    return tuple(out)


def corners(row: int, column: int) -> tuple[int, int, int, int]:
    """The grid points of one cell, counterclockwise seen from the front: lower
    left, lower right, upper right, upper left."""
    if not (0 <= row < ROWS and 0 <= column < COLUMNS):
        raise ValueError("no such cell")
    low, high = row * (COLUMNS + 1), (row + 1) * (COLUMNS + 1)
    return low + column, low + column + 1, high + column + 1, high + column


def hollow(point: Vec) -> Vec:
    """The mask's point for the raised face's: the relief turned inside out."""
    return point[0], point[1], -point[2]


def turned(point: Vec, turn_rad: float) -> Vec:
    """The point turned about the vertical axis through the face's middle by
    ``turn_rad``, its axis towards the right: ``R_y(φ)·P``."""
    x, y, z = point
    c, s = math.cos(turn_rad), math.sin(turn_rad)
    return x * c + z * s, y, -x * s + z * c


def parallel_picture(point: Vec, view_rad: float) -> tuple[float, float]:
    """The picture from far off, ``θ`` right of the face's axis: the parallel
    projection onto a plane square on the line of sight, at the face's own
    size, ``(x·cos θ − z·sin θ, y)``, m."""
    x, y, z = point
    return x * math.cos(view_rad) - z * math.sin(view_rad), y


def perspective_picture(point: Vec, view_rad: float, distance_m: float) -> tuple[float, float]:
    """The true picture from the eye ``D`` from the face's middle: the central
    projection onto a pane ``f`` before it, ``f·(u, v)/w``, ``w = D − x·sin θ −
    z·cos θ`` the point's depth along the line of sight, m."""
    x, y, z = point
    c, s = math.cos(view_rad), math.sin(view_rad)
    depth = distance_m - x * s - z * c
    if depth <= 0:
        raise ValueError("the point is not in front of the eye")
    return PANE_M * (x * c - z * s) / depth, PANE_M * y / depth


def _cross(a: Vec, b: Vec) -> Vec:
    return a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]


def normals(points: tuple[Vec, ...]) -> tuple[Vec, ...]:
    """Each cell's direction out of its front, row by row: the cross product of
    its diagonals, made a unit. The mask's own points give its inside's."""
    out: list[Vec] = []
    for row in range(ROWS):
        for column in range(COLUMNS):
            a, b, c, d = (points[k] for k in corners(row, column))
            n = _cross((c[0] - a[0], c[1] - a[1], c[2] - a[2]), (d[0] - b[0], d[1] - b[1], d[2] - b[2]))
            size = math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2])
            out.append((n[0] / size, n[1] / size, n[2] / size))
    return tuple(out)


def light_direction(light: str) -> Vec:
    """Towards the lamp, from the face: ``LIGHT_DEG`` above or below its axis."""
    if light not in LIGHTS:
        raise ValueError("the lamp stands above or below the face")
    e = math.radians(LIGHT_DEG)
    return 0.0, math.sin(e) if light == "above" else -math.sin(e), math.cos(e)


def brightness(normal: Vec, towards_light: Vec) -> float:
    """Lambert's law: ``B = max(0, n·L)``, 1 where the cell faces the lamp."""
    return max(0.0, normal[0] * towards_light[0] + normal[1] * towards_light[1] + normal[2] * towards_light[2])


def apparent_turn_rad(us: tuple[float, ...] | list[float], view_rad: float) -> float:
    """Which way the raised face is turned that gives this picture: ``us`` the
    picture's places across, one for each grid point, in any unit.

    A raised face turned by ``φ`` and seen from ``θ`` gives, far off and to
    some scale, ``u = x·c − z·s`` with ``(c, s) ∝ (cos ψ, sin ψ)``, ``ψ = θ − φ``.
    The ``(c, s)`` nearest to the picture by least squares comes from two linear
    equations; ``ψ = atan2(s, c)``, and the face's turn ``φ = θ − ψ``."""
    points = mesh()
    if len(us) != len(points):
        raise ValueError("one place in the picture for each point of the face")
    sxx = sxz = szz = sxu = szu = 0.0
    for (x, _, z), u in zip(points, us, strict=True):
        sxx += x * x
        sxz += x * z
        szz += z * z
        sxu += x * u
        szu += z * u
    det = sxx * szz - sxz * sxz
    c = (szz * sxu - sxz * szu) / det
    s = (sxz * sxu - sxx * szu) / det
    return view_rad - math.atan2(s, c)


def _check_view(view_rad: float) -> None:
    if abs(view_rad) > math.radians(ARC_DEG) + 1e-12:
        raise ValueError("the visitor stays on the arc before the mask")


def shown(hollow_side: bool) -> tuple[Vec, ...]:
    """The face the visitor has before them: the mask's inside, or the raised face."""
    points = mesh()
    return tuple(hollow(p) for p in points) if hollow_side else points


def picture(mask: Mask, view_rad: float) -> tuple[tuple[float, float], ...]:
    """The true picture of every grid point from the visitor's eye, m on the pane."""
    _check_view(view_rad)
    return tuple(perspective_picture(p, view_rad, mask.distance_m) for p in shown(mask.hollow))


def turn_rad(mask: Mask, view_rad: float) -> float:
    """The face's turn the eye reads from the true picture."""
    return apparent_turn_rad([u for u, _ in picture(mask, view_rad)], view_rad)


def _angle(a: Vec, b: Vec) -> float:
    """The angle between two directions, radians: ``atan2`` of the cross and
    dot products, exact for tiny angles."""
    n = _cross(a, b)
    return math.atan2(math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]), a[0] * b[0] + a[1] * b[1] + a[2] * b[2])


def gap_rad(view_rad: float, distance_m: float) -> float:
    """The largest angle at the eye between the hollow mask's true picture of
    a grid point and the raised face's turned by ``2θ``: what perspective adds
    to the parallel picture's exact match, radians."""
    _check_view(view_rad)
    most = 0.0
    for p in mesh():
        u1, v1 = perspective_picture(hollow(p), view_rad, distance_m)
        u2, v2 = perspective_picture(turned(p, 2 * view_rad), view_rad, distance_m)
        most = max(most, _angle((u1, v1, PANE_M), (u2, v2, PANE_M)))
    return most


def width_rad(distance_m: float) -> float:
    """The face's width seen from ``D`` straight on, radians: ``2·atan(a/D)``."""
    return 2 * math.atan(HALF_WIDTH_M / distance_m)


def steepest_slope() -> float:
    """The relief's steepest slope across, ``|Δz/Δx|`` along the grid's rows:
    seen from ``θ`` with ``tan θ`` below its reciprocal, no part of the face,
    raised or hollow, hides another."""
    points = mesh()
    most = 0.0
    for row in range(ROWS + 1):
        for column in range(COLUMNS):
            a, b = points[row * (COLUMNS + 1) + column], points[row * (COLUMNS + 1) + column + 1]
            if b[0] > a[0]:
                most = max(most, abs((b[2] - a[2]) / (b[0] - a[0])))
    return most


def profile() -> tuple[tuple[float, float], ...]:
    """The raised face cut across at :data:`PROFILE_ROW`, from the left:
    ``(x, z)`` of the grid's points there, m."""
    row = mesh()[PROFILE_ROW * (COLUMNS + 1) : (PROFILE_ROW + 1) * (COLUMNS + 1)]
    return tuple((x, z) for x, _, z in row)


def eye_points() -> tuple[Vec, ...]:
    """The raised face's eyes, where the drawing puts the pupils."""
    return tuple(point_at(across, up) for across, up in EYES)


@dataclass(frozen=True)
class Seen:
    """What the visitor sees from ``θ``: which way the face seems turned."""

    #: The visitor's place, right of the mask's axis, degrees.
    view_deg: float
    #: The face's turn the eye reads from the true picture, right of the mask's
    #: axis, degrees; and from the picture far off, where the mask's is ``2θ``.
    apparent_deg: float
    parallel_deg: float
    #: How far right of the visitor the face seems to look, degrees.
    past_deg: float
    #: The largest difference between the hollow mask's true picture and the
    #: raised face's turned by ``2θ``, minutes of arc, and as a share of the
    #: face's width in the picture.
    gap_arcmin: float
    gap_share: float


def seen(mask: Mask, view_deg: float) -> Seen:
    view = math.radians(view_deg)
    near = turn_rad(mask, view)
    far = apparent_turn_rad([parallel_picture(p, view)[0] for p in shown(mask.hollow)], view)
    gap = gap_rad(view, mask.distance_m)
    return Seen(
        view_deg=view_deg,
        apparent_deg=math.degrees(near),
        parallel_deg=math.degrees(far),
        past_deg=math.degrees(near) - view_deg,
        gap_arcmin=60 * math.degrees(gap),
        gap_share=gap / width_rad(mask.distance_m),
    )


def turn_path_deg(distance_m: float) -> tuple[tuple[float, ...], tuple[float, ...], tuple[float, ...]]:
    """The turn the eye reads over the visitor's arc, from its left end to its
    right in steps of :data:`PATH_STEP_DEG`: the visitor's angles, the hollow
    mask's turns and the raised face's, degrees."""
    steps = round(2 * ARC_DEG / PATH_STEP_DEG)
    views = tuple(-ARC_DEG + k * PATH_STEP_DEG for k in range(steps + 1))
    turns = {
        side: tuple(math.degrees(turn_rad(Mask(distance_m=distance_m, hollow=side), math.radians(v))) for v in views)
        for side in (True, False)
    }
    return views, turns[True], turns[False]


def gap_path_arcmin(view_deg: float) -> tuple[tuple[float, ...], tuple[float, ...]]:
    """The gap over the page's distances, 1 to 5 m in tenths: the distances,
    m, and the gaps, minutes of arc."""
    distances = tuple(DISTANCE_MIN_M + k / 10 for k in range(GAP_STEPS + 1))
    view = math.radians(view_deg)
    return distances, tuple(60 * math.degrees(gap_rad(view, d)) for d in distances)


@dataclass(frozen=True)
class MaskFigures:
    #: The face's width seen from the eye, degrees.
    width_deg: float
    #: The steepest slope across, and the widest angle at which no part of the
    #: face hides another, degrees.
    steepest: float
    widest_deg: float
    #: How far the face stands out at its highest, m.
    depth_m: float


def figures(mask: Mask) -> MaskFigures:
    steep = steepest_slope()
    return MaskFigures(
        width_deg=math.degrees(width_rad(mask.distance_m)),
        steepest=steep,
        widest_deg=math.degrees(math.atan(1 / steep)),
        depth_m=max(z for _, _, z in mesh()),
    )
