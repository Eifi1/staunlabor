"""The corner reflector: three mirrors at right angles, like the inside corner
of a box, send light back the way it came, however the corner is turned.

**The reversal** (:func:`reflect`). A mirror turns a ray's direction ``d`` into
``d − 2(d·n)n``, ``n`` its normal: it reverses the part along ``n`` and keeps
the rest. With the corner's three normals as the axes, the three reflections
reverse the three components one by one, ``[a, b, c] → [−a, b, c] →
[−a, −b, c] → [−a, −b, −c]``, in whatever order the ray meets them (English
Wikipedia, "Corner reflector" and "Retroreflector"). In a plane, two mirrors at
right angles do the same for two components (its "roof mirror").

**The part of the opening that returns light** (:func:`efficiency`). Unfolded
in the three mirrors, a ray is a straight line through the corner and its
image turned through the vertex; it comes back only if it meets all three
mirrors, that is if its line passes through the corner and through that image
(derived; Eckhardt's "simple model", *Appl. Opt.* 10, 1559, 1971, whose
abstract names the effective aperture and the angular errors, was not read
beyond it). Projected along the light, the opening and its image turned
through the vertex overlap in the part that returns light: for a triangular
opening seen head-on a hexagon of two thirds (US patent 11,124,932: the dead
corners are "one-third of the triangular aperture"), for the three square
mirrors of a box corner the whole hexagon, for a round opening the lens of two
circles, Degnan's ``η(θ)`` (his SLR school slides, 2019, slide 20). The share
returned, ``η``, is that overlap over the opening seen head-on, times
``cos θ`` for the beam's own cross-section; the brightness in the middle of
the returned beam goes as ``η²`` (the same slide).

**Glass** (:func:`inside_dir`, :func:`tir_limit_deg`). A solid corner, a
prism behind a flat front face, bends the light towards its axis as it enters
(Snell's law, ``sin θ = n·sin θ_ref``) and back as it leaves, and reflects by
total internal reflection: at each face the ray's angle to the normal must be
more than the critical angle, ``arcsin(1/n)`` (English Wikipedia, "Total
internal reflection"). Every ray meets each face at the same angle, whatever
the order, so past a tilt that depends on the direction the whole corner
"leaks" (Degnan: beyond 17° for fused silica). The bicycle reflector's
element is a triangular prism of PMMA, 1.4905 (English Wikipedia,
"Poly(methyl methacrylate)"); the Moon's are round cubes of fused silica,
1.455 (Degnan), 3.8 cm across (Murphy, *Rep. Prog. Phys.* 76, 076901, 2013).

**Angle errors** (:func:`beams`). If each of the three angles between the
mirrors is ``90° + δ``, the six orders in which a ray can meet them send it
back in six directions, each ``(4/3)·√6·n·δ ≈ 3.27·n·δ`` off the way back
(Degnan, slide 29; Yoder, *J. Opt. Soc. Am.* 48, 496, 1958: at most "3.26θ"
for mirrors, "3.26 Nθ" for a prism). The engine traces the six exactly. A
bicycle reflector wants this: the driver's eye is not at the headlamp (English
Wikipedia, "Retroreflector": an observation angle of 0.2° at about 800 feet;
German Wikipedia, "Retroreflektor": eyes about 1 m from the lamp, a spread of
about 1°).

**Diffraction and the Moon** (:func:`figures`). Even a perfect corner sends
the light back in a cone: its central disc reaches the first dark ring at
``sin θ = 3.8317/π · λ/D`` (English Wikipedia, "Airy disk"). Light takes
``2L/c`` there and back; at the Moon's mean distance, 385,000.6 km (Murphy),
2.57 s.

**The exhibit's corner** (:data:`KINDS`): three square mirrors, 30 cm a side
(assumed: the museum's description gives no size), lit with green light,
550 nm. The bicycle's prism 3 mm across (assumed). The page starts with the
lamp 20° off the corner's axis, 50 m away, the driver's eye 0.85 m above the
lamp: Wikipedia's 0.2° at 800 feet.

**What it leaves out.** The light lost at the mirrors (no mirror reflects all
of it) and at the glass's front face; what glass does beyond its total
reflection's limit (it reflects in part, and that part is not computed);
colour; polarisation, which the glass's reflections turn; the shape of each
returned beam (the six beams are drawn as their directions with the
diffraction disc of the whole opening); a reflector of many small corners
turned different ways, which fills a ring with light rather than six spots;
the Earth's motion during the Moon's 2.6 s.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

Vec = tuple[float, float, float]
Point = tuple[float, float]

#: Refractive indices: PMMA at 589.3 nm, fused silica at 532 nm (Degnan).
PMMA_N = 1.4905
SILICA_N = 1.455
#: The speed of light, m/s, and the Moon's mean distance, centre to centre (Murphy).
LIGHT_M_S = 299_792_458.0
MOON_M = 385_000.6e3
#: The first zero of the Bessel function J₁: the Airy disc's first dark ring.
J1_ZERO = 3.831705970207512
#: Wikipedia's observation angle: 0.2° for a reflector about 800 feet ahead.
OBSERVATION_DEG = 0.2
OBSERVATION_FT = 800.0
FOOT_M = 0.3048
#: How many points draw a round opening.
CIRCLE_POINTS = 96
#: The engine's bounds: tilt, angle error, distance and the eye's height.
MOST_TILT_DEG = 89.0
MOST_ERROR_ARCMIN = 60.0
DISTANCE_M = (1.0, 1000.0)
MOST_EYE_M = 5.0

#: The corner's axis, and two directions across it: towards mirror 1's normal, and a quarter turn on.
AXIS: Vec = (1 / math.sqrt(3), 1 / math.sqrt(3), 1 / math.sqrt(3))
ACROSS_U: Vec = (2 / math.sqrt(6), -1 / math.sqrt(6), -1 / math.sqrt(6))
ACROSS_V: Vec = (0.0, 1 / math.sqrt(2), -1 / math.sqrt(2))
#: The six orders in which a ray can meet the three mirrors.
ORDERS: tuple[tuple[int, int, int], ...] = tuple(itertools.permutations(range(3)))  # type: ignore[assignment]


@dataclass(frozen=True)
class Kind:
    #: The opening seen along the axis: the box corner's hexagon, a triangle or a circle.
    shape: str
    #: 1 for mirrors in air; a solid prism's refractive index.
    index: float
    #: D: across the opening, for diffraction.
    across_m: float
    #: λ: the light.
    wavelength_m: float


#: The exhibit's mirrors, a bicycle reflector's prism, a reflector on the Moon.
KINDS: dict[str, Kind] = {
    "mirrors": Kind("square", 1.0, 0.3, 550e-9),
    "prism": Kind("triangle", PMMA_N, 0.003, 550e-9),
    "moon": Kind("circle", SILICA_N, 0.038, 532e-9),
}

#: The driver's eye above the headlamp: 800 feet · tan 0.2°, 0.85 m.
EYE_M = OBSERVATION_FT * FOOT_M * math.tan(math.radians(OBSERVATION_DEG))


@dataclass(frozen=True)
class Corner:
    #: Which corner: the exhibit's mirrors, a bicycle's prism, the Moon's.
    kind: str = "mirrors"
    #: How far the lamp is off the corner's axis, outside the glass.
    tilt_deg: float = 20.0
    #: Which way: 0° towards mirror 1's normal.
    turn_deg: float = 0.0
    #: δ: each of the three angles between the mirrors is 90° + δ.
    error_arcmin: float = 0.0
    #: The lamp's distance (the Moon's own for the Moon's corner).
    distance_m: float = 50.0
    #: The driver's eye above the lamp.
    eye_m: float = round(EYE_M, 2)

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError("the corner is the exhibit's mirrors, a bicycle's prism or the Moon's")
        if not (math.isfinite(self.tilt_deg) and 0 <= self.tilt_deg <= MOST_TILT_DEG):
            raise ValueError(f"the lamp is 0° to {MOST_TILT_DEG:g}° off the axis")
        if not math.isfinite(self.turn_deg):
            raise ValueError("the lamp's turn is a finite angle")
        if not (math.isfinite(self.error_arcmin) and 0 <= self.error_arcmin <= MOST_ERROR_ARCMIN):
            raise ValueError(f"the angle error is 0′ to {MOST_ERROR_ARCMIN:g}′")
        low, high = DISTANCE_M
        if not (math.isfinite(self.distance_m) and low <= self.distance_m <= high):
            raise ValueError(f"the lamp is {low:g} m to {high:g} m away")
        if not (math.isfinite(self.eye_m) and 0 <= self.eye_m <= MOST_EYE_M):
            raise ValueError(f"the eye is 0 m to {MOST_EYE_M:g} m above the lamp")


# ── vectors ───────────────────────────────────────────────────────────────────


def _dot(a: Vec, b: Vec) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _add(a: Vec, b: Vec, k: float = 1.0) -> Vec:
    return (a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2])


def _scale(a: Vec, k: float) -> Vec:
    return (k * a[0], k * a[1], k * a[2])


def _cross(a: Vec, b: Vec) -> Vec:
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _unit(a: Vec) -> Vec:
    return _scale(a, 1 / math.sqrt(_dot(a, a)))


def angle_rad(a: Vec, b: Vec) -> float:
    """The angle between two directions, accurate when it is tiny."""
    c = _cross(a, b)
    return math.atan2(math.sqrt(_dot(c, c)), _dot(a, b))


def reflect(d: Vec, n: Vec) -> Vec:
    """``d − 2(d·n)n``: a ray's direction after a mirror of unit normal ``n``."""
    return _add(d, n, -2 * _dot(d, n))


