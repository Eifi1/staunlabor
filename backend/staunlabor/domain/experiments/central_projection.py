"""One shadow for every triangle (the page ``triangles``): a point lamp, a wall
with a pattern of equilateral triangles, and a cardboard triangle of any shape
held between them, whose shadow is to cover one of the wall's triangles exactly.

**The light** (:func:`shadow`). A point lamp ``H`` from the wall; a point ``z``
from the lamp along the wall's normal, ``(x, y)`` across it, throws its shadow
at ``(x, y)·H/z``: the German Wikipedia's "Zentralprojektion" (§Projektionsformeln,
``x̄/(1 − z̄/d)`` with ``z̄`` measured from the wall, ``d`` the lamp's distance).
Lines stay lines; lengths, their ratios and angles do not, only the cross-ratio
of four points on a line (:func:`cross_ratio`; Wikipedia's "Cross-ratio").

**The target** (:func:`targets`, :func:`rays`). The wall's triangle in front of
the lamp: side ``s`` = 40 cm, its middle at the foot of the lamp's
perpendicular, one corner up, the others lower left and lower right. The light
to its three corners is a three-sided pyramid; any triangle whose corners lie on
its three edges, between the lamp and the wall, throws exactly that shadow.

**The pose** (:func:`solve`, :func:`poses`). So the triangle's corners must lie
``s₁, s₂, s₃`` from the lamp along the three edges, with its sides ``a, b, c``
between them: by the law of cosines ``s₂² + s₃² − 2s₂s₃·cos α = a²`` and its
two twins, the perspective-three-point problem (Wikipedia's
"Perspective-n-Point", §P3P; Haralick, Lee, Ottenberg & Nölle 1994, eqs. 1–3,
after Grunert 1841, whose quartic has "as many as four real roots"). It is
solved by walking round its third equation: with ``φ`` the angle at the first
corner in the triangle lamp–first–second corner, ``s₁ = c·sin(φ + γ)/sin γ``,
``s₂ = c·sin φ/sin γ``; the second gives ``s₃ = s₁·cos β ± √(b² − s₁²·sin²β)``;
the first's remainder is scanned in :data:`STEPS` steps of ``φ`` on each sign
and halved where it changes sign, until the bracket cannot be halved. Two roots
closer than a step are missed, and so is a double root (the edge of what is
possible): the page names the lamp's whole map (:func:`shapes`), not its
borders. A pose is kept if every corner lies between the lamp and the wall and
its plane is one the sliders reach.

**The held triangle** (:func:`figures`). The reader sets a plane: tilted by
``χ`` (its top towards the wall), turned by ``ψ`` (its right edge towards the
lamp), crossing the lamp's perpendicular ``d`` from the lamp. The plane cuts
the light's pyramid in a triangle; the page lays the held one into the plane
where it covers that cut best (the least squares over its corners, any corner
to any, turned over or not: the 2-D Procrustes problem, solved in closed form),
as hands at the wall do of themselves. Its shadow then covers the wall's
triangle exactly when the cut is the held triangle.

**The map** (:func:`shapes`). Which triangle shapes the pyramid can cut at all,
every angle a whole multiple of :data:`MAP_STEP_DEG`: the same equations,
scale-free (the wall ignored, any size), counted for the corners in one order;
the pyramid's three edges are alike, so the order does not matter.

**What it leaves out.** The lamp's size (a point: sharp shadows); the
cardboard's thickness; a hand in the light; the wall's pattern beyond the
one triangle in front of the lamp, which the page draws but does not compute;
the exact size of the museum's triangles, which its description does not give.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from itertools import permutations

Vec2 = tuple[float, float]
Vec3 = tuple[float, float, float]

#: The wall's triangles: 40 cm a side (assumed; the museum's description gives
#: no size).
SIDE_M = 0.40
#: The lamp's distance from the wall: 2 m at the start, 0.5 m to 4 m.
LAMP_M = 2.0
LEAST_LAMP_M = 0.5
MOST_LAMP_M = 4.0
#: The plane's tilt and turn: up to 89° either way (90° would hold it edge-on
#: to the wall, where it no longer crosses the lamp's perpendicular).
MOST_TILT_DEG = 89.0
MOST_TURN_DEG = 89.0
#: The plane's crossing of the lamp's perpendicular, from 2 cm to the wall.
LEAST_DISTANCE_M = 0.02
#: The page's start: the long, thin triangle held flat, halfway to the wall.
START_TRIANGLE = "thin"
START_DISTANCE_M = 1.0

#: The cardboard triangles: their sides ``a = |BC|``, ``b = |CA|``, ``c = |AB|``,
#: m. Held flat, ``A`` is up, ``B`` lower left, ``C`` lower right, as the wall's
#: corners 1, 2, 3; a pose puts ``A`` on the light to corner 1 and so on.
TRIANGLES: dict[str, Vec3] = {
    "equilateral": (0.40, 0.40, 0.40),
    "right": (0.50, 0.40, 0.30),
    "thin": (0.15, 0.60, 0.60),
    "obtuse": (0.20 * math.sqrt(3.0), 0.20, 0.20),
}

#: Steps of ``φ`` on each sign of the square root (:func:`solve`).
STEPS = 2000
#: The map's grid of angles, degrees.
MAP_STEP_DEG = 5
#: The shadow covers the wall's triangle when no corner misses by 5 mm or more,
#: about what a hand holds still.
COVERS_M = 0.005
#: A corner within this share of the wall's distance past it still lies on it
#: (the flat equilateral pose, rounded).
WALL_SHARE = 1e-9


@dataclass(frozen=True)
class Setup:
    #: H: from the lamp to the wall.
    lamp_m: float = LAMP_M
    #: Which cardboard triangle (:data:`TRIANGLES`).
    triangle: str = START_TRIANGLE
    #: χ: the plane's top towards the wall; ψ: its right edge towards the lamp.
    tilt_deg: float = 0.0
    turn_deg: float = 0.0
    #: d: where the plane crosses the lamp's perpendicular, from the lamp.
    distance_m: float = START_DISTANCE_M

    def __post_init__(self) -> None:
        if not (math.isfinite(self.lamp_m) and LEAST_LAMP_M <= self.lamp_m <= MOST_LAMP_M):
            raise ValueError("the lamp is 0.5 to 4 m from the wall")
        if self.triangle not in TRIANGLES:
            raise ValueError("the triangle is one of the page's four")
        if not (math.isfinite(self.tilt_deg) and abs(self.tilt_deg) <= MOST_TILT_DEG):
            raise ValueError("the plane is tilted by at most 89° either way")
        if not (math.isfinite(self.turn_deg) and abs(self.turn_deg) <= MOST_TURN_DEG):
            raise ValueError("the plane is turned by at most 89° either way")
        if not (math.isfinite(self.distance_m) and LEAST_DISTANCE_M <= self.distance_m <= self.lamp_m):
            raise ValueError("the plane crosses the lamp's perpendicular between 2 cm from it and the wall")


def _dot(p: Vec3, q: Vec3) -> float:
    return p[0] * q[0] + p[1] * q[1] + p[2] * q[2]


def _sub(p: Vec3, q: Vec3) -> Vec3:
    return (p[0] - q[0], p[1] - q[1], p[2] - q[2])


def _plus(p: Vec3, q: Vec3) -> Vec3:
    return (p[0] + q[0], p[1] + q[1], p[2] + q[2])


def _scale(p: Vec3, k: float) -> Vec3:
    return (p[0] * k, p[1] * k, p[2] * k)


def _length(p: Vec3) -> float:
    return math.sqrt(_dot(p, p))


def _cross(p: Vec3, q: Vec3) -> Vec3:
    return (p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0])


def targets(lamp_m: float) -> tuple[Vec3, Vec3, Vec3]:
    """The wall's triangle, the lamp at the origin and the wall at ``z = H``:
    its middle on the perpendicular, ``R = s/√3`` from each corner."""
    r = SIDE_M / math.sqrt(3.0)
    return (0.0, r, lamp_m), (-SIDE_M / 2, -r / 2, lamp_m), (SIDE_M / 2, -r / 2, lamp_m)


def rays(lamp_m: float) -> tuple[Vec3, Vec3, Vec3]:
    """The unit vectors from the lamp to the wall's three corners."""
    a, b, c = targets(lamp_m)
    return _scale(a, 1 / _length(a)), _scale(b, 1 / _length(b)), _scale(c, 1 / _length(c))


