"""The floating ring magnets: ring magnets on a rod, every other one turned over,
so each pair of neighbours faces north to north or south to south and pushes
apart. The lowest lies on the base; each one above floats where the push of all
the others carries its weight and the weight of the rings above it. The gaps
grow from the bottom up: which is the largest, and by how much?

**The magnets.** Each ring is magnetised evenly along its axis, ``M = B_r/μ₀``,
and keeps its magnetisation whatever the others do (permanent magnets of a
recoil permeability near 1: 1.05 for neodymium, Wikipedia, "Neodymium magnet").
Its field is then that of two sheets of current round its outer and inner
walls, ``M`` amperes a metre, the inner one running the other way (Wikipedia,
"Force between magnets": the Ampèrian loop model; the pole model with charges
on the flat faces gives the same field outside and the same forces).

**The force between two rings** (:func:`repulsion_n`). Two coaxial loops of
radii ``a`` and ``b`` a distance ``s`` apart share the mutual inductance
``L(s) = μ₀ab/2·∫₀^{2π} cos φ/√(a² + b² − 2ab·cos φ + s²) dφ`` (Neumann), and
pull on each other with ``I₁I₂·dL/ds``. Summed over two sheets of thickness
``t`` whose faces are a gap ``g`` apart, the double integral along both
thicknesses leaves the second difference of an antiderivative of ``L``:

    F(g) = μ₀M²·Σ ε_a ε_b·ab·∫₀^π cos φ·[P(g) − 2P(g + t) + P(g + 2t)] dφ,
    P(s) = ln(s + √(s² + c)),   c = a² + b² − 2ab·cos φ,

over the outer and the inner wall of each ring (``ε`` = +1 outer, −1 inner),
positive apart for two rings facing like poles. For solid cylinders this is
Vokoun, Beleggia, Heller and Šittner's force (*J. Magn. Magn. Mater.* 321,
3758, 2009, eqs. 4, 6 and 7, which give it with elliptic integrals), and at
contact their eq. 10; the tests hold it to both. Its slope ``dF/dg`` takes
``1/√(s² + c)`` in place of ``P``. The angle's integral is summed by
twelve-point Gauss–Legendre on panels that shrink fourfold towards ``φ = 0``,
down to a sixteenth of the gap over the ring's radius, where the integrand
turns (at contact, a logarithm: equal walls touch there), at most 24 panels.

**The dipole** (:func:`repulsion_n`, ``law="dipole"``). Far apart, two magnets of moments
``m = M·V`` a distance ``x`` apart between their middles push with
``3μ₀m²/(2πx⁴)`` (Wikipedia, "Force between magnets"); the page sets it beside
the exact force and solves the same stack with it.

**The stack** (:func:`balance`). Ring ``k`` (``k`` = 0 at the bottom) is turned
``(−1)^k``: neighbours push, the next but one pull, the next but two push again.
The gap ``h_c`` lies over ring ``c``; summing the balances of every ring above
it, the forces between a ring below it and a ring above it carry the weight of
the ``N − 1 − c`` rings above it and the hand's push ``P`` on the top one:

    Σ_{i ≤ c < j} F_ij = (N − 1 − c)·m·g + P,   c = 0 … N − 2.

The stack comes to rest where its energy, the magnets' ``Σ W_ij`` and the
loads' ``Σ L_c·h_c``, is least, and these balances are that energy's slope.
First each gap from its two neighbours alone, ``F(h_c) = L_c``, by Newton's
method kept inside a bracket (halved where a step would leave it); then all
gaps together by Newton's method with the slopes ``∂F_ij/∂h_l = F′`` for every
gap between ``i`` and ``j``, a dense system of at most seven unknowns solved by
Gaussian elimination, each step halved until the energy falls (or the forces'
misses halve: near the end the energy's last digits are rounding). A gap whose
step would go below naught closes, the ring sitting on the one below, which
carries the rest; a closed gap whose rings are pushed apart opens again. At
most :data:`NEWTON_STEPS` steps of :data:`LINE_HALVINGS` halvings; at the
bounds' corners at most 16 steps and 20 evaluations of every pair (the tests),
for the page's stack five.

**The magnets on the page** (:class:`Ring`). The ring Flores, Kahrs,
Rinderknecht and Martí floated in their experiment (arXiv:2608.28764, 2026):
ferrite, 32 mm across with a 17 mm hole, 6 mm thick. Ferrite's remanence
0.385 T, the middle of grade Y30BH's 0.38–0.39 T, neodymium's 1.305 T, the
middle of N42's 1.29–1.32 T (supermagnete's tables); ferrite "about 5 g/cm³"
(Wikipedia, "Ferrite (magnet)"), neodymium 7.5, the middle of 7.3–7.7
(Wikipedia, "Neodymium magnet").

**What it leaves out.** The rod's friction and the rings' play on it: a real
ring tilts and leans on the rod, which holds it up a little. Magnetisation that
is not even (the pole model's faces are a real magnet's best approximation, not
its truth: Vokoun et al. measured contact forces 5 % off theirs). The
magnets' own permeability. Rings that are not alike. How the stack moves:
only where it comes to rest, not the bounce on the way.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G

MU0 = 4e-7 * math.pi

Material = Literal["ferrite", "neodymium"]
Law = Literal["exact", "dipole"]
MATERIALS: tuple[Material, ...] = ("ferrite", "neodymium")
#: The materials' densities and the remanence each starts at.
DENSITY_KG_M3: dict[str, float] = {"ferrite": 5000.0, "neodymium": 7500.0}
REMANENCE_T: dict[str, float] = {"ferrite": 0.385, "neodymium": 1.305}

#: How many rings the rod takes, and the hand's most push on the top one.
LEAST_RINGS = 2
MOST_RINGS = 8
MOST_PUSH_N = 20.0

#: Twelve-point Gauss–Legendre on [−1, 1], its positive half (the rule is symmetric).
NODES = (
    0.12523340851146894,
    0.3678314989981802,
    0.5873179542866175,
    0.7699026741943047,
    0.9041172563704748,
    0.9815606342467192,
)
WEIGHTS = (
    0.24914704581340288,
    0.23349253653835478,
    0.20316742672306584,
    0.16007832854334633,
    0.10693932599531818,
    0.047175336386511835,
)
#: The panels shrink fourfold towards φ = 0, down to a sixteenth of the
#: gap's (or the walls' difference's) share of the radius, at most this many.
SHRINK = 0.25
DETAIL = 16.0
FINEST = 24

#: The solve's bounds: halvings and doublings of a gap's bracket, Newton's
#: steps for one gap and for all, the rounds of opening and closing gaps, and
#: the step below which a gap is settled, m.
HALVINGS = 80
DOUBLINGS = 60
NEWTON_STEPS = 40
LINE_HALVINGS = 30
SETTLED_M = 1e-13
#: A step this small is taken whatever the energy's last digits say, m.
CLOSE_M = 1e-9
#: The share of its load a gap's forces may miss once the stack is at rest.
BALANCED = 1e-12


def widest_hole_m(outer_m: float) -> float:
    """The widest hole a ring ``outer_m`` across may have: four fifths of it,
    and a wall of at least a millimetre. Thinner walls cancel the outer wall's
    force against the inner's down to the sums' rounding."""
    return min(0.8 * outer_m, outer_m - 0.002)


@dataclass(frozen=True)
class Ring:
    #: Across the ring, across its hole, and its thickness along the rod, m.
    outer_m: float = 0.032
    inner_m: float = 0.017
    thickness_m: float = 0.006
    #: B_r: the remanence, T.
    remanence_t: float = 0.385
    material: Material = "ferrite"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.outer_m) and 0.003 <= self.outer_m <= 0.06):
            raise ValueError("a ring is 3 mm to 6 cm across")
        if not (math.isfinite(self.inner_m) and 0 <= self.inner_m <= widest_hole_m(self.outer_m)):
            raise ValueError("the hole is naught to four fifths of the ring, a wall of 1 mm left")
        if not (math.isfinite(self.thickness_m) and 0.001 <= self.thickness_m <= 0.02):
            raise ValueError("a ring is 1 to 20 mm thick")
        if not (math.isfinite(self.remanence_t) and 0.1 <= self.remanence_t <= 1.5):
            raise ValueError("the remanence is 0.1 to 1.5 T")
        if self.material not in MATERIALS:
            raise ValueError("a ring is ferrite or neodymium")


@dataclass(frozen=True)
class Stack:
    #: N: the rings on the rod, and P: the hand's push on the top one, N.
    rings: int = 5
    push_n: float = 0.0

    def __post_init__(self) -> None:
        r = self.rings
        if isinstance(r, bool) or not isinstance(r, int) or not LEAST_RINGS <= r <= MOST_RINGS:
            raise ValueError(f"the rod takes {LEAST_RINGS} to {MOST_RINGS} whole rings")
        if not (math.isfinite(self.push_n) and 0 <= self.push_n <= MOST_PUSH_N):
            raise ValueError(f"the hand pushes with naught to {MOST_PUSH_N:g} N")


def volume_m3(ring: Ring) -> float:
    """``V = π(R² − r²)·t``."""
    return math.pi * (ring.outer_m**2 - ring.inner_m**2) / 4 * ring.thickness_m


def mass_kg(ring: Ring) -> float:
    return DENSITY_KG_M3[ring.material] * volume_m3(ring)


def weight_n(ring: Ring) -> float:
    return mass_kg(ring) * G


def magnetisation_a_m(ring: Ring) -> float:
    """``M = B_r/μ₀``."""
    return ring.remanence_t / MU0


def moment_a_m2(ring: Ring) -> float:
    """``m = M·V``: the ring's dipole moment."""
    return magnetisation_a_m(ring) * volume_m3(ring)