def refract(d: Vec, n: Vec, n_from: float, n_to: float) -> Vec | None:
    """Snell's law in vector form: ``d`` crossing a face whose unit normal
    ``n`` points back against it, from index ``n_from`` into ``n_to``; ``None``
    where it is totally reflected."""
    r = n_from / n_to
    c = -_dot(d, n)
    k = 1 - r * r * (1 - c * c)
    if k < 0:
        return None
    return _add(_scale(d, r), n, r * c - math.sqrt(k))


def lamp_dir(tilt_deg: float, turn_deg: float) -> Vec:
    """``s``: the unit direction from the corner to the lamp, ``tilt_deg`` off
    the axis, turned ``turn_deg`` about it from mirror 1's side."""
    t, p = math.radians(tilt_deg), math.radians(turn_deg)
    across = _add(_scale(ACROSS_U, math.cos(p)), ACROSS_V, math.sin(p))
    return _add(_scale(AXIS, math.cos(t)), across, math.sin(t))


def inside_dir(c: Corner) -> Vec | None:
    """The light's direction in the corner: the lamp's, or in a prism bent at its
    front face (square to the axis); ``None`` past grazing."""
    d = _scale(lamp_dir(c.tilt_deg, c.turn_deg), -1)
    n = KINDS[c.kind].index
    return d if n == 1 else refract(d, AXIS, 1.0, n)