def shadow(point: Vec3, lamp_m: float) -> Vec2 | None:
    """Where ``point`` throws its shadow on the wall, ``(x, y)·H/z``; ``None``
    for a point level with the lamp or behind it, which throws none."""
    if point[2] <= 0:
        return None
    k = lamp_m / point[2]
    return point[0] * k, point[1] * k


def cross_ratio(a: float, b: float, c: float, d: float) -> float:
    """``(A, B; C, D) = (AC·BD)/(BC·AD)``, four points by their places along one line."""
    return ((c - a) * (d - b)) / ((c - b) * (d - a))


def _check_sides(sides: Vec3) -> None:
    a, b, c = sides
    if not all(math.isfinite(x) and x > 0 for x in sides) or not (a < b + c and b < c + a and c < a + b):
        raise ValueError("three sides that make a triangle")


def held(name: str) -> tuple[Vec2, Vec2, Vec2]:
    """The cardboard triangle in its own plane, its corners' centroid at the
    origin: ``B`` and ``C`` level, ``A`` above them."""
    if name not in TRIANGLES:
        raise ValueError("the triangle is one of the page's four")
    a, b, c = TRIANGLES[name]
    x = (a * a + c * c - b * b) / (2 * a)
    y = math.sqrt(c * c - x * x)
    gx, gy = (x + a) / 3, y / 3
    return (x - gx, y - gy), (-gx, -gy), (a - gx, -gy)