def _panels(scale: float) -> list[float]:
    """The panels' edges from π down to naught, shrinking fourfold until they
    are finer than a sixteenth of ``scale``, at most :data:`FINEST` of them."""
    edges = [math.pi]
    while len(edges) < FINEST and edges[-1] > scale / DETAIL:
        edges.append(edges[-1] * SHRINK)
    edges.append(0.0)
    return edges


def _walls(a: float, b: float, gap: float, t: float) -> tuple[float, float, float]:
    """For walls of radii ``a`` and ``b``: ``∫₀^π cos φ·Δ²Q dφ``, ``∫₀^π cos φ·Δ²P dφ``
    and ``∫₀^π cos φ·Δ²P′ dφ``, the second differences over ``g``, ``g + t``,
    ``g + 2t`` of ``Q(s) = s·P(s) − r``, ``P(s) = ln(s + r)`` and ``P′(s) = 1/r``,
    ``r = √(s² + c)``: the energy's, the force's and the slope's."""
    s0, s1, s2 = gap, gap + t, gap + 2 * t
    edges = _panels(max(gap, abs(a - b)) / max(a, b))
    energy = force = slope = 0.0
    for hi, lo in itertools.pairwise(edges):
        mid, half = (hi + lo) / 2, (hi - lo) / 2
        for x, w in zip(NODES, WEIGHTS, strict=True):
            for phi in (mid - half * x, mid + half * x):
                # c = a² + b² − 2ab·cos φ, written so that equal walls near φ = 0 lose nothing.
                c = (a - b) ** 2 + 4 * a * b * math.sin(phi / 2) ** 2
                r0, r1, r2 = math.sqrt(s0 * s0 + c), math.sqrt(s1 * s1 + c), math.sqrt(s2 * s2 + c)
                p0, p1, p2 = math.log(s0 + r0), math.log(s1 + r1), math.log(s2 + r2)
                weight = math.cos(phi) * w * half
                energy += weight * (s0 * p0 - 2 * s1 * p1 + s2 * p2 - (r0 - 2 * r1 + r2))
                force += weight * (p0 - 2 * p1 + p2)
                slope += weight * (1 / r0 - 2 / r1 + 1 / r2)
    return energy, force, slope


