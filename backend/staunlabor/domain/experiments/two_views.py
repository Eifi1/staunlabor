"""One wire, two shapes (the page ``cylinder``): a bent wire that is a square
seen from one eye point and a circle seen from another, and what it is seen
from anywhere else.

**The wire** (:func:`point`). Two eye points on one axis, ``D`` either side of
the middle: the front one at ``z = −D``, the back one at ``z = +D``. The front
outline (a square at the start) is drawn in the middle plane ``z = 0``; the
lines of sight from the front eye through it are a pyramid, whose surface at
azimuth ``φ`` and depth ``z`` lies ``r = ρ_v(φ)·(D + z)/D`` from the axis. The
back outline (a circle) gives the back eye's cone, ``r = ρ_h(φ)·(D − z)/D``.
The wire is where the two meet: in each half-plane through the axis the two
lines of sight cross once, at ``z = D·(ρ_h − ρ_v)/(ρ_v + ρ_h)`` and
``r = 2·ρ_v·ρ_h/(ρ_v + ρ_h)``, the harmonic mean of the two outlines' radii,
whatever ``D`` (derived by the intercept theorem). It is Sugihara's
construction of an "ambiguous curve" (*Japan Journal of Industrial and Applied
Mathematics* 35, 391–409, 2018, §2): "the four points E1, E2, A(x), and B(x) are
on a common plane …; hence, the line E1A(x) and the line E2B(x) intersect", with
the pencil of planes through the line of the eyes, here the axis, in place of
his planes parallel to it. Each point of it lies on a line of sight through the
front outline and on one through the back outline, so from the front eye the
wire covers the front outline and from the back eye the back one; from anywhere
else it is neither.

**The outlines** (:func:`outline_m`). A circle, a square, an equilateral
triangle and a regular five-pointed star, each centred on the axis, mirror
symmetric left to right and given by its width; the square's sides and the
star's two lower points level, the triangle's and the star's tip up. A
polygon's distance from its middle at an angle ``α`` past a corner ``P`` towards
the next ``Q``, ``Δ`` apart, is ``r_P·r_Q·sin Δ/(r_P·sin α + r_Q·sin(Δ − α))``
(the two triangles' areas against the whole). Any pair works, a different
shape or size on each side: every outline is star-shaped about the axis, so
each half-plane holds one point of each.

**What is seen** (:func:`image`). A pinhole eye at ``E``, looking at the
middle and standing upright, sees a point ``p`` where its line of sight
crosses the plane through the middle at right angles to the view:
``b = |E|·(d·e_r, d·e_u)/(d·e_f)``, ``d = p − E``, the perspective projection of
Wikipedia's "3D projection" (``B_x = A_x·B_z/A_z``) with the picture plane at the
middle's distance, so that from the front eye the front outline is seen at its
own size. The reader walks round the wire (:func:`eye`) at the eye points'
distance, ``ψ`` round a vertical line through the middle from the front eye
(0°) to the back (180°), ``ε`` up or down. How far a picture is from an
outline (:func:`miss_m`): the largest difference, over the wire's
:data:`STEPS` points, between a point's distance from the picture's middle and
the outline's in its direction; within :data:`LOOKS_M` it is taken for the
outline. How far one may walk from the front eye and still see the front
outline so (:func:`window_deg`): stepped in :data:`WINDOW_STEP_DEG` and halved.

**The perception.** That the eye then sees a flat square and not the bent wire
is the eye's choice, not geometry's: Sugihara (2018, §2) notes that "the human
vision system prefers rectangular structures, and hence tries to interpret a
picture as an object that has as many 90-degree angles as possible", and his
ambiguous cylinders, seen once directly and once in a mirror (second prize of
the Best Illusion of the Year Contest 2016), are built on the same crossing of
two lines of sight. They are seen from afar, along two directions tilted
against each other; along one axis, the farther the two eye points, the deeper
the wire (``z`` grows with ``D``), and two views from infinitely far along one
line are one and the same.

**The exhibit's wire** (:class:`Wire`). A square 30 cm wide from the front, a
circle 30 cm across from the back, the eye points 1 m either side of the middle
(assumed: the museum's description names no sizes). The wire touches the middle
plane at the square's four side middles and comes 17.2 cm towards the front eye
behind its corners; it is 1.79 m long, half as long again as the square's
1.20 m round.

**What it leaves out.** Two eyes: each eye point is one eye, as through a
peephole; with both open, the depth would show. The wire's thickness, its
shine, the wire cylinder the museum's stands in, and how it is held. The eye's
own optics: a pinhole. Which way the eye takes a picture that fits neither
outline is not computed; the page measures only how far it is from each.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The outlines a side can show.
SHAPES = ("square", "circle", "triangle", "star")
#: The regular five-pointed star's inner corners, as a share of its outer:
#: cos 72°/cos 36°, the pentagram's (1/φ², φ the golden ratio).
STAR_INNER = math.cos(math.radians(72)) / math.cos(math.radians(36))
#: The wire's points, one each 0.5° of azimuth: every corner of the four
#: outlines lies on a whole degree, so each is one of them.
STEPS = 720
#: A picture within this of an outline, in the middle's plane, is taken for it.
LOOKS_M = 0.005
#: How finely :func:`window_deg` steps before it halves, and how often it halves.
WINDOW_STEP_DEG = 0.25
WINDOW_HALVINGS = 40
#: The engine's bounds: an outline's width, the eye points' distance from the
#: middle, how far up or down one may look.
WIDTH_M = (0.05, 0.40)
EYE_M = (0.4, 4.0)
MOST_UP_DEG = 60.0
#: The page's start: at the front eye, level with the axis.
START_AROUND_DEG = 0.0
START_UP_DEG = 0.0

Vec3 = tuple[float, float, float]
Vec2 = tuple[float, float]


@dataclass(frozen=True)
class Wire:
    #: What the front eye sees and what the back eye sees.
    front: str = "square"
    back: str = "circle"
    #: Their widths, in the middle plane.
    front_m: float = 0.30
    back_m: float = 0.30
    #: D: each eye point's distance from the middle, along the axis.
    eye_m: float = 1.0

    def __post_init__(self) -> None:
        for shape in (self.front, self.back):
            if shape not in SHAPES:
                raise ValueError("an outline is a square, a circle, a triangle or a star")
        for width in (self.front_m, self.back_m):
            if not (math.isfinite(width) and WIDTH_M[0] <= width <= WIDTH_M[1]):
                raise ValueError("an outline is 5 to 40 cm wide")
        if not (math.isfinite(self.eye_m) and EYE_M[0] <= self.eye_m <= EYE_M[1]):
            raise ValueError("the eye points are 0.4 to 4 m from the middle")


def corners(shape: str, width_m: float) -> tuple[tuple[float, float], ...]:
    """A polygon's corners as (angle, distance from the middle), anticlockwise
    from the first; none for the circle."""
    if shape == "circle":
        return ()
    if shape == "square":
        far = width_m / 2 * math.sqrt(2)
        return tuple((math.pi / 4 + k * math.pi / 2, far) for k in range(4))
    if shape == "triangle":
        far = width_m / math.sqrt(3)
        return tuple((math.pi / 2 + k * 2 * math.pi / 3, far) for k in range(3))
    if shape == "star":
        # The two lower points' corners stand ±18° below level: the width is 2·R·cos 18°.
        far = width_m / (2 * math.cos(math.radians(18)))
        return tuple((math.pi / 2 + k * math.pi / 5, far if k % 2 == 0 else far * STAR_INNER) for k in range(10))
    raise ValueError("an outline is a square, a circle, a triangle or a star")


def outline_m(shape: str, width_m: float, phi: float) -> float:
    """``ρ(φ)``: how far the outline is from its middle in the direction ``φ``
    (anticlockwise from the right, seen from the front)."""
    found = corners(shape, width_m)
    if not found:
        return width_m / 2
    n = len(found)
    step = 2 * math.pi / n
    past = (phi - found[0][0]) % (2 * math.pi)
    k = min(n - 1, int(past // step))
    alpha = past - k * step
    r_p, r_q = found[k][1], found[(k + 1) % n][1]
    return r_p * r_q * math.sin(step) / (r_p * math.sin(alpha) + r_q * math.sin(step - alpha))


def perimeter_m(shape: str, width_m: float) -> float:
    """The outline's length round: ``π·w`` for the circle, its sides for a polygon."""
    found = corners(shape, width_m)
    if not found:
        return math.pi * width_m
    points = [(r * math.cos(a), r * math.sin(a)) for a, r in found]
    return sum(math.dist(points[k], points[(k + 1) % len(points)]) for k in range(len(points)))


