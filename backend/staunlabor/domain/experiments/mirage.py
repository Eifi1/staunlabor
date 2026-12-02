"""The floating image: two hollow mirrors face to face show a coin floating in
the opening of the upper one, solid to the eye and empty to the hand.

The exhibit is the toy sold as the "Mirage": two identical concave mirrors,
the upper one turned over onto the lower one, rim on rim, with a round hole
in the middle of the upper one. A coin lies on the bottom of the lower mirror.
Looking in from above, one sees the coin lying in the hole, at the very top,
as solid as a real one; the hand that reaches for it closes on nothing.

**Why the image is there.** Each mirror is a paraboloid, and each one's vertex
lies at the other's focus: the rims meet exactly where that holds. The coin at
the lower vertex is thus at the upper mirror's focus, so the upper mirror sends
its light down parallel to the axis (the parabola's reflective property), and
the lower mirror gathers that parallel light into its own focus, the upper
vertex, in the hole. Every ray from the middle of the coin that meets the upper
mirror meets again exactly there: a real image, light truly passing through
the place where the coin is seen.

**The model.** A section through the axis, in two dimensions: the lower mirror
``y = x²/(4f)``, the upper one ``y = d − x²/(4f)``, ``f`` the focal length of
both and ``d = f + lift`` the distance between the vertices (the rims meet at
``x = f·√2`` when the upper mirror lies on the lower, ``lift = 0``). A ray from
a point of the coin goes straight until it meets a mirror (where a line meets
a parabola: a quadratic, solved in the form that does not lose its small root),
is reflected about the mirror's normal there, and so on; it leaves through the
hole where it would meet the upper mirror closer to the axis than the hole's
edge, or through the gap between the rims when the upper mirror is lifted. The
rays from a point fan out evenly over the angles from it into the upper
mirror's span, hole and all. Where the rays that left through the hole after
two reflections bunch tightest (least squares over their lines) is the point's
image, the root mean square of their distances from it its blur; after four
reflections, a second image. The coin is a straight piece of the section
resting on the lower mirror by its two edges (a flat disc rests on its rim in
a bowl), and may be raised on a stand.

**What it leaves out.** The third dimension: the mirrors are round, and rays
that leave the section (skew rays) are not traced; by the axis's symmetry, a
point turned to the other side in every section through the axis is turned
half round about it. The light's brightness: the fan is even in angle, not in
the light a coin's face sends, and the mirrors' coating takes a share at every
reflection; the eye, which takes in only the rays that reach it; the light that
falls on the coin, and the coin's thickness.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Where the rims meet, in the focal length: x²/(4f) = f − x²/(4f) at x = f·√2.
RIM = math.sqrt(2)
#: Rays from a point for its image: enough that a coin's edge moved a hair
#: moves its image smoothly.
IMAGE_RAYS = 241
#: Reflections a ray may make before it is given up as trapped: rays from the
#: coin near the lower mirror's rim creep round it for dozens.
MAX_REFLECTIONS = 40
#: A hit closer than this, in the focal length, is the surface the ray leaves.
TOUCH = 1e-9
#: The rays the page's fan may have.
FAN_LEAST = 3
FAN_MOST = 41
#: The reflections of the image, and of the second image a lifted mirror shows.
FIRST = 2
SECOND = 4
#: How far out a coin may lie, its edge from the axis, in the rim's radius.
REACH = 0.8
#: Below this ``det`` over the count squared, the rays are as good as parallel
#: and meet nowhere.
PARALLEL = 1e-12


@dataclass(frozen=True)
class Mirage:
    #: Both mirrors' focal length: the toy Adhya and Noé measured, 3.175 inches.
    focal_m: float = 0.0806
    #: The hole's diameter in the upper mirror: theirs, 2.45 inches.
    hole_m: float = 0.0622
    #: How far the upper mirror is raised above where the rims meet.
    lift_m: float = 0.0

    def __post_init__(self) -> None:
        if not 0.02 <= self.focal_m <= 0.5:
            raise ValueError("the mirrors' focal length is 2 to 50 cm")
        # Wider than one and a half focal lengths, the hole leaves too little
        # of the upper mirror to send light down; narrower than a tenth, no
        # image fits in it.
        if not 0.1 * self.focal_m <= self.hole_m <= 1.5 * self.focal_m:
            raise ValueError("the hole is a tenth to one and a half focal lengths wide")
        if not 0 <= self.lift_m <= self.focal_m:
            raise ValueError("the upper mirror is lifted by at most a focal length")


@dataclass(frozen=True)
class Coin:
    #: Its middle's distance from the axis, to the right positive.
    x_m: float = 0.0
    #: Its diameter: a coin of 23 mm.
    width_m: float = 0.023
    #: How high a stand under it lifts it off the mirror.
    raised_m: float = 0.0


def rim_m(m: Mirage) -> float:
    """The mirrors' radius: where they meet when the upper one lies on the lower."""
    return RIM * m.focal_m


