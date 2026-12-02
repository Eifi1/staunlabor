"""Square wheels: a tricycle with square wheels rides level over a road of bumps.

The exhibit is a tricycle whose wheels are squares, on a road made of a row
of equal bumps. Pedalled along, it rolls as smoothly as on round wheels: its
axles, and the rider, stay at one height the whole way. On flat ground the
same wheels tip from corner to corner, and the axle goes up and down.

**Why the bumps are catenaries** (Hall and Wagon, *Roads and Wheels*, 1992).
A wheel that rolls without slipping turns about the point where it touches
the road; for its axle to move level, that point must lie straight under the
axle. A side of a regular ``n``-gon, at the distance ``a`` from the axle (the
inradius; for a square its half-side), reaches ``a/cos φ`` straight down when
the wheel is turned by ``φ`` from lying flat. Without slipping, the length of
side rolled off, ``a·tan φ``, equals the road's length rolled over. The road
``y = −a·cosh(x/a)`` below the axle (``x`` from the middle of a bump) does
both: its arc from the top is ``a·sinh(x/a)``, so ``tan φ = sinh(x/a)``, and
then ``a/cos φ = a·cosh(x/a)``, exactly as deep as the road lies below the
axle. One bump is cut where its arc is half a side long, ``|x| ≤
a·arsinh(tan(π/n))``; there its slope is ``tan(π/n)``, so two bumps meet in a
valley at the wheel's own corner angle, ``180° − 360°/n``, and the corner
sits in it as the next side comes down. It is the same catenary for every
wheel with the same ``a``, cut shorter the more sides the wheel has.

**What is computed here.** The road (heights above its valleys), the wheel
set on it with its axle over ``x`` (its turn, the axle's height, where it
touches), its corners, how far its outline stays above the road, and the
deepest any part of it cuts into the road while it rolls. On the bumps, the
turn comes from the length rolled, and the axle's height from where the side
touches: the road's height plus the side's reach, a sum that is constant only
because the road is the catenary (it holds to 10⁻¹⁵ m in the tests, and any
other curve would let it wander). On flat ground the wheel stands on a corner
and pivots on it until the next side lands: the axle moves on a circle about
that corner, from ``a`` up to the corner's distance ``a/cos(π/n)`` and down
again, by ``a·(1/cos(π/n) − 1)`` (``a·(√2 − 1)`` for a square), exactly the
bumps' height.

**The triangle.** The road is worked out for a triangle as for any other
``n``-gon, but the triangle does not fit it: before a corner reaches its
valley, it swings past it and into the next bump, some ``0.095·a`` deep
(:func:`deepest_cut`). A real triangle would stick there; the drawing lets it
pass through and marks the cut. From four sides on, nothing of the wheel but
its touching side comes down to the road.

**What it leaves out.** Everything but the geometry: the wheel never slips,
the road and the wheel do not give, and the rider's speed is the page's (a
steady pedalling), not a balance of forces; at a steady speed the wheel
turns faster over a bump's top than in a valley, by ``1/cos(π/n)``, which a
rider would have to pedal. The wheel must start with a side on a bump's top
or a corner in a valley, as the exhibit's are set; one put down out of step
would not fit the road at all.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The two roads: the bumps made for the wheel, and flat ground.
ROADS = ("catenary", "flat")

#: The fewest and the most sides a wheel may have.
FEWEST_SIDES = 3
MOST_SIDES = 12

#: A wheel whose outline comes no deeper than this share of its inradius below
#: the road only touches it: where a side lies on the road, rounding puts it
#: 10⁻¹⁷ m above or below.
TOUCH = 1e-9

#: The deepest cut is looked for at this many places along half a bump, and
#: then pinned down between the deepest one's neighbours by this many steps of
#: the golden section.
CUT_SCAN = 360
CUT_STEPS = 80

_GOLDEN = (math.sqrt(5) - 1) / 2


@dataclass(frozen=True)
class Wheel:
    #: How many sides the wheel has: 4 is the square.
    sides: int = 4
    #: ``a``: from the axle to the middle of a side, the inradius; the half-side of a square.
    inradius_m: float = 0.20

    def __post_init__(self) -> None:
        if isinstance(self.sides, bool) or not isinstance(self.sides, int):
            raise ValueError("a wheel has a whole number of sides")
        if not FEWEST_SIDES <= self.sides <= MOST_SIDES:
            raise ValueError(f"a wheel has {FEWEST_SIDES} to {MOST_SIDES} sides")
        if not 0.02 <= self.inradius_m <= 2.0:
            raise ValueError("the wheel's inradius lies between 2 cm and 2 m")


def _road(road: str) -> str:
    if road not in ROADS:
        raise ValueError(f"the road is one of {', '.join(ROADS)}")
    return road


def half_angle(w: Wheel) -> float:
    """``π/n``: half the angle a side spans, seen from the axle."""
    return math.pi / w.sides


def side_m(w: Wheel) -> float:
    """A side's length, ``2a·tan(π/n)``."""
    return 2 * w.inradius_m * math.tan(half_angle(w))


