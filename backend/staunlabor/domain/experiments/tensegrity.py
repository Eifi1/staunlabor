"""The tensegrity prism: three sticks that touch nowhere, held by nine strings,
standing as one stiff body at a twist of 150°; what the strings pull, what the
sticks push, what a hand feels that turns the top, and the stiffness the
strings' pull gives.

The exhibit is Burkhardt's table model (*A Practical Guide to Tensegrity
Design*, 2nd ed., version 2.01, 2004, §2.2): three wooden dowels, 7 in long
and 8 mm thick, two triangles of fishing line, 3 in a side, joining their
ends, and three side strings, each from the foot of one stick to the top of
the next. Tied at the right length the three stand rigid; a little longer,
"a loose jumble of sticks and fishing line".

**The shape** (:func:`side_m`, :func:`height_m`). Burkhardt's cylindrical
coordinates (after Kenner, *Geodesic Math and How to Use It*, 1976, pp. 8–10,
not read): the bottom triangle's corners at angles 0, 2π/3, −2π/3 on a circle
of radius ``r``, the top's at ``θ``, ``θ + 2π/3``, ``θ − 2π/3``, ``h`` higher;
a stick from each bottom corner to the top corner of the same name, a side
string from it to the next top corner back. A chord on the cylinder is
``l² = Δz² + 2r² − 2r²·cos Δθ``, so with the stick's length ``s`` fixed the
side string is ``t² = s² + 2r²·cos θ − 2r²·cos(2π/3 − θ)
= s² − 2√3·r²·sin(θ − π/3)``: shortest at ``θ = 5π/6``, 150°, "the 'trick'
which underlies all the tensegrity design methods" (Burkhardt). The end
strings fix ``r``: ``u = 2r·sin(π/3)``. Tibert and Pellegrino ("Review of
form-finding methods for tensegrity structures", *Int. J. Space Structures*
18, 209, 2003, eqs. 1–4, after Connelly and Terrell) count the same turn from
the straight prism whose side strings stand upright, 30° (``π·(1/2 − j/v)``).

**The forces** (:func:`shape`). Force densities, force over length
(Linkwitz and Schek's, through Tibert and Pellegrino §3.2): at a corner
``Σ q_ij·(x_j − x_i) = 0``. Upright, the stick and the side string share the
height, so ``q_strut = −q_side``; across, Tibert and Pellegrino's force density
matrix (their eq. 40) has the rank two a stable prism needs when
``q_side² = 3·q_bottom·q_top`` (eq. 42): with equal triangles the side
strings carry √3 times the end strings' force density, the sticks −√3, the
one self-stress Aloui et al. give (*Comput. Methods Appl. Mech. Engrg.* 346,
85, 2019, eq. 20). Where that stress comes from: the side strings are tied
``tighten_m`` shorter than the shortest the sticks let them be; the strings
stretch as a nylon line does, ``T = EA·(l − l₀)/l₀``, and the prism takes the
radius at which their energy ``Σ ½·(EA/l₀)·(l − l₀)²`` is least (a string
shorter than its rest length is slack and carries nothing). The sticks are
rigid in the shape; the force in them follows from the corner's upright
balance, ``C = T_side·s/t``.

**The hand** (:func:`shape` at a held twist, :func:`let_go`). A hand turns the
top triangle about the axis; the radius settles as above and the hand feels
``M = ∂E/∂θ = −3√3·T_side·r²·cos(θ − π/3)/t``, naught at 150°, pushing the
top back towards it on either side. Let go, the top turns until the torque is
naught: at 150° if the strings are taut, at the nearer edge of the range
where every string hangs slack if they are tied too long.

**The stiffness** (:func:`stiffness_matrix`, :func:`eigenvalues`). Guest's
tangent stiffness ("The stiffness of prestressed frameworks: a unifying
approach", *Int. J. Solids Struct.* 43, 842, 2006, his eq. 33, read as the
preprint): ``K = Σ a·ĝ·aᵀ + Σ S``, each member's axial stiffness ``g = EA/l₀``
less its force density, ``ĝ = g − t/l``, along its direction, and its stress
matrix ``t/l`` at its two ends. Its 18 eigenvalues, found by Jacobi's
rotations: six naught, the prism moving as a whole; Maxwell's rule as
Calladine extended it, ``3j − b − 6 = m − s`` (Tibert's thesis, eq. 1.2),
gives the prism's 6 corners and 12 members ``m = s``, one self-stress and so
one mechanism, the top turning and sinking together, which stretches no
member at first and is naught too without a pull in the strings; with it,
the stress matrix lifts it in proportion to the pull. At 150°, by hand, the
torque's slope is ``k = 3√3·r²·T_side/t``.

**The exhibit's prism** (:class:`Prism`). Burkhardt's 7 in sticks and 3 in
end strings, so the side strings just fit at 6.2135 in (157.82 mm); tied a
millimetre shorter. The line is a nylon monofilament 0.5 mm thick, 2.93 GPa
(Wikipedia's "Young's modulus", Nylon 66), the dowels 10 GPa (assumed, within
its American beech's 9.5–11.9 GPa); both diameters assumed.

**What it leaves out.** Gravity: a prism of a few grams against strings
pulling newtons. The sticks' own shortening under the pull (micrometres)
in the shape; only the stiffness matrix gives them their give. Knots and the
screw eyes' size: the members run from point to point. A loose prism's shape
is not settled by its strings: the page draws its triangles at their strings'
length and keeps the turn in the middle of the slack range. Shapes off the
three-fold symmetry the hand keeps; how fast the top springs back.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: An inch, and Burkhardt's model: 7 in sticks, 3 in end strings, 8 mm dowels.
INCH_M = 0.0254
STRUT_M = 7 * INCH_M
END_M = 3 * INCH_M
DOWEL_M = 0.008
#: The line: 0.5 mm nylon (assumed), Wikipedia's Nylon 66 modulus.
LINE_M = 0.0005
NYLON_PA = 2.93e9
LINE_EA_N = NYLON_PA * math.pi * (LINE_M / 2) ** 2
#: The dowels' wood (assumed, within beech's 9.5–11.9 GPa).
WOOD_PA = 1.0e10
DOWEL_EA_N = WOOD_PA * math.pi * (DOWEL_M / 2) ** 2
#: The page's start: the side strings tied a millimetre shorter than they just fit.
START_TIGHTEN_M = 0.001
#: Where the side string is shortest: 5π/6, 150°.
REST_DEG = 150.0
#: The twists a hand may hold, and how the engine finds a shape and a rest.
LEAST_DEG = 90.0
MOST_DEG = 170.0
HALVINGS = 100
#: A string within a billionth of its rest length counts as taut (not slack):
#: tied exactly to length, it carries naught but has its stiffness.
TAUT = 1e-9
#: An eigenvalue under a trillionth of the largest is naught: rounding only.
ZERO = 1e-12
SWEEPS = 60

ROOT3 = math.sqrt(3.0)


@dataclass(frozen=True)
class Prism:
    #: s: each stick's length.
    strut_m: float = STRUT_M
    #: u: each end string's length, the triangles' side.
    end_m: float = END_M
    #: How much shorter than they just fit the side strings are tied; less than
    #: naught, longer.
    tighten_m: float = START_TIGHTEN_M

    def __post_init__(self) -> None:
        if not (math.isfinite(self.strut_m) and 0.1 <= self.strut_m <= 0.4):
            raise ValueError("the sticks are 10 to 40 cm long")
        if not (math.isfinite(self.end_m) and 0.04 <= self.end_m <= 0.15):
            raise ValueError("the end strings are 4 to 15 cm long")
        if self.strut_m < 1.4 * self.end_m:
            raise ValueError("the sticks are at least 1.4 times the end strings")
        if not (math.isfinite(self.tighten_m) and -0.01 <= self.tighten_m <= 0.005):
            raise ValueError("the side strings are tied 1 cm longer to 5 mm shorter than they just fit")


def _twist(twist_deg: float) -> float:
    if not (math.isfinite(twist_deg) and LEAST_DEG <= twist_deg <= MOST_DEG):
        raise ValueError(f"a hand holds the top at {LEAST_DEG:g}° to {MOST_DEG:g}°")
    return math.radians(twist_deg)


def radius_m(p: Prism) -> float:
    """``r = u/(2·sin(π/3)) = u/√3``: the circle through a triangle's corners,
    the end strings just taut."""
    return p.end_m / ROOT3


def side_m(p: Prism, r: float, twist_rad: float) -> float:
    """``t² = s² + 2r²·cos θ − 2r²·cos(2π/3 − θ) = s² − 2√3·r²·sin(θ − π/3)``:
    a side string's length, the sticks ``s`` long, at radius ``r`` and twist ``θ``."""
    return math.sqrt(p.strut_m**2 - 2 * ROOT3 * r * r * math.sin(twist_rad - math.pi / 3))