def mirror_normals(error_arcmin: float) -> tuple[Vec, Vec, Vec]:
    """The three mirrors' unit normals, into the corner, each two at ``−cos(90° + δ)``:
    ``nᵢ = a·eᵢ + b·(1, 1, 1)`` with ``a² = 1 − sin δ``."""
    g = math.sin(math.radians(error_arcmin / 60))
    a = math.sqrt(1 - g)
    b = (-a + math.sqrt(a * a + 3 * g)) / 3
    e = ((1.0, 0.0, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0))
    return tuple(_add(_scale(ei, a), (b, b, b)) for ei in e)  # type: ignore[return-value]


# ── the opening in the plane across the axis ────────────────────────────────


def _plane(p: Vec, d: Vec) -> Point:
    """``p`` carried along ``d`` to the plane through the vertex across the axis."""
    q = _add(p, d, -_dot(p, AXIS) / _dot(d, AXIS))
    return (_dot(q, ACROSS_U), _dot(q, ACROSS_V))


def _cube(shape: str) -> tuple[Vec, ...]:
    if shape == "square":
        return tuple((float(x), float(y), float(z)) for x in (0, 1) for y in (0, 1) for z in (0, 1))
    return ((0.0, 0.0, 0.0), (1.0, 0.0, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0))


#: How close to a clipping line a corner counts as on it, in the box's edges.
ON_EDGE = 1e-12
#: The front face's height above the vertex and the round opening's radius
#: (the circle in the triangle x + y + z = 1, edge 1 of the box).
FRONT_H = 1 / math.sqrt(3)
CIRCLE_R = 1 / math.sqrt(6)