def _exact(ring: Ring, gap: float) -> tuple[float, float, float]:
    """Two rings turned the same way, ``gap`` apart: their energy ``W``, the
    force on the upper ``F = −dW/dg``, up positive (negative: they attract),
    and its slope ``dF/dg``."""
    walls = [(ring.outer_m / 2, 1.0)]
    if ring.inner_m > 0:
        walls.append((ring.inner_m / 2, -1.0))
    energy = force = slope = 0.0
    for i, (a, ea) in enumerate(walls):
        for b, eb in walls[i:]:
            # The outer wall with the inner and the inner with the outer are the same integral.
            k = (1.0 if a == b else 2.0) * ea * eb * a * b
            e, f, df = _walls(a, b, gap, ring.thickness_m)
            energy, force, slope = energy + k * e, force + k * f, slope + k * df
    k = MU0 * magnetisation_a_m(ring) ** 2
    return -k * energy, k * force, k * slope


def _dipole(ring: Ring, gap: float) -> tuple[float, float, float]:
    """The same for two point dipoles at the rings' middles, ``x = g + t``
    apart: ``W = −k/(3x³)``, ``F = −k/x⁴``, ``k = 3μ₀m²/(2π)``."""
    x = gap + ring.thickness_m
    k = 3 * MU0 * moment_a_m2(ring) ** 2 / (2 * math.pi)
    return -k / (3 * x**3), -k / x**4, 4 * k / x**5


