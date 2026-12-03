"""The hyperbolic slot: a straight rod, turned on an axle, passes a curved slot.

The exhibit is a straight rod fixed slanted on a vertical axle, and a pane
standing in a plane through the axle, beside it. Turned, the rod passes
through a slot in the pane without touching it, and the slot is not straight
but curved: a hyperbola.

**The surface the rod sweeps** (Wren's theorem). The rod's axis is a line
that passes the axle at the least distance ``a`` (the waist, at height 0) and
is slanted by ``φ`` from it, without meeting it. Turned by ``θ`` about the
axle, its point ``t`` along it from the waist stands at
``(a·cos θ − t·sin φ·sin θ, a·sin θ + t·sin φ·cos θ, t·cos φ)``: at the height
``z = t·cos φ`` and the distance ``ρ = √(a² + t²·sin²φ)`` from the axle, so
``ρ² = a² + z²·tan²φ`` whatever the turn. The line sweeps the hyperboloid of
one sheet ``(x² + y²)/a² − z²/c² = 1`` with ``c = a/tan φ``: at turn 0 it is
Wikipedia's ruling ``(a, 0, 0) + t·(0, a, c)``, turned about the axis.

**The slot's middle.** The pane is the half-plane ``y = 0``, ``x > 0``. It
cuts the hyperboloid in one branch of the hyperbola ``x²/a² − z²/c² = 1``,
and the rod's axis meets it at ``x = a/cos θ``, ``z = −c·tan θ`` while
``cos θ > 0`` (the other half turn it passes behind the axle, where there is
no pane): down the slot as the turn goes on. The hyperbola's asymptotes are
``x = ±z·tan φ``, as slanted as the rod, which lies along one of them, seen
front-on, when it stands parallel to the pane (a quarter turn). Its radius of
curvature at the waist is ``c²/a``, its semi-latus rectum.

**The slot.** The rod is a cylinder of radius ``r``. What of the pane it
passes through at some turn is the set of points within ``r`` of one of its
axis's positions, so within ``r`` of the hyperboloid; a point in the pane
lies nearest the hyperboloid in its own plane, so the rod sweeps the band of
points within ``r`` of the hyperbola, its edges the hyperbola's parallel
curves. The slot is that band cut wider by :data:`PLAY_M` on each side. At
one turn the rod's section in the pane is an ellipse, its semi-axes ``r``
across and ``r/(sin φ·cos θ)`` along the rod's slant seen front-on; at every
turn it reaches the band's edges and no further, so the rod passes with the
play to spare everywhere. The parallel curves have cusps where the distance
reaches the radius of curvature, so the engine refuses a rod too thick for
the bend at the waist, where it is tightest.

**The wrong slot.** A circular arc through the same three points, the
waist's and where the hyperbola leaves the pane's top and bottom edges, cut
as wide. The rod's section, as many points as :data:`SECTION_POINTS` round,
is measured against both: each point's distance from the slot's middle
(Newton's method for the hyperbola, from the point of the same height until
a step is below :data:`NEWTON_DONE`; a subtraction for the circle), the farthest of those
inside the pane against the slot's half-width. In the arc it reaches past
the edge: there the rod would cut into the pane.

**What it leaves out.** Everything but the geometry: no forces, and the turn
is the hand's. The pane is thin (a thick one needs the slot a little wider,
since the hyperboloid's sections off the axle's plane are other hyperbolas);
the rod is straight and round and long enough to reach past the pane's top
and bottom edges, where its arms are; how it is held and how the pane's two
parts, cut apart by the slot, are held, the model does not say.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The two slots the page offers: the hyperbola the rod sweeps, and a circular arc through its ends and waist.
SLOTS = ("hyperbola", "arc")

#: The pane: 50 cm tall, the waist at its middle; its edge 2 cm from the axle,
#: its far edge 50 cm out.
PANE_HALF_HEIGHT_M = 0.25
PANE_INNER_M = 0.02
PANE_OUTER_M = 0.50

#: How much wider than the rod sweeps the slot is cut, on each side.
PLAY_M = 0.002

#: Points round the rod's section in the pane, measured against the slot.
SECTION_POINTS = 360

#: Newton's steps to the nearest point of the hyperbola, at most, and the step
#: below which it stops: from the point at the same height, a point within the
#: bend's radius of the curve is reached in three to five, and a step under
#: 10⁻¹² leaves an error under 10⁻²⁴, the next step's square, nothing a float
#: holds. Stopping there, not after a fixed count, is what lets the page
#: measure the room sixty times a second.
NEWTON_STEPS = 12
NEWTON_DONE = 1e-12

#: Turns from the waist to the pane's edge at which the slot's room is looked
#: at, and the golden section's steps that pin the tightest down between its
#: neighbours: 40 shrink their bracket of two scan steps to 10⁻⁸ of it.
TURN_SCAN = 90
TIGHT_STEPS = 40

#: How far beyond the pane's top and bottom edges the slot's edges are drawn,
#: so the drawing's clip, not the curve, ends them there.
EDGE_BEYOND_M = 0.05

_GOLDEN = (math.sqrt(5) - 1) / 2


@dataclass(frozen=True)
class Rod:
    #: ``a``: the least distance between the rod's axis and the axle.
    distance_m: float = 0.10
    #: ``φ``: the rod's angle from the axle.
    slant_deg: float = 40.0
    #: ``2r``: the rod's diameter.
    thickness_m: float = 0.02

    def __post_init__(self) -> None:
        if not 0.03 <= self.distance_m <= 0.30:
            raise ValueError("the rod passes the axle between 3 and 30 cm from it")
        if not 5.0 <= self.slant_deg <= 75.0:
            raise ValueError("the rod is slanted between 5° and 75° from the axle")
        if not 0.002 <= self.thickness_m <= 0.05:
            raise ValueError("the rod is between 2 mm and 5 cm thick")
        reach = half_width_m(self)
        if self.distance_m - reach <= PANE_INNER_M:
            raise ValueError("the slot would cut into the pane's edge by the axle")
        if reach >= bend_m(self):
            raise ValueError("the rod is too thick for the slot's bend at the waist: its edge would fold over itself")
        if radius_m(self, PANE_HALF_HEIGHT_M) + reach >= PANE_OUTER_M:
            raise ValueError("the slot would run out of the pane's far edge")


def _slot(slot: str) -> str:
    if slot not in SLOTS:
        raise ValueError(f"a slot is one of {', '.join(SLOTS)}")
    return slot


def half_width_m(rod: Rod) -> float:
    """The slot's half-width: the rod's radius and the play."""
    return rod.thickness_m / 2 + PLAY_M


def semi_axis_m(rod: Rod) -> float:
    """``c = a/tan φ``: the hyperboloid's axis along the axle, the height at
    which it is ``√2`` times as wide as at the waist."""
    return rod.distance_m / math.tan(math.radians(rod.slant_deg))


def bend_m(rod: Rod) -> float:
    """``c²/a``: the hyperbola's radius of curvature at the waist, its tightest."""
    c = semi_axis_m(rod)
    return c * c / rod.distance_m