def _hull(points: list[Point]) -> list[Point]:
    """The convex hull, counter-clockwise (Andrew's monotone chain)."""
    pts = sorted(set(points))

    def turn(o: Point, a: Point, b: Point) -> float:
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower: list[Point] = []
    upper: list[Point] = []
    for p in pts:
        while len(lower) >= 2 and turn(lower[-2], lower[-1], p) <= 1e-15:
            lower.pop()
        lower.append(p)
    for p in reversed(pts):
        while len(upper) >= 2 and turn(upper[-2], upper[-1], p) <= 1e-15:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


def outline(kind: str, d: Vec) -> list[Point]:
    """The opening carried along the light ``d`` (inside the glass) to the plane
    through the vertex: the box's hexagon, the triangle, or the circle drawn
    with :data:`CIRCLE_POINTS` points; counter-clockwise."""
    shape = KINDS[kind].shape
    if shape != "circle":
        return _hull([_plane(v, d) for v in _cube(shape)])
    cx, cy = _plane(_scale(AXIS, FRONT_H), d)
    step = 2 * math.pi / CIRCLE_POINTS
    return [(cx + CIRCLE_R * math.cos(k * step), cy + CIRCLE_R * math.sin(k * step)) for k in range(CIRCLE_POINTS)]


def _clip_half(poly: list[Point], a: float, b: float, c: float) -> list[Point]:
    """What of a polygon lies where ``a·x + b·y + c ≥ 0`` (Sutherland–Hodgman).
    A corner within :data:`ON_EDGE` of the line counts as on it: an opening
    clipped by its own image (the box's hexagon or the circle head-on) has every
    corner on an edge, and rounding alone would decide which corners stay."""
    out: list[Point] = []
    for k, p in enumerate(poly):
        q = poly[(k + 1) % len(poly)]
        fp, fq = a * p[0] + b * p[1] + c, a * q[0] + b * q[1] + c
        if fp >= -ON_EDGE:
            out.append(p)
        if (fp >= -ON_EDGE) != (fq >= -ON_EDGE):
            s = fp / (fp - fq)
            out.append((p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])))
    return out


def _clip(poly: list[Point], by: list[Point]) -> list[Point]:
    """``poly`` inside the convex counter-clockwise polygon ``by``."""
    for k, p in enumerate(by):
        if not poly:
            break
        q = by[(k + 1) % len(by)]
        poly = _clip_half(poly, p[1] - q[1], q[0] - p[0], p[0] * q[1] - p[1] * q[0])
    return poly


def area(poly: list[Point]) -> float:
    """The shoelace formula."""
    n = len(poly)
    return abs(sum(poly[k][0] * poly[(k + 1) % n][1] - poly[(k + 1) % n][0] * poly[k][1] for k in range(n))) / 2


def lights_all(d: Vec | None) -> bool:
    """Whether light along ``d`` reaches all three mirrors' faces at all."""
    return d is not None and all(x < 0 for x in d)


def returned(kind: str, d: Vec | None) -> list[Point]:
    """The part of the opening that returns light along ``d``: the opening and
    its image turned through the vertex, overlapping."""
    if not lights_all(d):
        return []
    shape = outline(kind, d)  # type: ignore[arg-type]
    return _clip(shape, [(-x, -y) for x, y in shape])


def head_on_area(kind: str) -> float:
    """The opening's area seen along the axis: √3 for the box corner's hexagon,
    √3/2 for the triangle, π/6 for the circle."""
    shape = KINDS[kind].shape
    return {"square": math.sqrt(3), "triangle": math.sqrt(3) / 2, "circle": math.pi * CIRCLE_R**2}[shape]