def sides_of(points: tuple[Vec3, Vec3, Vec3]) -> Vec3:
    """``|BC|, |CA|, |AB|`` of three points."""
    p, q, r = points
    return _length(_sub(q, r)), _length(_sub(r, p)), _length(_sub(p, q))


# ── the plane ────────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Plane:
    #: Where it crosses the lamp's perpendicular, its normal (towards the wall)
    #: and its own right and up.
    origin: Vec3
    normal: Vec3
    right: Vec3
    up: Vec3


def plane(setup: Setup) -> Plane:
    """The plane the reader holds: ``(0, 0, d)``, turned by ``R_y(ψ)·R_x(χ)``
    from one parallel to the wall."""
    ct, st = math.cos(math.radians(setup.tilt_deg)), math.sin(math.radians(setup.tilt_deg))
    cp, sp = math.cos(math.radians(setup.turn_deg)), math.sin(math.radians(setup.turn_deg))
    return Plane(
        origin=(0.0, 0.0, setup.distance_m),
        normal=(ct * sp, -st, ct * cp),
        right=(cp, 0.0, -sp),
        up=(st * sp, ct, st * cp),
    )


def cut(setup: Setup) -> tuple[float | None, float | None, float | None]:
    """How far along the light to each corner the plane lies, ``s = d·n_z/(n·u)``;
    ``None`` where the plane does not meet that light in front of the lamp."""
    p = plane(setup)
    reach = setup.distance_m * p.normal[2]
    out = [reach / _dot(p.normal, u) if _dot(p.normal, u) > 0 else None for u in rays(setup.lamp_m)]
    return out[0], out[1], out[2]


@dataclass(frozen=True)
class Fit:
    #: Which cut corner each held corner lies on (the wall's corner it covers).
    order: tuple[int, int, int]
    #: Turned over (mirrored left to right) before it was laid in.
    flipped: bool
    #: Its turn in the plane, radians, and the cut's centroid there.
    angle: float
    center: Vec2
    #: The sum of the squared distances between the corners, m².
    residual_m2: float


def _flip(x: Vec2, flipped: bool) -> Vec2:
    return (-x[0], x[1]) if flipped else x


def fit(own: tuple[Vec2, Vec2, Vec2], target: tuple[Vec2, Vec2, Vec2]) -> Fit:
    """The held triangle ``own`` (centred) laid onto ``target`` with the least
    squared distances: for each order and side up, the turn
    ``atan2(Σ x×y, Σ x·y)`` and the residual ``Σ|x|² + Σ|y|² − 2·|(Σ x·y, Σ x×y)|``
    (the 2-D Procrustes problem); of fits equal to a part in 10¹² of the
    corners' spread, the first."""
    cx = (target[0][0] + target[1][0] + target[2][0]) / 3
    cy = (target[0][1] + target[1][1] + target[2][1]) / 3
    ys = [(t[0] - cx, t[1] - cy) for t in target]
    best: Fit | None = None
    for order in permutations(range(3)):
        for flipped in (False, True):
            # Added one by one, not by ``sum``, which compensates since Python 3.12
            # and the browser's port does not.
            dot = crs = sq = 0.0
            for x, k in zip(own, order, strict=True):
                fx, y = _flip(x, flipped), ys[k]
                dot += fx[0] * y[0] + fx[1] * y[1]
                crs += fx[0] * y[1] - fx[1] * y[0]
                sq += fx[0] * fx[0] + fx[1] * fx[1] + y[0] * y[0] + y[1] * y[1]
            residual = max(0.0, sq - 2 * math.hypot(dot, crs))
            # Equal within rounding (an equilateral cut fits six ways): the first.
            if best is None or residual < best.residual_m2 - 1e-12 * sq:
                found = (order[0], order[1], order[2])
                best = Fit(found, flipped, math.atan2(crs, dot), (cx, cy), residual)
    assert best is not None
    return best