def radius_m(rod: Rod, z_m: float) -> float:
    """``ρ = √(a² + z²·tan²φ)``: how far from the axle the rod's axis passes at
    the height ``z``, at every turn; in the pane, the slot's middle."""
    lean = math.tan(math.radians(rod.slant_deg))
    a, rise = rod.distance_m, z_m * lean
    return math.sqrt(a * a + rise * rise)


def axis_point(rod: Rod, turn_rad: float, along_m: float) -> tuple[float, float, float]:
    """The point ``along_m`` along the rod's axis from its waist, turned by
    ``θ``: ``x`` towards the pane, ``y`` away from the reader facing it, ``z`` up."""
    phi = math.radians(rod.slant_deg)
    a = rod.distance_m
    c, s = math.cos(turn_rad), math.sin(turn_rad)
    return (
        a * c - along_m * math.sin(phi) * s,
        a * s + along_m * math.sin(phi) * c,
        along_m * math.cos(phi),
    )


def crossing(rod: Rod, turn_rad: float) -> tuple[float, float] | None:
    """Where the rod's axis meets the pane's plane on the pane's side,
    ``(a/cos θ, −c·tan θ)``; ``None`` while it passes behind the axle."""
    c = math.cos(turn_rad)
    if c <= 0:
        return None
    return rod.distance_m / c, -semi_axis_m(rod) * math.tan(turn_rad)


def through_rad(rod: Rod) -> float:
    """The turn at which the rod's axis meets the pane's top edge
    (``−θ``) and its bottom edge (``θ``): ``atan(H/(2c))``."""
    return math.atan(PANE_HALF_HEIGHT_M / semi_axis_m(rod))


def in_pane(rod: Rod, turn_rad: float) -> bool:
    """Whether the rod's axis passes through the pane at this turn."""
    cross = crossing(rod, turn_rad)
    return cross is not None and abs(cross[1]) <= PANE_HALF_HEIGHT_M


@dataclass(frozen=True)
class Section:
    #: Its centre: where the rod's axis meets the pane.
    x_m: float
    z_m: float
    #: Its semi-axes: along the rod's slant seen front-on, and across it.
    long_m: float
    short_m: float
    #: The long axis's direction in the pane (``x``, ``z``), a unit vector.
    along_x: float
    along_z: float


