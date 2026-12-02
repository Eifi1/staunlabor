"""The buckling ruler: a thin steel ruler stands upright, weights go on top, and nothing happens until, at one weight, it bows out all at once.

The exhibit is a steel ruler clamped upright at its foot, a dish on its top
end. One weight after another goes on and the ruler stays straight; then one
more, and it bends out sideways, far, at once. Held differently at its ends
it carries four or sixteen times as much before it does the same.

**Why.** A straight column under a load along its axis is in equilibrium;
the question is whether a bent one is too. Bent by ``w``, the load's lever
``P·w`` bends it further, and its own stiffness ``EI·w''`` bends it back.
Below one load the stiffness wins at every shape, and the straight column is
the only equilibrium. At that load, Euler's ``P_cr = π²EI/(KL)²``, a bent
shape is in equilibrium as well: the column buckles. ``K`` is the effective
length factor, the share of the length that bends as a column pinned at both
ends would: 2 for a column clamped at its foot and free at its top, 1 for one
pinned at both ends, ½ for one clamped at both.

**The eigenvalue problem.** ``EI·w'''' + P·w'' = 0`` with the ends'
conditions has a solution other than ``w = 0`` only for some loads, the
eigenvalues; the smallest is the critical load. Here the ruler is cut into
``N`` pieces and the equation becomes a matrix equation ``A·w = P·B·w``: ``A``
from the bending energy, the squared central second difference at every
node (a clamped end by a mirror node, a pinned or free end by leaving its
curvature out, the natural condition), ``B`` from the load's work, the
squared first difference on every piece. Both are symmetric and banded, so
how many eigenvalues lie below a load ``σ`` is how many pivots of
``A − σB`` are negative (Sylvester's law of inertia), and each eigenvalue is
found by halving a bracket 64 times. The error falls with ``1/N²``: the grid
gives ``P_N = 4EI/h²·sin²(πh/(2KL))``, ``h = L/N``, for all three ends (for two
pinned ends the discrete second derivative's eigenvalue), a little under
Euler's, to which it tends as ``h`` shrinks.

**Beyond the critical load.** The bent ruler is Euler's elastica,
``EI·θ'' + P·sin θ = 0`` along its arc, exact for large bends. Its buckled
shape is made of quarter waves, each of length ``L/n`` (``n`` = 1, 2, 4 for
the three ends), from a point where it stands parallel to the load to a point
where it does not bend (a free end, a pin, an inflection). With
``k = sin(α/2)``, ``α`` the angle there, a quarter wave of length ``ℓ``
carries ``P = EI·K(k)²/ℓ²``, so ``P/P_cr = (2K(k)/π)²``; its points are
``(2k/λ)·(1 − cos φ)`` sideways and ``(2E(φ, k) − F(φ, k))/λ`` along the
load, ``λ = K(k)/ℓ``, ``φ`` from 0 to π/2. ``K`` and ``E`` complete by the
arithmetic-geometric mean, ``F`` and ``E`` incomplete by Carlson's
symmetric integrals.

**What it leaves out.** A ruler that is not perfectly straight or a load not
exactly on its axis: a real ruler starts to bend a little before the
critical load, and its flaw picks the side, where here the page names the
side. The ruler's own weight, spread along it, which lowers the critical load
a little. The steel giving way: in the model it springs back
from any bend; a real ruler bent far takes a set. Its squeeze along its
length, and twisting.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G

Ends = Literal["clamped_free", "pinned_pinned", "clamped_clamped"]
#: The three ways the page holds the ruler, in the order it offers them.
ENDS: tuple[Ends, ...] = ("clamped_free", "pinned_pinned", "clamped_clamped")

#: The effective length factor K: the ruler bends as a column of length K·L
#: pinned at both ends would.
LENGTH_FACTOR: dict[str, float] = {"clamped_free": 2.0, "pinned_pinned": 1.0, "clamped_clamped": 0.5}
#: How many quarter waves the buckled ruler is made of: 2/K.
QUARTER_WAVES: dict[str, int] = {"clamped_free": 1, "pinned_pinned": 2, "clamped_clamped": 4}

#: The pieces the page's grid offers, and its finest.
FEWEST_PIECES = 4
MOST_PIECES = 200
PIECES = 20

#: The most load the page puts on, as a share of the critical load: a little
#: further and the ends of a ruler held at both would pass each other
#: (2E(k) = K(k), at 2.18).
MOST_RATIO = 2.0

#: Points along each quarter wave of the drawn shape.
SHAPE_STEPS = 24

#: Halvings of a bracket: past the last bit of a double from any bracket the
#: page asks.
_HALVINGS = 64
#: Steps of the arithmetic-geometric mean: it doubles its digits every step,
#: and the page's moduli (up to 0.92) need five.
_AGM_STEPS = 12


@dataclass(frozen=True)
class Ruler:
    """The exhibit's ruler: spring steel, 30 cm free above the clamp, 25 mm
    wide and 0.8 mm thick; it bends about its thin side."""

    length_m: float = 0.30
    width_m: float = 0.025
    thickness_m: float = 0.0008
    youngs_gpa: float = 200.0

    def __post_init__(self) -> None:
        if not 0.05 <= self.length_m <= 2:
            raise ValueError("a ruler is 5 cm to 2 m long")
        if not 0.002 <= self.width_m <= 0.2:
            raise ValueError("a ruler is 2 mm to 20 cm wide")
        if not 0.0001 <= self.thickness_m <= 0.01:
            raise ValueError("a ruler is 0.1 to 10 mm thick")
        if self.thickness_m > self.width_m:
            raise ValueError("a ruler is no thicker than it is wide: it bends about its thin side")
        if not 1 <= self.youngs_gpa <= 1000:
            raise ValueError("Young's modulus lies between 1 and 1000 GPa")


def _checked_ends(ends: str) -> None:
    if ends not in LENGTH_FACTOR:
        raise ValueError(f"the ends are one of {', '.join(ENDS)}")


def second_moment_m4(r: Ruler) -> float:
    """I = b·h³/12, about the axis the ruler bends about."""
    return r.width_m * r.thickness_m**3 / 12


def stiffness_n_m2(r: Ruler) -> float:
    """E·I, the ruler's bending stiffness."""
    return r.youngs_gpa * 1e9 * second_moment_m4(r)