# ── the figures ──────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class SideFigures:
    #: Along the held side AB: the midpoint's shadow, as a share of the shadow's
    #: side from A's shadow (0.5 if the light kept ratios).
    mid_share: float
    #: (A, B; M, Q), M the midpoint, Q the quarter point from A: on the
    #: cardboard and on the wall.
    cross_held: float
    cross_wall: float


@dataclass(frozen=True)
class TrianglesFigures:
    #: Whether the plane meets the light to each of the wall's corners in front of the lamp.
    meets: tuple[bool, bool, bool]
    #: The cut's sides in the held triangle's order (opposite A, B, C as laid in); none if it misses a light.
    cut_m: Vec3 | None
    held_m: Vec3
    order: tuple[int, int, int]
    flipped: bool
    #: The held corners in space, and their distances from the lamp.
    corners_m: tuple[Vec3, Vec3, Vec3]
    distances_m: Vec3
    #: Their shadows on the wall (none for one level with the lamp or behind it).
    shadows_m: tuple[Vec2 | None, Vec2 | None, Vec2 | None]
    #: The largest distance between a shadow's corner and the wall's corner it should cover.
    miss_m: float | None
    covers: bool
    behind_lamp: bool
    past_wall: bool
    side: SideFigures | None


def _placed(setup: Setup, own: tuple[Vec2, Vec2, Vec2], found: Fit | None) -> tuple[Vec3, Vec3, Vec3]:
    """The held corners in space: laid in by ``found``, or, where the plane
    misses a light and nothing is fitted, as cut out round the plane's crossing."""
    p = plane(setup)

    def at(x: Vec2) -> Vec3:
        u, v = x
        if found is not None:
            fx = _flip(x, found.flipped)
            c, s = math.cos(found.angle), math.sin(found.angle)
            u, v = found.center[0] + c * fx[0] - s * fx[1], found.center[1] + s * fx[0] + c * fx[1]
        o, r, w = p.origin, p.right, p.up
        return (o[0] + u * r[0] + v * w[0], o[1] + u * r[1] + v * w[1], o[2] + u * r[2] + v * w[2])

    return at(own[0]), at(own[1]), at(own[2])


def _in_plane(p: Plane, point: Vec3) -> Vec2:
    rel = _sub(point, p.origin)
    return _dot(rel, p.right), _dot(rel, p.up)


def _side(corners: tuple[Vec3, Vec3, Vec3], lamp_m: float) -> SideFigures | None:
    """The held side AB, its midpoint M and its quarter point Q from A, and
    their shadows; none if one throws none or the side's shadow is a point."""
    a, b = corners[0], corners[1]
    along = _sub(b, a)
    mid = _plus(a, _scale(along, 0.5))
    quarter = _plus(a, _scale(along, 0.25))
    wa, wb, wm, wq = (shadow(q, lamp_m) for q in (a, b, mid, quarter))
    if wa is None or wb is None or wm is None or wq is None or wa == wb:
        return None
    d = (wb[0] - wa[0], wb[1] - wa[1])
    norm = d[0] * d[0] + d[1] * d[1]

    def share(w: Vec2) -> float:
        return ((w[0] - wa[0]) * d[0] + (w[1] - wa[1]) * d[1]) / norm

    def place(q: Vec3) -> float:
        return _dot(_sub(q, a), along) / _dot(along, along)

    return SideFigures(
        mid_share=share(wm),
        cross_held=cross_ratio(0.0, 1.0, place(mid), place(quarter)),
        cross_wall=cross_ratio(0.0, 1.0, share(wm), share(wq)),
    )


def _miss(shadows: tuple[Vec2 | None, ...], goal: tuple[Vec3, Vec3, Vec3], order: tuple[int, ...]) -> float | None:
    """The largest distance from a shadow's corner to the wall's corner it should cover."""
    worst = 0.0
    for w, k in zip(shadows, order, strict=True):
        if w is None:
            return None
        worst = max(worst, math.hypot(w[0] - goal[k][0], w[1] - goal[k][1]))
    return worst