def efficiency_of(kind: str, tilt_deg: float, turn_deg: float) -> float:
    """``η``: the share of the light falling on the opening head-on that comes
    back at this tilt; for the circle Degnan's two-circle lens in closed form,
    ``(2/π)(arccos u − u·√(1 − u²))·cos θ``, ``u = √2·tan θ_ref``."""
    d = inside_dir(Corner(kind=kind, tilt_deg=tilt_deg, turn_deg=turn_deg))
    if not lights_all(d):
        return 0.0
    cos_t = math.cos(math.radians(tilt_deg))
    if KINDS[kind].shape == "circle":
        u = math.sqrt(2) * math.tan(angle_rad(_scale(d, -1), AXIS))  # type: ignore[arg-type]
        return 0.0 if u >= 1 else 2 / math.pi * (math.acos(u) - u * math.sqrt(1 - u * u)) * cos_t
    return area(returned(kind, d)) * cos_t / head_on_area(kind)


def tir_limit_deg(kind: str, turn_deg: float) -> float | None:
    """The tilt, in this direction, past which a prism's total reflection fails
    at one face: where the largest component of the light inside reaches
    ``cos θ_c = √(1 − 1/n²)``. ``None`` for mirrors, and where it never fails."""
    n = KINDS[kind].index
    if n == 1:
        return None
    p = math.radians(turn_deg)
    w = max(math.cos(p) * ACROSS_U[i] + math.sin(p) * ACROSS_V[i] for i in range(3))
    reach, phi = math.sqrt(1 / 3 + w * w), math.atan(w * math.sqrt(3))
    limit = math.sqrt(1 - 1 / (n * n))
    if limit >= reach:
        return None
    s = n * math.sin(phi - math.acos(limit / reach))
    return math.degrees(math.asin(s)) if s < 1 else None


def tir_holds(c: Corner) -> bool:
    """Whether total reflection holds at all three faces (always for mirrors)."""
    n = KINDS[c.kind].index
    d = inside_dir(c)
    return n == 1 or (d is not None and max(abs(x) for x in d) < math.sqrt(1 - 1 / (n * n)))


# ── the six beams ────────────────────────────────────────────────────────────


def _screen(s: Vec) -> tuple[Vec, Vec]:
    """Two directions across the way back ``s``: sideways, and up (the eye's side)."""
    up = _unit(_add(ACROSS_V, s, -_dot(ACROSS_V, s)))
    return _cross(up, s), up


def _order_share(poly: list[Point], d: Vec, order: tuple[int, int, int]) -> float:
    """The area of ``poly`` whose rays meet the mirrors in ``order``: a ray from
    ``x·u + y·v`` meets mirror ``i`` after ``pᵢ/|dᵢ|``, so each "before" is a
    half-plane through the vertex."""
    for first, then in ((order[0], order[1]), (order[1], order[2])):
        a = ACROSS_U[then] / -d[then] - ACROSS_U[first] / -d[first]
        b = ACROSS_V[then] / -d[then] - ACROSS_V[first] / -d[first]
        poly = _clip_half(poly, a, b, 0.0)
        if not poly:
            return 0.0
    return area(poly)


@dataclass(frozen=True)
class Beam:
    #: The mirrors in the order the ray meets them (0, 1, 2).
    order: tuple[int, int, int]
    #: The share of the returned light that takes this order.
    share: float
    #: How far it is off the way back.
    deviation_rad: float
    #: Where it lands beside the lamp, at the lamp's distance: sideways and up, m.
    side_m: float
    up_m: float


def distance_of(c: Corner) -> float:
    """The lamp's distance: the Moon's for the Moon's corner."""
    return MOON_M if c.kind == "moon" else c.distance_m


def _exits(c: Corner) -> list[tuple[tuple[int, int, int], Vec]]:
    """Each order of the three mirrors (their angles ``90° + δ``) traced
    exactly, refracted out of a prism: the direction each leaves in; none where
    the light does not reach the mirrors or a beam is held in the glass."""
    d = inside_dir(c)
    if not lights_all(d):
        return []
    normals = mirror_normals(c.error_arcmin)
    n = KINDS[c.kind].index
    out: list[tuple[tuple[int, int, int], Vec]] = []
    for order in ORDERS:
        x: Vec | None = d
        for i in order:
            x = reflect(x, normals[i])  # type: ignore[arg-type]
        if n != 1:
            x = refract(x, _scale(AXIS, -1), n, 1.0)  # type: ignore[arg-type]
        if x is None:
            return []
        out.append((order, x))
    return out