def _section(rod: Rod, turn_rad: float) -> Section:
    phi = math.radians(rod.slant_deg)
    c = math.cos(turn_rad)
    # The rod's direction (−sin φ·sin θ, sin φ·cos θ, cos φ); its share across the pane is sin φ·cos θ.
    seen_x, seen_z = -math.sin(phi) * math.sin(turn_rad), math.cos(phi)
    norm = math.hypot(seen_x, seen_z)
    r = rod.thickness_m / 2
    return Section(
        x_m=rod.distance_m / c,
        z_m=-semi_axis_m(rod) * math.tan(turn_rad),
        long_m=r / (math.sin(phi) * c),
        short_m=r,
        along_x=seen_x / norm,
        along_z=seen_z / norm,
    )


def section(rod: Rod, turn_rad: float) -> Section | None:
    """The rod's section in the pane's plane, an ellipse round where its axis
    meets it: its long semi-axis ``r/(sin φ·cos θ)``, the rod's radius over
    how squarely it crosses. ``None`` while it passes behind the axle."""
    return _section(rod, turn_rad) if math.cos(turn_rad) > 0 else None


def outline(s: Section, points: int) -> tuple[tuple[float, float], ...]:
    """``points`` points round the section, evenly by the ellipse's angle."""
    if points < 8:
        raise ValueError("an outline needs at least 8 points")
    out = []
    for k in range(points):
        u = 2 * math.pi * k / points
        along, across = s.long_m * math.cos(u), s.short_m * math.sin(u)
        out.append((s.x_m + along * s.along_x + across * s.along_z, s.z_m + along * s.along_z - across * s.along_x))
    return tuple(out)


def arc(rod: Rod) -> tuple[float, float]:
    """The wrong slot's circle, its centre on the waist's height: through the
    waist's point ``(a, 0)`` and the hyperbola's at the pane's top and bottom
    edges. Its centre's distance from the axle, and its radius."""
    a = rod.distance_m
    h = PANE_HALF_HEIGHT_M
    top = radius_m(rod, h)
    centre = (top * top + h * h - a * a) / (2 * (top - a))
    return centre, centre - a


def nearest(rod: Rod, x_m: float, z_m: float) -> float:
    """``v`` of the hyperbola's point ``(a·cosh v, c·sinh v)`` nearest the
    point: Newton's method on the distance's slope, from the curve's point at
    the same height."""
    a, c = rod.distance_m, semi_axis_m(rod)
    v = math.asinh(z_m / c)
    for _ in range(NEWTON_STEPS):
        sh, ch = math.sinh(v), math.cosh(v)
        slope = (a * a + c * c) * sh * ch - a * x_m * sh - c * z_m * ch
        curve = (a * a + c * c) * (ch * ch + sh * sh) - a * x_m * ch - c * z_m * sh
        step = slope / curve
        v -= step
        if abs(step) < NEWTON_DONE:
            break
    return v


def off_middle_m(rod: Rod, slot: str, x_m: float, z_m: float) -> float:
    """How far a point of the pane lies from the slot's middle line."""
    if _slot(slot) == "arc":
        centre, radius = arc(rod)
        return abs(math.hypot(x_m - centre, z_m) - radius)
    v = nearest(rod, x_m, z_m)
    return math.hypot(x_m - rod.distance_m * math.cosh(v), z_m - semi_axis_m(rod) * math.sinh(v))


def on_pane(x_m: float, z_m: float) -> bool:
    """Whether a point of the pane's plane is on the pane."""
    return PANE_INNER_M <= x_m <= PANE_OUTER_M and abs(z_m) <= PANE_HALF_HEIGHT_M


def _room_at(rod: Rod, slot: str, turn_rad: float) -> float:
    points = outline(_section(rod, turn_rad), SECTION_POINTS)
    far = max(off_middle_m(rod, slot, x, z) for x, z in points if on_pane(x, z))
    return half_width_m(rod) - far


def room_m(rod: Rod, slot: str, turn_rad: float) -> float | None:
    """The room the rod's section leaves to the slot's edges at this turn:
    the slot's half-width less the farthest of its points on the pane from the
    slot's middle; less than naught, the rod would cut into the pane by that
    much. ``None`` while the rod's axis does not pass through the pane."""
    _slot(slot)
    return _room_at(rod, slot, turn_rad) if in_pane(rod, turn_rad) else None


@dataclass(frozen=True)
class Tightest:
    #: The least room the slot leaves the rod over its way through the pane,
    #: less than naught where it would cut in.
    room_m: float
    #: The turn it is at, from the waist down (the way up is its mirror), to
    #: the scan's step: the golden section pins the least room down to the last
    #: bits, but not where it is, which a flat bottom leaves to the rounding.
    turn_rad: float