def height_m(p: Prism, r: float, twist_rad: float) -> float:
    """``h² = s² − 2r²·(1 − cos θ)``: the prism's height, from a stick's chord."""
    return math.sqrt(p.strut_m**2 - 2 * r * r * (1 - math.cos(twist_rad)))


def shortest_side_m(p: Prism) -> float:
    """``t² = s² − 2√3·r²``: the side string at 150°, as short as the sticks
    let it be, the end strings just taut."""
    r = radius_m(p)
    return math.sqrt(p.strut_m**2 - 2 * ROOT3 * r * r)


def rest_side_m(p: Prism) -> float:
    """``t₀``: the length the side strings are tied to."""
    return shortest_side_m(p) - p.tighten_m


def tension_n(length_m: float, rest_m: float) -> float:
    """``T = EA·(l − l₀)/l₀`` for a stretched string, naught for a slack one."""
    return LINE_EA_N * (length_m - rest_m) / rest_m if length_m > rest_m else 0.0


@dataclass(frozen=True)
class Shape:
    """The prism at a twist: its radius and height, its members' lengths and
    forces, the hand's torque, and whether every string hangs slack."""

    twist_deg: float
    radius_m: float
    height_m: float
    side_m: float
    end_m: float
    #: The side and end strings' pull, the sticks' push (compression positive).
    side_n: float
    end_n: float
    strut_n: float
    #: ``M = ∂E/∂θ``: what the hand holding the top feels, N·m; + towards more twist.
    torque_nm: float
    slack: bool