def height_m(m: Mirage) -> float:
    """From the lower vertex to the upper one: ``f + lift``."""
    return m.focal_m + m.lift_m


def bottom_y(m: Mirage, x: float) -> float:
    """The lower mirror: ``x²/(4f)``."""
    return x * x / (4 * m.focal_m)


def top_y(m: Mirage, x: float) -> float:
    """The upper mirror: ``d − x²/(4f)``."""
    return height_m(m) - x * x / (4 * m.focal_m)


def hole_rim_y(m: Mirage) -> float:
    """The height of the hole's edge: where the image floats above it, the hand reaches for it."""
    return top_y(m, m.hole_m / 2)


def _roots(a: float, b: float, c: float) -> tuple[float, ...]:
    """The real roots of ``a·t² + b·t + c``, ``a ≥ 0``, smaller first; the
    form that keeps a small root (``c/q``) exact, as a ray leaving a mirror has."""
    if a == 0.0:
        return () if b == 0.0 else (-c / b,)
    disc = b * b - 4 * a * c
    if disc < 0:
        return ()
    s = math.sqrt(disc)
    q = -0.5 * (b + s) if b >= 0 else -0.5 * (b - s)
    if q == 0.0:
        return (0.0,)
    r1, r2 = q / a, c / q
    return (r1, r2) if r1 <= r2 else (r2, r1)


def _first(m: Mirage, a: float, b: float, c: float) -> float:
    """The nearest root ahead of the ray, past the surface it leaves; infinite if none."""
    for t in _roots(a, b, c):
        if t > TOUCH * m.focal_m:
            return t
    return math.inf


@dataclass(frozen=True)
class Ray:
    #: Its way from straight up, to the right positive, rad.
    angle_rad: float
    #: Its path: the start, every reflection, its end (where it leaves through
    #: the hole or between the rims, or its last reflection), x and y apart.
    xs: tuple[float, ...]
    ys: tuple[float, ...]
    reflections: int
    #: "hole", "side" (out between the lifted rims) or "trapped".
    end: str
    #: Its way after its last reflection, a unit vector.
    out: tuple[float, float]


def inside(m: Mirage, x: float, y: float) -> bool:
    """Whether a point lies between the mirrors."""
    return abs(x) < rim_m(m) and bottom_y(m, x) - TOUCH * m.focal_m <= y <= top_y(m, x)