def beams(c: Corner) -> tuple[Beam, ...]:
    """The six beams: each order's direction off the way back, its share of the
    returned light, and where it lands beside the lamp."""
    exits = _exits(c)
    if not exits:
        return ()
    d = inside_dir(c)
    s = lamp_dir(c.tilt_deg, c.turn_deg)
    back = returned(c.kind, d)
    whole = area(back)
    side, up = _screen(s)
    out: list[Beam] = []
    for order, x in exits:
        share = _order_share(back, d, order) / whole if whole > 0 else 0.0  # type: ignore[arg-type]
        along = distance_of(c) / _dot(x, s)
        out.append(Beam(order, share, angle_rad(x, s), _dot(x, side) * along, _dot(x, up) * along))
    return tuple(out)


def mean_deviation_rad(c: Corner) -> float:
    """``γ``: the six beams' mean angle off the way back."""
    exits = _exits(c)
    s = lamp_dir(c.tilt_deg, c.turn_deg)
    return sum(angle_rad(x, s) for _, x in exits) / len(exits) if exits else 0.0


def needed_error_arcmin(c: Corner) -> float | None:
    """The angle error that turns the six beams, on average, as far off the way
    back as the eye is: halving between none and the engine's most; ``None``
    where even that is too little or the light does not come back."""
    target = math.atan2(c.eye_m, distance_of(c)) if c.kind != "moon" else 0.0

    def gap(e: float) -> float:
        return mean_deviation_rad(Corner(c.kind, c.tilt_deg, c.turn_deg, e, c.distance_m, c.eye_m)) - target

    if not _exits(c) or gap(MOST_ERROR_ARCMIN) < 0:
        return None
    low, high = 0.0, MOST_ERROR_ARCMIN
    for _ in range(60):
        mid = (low + high) / 2
        low, high = (mid, high) if gap(mid) < 0 else (low, mid)
    return (low + high) / 2


# ── a ray's path, for the drawing ────────────────────────────────────────────

#: Where the drawing's rays start and end: this far from the vertex along the axis.
RAY_START = 2.0


def _in_face(kind: str, y: Vec, i: int) -> bool:
    """Whether the point ``y`` on mirror ``i``'s plane lies on the mirror."""
    others = [y[k] for k in range(3) if k != i]
    shape = KINDS[kind].shape
    if shape == "square":
        return all(-1e-12 <= v <= 1 + 1e-12 for v in others)
    inside = all(v >= -1e-12 for v in others) and sum(others) <= 1 + 1e-12
    if shape == "triangle":
        return inside
    off = _add(y, AXIS, -_dot(y, AXIS))
    return inside and _dot(off, off) <= CIRCLE_R**2 + 1e-12


@dataclass(frozen=True)
class RayPath:
    #: The corners of the ray's path, the vertex at the origin, the box's edge 1.
    points: tuple[Vec, ...]
    #: How many mirrors it met, and whether it went back along its way.
    hits: int
    back: bool


def _next_hit(kind: str, x: Vec, d: Vec, solid: bool) -> tuple[float, int | None]:
    """How far along ``d`` the ray goes next, and the mirror it meets there
    (``None``: it leaves, through the front face out of a prism)."""
    best: tuple[float, int | None] = (math.inf, None)
    for i in range(3):
        if d[i] < 0:
            t = -x[i] / d[i]
            if 1e-12 < t < best[0] and _in_face(kind, _add(x, d, t), i):
                best = (t, i)
    if solid and _dot(d, AXIS) > 0:
        t_front = (FRONT_H - _dot(x, AXIS)) / _dot(d, AXIS)
        if t_front < best[0]:
            best = (t_front, None)
    return best


def _flip(v: Vec, i: int) -> Vec:
    """A mirror at right angles reverses one component."""
    return (-v[0] if i == 0 else v[0], -v[1] if i == 1 else v[1], -v[2] if i == 2 else v[2])


