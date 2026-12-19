"""The cube through the cube (Prince Rupert's cube, the page ``rupert``): a
straight tunnel through a solid, and a copy of the same solid, as large or
larger, that passes through it while the solid stays one piece.

**Rupert's property.** Prince Rupert of the Rhine wagered that a hole could be
cut through a cube large enough for another cube of the same size to pass;
John Wallis showed it in 1693, and about a hundred years later Pieter Nieuwland
found the largest cube that passes a unit cube, of edge ``3√2/4`` ≈ 1.0607
(Wikipedia, "Prince Rupert's cube"; published by van Swinden in 1816). A copy
passes along a direction exactly when, seen along that direction, its shadow
lies strictly inside the solid's: the tunnel is the copy's shadow drawn out
along the direction, and what is left of the solid around it is one piece
(Steininger & Yurkevich, "An algorithmic approach to Rupert's problem",
*Math. Comp.* 92 (2023), §2, after Jerrard, Wetzel & Yuan, "Platonic
passages", *Math. Mag.* 90 (2017) 87–98, Theorem 1, which was not read).

**The views** (:func:`frame`, :func:`shadow`). As Steininger and Yurkevich write
them: ``X(θ, φ) = (cos θ sin φ, sin θ sin φ, cos φ)`` is the direction looked
along, and ``M(θ, φ)``, the rows ``(−sin θ, cos θ, 0)`` and
``(−cos θ cos φ, −sin θ cos φ, sin φ)``, takes a point to where it is seen; the
two rows and ``X`` are a right-handed frame. The shadow is the convex hull of
the corners' images (Andrew's monotone chain), anticlockwise, with corners
on a side and corners seen one behind the other dropped; the images are laid
on a grid of 2⁻⁴⁰ first, so that a sine's last bit cannot make a corner of a
point on a side.

**The fit** (:func:`fit`). The copy, seen along ``X(θ′, φ′)``, turned by
``α`` about the tunnel and shifted by ``t``, scaled by ``μ``:
``T_t ∘ R_α ∘ M(θ′, φ′)(μP) ⊂ M(θ, φ)(P)°`` (their §2: the Nieuwland number is
the supremum of such ``μ``). For each side of the solid's shadow, its
outward normal ``n_k`` at the distance ``h_k`` from the centre, every corner
``w_j`` of the copy's shadow must stay inside:
``μ·n_k·R_α w_j < h_k − n_k·t``. So the largest copy at this turn is
``μ(α) = min_k (h_k − n_k·t) / max_j n_k·R_α w_j``, and the copy passes when
``μ(α) > 1``.

**The best turn** (:func:`best_turn`). Each pair (side, corner) bounds ``μ`` by
``g(α) = h/(A cos α + B sin α)``, with ``A = n·w``, ``B = n_y w_x − n_x w_y``,
convex wherever it bounds anything, so the largest of ``μ(α) = min g`` lies
where two of them cross: ``h_a(A_b cos α + B_b sin α) = h_b(A_a cos α + B_a sin α)``,
``α = atan2(P, −Q)`` and ``α + π`` with ``P = h_a A_b − h_b A_a``,
``Q = h_a B_b − h_b B_a``. Every crossing is a candidate: exact, and bounded by
the shadows' sizes (at most 12 corners for these five solids, so at most 144
bounds and 20 592 crossings; tried against all 144 that would be about three
million products, the dodecahedron's worst; the cube's 24 bounds, 13 000). A
point-symmetric solid's bounds come in equal pairs, kept once: a quarter of the
crossings. A crossing is only tried where its own bound leans in and allows more than the
best so far, which no larger copy can need: most are skipped for the price of a
sine. Of equal bests (within a part in 10¹²) the smallest turn in [0°, 360°)
is taken.

**The copy in space** (:func:`scene`, :func:`turn_angle_deg`). The copy is the
solid turned by ``G = E(θ, φ)ᵀ·R̃_α·E(θ′, φ′)``, ``E`` the frame's rows; a
turn in space has the eigenvalue 1 (its axis) and ``e^{±iω}``, so its trace is
``1 + 2 cos ω``. The tunnel's edges are the lines along ``X`` through the
corners of the copy's shadow, clipped to the solid by its faces, whose outward
normals point to the corners of the dual solid.

**The solids** (:func:`vertices`), as Steininger and Yurkevich's Table 4 gives
them (Φ the golden ratio): the tetrahedron ``(±1, ±1, ±1)`` with an even number
of minus signs, the cube ``(±1, ±1, ±1)``, the octahedron the permutations of
``(0, 0, ±1)``, the dodecahedron ``(±1, ±1, ±1)`` and the even permutations of
``(0, ±1/Φ, ±Φ)``, the icosahedron the even permutations of ``(0, ±Φ, ±1)``.
Their passages with the largest copies (:data:`PUBLISHED`) are their Table 3's,
radians: :func:`published` takes them to the page's degrees.

**The cube's map** (:func:`cube_map`). For every tunnel direction with
``0 ≤ θ, φ ≤ 90°``, an eighth of every direction (the cube's mirror planes
give the rest), the largest cube that passes face first at its best turn.
Bezdek, Guan, Hujter and Joós (2021) show it is more than 1 for every direction
not parallel to a face; Nieuwland's are the best.

**What it leaves out.** Tunnels that are not straight, and copies that turn on
the way; a real block's strength (at Nieuwland's size the walls left around the
hole are nothing at the corners: "mathematically possible but practically
impossible", Wikipedia quoting Sriraman); a search over the directions beyond
the turn: the largest copies are the published ones, which the engine only
measures.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

Vec2 = tuple[float, float]
Vec3 = tuple[float, float, float]

#: Degrees to radians and back, spelt once so the port's are the same.
RAD = math.pi / 180
DEG = 180 / math.pi
#: The golden ratio.
PHI = (1 + math.sqrt(5)) / 2
#: The five regular solids, the cube first.
SOLIDS = ("cube", "tetrahedron", "octahedron", "dodecahedron", "icosahedron")
#: A copy passes when it is larger than this, a wall of a billionth: a copy
#: just as large as the shadow leaves no wall, and rounding must not make one.
PASSES = 1 + 1e-9
#: How far the copy may be shifted across the tunnel, in the solids' units.
MOST_SHIFT = 0.5
#: A shadow's corners are laid on a grid of 2⁻⁴⁰ (about 10⁻¹²): a corner seen
#: behind another, or on a side, is then exactly there, where a sine's last
#: bit had moved it (cos 90° is 6·10⁻¹⁷, not naught) and the hull kept it.
GRID = 2.0**40
#: Bests within this share of the best are equal.
TIE = 1e-12

#: Steininger & Yurkevich (2023), Table 3: x, y, α, θ₁, φ₁, θ₂, φ₂ (radians)
#: and the Nieuwland number they state for it; θ₁, φ₁ the copy's view, θ₂, φ₂
#: the tunnel's.
PUBLISHED: dict[str, tuple[float, ...]] = {
    "tetrahedron": (0.1788244, -0.0976062, 1.0372426, 5.3278439, 1.5713832, 3.9444529, 0.9501339, 1.014473),
    "cube": (0.0, 0.0, 2.4840821, 1.9060829, 3.1415929, 5.8188256, 2.3004443, 1.060659),
    "octahedron": (0.0, 0.0, 3.1415873, 5.4977985, 1.9105975, 6.2808288, 1.5701448, 1.060640),
    "dodecahedron": (0.0, 0.0, 1.0378047, 0.8553414, 2.108091, 4.918788, 2.0545287, 1.010818),
    "icosahedron": (0.0, 0.0, 2.7276836, 2.7732324, 2.6181502, 2.3091726, 2.2712915, 1.010805),
}


@dataclass(frozen=True)
class Passage:
    #: Which solid, the one with the tunnel and its copy alike.
    solid: str = "cube"
    #: The tunnel's direction through the solid, X(θ, φ), degrees. The page
    #: starts looking straight at a face, its square turned 45° to the copy's:
    #: tilted from there, the tunnel passes Wallis's and Nieuwland's directions.
    theta_deg: float = 45.0
    phi_deg: float = 0.0
    #: The direction the copy is seen along as it passes, X(θ′, φ′), degrees.
    copy_theta_deg: float = 0.0
    copy_phi_deg: float = 0.0
    #: α: the copy turned about the tunnel, degrees.
    turn_deg: float = 0.0
    #: t: the copy shifted across the tunnel, in the solid's units.
    shift_x: float = 0.0
    shift_y: float = 0.0

    def __post_init__(self) -> None:
        if self.solid not in SOLIDS:
            raise ValueError(f"the solids are {', '.join(SOLIDS)}")
        # The tilts too: the published cube's copy is seen at 180.0000021°, π rounded up.
        for value in (self.theta_deg, self.phi_deg, self.copy_theta_deg, self.copy_phi_deg, self.turn_deg):
            if not (math.isfinite(value) and -360 <= value <= 360):
                raise ValueError("an angle is −360° to 360°")
        for value in (self.shift_x, self.shift_y):
            if not (math.isfinite(value) and abs(value) <= MOST_SHIFT):
                raise ValueError(f"the copy is shifted at most {MOST_SHIFT:g} across")


def _signs(p: Vec3) -> list[Vec3]:
    """``p`` with every choice of signs, each point once."""
    out: list[Vec3] = []
    for sx in (1, -1):
        for sy in (1, -1):
            for sz in (1, -1):
                q = (sx * p[0], sy * p[1], sz * p[2])
                if q not in out:
                    out.append(q)
    return out


def _even(p: Vec3) -> list[Vec3]:
    """The even permutations of ``p``: itself and its two cyclic shifts."""
    return [p, (p[1], p[2], p[0]), (p[2], p[0], p[1])]


def vertices(solid: str) -> tuple[Vec3, ...]:
    """The solid's corners, as Steininger and Yurkevich's Table 4 gives them."""
    cube = _signs((1.0, 1.0, 1.0))
    if solid == "cube":
        return tuple(cube)
    if solid == "tetrahedron":
        return tuple(p for p in cube if sum(1 for x in p if x < 0) % 2 == 0)
    if solid == "octahedron":
        return tuple(q for p in _even((0.0, 0.0, 1.0)) for q in _signs(p))
    if solid == "dodecahedron":
        return tuple(cube + [q for p in _even((0.0, 1 / PHI, PHI)) for q in _signs(p)])
    if solid == "icosahedron":
        return tuple(q for p in _even((0.0, PHI, 1.0)) for q in _signs(p))
    raise ValueError(f"the solids are {', '.join(SOLIDS)}")


#: Each solid's faces' outward normals are the corners of its dual: the cube's
#: the octahedron's, the dodecahedron's the icosahedron's and back; the
#: tetrahedron's the other tetrahedron's.
_DUAL = {
    "cube": "octahedron",
    "octahedron": "cube",
    "dodecahedron": "icosahedron",
    "icosahedron": "dodecahedron",
}


def _dot(a: Vec3, b: Vec3) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def faces(solid: str) -> tuple[tuple[Vec3, float], ...]:
    """Each face's outward normal (not of unit length) and its offset
    ``h = max n·p``: the solid is where ``n·p ≤ h`` for every face."""
    corners = vertices(solid)
    tetrahedron = solid == "tetrahedron"
    normals = tuple((-p[0], -p[1], -p[2]) for p in corners) if tetrahedron else vertices(_DUAL[solid])
    return tuple((n, max(_dot(n, p) for p in corners)) for n in normals)


def _distance(a: Vec3, b: Vec3) -> float:
    """Written out, not ``math.dist``, whose extra precision the port's
    ``Math.hypot`` does not share."""
    dx, dy, dz = a[0] - b[0], a[1] - b[1], a[2] - b[2]
    return math.sqrt(dx * dx + dy * dy + dz * dz)


def edge_length(solid: str) -> float:
    """The solid's edge: the least distance between two corners."""
    corners = vertices(solid)
    return min(_distance(a, b) for i, a in enumerate(corners) for b in corners[i + 1 :])