def trace(m: Mirage, x: float, y: float, angle_rad: float) -> Ray:
    """A ray from ``(x, y)`` between the mirrors, ``angle_rad`` from straight up,
    followed until it leaves or is given up."""
    if not inside(m, x, y):
        raise ValueError("a ray starts between the mirrors")
    f = m.focal_m
    c4 = 1 / (4 * f)
    d = height_m(m)
    w = rim_m(m)
    hole = m.hole_m / 2
    px, py = x, y
    ux, uy = math.sin(angle_rad), math.cos(angle_rad)
    xs, ys = [px], [py]
    k = 0
    end = "trapped"
    while k < MAX_REFLECTIONS:
        a = c4 * ux * ux
        t_bottom = _first(m, a, 2 * c4 * px * ux - uy, c4 * px * px - py)
        t_top = _first(m, a, 2 * c4 * px * ux + uy, c4 * px * px + py - d)
        t = min(t_bottom, t_top)
        t_side = (math.copysign(w, ux) - px) / ux if ux != 0 else math.inf
        if t_side <= t:
            # Past the rim before it meets a mirror: out through the gap.
            xs.append(px + t_side * ux)
            ys.append(py + t_side * uy)
            end = "side"
            break
        hx, hy = px + t * ux, py + t * uy
        xs.append(hx)
        ys.append(hy)
        if t_top < t_bottom and abs(hx) < hole:
            end = "hole"
            break
        # The normal of y = ±x²/(4f) + const: (∓x/(2f), 1); its sign does not
        # matter to the reflection.
        nx = -2 * c4 * hx if t_bottom <= t_top else 2 * c4 * hx
        norm = math.sqrt(nx * nx + 1)
        nx, ny = nx / norm, 1 / norm
        dot = ux * nx + uy * ny
        ux, uy = ux - 2 * dot * nx, uy - 2 * dot * ny
        px, py = hx, hy
        k += 1
    return Ray(angle_rad=angle_rad, xs=tuple(xs), ys=tuple(ys), reflections=k, end=end, out=(ux, uy))


def fan_angles(m: Mirage, x: float, y: float, n: int) -> list[float]:
    """``n`` ways from ``(x, y)``, evenly over the angles into the upper mirror's
    span from rim to rim, hole and all, each in the middle of its share."""
    if n < 1:
        raise ValueError("a fan has a ray at least")
    w = rim_m(m)
    up = top_y(m, w) - y
    lo, hi = math.atan2(-w - x, up), math.atan2(w - x, up)
    return [lo + (hi - lo) * (j + 0.5) / n for j in range(n)]


def fan(m: Mirage, x: float, y: float, n: int) -> tuple[Ray, ...]:
    return tuple(trace(m, x, y, angle) for angle in fan_angles(m, x, y, n))


@dataclass(frozen=True)
class Image:
    x: float
    y: float
    #: The root mean square of the rays' distances from it: its blur.
    spread_m: float
    #: The rays it is made of.
    rays: int


def image(rays: tuple[Ray, ...], reflections: int) -> Image | None:
    """Where the rays out through the hole after ``reflections`` reflections
    bunch tightest: the point nearest all their lines (least squares). None
    if fewer than two make it, if they are as good as parallel, or if the
    point lies behind a ray's last reflection (they spread from it: no real
    image)."""
    chosen = [r for r in rays if r.end == "hole" and r.reflections == reflections]
    if len(chosen) < 2:
        return None
    # Added one by one, as the port does: Python's ``sum`` compensates its
    # rounding (3.12 on), a loop in the browser does not.
    sxx = sxy = syy = bx = by = 0.0
    for r in chosen:
        px, py = r.xs[-2], r.ys[-2]
        ux, uy = r.out
        a, b, c = 1 - ux * ux, -ux * uy, 1 - uy * uy
        sxx += a
        sxy += b
        syy += c
        bx += a * px + b * py
        by += b * px + c * py
    det = sxx * syy - sxy * sxy
    if det <= PARALLEL * len(chosen) * len(chosen):
        return None
    ix = (syy * bx - sxy * by) / det
    iy = (sxx * by - sxy * bx) / det
    squares = 0.0
    for r in chosen:
        px, py = r.xs[-2], r.ys[-2]
        ux, uy = r.out
        if (ix - px) * ux + (iy - py) * uy < 0:
            return None
        off = (ix - px) * uy - (iy - py) * ux
        squares += off * off
    return Image(x=ix, y=iy, spread_m=math.sqrt(squares / len(chosen)), rays=len(chosen))