def figures(setup: Setup) -> TrianglesFigures:
    """The page's numbers: the cut, the held triangle laid in, its shadow and
    how far that misses the wall's triangle."""
    own = held(setup.triangle)
    s1, s2, s3 = cut(setup)
    found = None
    cut_m = None
    if s1 is not None and s2 is not None and s3 is not None:
        p = plane(setup)
        u = rays(setup.lamp_m)
        points = (_scale(u[0], s1), _scale(u[1], s2), _scale(u[2], s3))
        found = fit(own, (_in_plane(p, points[0]), _in_plane(p, points[1]), _in_plane(p, points[2])))
        o = found.order
        cut_m = sides_of((points[o[0]], points[o[1]], points[o[2]]))
    corners = _placed(setup, own, found)
    order = found.order if found else (0, 1, 2)
    shadows = (shadow(corners[0], setup.lamp_m), shadow(corners[1], setup.lamp_m), shadow(corners[2], setup.lamp_m))
    miss = _miss(shadows, targets(setup.lamp_m), order)
    behind = any(c[2] <= 0 for c in corners)
    past = any(c[2] > setup.lamp_m * (1 + WALL_SHARE) for c in corners)
    return TrianglesFigures(
        meets=(s1 is not None, s2 is not None, s3 is not None),
        cut_m=cut_m,
        held_m=TRIANGLES[setup.triangle],
        order=order,
        flipped=found.flipped if found else False,
        corners_m=corners,
        distances_m=(_length(corners[0]), _length(corners[1]), _length(corners[2])),
        shadows_m=shadows,
        miss_m=miss,
        covers=miss is not None and miss < COVERS_M and not behind and not past,
        behind_lamp=behind,
        past_wall=past,
        side=_side(corners, setup.lamp_m),
    )


# ── the poses ────────────────────────────────────────────────────────────────


def _cosines(lamp_m: float) -> Vec3:
    """``cos α, cos β, cos γ``: between the light to corners 2 and 3, 1 and 3, 1 and 2."""
    u = rays(lamp_m)
    return _dot(u[1], u[2]), _dot(u[0], u[2]), _dot(u[0], u[1])


def _branch(lamp_m: float, sides: Vec3, sign: float) -> list[Vec3]:
    """The roots on one sign of ``s₃``'s square root, ``φ`` rising."""
    a, b, c = sides
    cos_a, cos_b, cos_g = _cosines(lamp_m)
    sin_b = math.sqrt(1 - cos_b * cos_b)
    gamma = math.acos(cos_g)
    sin_g = math.sin(gamma)

    def point(phi: float) -> Vec3 | None:
        s1 = c * math.sin(phi + gamma) / sin_g
        s2 = c * math.sin(phi) / sin_g
        room = b * b - s1 * s1 * sin_b * sin_b
        if room < 0:
            return None
        s3 = s1 * cos_b + sign * math.sqrt(room)
        return None if s3 <= 0 else (s1, s2, s3)

    def rest(phi: float) -> float | None:
        p = point(phi)
        return None if p is None else p[1] * p[1] + p[2] * p[2] - 2 * p[1] * p[2] * cos_a - a * a

    roots: list[float] = []
    span = math.pi - gamma
    before: tuple[float, float] | None = None
    for k in range(1, STEPS):
        phi = span * k / STEPS
        r = rest(phi)
        if r is None:
            before = None
            continue
        if r == 0:
            roots.append(phi)
        elif before is not None and before[1] != 0 and (before[1] > 0) != (r > 0):
            root = _halve(rest, before[0], before[1], phi)
            if root is not None:
                roots.append(root)
        before = (phi, r)
    return [q for q in (point(phi) for phi in roots) if q is not None]


def _halve(rest: Callable[[float], float | None], lo: float, at_lo: float, hi: float) -> float | None:
    """Halves ``[lo, hi]`` round the change of sign until it cannot be halved;
    ``None`` if the middle falls where the remainder is not defined."""
    while True:
        mid = (lo + hi) / 2
        if mid <= lo or mid >= hi:
            return mid
        r = rest(mid)
        if r is None:
            return None
        if r == 0:
            return mid
        if (r > 0) == (at_lo > 0):
            lo, at_lo = mid, r
        else:
            hi = mid