def ray_path(c: Corner, x: float, y: float) -> RayPath:
    """The ray that crosses the plane across the axis at ``(x, y)`` (in the
    corner's frame, along the light inside): from the lamp's side, mirror by
    mirror, out again. Mirrors at right angles: the angle error is far too small
    to draw."""
    d = inside_dir(c)
    if d is None:
        return RayPath((), 0, False)
    n = KINDS[c.kind].index
    solid = n != 1
    top = FRONT_H if solid else RAY_START
    entry = _add(_add(_scale(ACROSS_U, x), ACROSS_V, y), d, top / _dot(d, AXIS))
    points: list[Vec] = []
    if solid:
        outside = _scale(lamp_dir(c.tilt_deg, c.turn_deg), -1)
        points.append(_add(entry, outside, (RAY_START - top) / _dot(outside, AXIS)))
    points.append(entry)
    here, way, hits = entry, d, 0
    while hits < 3:
        t, mirror = _next_hit(c.kind, here, way, solid)
        if mirror is None:
            break
        here = _add(here, way, t)
        # On an edge two mirrors meet the ray at once, and both turn it.
        for k in range(3):
            if k == mirror or (abs(here[k]) <= 1e-12 and way[k] < 0):
                way = _flip(way, k)
                hits += 1
        points.append(here)
    points.extend(_leave(here, way, n))
    return RayPath(tuple(points), hits, hits == 3)


def _leave(here: Vec, way: Vec, n: float) -> list[Vec]:
    """The rest of the ray's way out: past a mirror's edge into the dark, or up
    and out, bent at a prism's front face (held in by it where it reflects)."""
    rise = _dot(way, AXIS)
    if rise <= 0:
        return [_add(here, way, 1.0)]
    if n == 1:
        return [_add(here, way, (RAY_START - _dot(here, AXIS)) / rise)]
    front = _add(here, way, (FRONT_H - _dot(here, AXIS)) / rise)
    out = refract(way, _scale(AXIS, -1), n, 1.0)
    if out is None:
        return [front]
    return [front, _add(front, out, (RAY_START - FRONT_H) / _dot(out, AXIS))]


# ── the page's figures ───────────────────────────────────────────────────────


def airy_rad(kind: str) -> float:
    """The returned beam's first dark ring: ``sin θ₁ = (3.8317/π)·λ/D``."""
    k = KINDS[kind]
    return math.asin(J1_ZERO / math.pi * k.wavelength_m / k.across_m)


def round_trip_s(distance_m: float) -> float:
    """``t = 2L/c``: to the reflector and back."""
    return 2 * distance_m / LIGHT_M_S


@dataclass(frozen=True)
class CatseyeFigures:
    #: η, and η²: the share of the light returned and the brightness in the returned beam's middle.
    efficiency: float
    peak: float
    #: θ_ref: the light's angle to the axis inside the corner (the tilt itself for mirrors).
    inside_deg: float
    #: Whether total reflection holds, and the tilt in this direction past which it fails.
    tir: bool
    tir_limit_deg: float | None
    #: γ: the six beams' mean angle off the way back, and how far from the lamp they land.
    deviation_deg: float
    ring_m: float
    #: The eye's angle from the lamp, seen from the reflector, and the error that reaches it.
    observation_deg: float
    needed_arcmin: float | None
    #: The lamp's distance, the diffraction disc's diameter there and the light's time there and back.
    distance_m: float
    airy_m: float
    round_trip_s: float


def figures(c: Corner) -> CatseyeFigures:
    """The page's numbers for the corner ``c``."""
    d = inside_dir(c)
    eff = efficiency_of(c.kind, c.tilt_deg, c.turn_deg)
    gamma = mean_deviation_rad(c)
    far = distance_of(c)
    inside = c.tilt_deg if d is None else math.degrees(angle_rad(_scale(d, -1), AXIS))
    return CatseyeFigures(
        efficiency=eff,
        peak=eff * eff,
        inside_deg=inside,
        tir=tir_holds(c),
        tir_limit_deg=tir_limit_deg(c.kind, c.turn_deg),
        deviation_deg=math.degrees(gamma),
        ring_m=far * math.tan(gamma),
        observation_deg=0.0 if c.kind == "moon" else math.degrees(math.atan2(c.eye_m, far)),
        needed_arcmin=needed_error_arcmin(c),
        distance_m=far,
        airy_m=2 * far * math.tan(airy_rad(c.kind)),
        round_trip_s=round_trip_s(far),
    )