def image_of(m: Mirage, x: float, y: float, reflections: int = FIRST) -> Image | None:
    """A point's image, from ``IMAGE_RAYS`` rays."""
    return image(fan(m, x, y, IMAGE_RAYS), reflections)


def coin_points(m: Mirage, coin: Coin) -> tuple[tuple[float, float], tuple[float, float], tuple[float, float]]:
    """The coin's left edge, middle and right edge: resting on the lower
    mirror by its edges, a chord of it, lifted by the stand."""
    if not 0.005 <= coin.width_m <= m.focal_m / 2:
        raise ValueError("a coin is 5 mm to half a focal length wide")
    if not abs(coin.x_m) + coin.width_m / 2 <= REACH * rim_m(m):
        raise ValueError("the coin lies on the lower mirror, well inside its rim")
    if not 0 <= coin.raised_m <= m.focal_m / 2:
        raise ValueError("the stand is at most half a focal length high")
    half = coin.width_m / 2
    left = (coin.x_m - half, bottom_y(m, coin.x_m - half) + coin.raised_m)
    right = (coin.x_m + half, bottom_y(m, coin.x_m + half) + coin.raised_m)
    middle = (coin.x_m, (left[1] + right[1]) / 2)
    return left, middle, right


def mirror_image_y(m: Mirage, y: float) -> float | None:
    """A point on the axis ``y`` above the lower vertex, imaged by the mirror
    equation ``1/s + 1/s' = 1/f`` twice, the upper mirror first: near the
    axis only (paraxial). At the upper mirror's focus its light comes down
    parallel and meets at the lower one's; None where it leaves the lower
    mirror parallel and meets nowhere."""
    f = m.focal_m
    s1 = height_m(m) - y
    if s1 == f:
        return f
    s1i = s1 * f / (s1 - f)
    s2 = height_m(m) - s1i
    if s2 == f:
        return None
    return s2 * f / (s2 - f)


@dataclass(frozen=True)
class MirageFigures:
    #: The middle of the coin's image, after two reflections; None if it has none.
    image_x_m: float | None
    image_y_m: float | None
    #: How far the image's middle floats above the hole's edge (below: negative).
    above_hole_m: float | None
    #: The image's width over the coin's, from left to right: −1 is as wide,
    #: turned round. None unless both edges have an image.
    magnification: float | None
    #: The blur of the middle's image.
    spread_m: float | None
    #: The share of the middle's rays (``IMAGE_RAYS``) that make its image.
    share: float
    #: The middle's second image, after four reflections: its height above
    #: the hole's edge, and its rays' share; None if there is none.
    second_above_hole_m: float | None
    second_share: float
    #: The image by the mirror equation, near the axis: its height above the hole's edge.
    mirror_above_hole_m: float | None


def figures(m: Mirage, coin: Coin) -> MirageFigures:
    left, middle, right = coin_points(m, coin)
    rays = fan(m, *middle, IMAGE_RAYS)
    first = image(rays, FIRST)
    second = image(rays, SECOND)
    edges = image_of(m, *left), image_of(m, *right)
    rim = hole_rim_y(m)
    paraxial = mirror_image_y(m, middle[1])
    return MirageFigures(
        image_x_m=first.x if first else None,
        image_y_m=first.y if first else None,
        above_hole_m=first.y - rim if first else None,
        magnification=(edges[1].x - edges[0].x) / (right[0] - left[0]) if edges[0] and edges[1] else None,
        spread_m=first.spread_m if first else None,
        share=(first.rays if first else 0) / IMAGE_RAYS,
        second_above_hole_m=second.y - rim if second else None,
        second_share=(second.rays if second else 0) / IMAGE_RAYS,
        mirror_above_hole_m=paraxial - rim if paraxial is not None else None,
    )