def critical_n(r: Ruler, ends: str) -> float:
    """Euler's critical load, π²EI/(KL)²."""
    _checked_ends(ends)
    return math.pi**2 * stiffness_n_m2(r) / (LENGTH_FACTOR[ends] * r.length_m) ** 2


def critical_kg(r: Ruler, ends: str) -> float:
    """The weight on top that is the critical load."""
    return critical_n(r, ends) / G


# ── the grid: A·w = P·B·w ────────────────────────────────────────────────────


def _add(band: list[list[float]], coefficients: list[tuple[int, float]], weight: float) -> None:
    """Adds ``weight·c·cᵀ`` to a symmetric banded matrix (its diagonal and the
    two bands above it), ``c`` the coefficients on the unknowns; an index
    outside them is a node held at zero."""
    n = len(band)
    kept = [(i, c) for i, c in coefficients if 0 <= i < n]
    for i, ci in kept:
        for j, cj in kept:
            if 0 <= j - i <= 2:
                band[i][j - i] += weight * ci * cj


def grid_matrices(ends: str, pieces: int) -> tuple[list[list[float]], list[list[float]]]:
    """``A`` and ``B`` of a ruler of unit length and unit stiffness cut into
    ``pieces``, as bands: row ``i`` holds the diagonal and the two entries to
    its right. The unknowns are the nodes free to move sideways: 1 … N with a
    free top, 1 … N − 1 otherwise (node ``j`` the ``(j − 1)``-th unknown); the
    foot, node 0, never moves sideways.

    Bending: ``h·κ_j²`` at every inner node, ``κ_j = (w_{j−1} − 2w_j +
    w_{j+1})/h²``, and ``h/2·κ²`` at a clamped end, its mirror node
    ``w_{−1} = w_1`` (``w_{N+1} = w_{N−1}`` at the top). A pinned or free end
    has no curvature term: zero moment is the natural condition there. The
    load's work: ``h·((w_{j+1} − w_j)/h)²`` on every piece."""
    _checked_ends(ends)
    if not FEWEST_PIECES <= pieces <= MOST_PIECES:
        raise ValueError(f"the grid has {FEWEST_PIECES} to {MOST_PIECES} pieces")
    h = 1 / pieces
    free_top = ends == "clamped_free"
    clamped_foot = ends != "pinned_pinned"
    clamped_top = ends == "clamped_clamped"
    size = pieces if free_top else pieces - 1
    a = [[0.0, 0.0, 0.0] for _ in range(size)]
    b = [[0.0, 0.0, 0.0] for _ in range(size)]
    inv = 1 / (h * h)
    # Node j is unknown j − 1; node 0 (and node N, unless the top is free) is held.
    if clamped_foot:
        _add(a, [(0, 2 * inv)], h / 2)
    for j in range(1, pieces):
        _add(a, [(j - 2, inv), (j - 1, -2 * inv), (j, inv)], h)
    if clamped_top:
        _add(a, [(pieces - 2, 2 * inv)], h / 2)
    for j in range(pieces):
        _add(b, [(j - 1, -1 / h), (j, 1 / h)], h)
    return a, b