def point(w: Wire, phi: float) -> Vec3:
    """The wire's point at azimuth ``φ``: where the front eye's line of sight
    through its outline meets the back eye's through its own."""
    front = outline_m(w.front, w.front_m, phi)
    back = outline_m(w.back, w.back_m, phi)
    z = w.eye_m * (back - front) / (front + back)
    r = 2 * front * back / (front + back)
    return (r * math.cos(phi), r * math.sin(phi), z)


def azimuth(k: int) -> float:
    """The ``k``-th of the wire's :data:`STEPS` azimuths."""
    return 2 * math.pi * k / STEPS


def wire(w: Wire) -> list[Vec3]:
    """The wire's :data:`STEPS` points, a closed loop, from the right round
    anticlockwise as the front eye sees it."""
    return [point(w, azimuth(k)) for k in range(STEPS)]


def length_m(w: Wire) -> float:
    """The wire's length: its points joined by straight pieces, round the loop."""
    points = wire(w)
    return sum(math.dist(points[k], points[(k + 1) % STEPS]) for k in range(STEPS))


def _turn(around_deg: float, up_deg: float) -> None:
    if not (math.isfinite(around_deg) and -360 <= around_deg <= 360):
        raise ValueError("one walks at most once round, either way")
    if not (math.isfinite(up_deg) and abs(up_deg) <= MOST_UP_DEG):
        raise ValueError(f"one looks at most {MOST_UP_DEG:g}° up or down")