def _check_gap(gap: float) -> None:
    if not (math.isfinite(gap) and gap >= 0):
        raise ValueError("a gap is naught or more")


def _pair(ring: Ring, gap: float, law: Law) -> tuple[float, float, float]:
    return _exact(ring, gap) if law == "exact" else _dipole(ring, gap)


def repulsion_n(ring: Ring, gap: float, law: Law = "exact") -> float:
    """``F(g)``: how hard two rings facing like poles, ``gap`` apart, push
    apart; with ``law="dipole"`` as point dipoles, ``3μ₀m²/(2πx⁴)``, ``x = g + t``."""
    _check_gap(gap)
    return -_pair(ring, gap, law)[1]


def contact_n(ring: Ring) -> float:
    """The push between two rings touching, like poles together: what it takes
    to press them on each other."""
    return repulsion_n(ring, 0.0)


def _nearest(ring: Ring, load: float, law: Law) -> float:
    """The gap where two neighbours alone carry ``load``: naught if they cannot.
    Newton's method on the push, kept inside a bracket that halves where a step
    would leave it."""
    if -_pair(ring, 0.0, law)[1] <= load:
        return 0.0
    lo, hi = 0.0, ring.thickness_m
    for _ in range(DOUBLINGS):
        if -_pair(ring, hi, law)[1] < load:
            break
        lo, hi = hi, 2 * hi
    x = hi
    for _ in range(HALVINGS):
        _, f, df = _pair(ring, x, law)
        if -f > load:
            lo = x
        else:
            hi = x
        nxt = x - (load + f) / df if df > 0 else (lo + hi) / 2
        if not lo < nxt < hi:
            nxt = (lo + hi) / 2
        if abs(nxt - x) <= SETTLED_M:
            return nxt
        x = nxt
    return x


def _gap_between(gaps: list[float], i: int, j: int, t: float) -> float:
    """The gap between ring ``i`` and ring ``j`` above it: the gaps between and
    the rings between."""
    return sum(gaps[i:j]) + (j - i - 1) * t