def corner_m(w: Wheel) -> float:
    """From the axle to a corner, the circumradius ``a/cos(π/n)``."""
    return w.inradius_m / math.cos(half_angle(w))


def half_bump_m(w: Wheel) -> float:
    """``x₁ = a·arsinh(tan(π/n))``: from a bump's top to its valley, along the road."""
    return w.inradius_m * math.asinh(math.tan(half_angle(w)))


def bump_m(w: Wheel, road: str) -> float:
    """How far along the road the wheel goes while one side rolls: a bump's
    length, or on flat ground a side's."""
    return 2 * half_bump_m(w) if _road(road) == "catenary" else side_m(w)


def _arc(w: Wheel, x: float) -> tuple[int, float]:
    """The bump under ``x`` (its number, 0 the one whose top is at ``x = 0``)
    and ``x`` from its top. A valley belongs to the bump after it."""
    period = 2 * half_bump_m(w)
    k = math.floor(x / period + 0.5)
    return k, x - k * period


def road_m(w: Wheel, road: str, x: float) -> float:
    """The road's height above its valleys at ``x``: ``a/cos(π/n) − a·cosh(u/a)``,
    ``u`` from the bump's top, on the bumps; naught on flat ground."""
    if _road(road) == "flat":
        return 0.0
    _, u = _arc(w, x)
    return corner_m(w) - w.inradius_m * math.cosh(u / w.inradius_m)


def road_slope(w: Wheel, road: str, x: float) -> float:
    """The road's slope at ``x``, ``−sinh(u/a)`` on the bumps."""
    if _road(road) == "flat":
        return 0.0
    _, u = _arc(w, x)
    return -math.sinh(u / w.inradius_m)


@dataclass(frozen=True)
class Pose:
    #: The axle's place along the road.
    x_m: float
    #: The axle's height above the road's valleys (above flat ground).
    axle_m: float
    #: How far the wheel has turned, clockwise, from a side lying flat at the
    #: bottom with its axle at ``x = 0``: it rolls to the right.
    turn_rad: float
    #: Where it touches the road: straight under the axle on the bumps, the
    #: corner it stands on on flat ground.
    contact_x_m: float
    contact_m: float


def pose(w: Wheel, road: str, x: float) -> Pose:
    """The wheel rolled along ``road`` until its axle is over ``x``."""
    a = w.inradius_m
    step = 2 * half_angle(w)
    if _road(road) == "flat":
        # It pivots on the corner (k + ½)·side, from a side flat at k·side to
        # the next flat at (k + 1)·side: the axle on a circle about the corner.
        side = side_m(w)
        k = math.floor(x / side)
        pivot = (k + 0.5) * side
        reach = corner_m(w)
        d = x - pivot
        return Pose(
            x_m=x,
            axle_m=math.sqrt(max(reach * reach - d * d, 0.0)),
            turn_rad=k * step + half_angle(w) + math.asin(max(-1.0, min(1.0, d / reach))),
            contact_x_m=pivot,
            contact_m=0.0,
        )
    k, u = _arc(w, x)
    height = road_m(w, road, x)
    # The road's tangent at the contact, and the length of it from the bump's
    # top: as much of side k has rolled off from its middle, without slipping.
    tilt = math.atan(-math.sinh(u / a))
    rolled = a * math.sinh(u / a)
    # Side k lies along the road's tangent: the wheel is turned by k sides less
    # the tangent's angle. The axle stands a along the side's inward normal from
    # its middle, which is `rolled` back along the side from the contact.
    return Pose(
        x_m=x,
        axle_m=height + a * math.cos(tilt) - rolled * math.sin(tilt),
        turn_rad=k * step - tilt,
        contact_x_m=x,
        contact_m=height,
    )


def corners(w: Wheel, p: Pose) -> tuple[tuple[float, float], ...]:
    """The wheel's corners as it stands in ``p``, ``(x, height)``: corner ``j``
    is the right end of side ``j``, the sides numbered as they come down."""
    reach = corner_m(w)
    out = []
    for j in range(w.sides):
        angle = -math.pi / 2 + half_angle(w) + j * 2 * half_angle(w) - p.turn_rad
        out.append((p.x_m + reach * math.cos(angle), p.axle_m + reach * math.sin(angle)))
    return tuple(out)


def reach_m(w: Wheel, turn_rad: float) -> float:
    """How far the wheel's outline reaches straight below its axle, turned by
    ``turn_rad``: ``a/cos φ``, ``φ`` its turn from the nearest side lying flat."""
    step = 2 * half_angle(w)
    local = turn_rad - step * math.floor(turn_rad / step + 0.5)
    return w.inradius_m / math.cos(local)