def tightest(rod: Rod, slot: str) -> Tightest:
    """The least room over the rod's way through the pane: looked for at
    :data:`TURN_SCAN` + 1 turns from the waist to the pane's bottom edge, and
    pinned down between the tightest one's neighbours by the golden section.
    Its way down is its way up mirrored: the section at ``−θ`` is the one at
    ``θ`` turned over, point for point, so half the way is all there is to see
    (and no two mirrored turns, alike to the last bit or not, can pick it)."""
    _slot(slot)
    edge = through_rad(rod)
    turns = [edge * i / TURN_SCAN for i in range(TURN_SCAN + 1)]
    rooms = [_room_at(rod, slot, t) for t in turns]
    i = min(range(len(rooms)), key=rooms.__getitem__)
    best = rooms[i]
    lo, hi = turns[max(i - 1, 0)], turns[min(i + 1, TURN_SCAN)]
    left, right = hi - _GOLDEN * (hi - lo), lo + _GOLDEN * (hi - lo)
    at_left, at_right = _room_at(rod, slot, left), _room_at(rod, slot, right)
    for _ in range(TIGHT_STEPS):
        if at_left < at_right:
            hi, right, at_right = right, left, at_left
            left = hi - _GOLDEN * (hi - lo)
            at_left = _room_at(rod, slot, left)
        else:
            lo, left, at_left = left, right, at_right
            right = lo + _GOLDEN * (hi - lo)
            at_right = _room_at(rod, slot, right)
    return Tightest(room_m=min(best, at_left, at_right), turn_rad=turns[i])


def edges(rod: Rod, slot: str, points: int) -> tuple[tuple[tuple[float, float], ...], tuple[tuple[float, float], ...]]:
    """The slot's two edges, the one nearer the axle first, each ``points``
    points from below the pane's bottom edge to above its top: the middle
    line's parallels at the slot's half-width."""
    if points < 2:
        raise ValueError("an edge needs at least 2 points")
    w = half_width_m(rod)
    reach = PANE_HALF_HEIGHT_M + EDGE_BEYOND_M
    if _slot(slot) == "arc":
        centre, radius = arc(rod)
        sides = []
        for rim in (radius + w, radius - w):
            top = math.asin(min(1.0, reach / rim))
            sides.append(
                tuple(
                    (centre - rim * math.cos(u), rim * math.sin(u))
                    for u in (-top + 2 * top * k / (points - 1) for k in range(points))
                )
            )
        return sides[0], sides[1]
    a, c = rod.distance_m, semi_axis_m(rod)
    top = math.asinh(reach / c)
    inner, outer = [], []
    for k in range(points):
        v = -top + 2 * top * k / (points - 1)
        ch, sh = math.cosh(v), math.sinh(v)
        # The outward normal of x²/a² − z²/c² = 1, (c·cosh v, −a·sinh v), made a unit vector.
        nx, nz = c * ch, -a * sh
        norm = math.hypot(nx, nz)
        nx, nz = nx / norm, nz / norm
        inner.append((a * ch - w * nx, c * sh - w * nz))
        outer.append((a * ch + w * nx, c * sh + w * nz))
    return tuple(inner), tuple(outer)


@dataclass(frozen=True)
class SlotFigures:
    #: ``a`` and ``c``: the waist's distance from the axle, and the hyperboloid's axis.
    waist_m: float
    semi_axis_m: float
    #: How far from the axle the slot's middle is at the pane's top and bottom edges.
    edge_m: float
    #: The asymptotes' angle from the axle.
    asymptote_deg: float
    #: The slot's radius of curvature at the waist.
    bend_m: float
    #: The rod's section at the waist: its long semi-axis.
    waist_long_m: float
    #: The turn from the pane's top edge to the waist: the rod passes the pane
    #: over twice that.
    through_deg: float
    #: The slot's width.
    width_m: float
    #: The least room each slot leaves the rod, and where: the height of the
    #: rod's axis in the pane then (the tightest place and its mirror).
    hyperbola_room_m: float
    arc_room_m: float
    arc_tight_z_m: float
    #: The arc's centre (from the axle) and radius.
    arc_centre_m: float
    arc_radius_m: float


def figures(rod: Rod) -> SlotFigures:
    phi = math.radians(rod.slant_deg)
    a, c = rod.distance_m, semi_axis_m(rod)
    centre, radius = arc(rod)
    hyperbola, wrong = tightest(rod, "hyperbola"), tightest(rod, "arc")
    return SlotFigures(
        waist_m=a,
        semi_axis_m=c,
        edge_m=radius_m(rod, PANE_HALF_HEIGHT_M),
        asymptote_deg=math.degrees(math.atan(a / c)),
        bend_m=bend_m(rod),
        waist_long_m=rod.thickness_m / 2 / math.sin(phi),
        through_deg=math.degrees(through_rad(rod)),
        width_m=2 * half_width_m(rod),
        hyperbola_room_m=hyperbola.room_m,
        arc_room_m=wrong.room_m,
        arc_tight_z_m=c * math.tan(wrong.turn_rad),
        arc_centre_m=centre,
        arc_radius_m=radius,
    )