def _below(a: list[list[float]], b: list[list[float]], sigma: float) -> int:
    """How many eigenvalues of ``A·w = P·B·w`` lie below ``sigma``: the
    negative pivots of ``A − σB`` (``LDLᵀ`` on the band, no fill-in beyond
    it). A pivot of exactly zero counts as positive."""
    n = len(a)
    m = [[a[i][j] - sigma * b[i][j] for j in range(3)] for i in range(n)]
    negative = 0
    for k in range(n):
        d = m[k][0]
        if d < 0:
            negative += 1
        elif d == 0:
            d = 1e-300
        if k + 1 < n:
            m[k + 1][0] -= m[k][1] * m[k][1] / d
            if k + 2 < n:
                m[k + 1][1] -= m[k][1] * m[k][2] / d
        if k + 2 < n:
            m[k + 2][0] -= m[k][2] * m[k][2] / d
    return negative


def grid_eigenvalues(ends: str, pieces: int, count: int = 2) -> list[float]:
    """The ``count`` smallest eigenvalues of the grid, in units of EI/L²: each
    bracketed by doubling from 1, then halved."""
    if not 1 <= count <= 4:
        raise ValueError("one to four eigenvalues")
    a, b = grid_matrices(ends, pieces)
    if count > len(a):
        raise ValueError("more eigenvalues than unknowns")
    out = []
    for j in range(1, count + 1):
        lo, hi = 0.0, 1.0
        while _below(a, b, hi) < j:
            lo, hi = hi, 2 * hi
        for _ in range(_HALVINGS):
            mid = (lo + hi) / 2
            if _below(a, b, mid) >= j:
                hi = mid
            else:
                lo = mid
        out.append((lo + hi) / 2)
    return out


def grid_loads_n(r: Ruler, ends: str, pieces: int, count: int = 2) -> list[float]:
    """The grid's ``count`` smallest critical loads for the ruler."""
    scale = stiffness_n_m2(r) / r.length_m**2
    return [mu * scale for mu in grid_eigenvalues(ends, pieces, count)]


# ── the elastica ─────────────────────────────────────────────────────────────