def eye(w: Wire, around_deg: float, up_deg: float) -> Vec3:
    """Where the reader's eye is: ``D`` from the middle, ``ψ`` round from the
    front eye towards the right, ``ε`` up."""
    _turn(around_deg, up_deg)
    psi, eps = math.radians(around_deg), math.radians(up_deg)
    return (
        w.eye_m * math.sin(psi) * math.cos(eps),
        w.eye_m * math.sin(eps),
        -w.eye_m * math.cos(psi) * math.cos(eps),
    )


def image(seen_from: Vec3, p: Vec3) -> Vec2:
    """``b = |E|·(d·e_r, d·e_u)/(d·e_f)``: where an upright pinhole eye at
    ``seen_from``, looking at the middle, sees ``p``, in the plane through the
    middle at right angles to its view."""
    dist = math.sqrt(seen_from[0] ** 2 + seen_from[1] ** 2 + seen_from[2] ** 2)
    f = (-seen_from[0] / dist, -seen_from[1] / dist, -seen_from[2] / dist)
    # Right: the vertical crossed with the view, (f_z, 0, −f_x), made a unit; up: the view crossed with it.
    side = math.hypot(f[2], f[0])
    r = (f[2] / side, 0.0, -f[0] / side)
    u = (f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0])
    d = (p[0] - seen_from[0], p[1] - seen_from[1], p[2] - seen_from[2])
    ahead = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]
    if ahead <= 0:
        raise ValueError("the point is not in front of the eye")
    return (
        dist * (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / ahead,
        dist * (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / ahead,
    )


def picture(w: Wire, around_deg: float, up_deg: float) -> list[Vec2]:
    """The wire as the reader's eye sees it, point by point."""
    seen_from = eye(w, around_deg, up_deg)
    return [image(seen_from, p) for p in wire(w)]


def miss_m(w: Wire, shape: str, width_m: float, around_deg: float, up_deg: float) -> float:
    """How far the picture is from an outline: the largest difference between
    a point's distance from the picture's middle and the outline's distance in
    that direction."""
    worst = 0.0
    for b in picture(w, around_deg, up_deg):
        worst = max(worst, abs(math.hypot(b[0], b[1]) - outline_m(shape, width_m, math.atan2(b[1], b[0]))))
    return worst


def window_deg(w: Wire) -> float | None:
    """How far round from the front eye, level, the picture stays within
    :data:`LOOKS_M` of the front outline: stepped until it is not, then the
    step halved; ``None`` if it stays so all the way round to the back."""

    def outside(around: float) -> bool:
        return miss_m(w, w.front, w.front_m, around, 0.0) > LOOKS_M

    k = 1
    while k * WINDOW_STEP_DEG <= 180 and not outside(k * WINDOW_STEP_DEG):
        k += 1
    if k * WINDOW_STEP_DEG > 180:
        return None
    lo, hi = (k - 1) * WINDOW_STEP_DEG, k * WINDOW_STEP_DEG
    for _ in range(WINDOW_HALVINGS):
        mid = (lo + hi) / 2
        if outside(mid):
            hi = mid
        else:
            lo = mid
    return lo


@dataclass(frozen=True)
class CylinderFigures:
    #: How far the wire comes towards the front eye and towards the back
    #: (its least and largest z), its depth between them, and the azimuth of
    #: its point nearest the front eye, in degrees.
    front_z_m: float
    back_z_m: float
    depth_m: float
    nearest_deg: float
    #: The wire's length, and the two outlines' lengths round.
    length_m: float
    front_perimeter_m: float
    back_perimeter_m: float
    #: How far round from the front eye the front outline still holds.
    window_deg: float | None


def figures(w: Wire) -> CylinderFigures:
    """The page's numbers for the wire ``w`` itself, wherever it is seen from."""
    zs = [p[2] for p in wire(w)]
    nearest = min(range(STEPS), key=lambda k: zs[k])
    return CylinderFigures(
        front_z_m=min(zs),
        back_z_m=max(zs),
        depth_m=max(zs) - min(zs),
        nearest_deg=math.degrees(azimuth(nearest)),
        length_m=length_m(w),
        front_perimeter_m=perimeter_m(w.front, w.front_m),
        back_perimeter_m=perimeter_m(w.back, w.back_m),
        window_deg=window_deg(w),
    )


@dataclass(frozen=True)
class CylinderView:
    #: How far the reader's picture is from the front and the back outline,
    #: and which outline it is taken for (the front's first), if either.
    front_miss_m: float
    back_miss_m: float
    looks: str | None


def view(w: Wire, around_deg: float, up_deg: float) -> CylinderView:
    """What the reader sees of ``w`` from ``ψ`` round and ``ε`` up: how far it
    is from each outline, and which it is taken for."""
    front_miss = miss_m(w, w.front, w.front_m, around_deg, up_deg)
    back_miss = miss_m(w, w.back, w.back_m, around_deg, up_deg)
    if front_miss <= LOOKS_M:
        looks: str | None = w.front
    elif back_miss <= LOOKS_M:
        looks = w.back
    else:
        looks = None
    return CylinderView(front_miss_m=front_miss, back_miss_m=back_miss, looks=looks)