def _side_clearance(w: Wheel, road: str, start: tuple[float, float], end: tuple[float, float]) -> float:
    """The least height of a straight side above the road, measured straight
    up from the road; negative where it lies below it. On the bumps, a line
    less a bump is convex, so the least is at an end of the stretch over that
    bump or where the line's slope is the bump's."""
    (x0, y0), (x1, y1) = sorted((start, end))
    if road == "flat":
        return min(y0, y1)
    a = w.inradius_m
    if x1 - x0 <= 1e-12 * a:
        return min(y0, y1) - road_m(w, road, x0)
    slope = (y1 - y0) / (x1 - x0)
    period = 2 * half_bump_m(w)
    top = corner_m(w)
    least = math.inf
    k0, _ = _arc(w, x0)
    k1, _ = _arc(w, x1)
    for k in range(k0, k1 + 1):
        lo = max(x0, (k - 0.5) * period)
        hi = min(x1, (k + 0.5) * period)
        places = [lo, hi]
        flat = k * period - a * math.asinh(slope)
        if lo < flat < hi:
            places.append(flat)
        for x in places:
            line = y0 + slope * (x - x0)
            least = min(least, line - (top - a * math.cosh((x - k * period) / a)))
    return least


def clearance_m(w: Wheel, road: str, x: float) -> float:
    """How far the wheel's outline, its axle over ``x``, stays above the road
    at its lowest: naught where it touches, negative where it cuts in."""
    _road(road)
    points = corners(w, pose(w, road, x))
    n = w.sides
    return min(_side_clearance(w, road, points[j], points[(j + 1) % n]) for j in range(n))


def cut_m(w: Wheel, road: str, x: float) -> float:
    """How deep the wheel, its axle over ``x``, cuts into the road: naught
    where it only touches it, within :data:`TOUCH` of its inradius."""
    depth = -clearance_m(w, road, x)
    return depth if depth > TOUCH * w.inradius_m else 0.0


@dataclass(frozen=True)
class Cut:
    #: How deep the wheel's outline goes below the road at the worst, naught
    #: if it only ever touches.
    depth_m: float
    #: Where its axle is then, within the first half bump; ``None`` without a cut.
    at_m: float | None


def deepest_cut(w: Wheel) -> Cut:
    """The deepest the wheel cuts into its own bumps while it rolls: looked for
    along half a bump (the other half is its mirror) and pinned down between
    the deepest place's neighbours by the golden section."""
    half = half_bump_m(w)
    places = [half * i / CUT_SCAN for i in range(CUT_SCAN + 1)]
    gaps = [clearance_m(w, "catenary", x) for x in places]
    i = min(range(len(gaps)), key=gaps.__getitem__)
    best_x, best = places[i], gaps[i]
    lo, hi = places[max(i - 1, 0)], places[min(i + 1, CUT_SCAN)]
    left, right = hi - _GOLDEN * (hi - lo), lo + _GOLDEN * (hi - lo)
    at_left, at_right = clearance_m(w, "catenary", left), clearance_m(w, "catenary", right)
    for _ in range(CUT_STEPS):
        if at_left < at_right:
            hi, right, at_right = right, left, at_left
            left = hi - _GOLDEN * (hi - lo)
            at_left = clearance_m(w, "catenary", left)
        else:
            lo, left, at_left = left, right, at_right
            right = lo + _GOLDEN * (hi - lo)
            at_right = clearance_m(w, "catenary", right)
    for x, gap in ((left, at_left), (right, at_right)):
        if gap < best:
            best_x, best = x, gap
    if -best <= TOUCH * w.inradius_m:
        return Cut(depth_m=0.0, at_m=None)
    return Cut(depth_m=-best, at_m=best_x)


@dataclass(frozen=True)
class WheelFigures:
    #: A side, and from the axle to a corner.
    side_m: float
    corner_m: float
    #: One bump: its length along the road, its height (its top above its
    #: valleys), and the length of its arc.
    bump_length_m: float
    bump_height_m: float
    arc_m: float
    #: On flat ground: the axle's rise and fall, and the road it takes per side.
    flat_bob_m: float
    flat_length_m: float
    #: The angle between two bumps in a valley, and the wheel's at a corner.
    valley_deg: float
    corner_deg: float
    #: The wheel's turn over a bump's top and in a valley, per metre along the
    #: road, at a steady ride: their ratio is ``cos(π/n)``.
    turn_top_rad_m: float
    turn_valley_rad_m: float
    #: The deepest it cuts into its bumps, and where.
    cut_m: float
    cut_at_m: float | None


def figures(w: Wheel) -> WheelFigures:
    a = w.inradius_m
    half = half_bump_m(w)
    flat = pose(w, "flat", 0.0)
    high = pose(w, "flat", side_m(w) / 2)
    valley_slope = math.sinh(half / a)
    cut = deepest_cut(w)
    return WheelFigures(
        side_m=side_m(w),
        corner_m=corner_m(w),
        bump_length_m=2 * half,
        bump_height_m=road_m(w, "catenary", 0.0) - road_m(w, "catenary", half),
        arc_m=2 * a * math.sinh(half / a),
        flat_bob_m=high.axle_m - flat.axle_m,
        flat_length_m=side_m(w),
        valley_deg=180 - 2 * math.degrees(math.atan(valley_slope)),
        corner_deg=180 * (w.sides - 2) / w.sides,
        turn_top_rad_m=1 / a,
        turn_valley_rad_m=1 / (a * math.cosh(half / a)),
        cut_m=cut.depth_m,
        cut_at_m=cut.at_m,
    )