def complete(k: float) -> tuple[float, float]:
    """K(k) and E(k), the complete elliptic integrals of the first and second
    kind, by the arithmetic-geometric mean: K = π/(2·M(1, √(1 − k²))),
    E = K·(1 − Σ 2^(n−1)·c_n²)."""
    if not 0 <= k < 1:
        raise ValueError("a modulus lies in [0, 1)")
    a, b, c = 1.0, math.sqrt(1 - k * k), k
    total = 0.5 * c * c
    power = 0.5
    for _ in range(_AGM_STEPS):
        a, b, c = (a + b) / 2, math.sqrt(a * b), (a - b) / 2
        power *= 2
        total += power * c * c
    big_k = math.pi / (2 * a)
    return big_k, big_k * (1 - total)


def _rf(x: float, y: float, z: float) -> float:
    """Carlson's R_F(x, y, z) by duplication, to a relative 10⁻¹⁶."""
    while True:
        sx, sy, sz = math.sqrt(x), math.sqrt(y), math.sqrt(z)
        lam = sx * (sy + sz) + sy * sz
        x, y, z = 0.25 * (x + lam), 0.25 * (y + lam), 0.25 * (z + lam)
        ave = (x + y + z) / 3
        dx, dy, dz = (ave - x) / ave, (ave - y) / ave, (ave - z) / ave
        if max(abs(dx), abs(dy), abs(dz)) <= 0.0025:
            break
    e2 = dx * dy - dz * dz
    e3 = dx * dy * dz
    return (1 + (e2 / 24 - 0.1 - 3 * e3 / 44) * e2 + e3 / 14) / math.sqrt(ave)


def _rd(x: float, y: float, z: float) -> float:
    """Carlson's R_D(x, y, z) by duplication, to a relative 10⁻¹⁶."""
    total, factor = 0.0, 1.0
    while True:
        sx, sy, sz = math.sqrt(x), math.sqrt(y), math.sqrt(z)
        lam = sx * (sy + sz) + sy * sz
        total += factor / (sz * (z + lam))
        factor *= 0.25
        x, y, z = 0.25 * (x + lam), 0.25 * (y + lam), 0.25 * (z + lam)
        ave = 0.2 * (x + y + 3 * z)
        dx, dy, dz = (ave - x) / ave, (ave - y) / ave, (ave - z) / ave
        if max(abs(dx), abs(dy), abs(dz)) <= 0.0015:
            break
    ea = dx * dy
    eb = dz * dz
    ec = ea - eb
    ed = ea - 6 * eb
    ee = ed + ec + ec
    c1, c2, c3, c4 = 3 / 14, 1 / 6, 9 / 22, 3 / 26
    series = 1 + ed * (-c1 + 0.25 * c3 * ed - 1.5 * c4 * dz * ee) + dz * (c2 * ee + dz * (-c3 * ec + dz * c4 * ea))
    return 3 * total + factor * series / (ave * math.sqrt(ave))


def incomplete(phi: float, k: float) -> tuple[float, float]:
    """F(φ, k) and E(φ, k) for 0 ≤ φ ≤ π/2, by Carlson's integrals:
    F = s·R_F(c², q, 1), E = F − k²s³/3·R_D(c², q, 1), s = sin φ,
    c = cos φ, q = 1 − k²s²."""
    if not 0 <= k < 1:
        raise ValueError("a modulus lies in [0, 1)")
    if not 0 <= phi <= math.pi / 2:
        raise ValueError("an amplitude lies in [0, π/2]")
    s = math.sin(phi)
    if s == 0:
        return 0.0, 0.0
    c = math.cos(phi)
    q = 1 - k * k * s * s
    f = s * _rf(c * c, q, 1.0)
    return f, f - k * k * s * s * s / 3 * _rd(c * c, q, 1.0)


def modulus_for(ratio: float) -> float:
    """k with (2K(k)/π)² = ``ratio``: 0 up to the critical load, the
    bracket [0, 1) halved past it."""
    if not 0 <= ratio <= MOST_RATIO:
        raise ValueError(f"the load lies between nothing and {MOST_RATIO} times the critical load")
    if ratio <= 1:
        return 0.0
    target = math.sqrt(ratio) * math.pi / 2
    lo, hi = 0.0, 0.99
    for _ in range(_HALVINGS):
        mid = (lo + hi) / 2
        if complete(mid)[0] < target:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