def _radial(p: Prism, r: float, twist_rad: float, rest: float) -> float:
    """``∂E/∂r``: the end strings' pull outwards against the side strings' inwards."""
    t = side_m(p, r, twist_rad)
    dt_dr = -2 * ROOT3 * r * math.sin(twist_rad - math.pi / 3) / t
    return 6 * ROOT3 * tension_n(ROOT3 * r, p.end_m) + 3 * tension_n(t, rest) * dt_dr


def _settle(p: Prism, twist_rad: float, rest: float) -> float:
    """The radius at which the strings' energy is least: by halving on
    ``∂E/∂r`` between the end strings just taut and the sticks lying flat."""
    lo = radius_m(p)
    hi = p.strut_m / math.sqrt(2 * (1 - math.cos(twist_rad)))
    for _ in range(HALVINGS):
        mid = 0.5 * (lo + hi)
        if _radial(p, mid, twist_rad, rest) > 0:
            hi = mid
        else:
            lo = mid
    return 0.5 * (lo + hi)


def shape(p: Prism, twist_deg: float) -> Shape:
    """The prism with its top held at ``twist_deg``; at 150° it needs no hand."""
    theta = _twist(twist_deg)
    rest = rest_side_m(p)
    r0 = radius_m(p)
    slack = side_m(p, r0, theta) <= rest
    r = r0 if slack else _settle(p, theta, rest)
    t = side_m(p, r, theta)
    side = tension_n(t, rest)
    torque = -3 * ROOT3 * side * r * r * math.cos(theta - math.pi / 3) / t
    return Shape(
        twist_deg=twist_deg,
        radius_m=r,
        height_m=height_m(p, r, theta),
        side_m=t,
        end_m=ROOT3 * r,
        side_n=side,
        end_n=tension_n(ROOT3 * r, p.end_m),
        strut_n=side * p.strut_m / t,
        torque_nm=torque,
        slack=slack,
    )


def free_range_deg(p: Prism) -> tuple[float, float] | None:
    """Where every string hangs slack, the top turning freely:
    ``sin(θ − π/3) ≥ (s² − t₀²)/(2√3·r²)``, the end strings just taut; None
    where the side strings are taut at 150°, the whole turn where they never are."""
    if p.tighten_m >= 0:
        return None
    r = radius_m(p)
    x = (p.strut_m**2 - rest_side_m(p) ** 2) / (2 * ROOT3 * r * r)
    half = math.degrees(math.acos(max(-1.0, min(1.0, x))))
    return (REST_DEG - half, REST_DEG + half)