@dataclass(frozen=True)
class _State:
    #: U: the magnets' energy and the loads' (the weights and the push lifted).
    energy: float
    #: For every gap: the forces between a ring below it and a ring above it,
    #: up positive, and their slopes against every gap.
    across: list[float]
    slopes: list[list[float]]


def _state(ring: Ring, gaps: list[float], loads: list[float], law: Law) -> _State:
    n, t = len(gaps) + 1, ring.thickness_m
    energy = sum(load * g for load, g in zip(loads, gaps, strict=True))
    across = [0.0] * (n - 1)
    slopes = [[0.0] * (n - 1) for _ in range(n - 1)]
    for i in range(n):
        for j in range(i + 1, n):
            w, f, df = _pair(ring, _gap_between(gaps, i, j, t), law)
            # Rings an odd number apart face like poles and push: energy and force turn over.
            sign = -1.0 if (j - i) % 2 else 1.0
            energy += sign * w
            for c in range(i, j):
                across[c] += sign * f
                for gap in range(i, j):
                    slopes[c][gap] += sign * df
    return _State(energy, across, slopes)


def _solve_linear(a: list[list[float]], b: list[float]) -> list[float]:
    """``a·x = b`` by Gaussian elimination with partial pivoting."""
    n = len(b)
    rows = [[*row, v] for row, v in zip(a, b, strict=True)]
    for k in range(n):
        p = max(range(k, n), key=lambda r: abs(rows[r][k]))
        rows[k], rows[p] = rows[p], rows[k]
        for r in range(k + 1, n):
            f = rows[r][k] / rows[k][k]
            for c in range(k, n + 1):
                rows[r][c] -= f * rows[k][c]
    x = [0.0] * n
    for k in reversed(range(n)):
        x[k] = (rows[k][n] - sum(rows[k][c] * x[c] for c in range(k + 1, n))) / rows[k][k]
    return x


def _direction(state: _State, gaps: list[float], loads: list[float]) -> list[float]:
    """Newton's step for the gaps free to move, naught for a closed gap its
    rings press shut; where Newton's step would not go downhill, the slope
    down, each gap scaled by its own stiffness."""
    grad = [load - f for load, f in zip(loads, state.across, strict=True)]
    free = [c for c, g in enumerate(gaps) if g > 0 or grad[c] < 0]
    step = [0.0] * len(gaps)
    if not free:
        return step
    hess = [[-state.slopes[c][k] for k in free] for c in free]
    moves = _solve_linear(hess, [-grad[c] for c in free])
    if sum(grad[c] * m for c, m in zip(free, moves, strict=True)) >= 0:
        moves = [-grad[c] / abs(hess[i][i]) for i, c in enumerate(free)]
    for c, m in zip(free, moves, strict=True):
        step[c] = m
    return step


def _unbalanced(state: _State, gaps: list[float], loads: list[float]) -> float:
    """The largest share of its load a gap's forces miss, over the gaps not
    pressed shut."""
    worst = 0.0
    for c, (g, load) in enumerate(zip(gaps, loads, strict=True)):
        miss = load - state.across[c]
        if g > 0 or miss < 0:
            worst = max(worst, abs(miss) / load)
    return worst


@dataclass(frozen=True)
class Balance:
    #: The gaps from the bottom up, m, and which of them are closed.
    gaps_m: tuple[float, ...]
    closed: tuple[bool, ...]
    #: Newton's steps, and every evaluation of all the pairs they took.
    steps: int
    evaluations: int