def solve(lamp_m: float, sides: Vec3) -> tuple[Vec3, ...]:
    """Every ``(s₁, s₂, s₃)`` with each positive and the sides ``a, b, c``
    between the corners on the light to the wall's corners 1, 2, 3: the
    positive square root first, ``φ`` rising, then the negative."""
    if not (math.isfinite(lamp_m) and LEAST_LAMP_M <= lamp_m <= MOST_LAMP_M):
        raise ValueError("the lamp is 0.5 to 4 m from the wall")
    _check_sides(sides)
    return tuple(_branch(lamp_m, sides, 1.0) + _branch(lamp_m, sides, -1.0))


@dataclass(frozen=True)
class Pose:
    tilt_deg: float
    turn_deg: float
    distance_m: float
    #: s₁, s₂, s₃: each held corner's distance from the lamp along its light.
    along_m: Vec3


def pose_of(lamp_m: float, along: Vec3) -> Pose:
    """The plane through the three corners ``s·u``: ``χ = −asin n_y``,
    ``ψ = atan2(n_x, n_z)``, ``d = n·P₁/n_z``, the normal towards the wall."""
    u = rays(lamp_m)
    p1, p2, p3 = (_scale(u[k], along[k]) for k in range(3))
    n = _cross(_sub(p2, p1), _sub(p3, p1))
    n = _scale(n, (1 if n[2] > 0 else -1) / _length(n))
    tilt = -math.degrees(math.asin(max(-1.0, min(1.0, n[1]))))
    return Pose(tilt, math.degrees(math.atan2(n[0], n[2])), _dot(n, p1) / n[2], along)


def steepness_deg(pose: Pose) -> float:
    """How far the plane is turned from the wall's: ``acos(cos χ·cos ψ)``."""
    c = math.cos(math.radians(pose.tilt_deg)) * math.cos(math.radians(pose.turn_deg))
    return math.degrees(math.acos(max(-1.0, min(1.0, c))))


def poses(lamp_m: float, name: str) -> tuple[Pose, ...]:
    """The held triangle's poses that cover the wall's triangle: :func:`solve`'s,
    each corner between the lamp and the wall, the plane within the sliders'
    reach, a plane a rounding past the wall put on it; the flattest first (to a
    millionth of a degree, so poses alike by the pyramid's symmetry keep
    :func:`solve`'s order)."""
    if name not in TRIANGLES:
        raise ValueError("the triangle is one of the page's four")
    wall = _length(targets(lamp_m)[0]) * (1 + WALL_SHARE)
    out = []
    for along in solve(lamp_m, TRIANGLES[name]):
        if max(along) > wall:
            continue
        p = pose_of(lamp_m, along)
        if abs(p.tilt_deg) > MOST_TILT_DEG or abs(p.turn_deg) > MOST_TURN_DEG or p.distance_m < LEAST_DISTANCE_M:
            continue
        out.append(Pose(p.tilt_deg, p.turn_deg, min(p.distance_m, lamp_m), along))
    return tuple(sorted(out, key=lambda p: round(steepness_deg(p) * 1e6)))


def spread_deg(lamp_m: float) -> float:
    """θ: the angle between the light to two of the wall's corners, alike for
    every pair, ``cos θ = (H² − R²/2)/(H² + R²)``, ``R = s/√3``."""
    if not (math.isfinite(lamp_m) and LEAST_LAMP_M <= lamp_m <= MOST_LAMP_M):
        raise ValueError("the lamp is 0.5 to 4 m from the wall")
    return math.degrees(math.acos(_cosines(lamp_m)[2]))


@dataclass(frozen=True)
class Shape:
    #: The angles at A, B, C, degrees.
    angles: tuple[int, int, int]
    #: How many ways the pyramid cuts it, the corners in one order.
    count: int


def shapes(lamp_m: float) -> tuple[Shape, ...]:
    """The map: every shape with each angle a whole multiple of
    :data:`MAP_STEP_DEG`, its sides ``sin A, sin B, sin C``, and how often the
    light's pyramid cuts it. Each is worked out once for its angles from the
    largest down and copied to its other orders: the pyramid's edges are alike."""
    known: dict[tuple[int, int, int], int] = {}
    out = []
    step = MAP_STEP_DEG
    for a in range(step, 180, step):
        for b in range(step, 180 - a, step):
            c = 180 - a - b
            big, mid, small = sorted((a, b, c), reverse=True)
            if (big, mid, small) not in known:
                sides = (math.sin(math.radians(big)), math.sin(math.radians(mid)), math.sin(math.radians(small)))
                known[(big, mid, small)] = len(solve(lamp_m, sides))
            out.append(Shape((a, b, c), known[(big, mid, small)]))
    return tuple(out)