def let_go(p: Prism, from_deg: float) -> float:
    """Where the top comes to rest once the hand lets go at ``from_deg``: the
    first twist towards which the torque points where it is naught, by halving
    on its sign (150° for taut strings, the slack range's nearer edge for loose)."""
    torque = shape(p, from_deg).torque_nm
    if torque == 0:
        return from_deg
    # The structure turns the top against the hand's torque: back towards 150°.
    far = LEAST_DEG if torque > 0 else MOST_DEG
    lo, hi = from_deg, far
    for _ in range(HALVINGS):
        mid = 0.5 * (lo + hi)
        m = shape(p, mid).torque_nm
        if m != 0 and (m > 0) == (torque > 0):
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


# ── the corners, the members and the stiffness ────────────────────────────

#: Members: (one corner, the other, kind). Corners 0–2 the bottom's A, B, C,
#: 3–5 the top's A′, B′, C′; sticks AA′, side strings AC′, end strings round each triangle.
MEMBERS: tuple[tuple[int, int, str], ...] = (
    *((i, 3 + i, "strut") for i in range(3)),
    *((i, 3 + (i - 1) % 3, "side") for i in range(3)),
    *((i, (i + 1) % 3, "end") for i in range(3)),
    *((3 + i, 3 + (i + 1) % 3, "end") for i in range(3)),
)


def corners(s: Shape) -> list[tuple[float, float, float]]:
    """The six corners: the bottom's at 0, 2π/3, −2π/3, the top's turned by the twist."""
    theta = math.radians(s.twist_deg)
    out = []
    for base, z in ((0.0, 0.0), (theta, s.height_m)):
        for k in range(3):
            a = base + 2 * math.pi * k / 3
            out.append((s.radius_m * math.cos(a), s.radius_m * math.sin(a), z))
    return out


def _member(p: Prism, s: Shape, kind: str) -> tuple[float, float]:
    """A member's force (tension positive) and axial stiffness ``g = dt/dl``:
    a slack string has none."""
    if kind == "strut":
        return -s.strut_n, DOWEL_EA_N / p.strut_m
    length, rest, force = (s.side_m, rest_side_m(p), s.side_n) if kind == "side" else (s.end_m, p.end_m, s.end_n)
    return force, (LINE_EA_N / rest if length >= rest * (1 - TAUT) else 0.0)


def stiffness_matrix(p: Prism, s: Shape) -> list[list[float]]:
    """Guest's ``K = Σ a·ĝ·aᵀ + Σ S``, 18 by 18, the corners' x, y, z in turn:
    each member's ``n·ĝ·nᵀ + (t/l)·I`` at its ends, ``ĝ = g − t/l``, less it between them."""
    x = corners(s)
    k = [[0.0] * 18 for _ in range(18)]
    for i, j, kind in MEMBERS:
        d = [x[i][c] - x[j][c] for c in range(3)]
        length = math.sqrt(sum(v * v for v in d))
        n = [v / length for v in d]
        force, g = _member(p, s, kind)
        q = force / length
        for a in range(3):
            for b in range(3):
                v = n[a] * (g - q) * n[b] + (q if a == b else 0.0)
                k[3 * i + a][3 * i + b] += v
                k[3 * j + a][3 * j + b] += v
                k[3 * i + a][3 * j + b] -= v
                k[3 * j + a][3 * i + b] -= v
    return k


def _rotate(a: list[list[float]], p: int, q: int) -> None:
    """One Jacobi rotation, zeroing ``a[p][q]`` of the symmetric ``a`` in place."""
    zeta = (a[q][q] - a[p][p]) / (2 * a[p][q])
    t = (1.0 if zeta >= 0 else -1.0) / (abs(zeta) + math.sqrt(zeta * zeta + 1))
    c = 1 / math.sqrt(t * t + 1)
    sn = t * c
    for row in a:
        rp, rq = row[p], row[q]
        row[p], row[q] = c * rp - sn * rq, sn * rp + c * rq
    ap, aq = a[p], a[q]
    for col in range(len(a)):
        vp, vq = ap[col], aq[col]
        ap[col], aq[col] = c * vp - sn * vq, sn * vp + c * vq