@dataclass(frozen=True)
class Posture:
    """The ruler under a load, in equilibrium."""

    #: The load over the critical load.
    ratio: float
    #: Whether it is bent: above the critical load, the straight ruler is no
    #: longer stable and the bent one is.
    bowed: bool
    #: k = sin(α/2).
    modulus: float
    #: α, where the ruler does not bend (the free top, the pins, the
    #: inflections), to the load's line, in degrees.
    end_angle_deg: float
    #: The furthest any point of it stands out sideways.
    sideways_m: float
    #: How far the top end comes down.
    drop_m: float
    #: Where the top end stands, sideways (only a free top moves).
    top_m: tuple[float, float]
    #: The ruler from its foot to its top: (sideways, up), on the given side.
    points: list[tuple[float, float]]


def posture(r: Ruler, ends: str, load_n: float, side: int = 1) -> Posture:
    """The elastica under ``load_n`` on the top end, bowed to ``side`` (+1
    right, −1 left), built from its quarter waves."""
    if side not in (1, -1):
        raise ValueError("a side is +1 or −1")
    ratio = load_n / critical_n(r, ends)
    k = modulus_for(ratio)
    waves = QUARTER_WAVES[ends]
    quarter = r.length_m / waves
    big_k, big_e = complete(k)
    lam = big_k / quarter
    reach = 2 * k / lam
    rise = (2 * big_e - big_k) / lam
    # One quarter wave from where it stands parallel to the load (φ = 0) to
    # where it does not bend (φ = π/2): sideways u, along the load v.
    wave = []
    for j in range(SHAPE_STEPS + 1):
        phi = math.pi / 2 * j / SHAPE_STEPS
        f, e = incomplete(phi, k)
        wave.append((reach * (1 - math.cos(phi)), (2 * e - f) / lam))
    # Each quarter wave as (sideways base, sideways sign, height base, height sign, from φ = 0 up or down).
    plan = {
        1: [(0.0, 1.0, 0.0, 1.0, True)],
        2: [(reach, -1.0, rise, -1.0, False), (reach, -1.0, rise, 1.0, True)],
        4: [
            (0.0, 1.0, 0.0, 1.0, True),
            (2 * reach, -1.0, 2 * rise, -1.0, False),
            (2 * reach, -1.0, 2 * rise, 1.0, True),
            (0.0, 1.0, 4 * rise, -1.0, False),
        ],
    }[waves]
    points: list[tuple[float, float]] = []
    for n, (x0, sx, y0, sy, up) in enumerate(plan):
        steps = wave if up else wave[::-1]
        for j, (u, v) in enumerate(steps):
            if n > 0 and j == 0:
                continue
            points.append((side * (x0 + sx * u), y0 + sy * v))
    widest = reach if waves < 4 else 2 * reach
    return Posture(
        ratio=ratio,
        bowed=k > 0,
        modulus=k,
        end_angle_deg=math.degrees(2 * math.asin(k)),
        sideways_m=widest,
        drop_m=r.length_m - waves * rise,
        top_m=points[-1],
        points=points,
    )


@dataclass(frozen=True)
class BucklingFigures:
    """What the page states about a ruler, held each way."""

    second_moment_m4: float
    stiffness_n_m2: float
    #: The critical load, N and kg, for each of :data:`ENDS`.
    critical_n: tuple[float, float, float]
    critical_kg: tuple[float, float, float]


def figures(r: Ruler) -> BucklingFigures:
    loads = [critical_n(r, e) for e in ENDS]
    weights = [critical_kg(r, e) for e in ENDS]
    return BucklingFigures(
        second_moment_m4=second_moment_m4(r),
        stiffness_n_m2=stiffness_n_m2(r),
        critical_n=(loads[0], loads[1], loads[2]),
        critical_kg=(weights[0], weights[1], weights[2]),
    )