def balance(ring: Ring, stack: Stack, law: Law = "exact") -> Balance:
    """Where the rings come to rest: each gap from its neighbours alone, then
    all together, downhill in the energy by Newton's steps, halved until the
    energy falls, a gap that would go below naught closed."""
    n, w = stack.rings, weight_n(ring)
    loads = [(n - 1 - c) * w + stack.push_n for c in range(n - 1)]
    gaps = [_nearest(ring, load, law) for load in loads]
    state = _state(ring, gaps, loads, law)
    steps = evaluations = 0
    for _ in range(NEWTON_STEPS):
        if _unbalanced(state, gaps, loads) <= BALANCED:
            break
        step = _direction(state, gaps, loads)
        if max(abs(s) for s in step) <= SETTLED_M:
            break
        steps += 1
        lam = 1.0
        for _ in range(LINE_HALVINGS):
            trial = [max(0.0, g + lam * s) for g, s in zip(gaps, step, strict=True)]
            evaluations += 1
            tried = _state(ring, trial, loads, law)
            # Close to the end the energy's last digits are noise: a step that halves
            # what is left of the forces, or one that small, is taken.
            if (
                tried.energy < state.energy
                or _unbalanced(tried, trial, loads) < _unbalanced(state, gaps, loads) / 2
                or lam * max(abs(s) for s in step) <= CLOSE_M
            ):
                break
            lam /= 2
        else:
            break
        moved = max(abs(a - b) for a, b in zip(trial, gaps, strict=True))
        gaps, state = trial, tried
        if moved <= SETTLED_M:
            break
    return Balance(gaps_m=tuple(gaps), closed=tuple(g == 0 for g in gaps), steps=steps, evaluations=evaluations)


def heights_m(ring: Ring, gaps: tuple[float, ...]) -> tuple[float, ...]:
    """Each ring's lower face over the base, from the bottom up."""
    out, z = [0.0], 0.0
    for g in gaps:
        z += ring.thickness_m + g
        out.append(z)
    return tuple(out)


def scale_n(ring: Ring, gaps: tuple[float, ...]) -> float:
    """What the rings above push on the lowest with: a balance under it reads
    this and the lowest ring's own weight."""
    return _state(ring, list(gaps), [0.0] * len(gaps), "exact").across[0]


@dataclass(frozen=True)
class StackFigures:
    #: The gaps from the bottom up, m, which are closed, and each ring's lower face.
    gaps_m: tuple[float, ...]
    closed: tuple[bool, ...]
    heights_m: tuple[float, ...]
    #: The same stack with point dipoles.
    dipole_gaps_m: tuple[float, ...]
    #: Which gap is the largest and which the smallest (naught is the lowest),
    #: and the largest over the smallest; None where the smallest is closed.
    largest: int
    smallest: int
    ratio: float | None
    dipole_ratio: float | None
    #: One ring: its mass and weight, its dipole moment, the push of two at contact.
    mass_kg: float
    weight_n: float
    moment_a_m2: float
    contact_n: float
    #: What the rings above push on the lowest with: their weight and the hand's push.
    scale_n: float
    #: The top of the stack over the base.
    top_m: float


def _ratio(gaps: tuple[float, ...]) -> float | None:
    least = min(gaps)
    return max(gaps) / least if least > 0 else None


def figures(ring: Ring, stack: Stack) -> StackFigures:
    """The page's numbers for ``stack`` rings of ``ring``."""
    exact = balance(ring, stack)
    dipole = balance(ring, stack, "dipole")
    gaps = exact.gaps_m
    heights = heights_m(ring, gaps)
    return StackFigures(
        gaps_m=gaps,
        closed=exact.closed,
        heights_m=heights,
        dipole_gaps_m=dipole.gaps_m,
        largest=max(range(len(gaps)), key=lambda c: gaps[c]),
        smallest=min(range(len(gaps)), key=lambda c: gaps[c]),
        ratio=_ratio(gaps),
        dipole_ratio=_ratio(dipole.gaps_m),
        mass_kg=mass_kg(ring),
        weight_n=weight_n(ring),
        moment_a_m2=moment_a_m2(ring),
        contact_n=contact_n(ring),
        scale_n=scale_n(ring, gaps),
        top_m=heights[-1] + ring.thickness_m,
    )