def edges(solid: str) -> tuple[tuple[int, int], ...]:
    """The solid's edges: the pairs of corners an edge apart."""
    corners, edge = vertices(solid), edge_length(solid)
    return tuple(
        (i, j)
        for i in range(len(corners))
        for j in range(i + 1, len(corners))
        if _distance(corners[i], corners[j]) < edge * (1 + 1e-9)
    )


def frame(theta_deg: float, phi_deg: float) -> tuple[Vec3, Vec3, Vec3]:
    """``M(θ, φ)``'s two rows and ``X(θ, φ)``: where a point is seen, and the
    direction looked along."""
    th, ph = theta_deg * RAD, phi_deg * RAD
    st, ct, sp, cp = math.sin(th), math.cos(th), math.sin(ph), math.cos(ph)
    return (-st, ct, 0.0), (-ct * cp, -st * cp, sp), (ct * sp, st * sp, cp)


def _cross(o: Vec2, a: Vec2, b: Vec2) -> float:
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])


def _snap(x: float) -> float:
    """``x`` on the grid of :data:`GRID`: the scaling is exact, so the port's is the same."""
    return math.floor(x * GRID + 0.5) / GRID


def hull(points: list[Vec2]) -> tuple[Vec2, ...]:
    """The convex hull, anticlockwise from the lowest-leftmost corner; corners
    on a side, and corners that coincide, dropped (Andrew's monotone chain)."""
    ordered = sorted(points)

    def chain(seq: list[Vec2]) -> list[Vec2]:
        out: list[Vec2] = []
        for p in seq:
            while len(out) >= 2 and _cross(out[-2], out[-1], p) <= 0:
                out.pop()
            out.append(p)
        return out

    lower, upper = chain(ordered), chain(ordered[::-1])
    return tuple(lower[:-1] + upper[:-1])