def eigenvalues(matrix: list[list[float]]) -> list[float]:
    """A symmetric matrix's eigenvalues by Jacobi's cyclic rotations, from the
    least up, as the rotations leave them (a naught one as rounding's few nN/m)."""
    a = [row[:] for row in matrix]
    n = len(a)
    for _ in range(SWEEPS):
        diagonal = sum(a[i][i] ** 2 for i in range(n))
        off = sum(a[i][j] ** 2 for i in range(n) for j in range(n) if i != j)
        if off <= 1e-30 * diagonal:
            break
        for p in range(n - 1):
            for q in range(p + 1, n):
                if a[p][q] != 0:
                    _rotate(a, p, q)
    return sorted(a[i][i] for i in range(n))


def modes(p: Prism, s: Shape) -> list[float]:
    """The stiffness matrix's 18 eigenvalues at ``s``, N/m, one under a
    trillionth of the largest set to naught: rounding, not stiffness."""
    values = eigenvalues(stiffness_matrix(p, s))
    largest = max(abs(v) for v in values)
    return [0.0 if abs(v) < ZERO * largest else v for v in values]


def strut_gap_m(s: Shape) -> float:
    """How far apart two sticks pass, surface to surface: their axes' closest
    approach, by the segments' closest points, less a dowel's thickness."""
    x = corners(s)
    p1, q1, p2, q2 = x[0], x[3], x[1], x[4]
    d1 = [q1[c] - p1[c] for c in range(3)]
    d2 = [q2[c] - p2[c] for c in range(3)]
    w = [p1[c] - p2[c] for c in range(3)]
    a, b, e = _dot(d1, d1), _dot(d1, d2), _dot(d2, d2)
    c, f = _dot(d1, w), _dot(d2, w)
    u = min(1.0, max(0.0, (b * f - c * e) / (a * e - b * b)))
    v = min(1.0, max(0.0, (b * u + f) / e))
    u = min(1.0, max(0.0, (b * v - c) / a))
    gap = [w[k] + u * d1[k] - v * d2[k] for k in range(3)]
    return math.sqrt(_dot(gap, gap)) - DOWEL_M


def _dot(a: list[float], b: list[float]) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def twist_stiffness_nm(s: Shape) -> float:
    """``k = 3√3·r²·T_side/t``: the torque a radian of turn costs at 150°."""
    return 3 * ROOT3 * s.radius_m**2 * s.side_n / s.side_m


@dataclass(frozen=True)
class TensegrityFigures:
    #: The prism now: held at a twist, or let go.
    now: Shape
    held: bool
    #: The side strings' shortest fit and the length they are tied to.
    shortest_side_m: float
    rest_side_m: float
    #: The prism let go: its twist, its shape.
    rest: Shape
    #: Force densities at rest, N/m: the side and end strings', the sticks'.
    q_side: float
    q_end: float
    q_strut: float
    #: k at rest, and the stiffness matrix's 18 eigenvalues at rest, from the least.
    stiffness_nm: float
    modes: list[float]
    #: The twist mode's eigenvalue (the seventh), and how many are naught.
    twist_mode: float
    zero_modes: int
    #: Where every string hangs slack, or None.
    free_range_deg: tuple[float, float] | None
    #: How far apart the sticks pass now.
    gap_m: float


def figures(p: Prism, held_deg: float | None = None) -> TensegrityFigures:
    """The page's numbers: the prism held at ``held_deg``, or let go (at 150°)."""
    rest = shape(p, REST_DEG)
    now = rest if held_deg is None else shape(p, held_deg)
    values = modes(p, rest)
    return TensegrityFigures(
        now=now,
        held=held_deg is not None,
        shortest_side_m=shortest_side_m(p),
        rest_side_m=rest_side_m(p),
        rest=rest,
        q_side=rest.side_n / rest.side_m,
        q_end=rest.end_n / rest.end_m,
        q_strut=-rest.strut_n / p.strut_m,
        stiffness_nm=twist_stiffness_nm(rest),
        modes=values,
        twist_mode=values[6],
        zero_modes=sum(1 for v in values if v == 0),
        free_range_deg=free_range_deg(p),
        gap_m=strut_gap_m(now),
    )