def shadow(solid: str, theta_deg: float, phi_deg: float) -> tuple[Vec2, ...]:
    """``M(θ, φ)·P``: the solid seen along ``X(θ, φ)``, its outline, its corners
    on the grid."""
    e1, e2, _ = frame(theta_deg, phi_deg)
    return hull([(_snap(_dot(e1, p)), _snap(_dot(e2, p))) for p in vertices(solid)])


def _turned(points: tuple[Vec2, ...], turn_deg: float, shift: Vec2) -> tuple[Vec2, ...]:
    """``R_α`` then ``T_t``: the copy's shadow turned and shifted."""
    a = turn_deg * RAD
    c, s = math.cos(a), math.sin(a)
    return tuple((c * x - s * y + shift[0], s * x + c * y + shift[1]) for x, y in points)


def _sides(outer: tuple[Vec2, ...], shift: Vec2) -> list[tuple[float, float, float]]:
    """Each side's outward unit normal and its distance from the shift ``t``,
    ``h − n·t``."""
    out = []
    for k, a in enumerate(outer):
        b = outer[(k + 1) % len(outer)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        length = math.sqrt(dx * dx + dy * dy)
        nx, ny = dy / length, -dx / length
        out.append((nx, ny, nx * (a[0] - shift[0]) + ny * (a[1] - shift[1])))
    return out


def _fit(sides: list[tuple[float, float, float]], inner: tuple[Vec2, ...], turn_rad: float) -> float:
    """``μ(α) = min_k (h_k − n_k·t)/max_j n_k·R_α w_j``; naught where the shift
    lies outside the solid's shadow."""
    if any(h <= 0 for _, _, h in sides):
        return 0.0
    c, s = math.cos(turn_rad), math.sin(turn_rad)
    turned = [(c * x - s * y, s * x + c * y) for x, y in inner]
    return min(h / max(nx * x + ny * y for x, y in turned) for nx, ny, h in sides)


def fit(outer: tuple[Vec2, ...], inner: tuple[Vec2, ...], turn_deg: float, shift: Vec2 = (0.0, 0.0)) -> float:
    """The largest copy at this turn: the copy's shadow ``inner`` scaled by
    ``μ``, turned by ``α`` and shifted by ``t``, still inside ``outer``."""
    return _fit(_sides(outer, shift), inner, turn_deg * RAD)


def _degrees(turn_rad: float) -> float:
    """A turn in [0°, 360°); a hair under 360° is 0°."""
    r = math.fmod(turn_rad, 2 * math.pi)
    if r < 0:
        r += 2 * math.pi
    deg = r * DEG
    return 0.0 if deg >= 360 - 1e-9 else deg


def best_turn(outer: tuple[Vec2, ...], inner: tuple[Vec2, ...], shift: Vec2 = (0.0, 0.0)) -> tuple[float, float]:
    """The turn that lets the largest copy through, degrees, and that copy's
    size: every crossing of two bounds tried, the smallest of equal bests."""
    sides = _sides(outer, shift)
    if any(h <= 0 for _, _, h in sides):
        return 0.0, 0.0
    # A point-symmetric solid's bounds come in equal pairs (a side and the opposite
    # corner, the opposite side and this corner): each is kept once, a quarter of the pairs.
    bounds = list(dict.fromkeys((h, nx * x + ny * y, ny * x - nx * y) for nx, ny, h in sides for x, y in inner))
    # Each crossing, with what its first bound allows there: the copy is never larger, so
    # a crossing whose bound is below the best so far need not be tried at all. Where
    # that bound leans away (A cos α + B sin α ≤ 0) it bounds nothing: not a candidate.
    turns: list[tuple[float, float]] = []
    for i, (ha, aa, ba) in enumerate(bounds):
        for hb, ab, bb in bounds[i + 1 :]:
            p, q = ha * ab - hb * aa, ha * bb - hb * ba
            if p == 0 and q == 0:
                continue
            a = math.atan2(p, -q)
            for t in (a, a + math.pi):
                lean = aa * math.cos(t) + ba * math.sin(t)
                if lean > 0:
                    turns.append((t, ha / lean))
    most = 0.0
    for t, cap in turns:
        if cap >= most * (1 - TIE):
            most = max(most, _fit(sides, inner, t))
    near = most * (1 - TIE)
    best = min((_degrees(t) for t, cap in turns if cap >= near and _fit(sides, inner, t) >= near), default=0.0)
    return best, most


def clearance(outer: tuple[Vec2, ...], inner: tuple[Vec2, ...]) -> float:
    """The narrowest rim left round the copy's shadow (already turned and
    shifted), seen along the tunnel; less than naught where it sticks out."""
    return min(h - max(nx * x + ny * y for x, y in inner) for nx, ny, h in _sides(outer, (0.0, 0.0)))


def _matrix(f: tuple[Vec3, Vec3, Vec3]) -> list[list[float]]:
    return [list(f[0]), list(f[1]), list(f[2])]


def rotation(p: Passage) -> list[list[float]]:
    """``G = E(θ, φ)ᵀ·R̃_α·E(θ′, φ′)``: the turn in space that takes the
    solid to its copy."""
    tunnel, seen = _matrix(frame(p.theta_deg, p.phi_deg)), _matrix(frame(p.copy_theta_deg, p.copy_phi_deg))
    a = p.turn_deg * RAD
    c, s = math.cos(a), math.sin(a)
    turn = [[c, -s, 0.0], [s, c, 0.0], [0.0, 0.0, 1.0]]
    inner = [[sum(turn[i][k] * seen[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
    return [[sum(tunnel[k][i] * inner[k][j] for k in range(3)) for j in range(3)] for i in range(3)]


def turn_angle_deg(p: Passage) -> float:
    """``ω``: how far the copy is turned from the solid, from ``tr G = 1 + 2 cos ω``."""
    g = rotation(p)
    return math.acos(max(-1.0, min(1.0, (g[0][0] + g[1][1] + g[2][2] - 1) / 2))) * DEG


@dataclass(frozen=True)
class Scene:
    #: The solid's and the copy's corners in the tunnel's frame (across, across, along).
    solid: tuple[Vec3, ...]
    copy: tuple[Vec3, ...]
    #: Their faces' outward normals in the same frame.
    solid_normals: tuple[Vec3, ...]
    copy_normals: tuple[Vec3, ...]
    #: Along each corner of the copy's shadow, where its line enters and leaves
    #: the solid; None where it misses.
    tunnel: tuple[tuple[float, float] | None, ...]


def _apply(f: tuple[Vec3, Vec3, Vec3], p: Vec3) -> Vec3:
    return (_dot(f[0], p), _dot(f[1], p), _dot(f[2], p))


def _through(planes: list[tuple[Vec3, float]], corner: Vec2) -> tuple[float, float] | None:
    """Where the line along the tunnel through ``corner`` is inside the solid."""
    low, high = -math.inf, math.inf
    for n, h in planes:
        rest = h - n[0] * corner[0] - n[1] * corner[1]
        if n[2] > 0:
            high = min(high, rest / n[2])
        elif n[2] < 0:
            low = max(low, rest / n[2])
        elif rest < 0:
            return None
    return (low, high) if low < high else None


def scene(p: Passage) -> Scene:
    """The solid and its copy in the tunnel's frame, and the tunnel's edges."""
    tunnel, seen = frame(p.theta_deg, p.phi_deg), frame(p.copy_theta_deg, p.copy_phi_deg)
    a = p.turn_deg * RAD
    c, s = math.cos(a), math.sin(a)

    def placed(q: Vec3, shift: Vec2) -> Vec3:
        x, y, z = _apply(seen, q)
        return (c * x - s * y + shift[0], s * x + c * y + shift[1], z)

    shift = (p.shift_x, p.shift_y)
    planes = [(_apply(tunnel, n), h) for n, h in faces(p.solid)]
    corners = _turned(shadow(p.solid, p.copy_theta_deg, p.copy_phi_deg), p.turn_deg, shift)
    return Scene(
        solid=tuple(_apply(tunnel, q) for q in vertices(p.solid)),
        copy=tuple(placed(q, shift) for q in vertices(p.solid)),
        solid_normals=tuple(n for n, _ in planes),
        copy_normals=tuple(placed(n, (0.0, 0.0)) for n, _ in faces(p.solid)),
        tunnel=tuple(_through(planes, w) for w in corners),
    )


@dataclass(frozen=True)
class RupertFigures:
    #: The solid's shadow along the tunnel, and the copy's, turned and shifted, at full size.
    outer: tuple[Vec2, ...]
    inner: tuple[Vec2, ...]
    #: μ(α): the largest copy at this turn, as a share of the solid; whether the copy passes.
    scale: float
    passes: bool
    #: The narrowest rim round the copy's shadow, as a share of the edge.
    clearance: float
    #: The best turn and the largest copy it lets through.
    best_turn_deg: float
    best_scale: float
    #: ω: how far the copy is turned from the solid.
    turn_angle_deg: float


def figures(p: Passage) -> RupertFigures:
    """The page's numbers for the passage ``p``."""
    shift = (p.shift_x, p.shift_y)
    outer = shadow(p.solid, p.theta_deg, p.phi_deg)
    seen = shadow(p.solid, p.copy_theta_deg, p.copy_phi_deg)
    inner = _turned(seen, p.turn_deg, shift)
    scale = fit(outer, seen, p.turn_deg, shift)
    best, most = best_turn(outer, seen, shift)
    return RupertFigures(
        outer=outer,
        inner=inner,
        scale=scale,
        passes=scale > PASSES,
        clearance=clearance(outer, inner) / edge_length(p.solid),
        best_turn_deg=best,
        best_scale=most,
        turn_angle_deg=turn_angle_deg(p),
    )


def published(solid: str) -> Passage:
    """Steininger and Yurkevich's passage for ``solid``, in degrees."""
    if solid not in PUBLISHED:
        raise ValueError(f"the solids are {', '.join(SOLIDS)}")
    x, y, a, t1, p1, t2, p2, _ = PUBLISHED[solid]
    return Passage(solid, t2 * DEG, p2 * DEG, t1 * DEG, p1 * DEG, a * DEG, x, y)


def _best(p: Passage) -> Passage:
    """``p`` at its best turn."""
    outer = shadow(p.solid, p.theta_deg, p.phi_deg)
    seen = shadow(p.solid, p.copy_theta_deg, p.copy_phi_deg)
    best, _ = best_turn(outer, seen, (p.shift_x, p.shift_y))
    return Passage(p.solid, p.theta_deg, p.phi_deg, p.copy_theta_deg, p.copy_phi_deg, best, p.shift_x, p.shift_y)


def wallis() -> Passage:
    """Wallis's tunnel: the cube along its diagonal ``(1, 1, 1)/√3``, the copy
    face first, at its best turn."""
    return _best(Passage("cube", 45.0, math.acos(1 / math.sqrt(3)) * DEG))


def nieuwland() -> Passage:
    """Nieuwland's tunnel: the cube along ``(2, 2, 1)/3``, at right angles to
    the square whose corners lie three quarters along two edges from a corner,
    the copy face first, at its best turn."""
    return _best(Passage("cube", 45.0, math.acos(1 / 3) * DEG))


def cube_map(steps: int) -> tuple[tuple[float, ...], ...]:
    """The largest cube that passes face first at its best turn, for the
    tunnel at ``θ`` and ``φ`` each from 0° to 90° in ``steps`` steps: a row
    for each ``φ``, a column for each ``θ``. The cube's mirror that swaps ``x``
    and ``y`` takes ``θ`` to ``90° − θ``: the half up to 45° is computed, the
    rest mirrored, half the work the page does as it opens."""
    if isinstance(steps, bool) or not isinstance(steps, int) or not 2 <= steps <= 91:
        raise ValueError("the map is 2 to 91 whole steps a side")
    face = shadow("cube", 0.0, 0.0)
    angles = [90 * k / (steps - 1) for k in range(steps)]
    half = (steps + 1) // 2
    rows = []
    for ph in angles:
        left = [best_turn(shadow("cube", th, ph), face)[1] for th in angles[:half]]
        rows.append(tuple(left + left[: steps - half][::-1]))
    return tuple(rows)
