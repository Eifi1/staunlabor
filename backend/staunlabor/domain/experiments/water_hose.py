"""The dancing hose (the page ``hose``): a hose hangs from an arm over a
pond, water spouting from its lower end. With little water its end sways
slowly to and fro, like a pendulum; turned full on, the hose whips about.

**The model.** A cantilevered pipe conveying fluid (Gregory and Païdoussis,
*Proc. R. Soc. A* 293, 512–527, 1966; Païdoussis, *J. Mech. Eng. Sci.* 12,
85–103, 1970, for the hanging one): an Euler–Bernoulli beam clamped at the top
and free below, water flowing through it at the speed ``U``, swinging in one
plane. Measured from the clamp in ``ξ = x/L`` and in the time
``τ = √(EI/(M + m))·t/L²``, its small sideways deflection ``η = w/L`` obeys

    η'''' + [u² − γ·(1 − ξ)]·η'' + 2·√β·u·η̇' + γ·η' + η̈ = 0,

``η = η' = 0`` at the clamp and ``η'' = η''' = 0`` at the free end, with the
flow speed ``u = √(M/EI)·U·L``, the mass ratio ``β = M/(M + m)`` and the
gravity parameter ``γ = (M + m)·g·L³/EI`` (``M`` the water's mass per metre,
``m`` the empty hose's). ``u²·η''`` is the water turning with the hose: at the
free end its momentum flux ``ρ·A·U²`` pushes along the hose's own direction,
a follower force; ``2·√β·u·η̇'`` is the Coriolis force of water flowing
through a hose that turns, which first damps the swinging; the two ``γ``
terms are the weight below each point, which pulls the hanging hose straight.

**Galerkin.** ``η = Σ φⱼ(ξ)·qⱼ(τ)`` over the first :data:`MODES` modes of the
cantilever beam, ``φⱼ = cosh λⱼξ − cos λⱼξ − σⱼ·(sinh λⱼξ − sin λⱼξ)`` with
``1 + cos λ·cosh λ = 0`` (:func:`beam_root`) and
``σ = (sinh λ − sin λ)/(cosh λ + cos λ)``; orthonormal on ``[0, 1]``. Projected
on each mode, ``q̈ + 2√β·u·B·q̇ + [Λ + (u² − γ)·C + γ·D + γ·B]·q = 0`` with
``Bᵢⱼ = ∫φᵢφⱼ'``, ``Cᵢⱼ = ∫φᵢφⱼ''``, ``Dᵢⱼ = ∫ξ·φᵢφⱼ''`` and ``Λ = diag(λⱼ⁴)``
(Païdoussis's own projection), the integrals by Gauss and Legendre's rule
(:func:`modal_integrals`).

**Stable or not.** ``q = q₀·e^(sτ)``: ``det(s²·I + s·2√β·u·B + K) = 0``, a
polynomial of degree ``2N`` in ``s``. Its roots (:func:`eigenvalues`) by
Durand and Kerner's iteration, the determinant itself evaluated at each guess
(Gauss's elimination over plain float pairs, so the port repeats it), followed
from the flowless hose, whose roots start near ``±i·√Kⱼⱼ``, in steps of the
flow: each root keeps its mode. Païdoussis writes ``η ∝ e^(iωτ)``, so
``ω = −i·s``: ``Re ω`` the mode's frequency, ``Im ω`` its damping; a mode whose
``Im ω`` turns negative grows, the hose flutters (:func:`critical_speed`,
``u_cr``, the scan's crossing halved). No damping of the hose's own: without
water it swings on.

**The time loop** (:func:`rhs`, :func:`advance`): ``(q, q̇)`` stepped by the
shared Runge–Kutta at :data:`STEP_TAU`. The linear equations hold for small
slopes, and above ``u_cr`` they grow without end; so the drawing is held at
:data:`CAP_SLOPE`, the hose's slope as a root mean square along it: past it
the whole state is scaled down, which keeps the growing motion's shape and
rhythm and lets it go on whipping. That cap is the drawing's, not physics: a
real hose's swing is limited by its large bends, which the model does not
compute. A nudge (:func:`nudged`) sets the hose's lower part moving sideways,
:data:`NUDGE_M_S` at its end.

**The hose** (:class:`Hose`): a garden hose 16 mm inside and 20 mm outside;
its bending stiffness from Guo, Zheng and Palffy-Muhoray's measured hose
(arXiv:2009.06698, 2021: ``I = 3.27·10⁻⁹ m⁴``, the effective modulus
19.4 MPa), its own mass from its wall at an assumed 1300 kg/m³ (soft PVC), cold
water at 1000 kg/m³; its hanging length is the page's.

**What it leaves out.** Damping in the hose's wall and the air's; the hose's
large bends (a whipping hose's real amplitude, and its swinging in every
direction rather than in one plane); a nozzle, swirl and the water's
velocity profile (the flow is a plug at ``U``); the pressure that stretches a
real hose; the modes past the :data:`MODES`-th, so ``u_cr`` is a Galerkin
value: twelve modes put it 0.14 % lower for the page's hose, 0.15 % for the
longest one the page offers.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass
from functools import cache

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The cantilever's modes the Galerkin sum keeps.
MODES = 8

#: Cold water, kg/m³.
WATER_KG_M3 = 1000.0

#: The measured hose (Guo, Zheng & Palffy-Muhoray 2021): its diameters, m, its
#: second moment of area, m⁴, and its effective modulus for bending, Pa.
HOSE_INNER_M = 0.016
HOSE_OUTER_M = 0.020
HOSE_AREA_MOMENT_M4 = 3.27e-9
HOSE_MODULUS_PA = 19.4e6

#: The hose's wall, kg/m³: soft PVC, assumed.
WALL_KG_M3 = 1300.0

#: m³/s in a litre a minute.
M3_S_PER_L_MIN = 1e-3 / 60

#: The page's flow, L/min: where it starts and the slider's end.
START_FLOW_L_MIN = 40.0
FLOW_MAX_L_MIN = 150.0

#: The hanging lengths the page offers, m: up to the longest, eight modes put
#: ``u_cr`` within 0.15 % of twelve's.
LENGTH_MIN_M = 0.3
LENGTH_MAX_M = 1.2

#: The beam's roots: halvings of their bracket of π, far below a bit.
BEAM_HALVINGS = 100

#: Gauss and Legendre's rule: nodes per panel, and panels over ``[0, 1]``.
GAUSS_NODES = 16
GAUSS_PANELS = 8

#: Durand and Kerner's iteration: the most rounds per flow, and the move,
#: relative to the largest root, below which the roots have settled.
ROOT_ROUNDS = 200
ROOT_SETTLED = 1e-14

#: A root's real or imaginary part below this share of its size is
#: rounding, and naught: the flowless hose's roots lie on the imaginary axis.
AXIS_SHARE = 1e-12

#: The flow's step between two settled sets of roots, in ``u``.
U_WALK = 0.25

#: A mode grows where its ``Re s`` passes this share of the largest root: the
#: roots settle some ten thousand times finer.
GROWING = 1e-10

#: ``u_cr`` is looked for up to here, in steps of :data:`U_WALK`, each change
#: halved this often (a bracket of 0.25 to 10⁻¹³).
U_MAX = 40.0
CRITICAL_HALVINGS = 41

#: The time loop's step in ``τ``: the eighth mode's root, some 600, times it
#: is about one, well inside the Runge–Kutta's reach.
STEP_TAU = 0.002

#: The drawing's limit: the slope's root mean square along the hose, rad.
CAP_SLOPE = 0.5

#: A nudge sets the hose's end moving sideways at this speed, m/s, the part
#: above it as ``ξ²``.
NUDGE_M_S = 0.5

Pair = tuple[float, float]
Matrix = tuple[tuple[float, ...], ...]


@dataclass(frozen=True)
class Hose:
    """The hanging hose: its length below the clamp, its inner diameter, its
    bending stiffness ``EI``, its own mass per metre, and gravity (naught for
    a hose swinging in a horizontal plane)."""

    length_m: float = 1.0
    inner_m: float = HOSE_INNER_M
    stiffness_n_m2: float = HOSE_MODULUS_PA * HOSE_AREA_MOMENT_M4
    mass_kg_m: float = WALL_KG_M3 * math.pi / 4 * (HOSE_OUTER_M**2 - HOSE_INNER_M**2)
    gravity_m_s2: float = G

    def __post_init__(self) -> None:
        if not 0.05 <= self.length_m <= 5:
            raise ValueError("the hose hangs 5 cm to 5 m")
        if not 0.001 <= self.inner_m <= 0.1:
            raise ValueError("the hose is 1 to 100 mm wide inside")
        if not 1e-6 <= self.stiffness_n_m2 <= 1e3 or not 0 < self.mass_kg_m <= 100:
            raise ValueError("the hose's stiffness lies between 10⁻⁶ and 1000 N·m², its mass up to 100 kg/m")
        if not 0 <= self.gravity_m_s2 <= 30:
            raise ValueError("gravity lies between 0 and 30 m/s²")


# ── the hose in Païdoussis's numbers ─────────────────────────────────────────


def water_kg_m(h: Hose) -> float:
    """``M = ρ·π·d²/4``, the water's mass per metre."""
    return WATER_KG_M3 * math.pi / 4 * h.inner_m**2


def mass_ratio(h: Hose) -> float:
    """``β = M/(M + m)``."""
    water = water_kg_m(h)
    return water / (water + h.mass_kg_m)


def gravity_parameter(h: Hose) -> float:
    """``γ = (M + m)·g·L³/EI``."""
    return (water_kg_m(h) + h.mass_kg_m) * h.gravity_m_s2 * h.length_m**3 / h.stiffness_n_m2


def speed_m_s(h: Hose, flow_l_min: float) -> float:
    """``U = Q/A``, the water's speed through the hose."""
    if not 0 <= flow_l_min <= 10 * FLOW_MAX_L_MIN:
        raise ValueError(f"the flow lies between 0 and {10 * FLOW_MAX_L_MIN:g} L/min")
    return flow_l_min * M3_S_PER_L_MIN / (math.pi / 4 * h.inner_m**2)


def u_per_m_s(h: Hose) -> float:
    """``u/U = √(M/EI)·L``, s/m."""
    return math.sqrt(water_kg_m(h) / h.stiffness_n_m2) * h.length_m


def flow_u(h: Hose, flow_l_min: float) -> float:
    """``u = √(M/EI)·U·L`` at a flow."""
    return u_per_m_s(h) * speed_m_s(h, flow_l_min)


def time_scale_per_s(h: Hose) -> float:
    """``dτ/dt = √(EI/(M + m))/L²``."""
    return math.sqrt(h.stiffness_n_m2 / (water_kg_m(h) + h.mass_kg_m)) / h.length_m**2


def thrust_n(h: Hose, flow_l_min: float) -> float:
    """The water's momentum flux out of the end, ``ρ·A·U²``, N: the push along
    the hose's end."""
    return WATER_KG_M3 * math.pi / 4 * h.inner_m**2 * speed_m_s(h, flow_l_min) ** 2


def flow_l_min(h: Hose, u: float) -> float:
    """The flow at which the hose's ``u`` is ``u``."""
    return u / u_per_m_s(h) * math.pi / 4 * h.inner_m**2 / M3_S_PER_L_MIN


# ── the cantilever's modes ───────────────────────────────────────────────────


def beam_root(r: int) -> float:
    """``λ_r``, the ``r``-th root of ``1 + cos λ·cosh λ = 0``: there is one
    between ``(r − 1)π`` and ``rπ``, where ``cos λ + 1/cosh λ`` changes sign."""
    if r < 1:
        raise ValueError("the modes count from one")
    lo, hi = (r - 1) * math.pi, r * math.pi
    above = math.cos(lo) + 1 / math.cosh(lo) > 0
    for _ in range(BEAM_HALVINGS):
        mid = (lo + hi) / 2
        if (math.cos(mid) + 1 / math.cosh(mid) > 0) == above:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


@dataclass(frozen=True)
class Mode:
    """A cantilever mode: ``λ``, ``σ``, and ``1 − σ`` written so it keeps its
    digits where ``σ`` is within ``e^(−λ)`` of one."""

    lam: float
    sigma: float
    one_minus_sigma: float


@cache
def mode(r: int) -> Mode:
    lam = beam_root(r)
    below = math.cosh(lam) + math.cos(lam)
    return Mode(
        lam=lam,
        sigma=(math.sinh(lam) - math.sin(lam)) / below,
        one_minus_sigma=(math.exp(-lam) + math.cos(lam) + math.sin(lam)) / below,
    )


def mode_values(m: Mode, xi: float) -> tuple[float, float, float]:
    """``(φ, φ', φ'')`` at ``ξ``; ``cosh − σ·sinh`` as
    ``((1 − σ)·e^(λξ) + (1 + σ)·e^(−λξ))/2``, which stays small where both
    hyperbolic functions are large."""
    lam, sigma = m.lam, m.sigma
    grow, fade = m.one_minus_sigma * math.exp(lam * xi), (1 + sigma) * math.exp(-lam * xi)
    c, s = math.cos(lam * xi), math.sin(lam * xi)
    even, odd = (grow + fade) / 2, (grow - fade) / 2
    return (even - c + sigma * s, lam * (odd + s + sigma * c), lam * lam * (even + c - sigma * s))


def gauss_legendre(n: int) -> tuple[tuple[float, ...], tuple[float, ...]]:
    """The ``n`` nodes and weights of Gauss and Legendre's rule on
    ``[−1, 1]``: Newton's iteration on the Legendre polynomial from
    ``cos(π(i − ¼)/(n + ½))``."""
    nodes, weights = [], []
    for i in range(1, n + 1):
        x, slope = math.cos(math.pi * (i - 0.25) / (n + 0.5)), 1.0
        for _ in range(100):
            p0, p1 = 1.0, x
            for k in range(2, n + 1):
                p0, p1 = p1, ((2 * k - 1) * x * p1 - (k - 1) * p0) / k
            slope = n * (x * p1 - p0) / (x * x - 1)
            dx = p1 / slope
            x -= dx
            if abs(dx) <= 1e-16:
                break
        nodes.append(x)
        weights.append(2 / ((1 - x * x) * slope * slope))
    return tuple(nodes), tuple(weights)


def quadrature_points() -> tuple[tuple[float, float], ...]:
    """``(ξ, weight)`` over ``[0, 1]``: the rule on each of the panels."""
    nodes, weights = gauss_legendre(GAUSS_NODES)
    out = []
    for p in range(GAUSS_PANELS):
        a, b = p / GAUSS_PANELS, (p + 1) / GAUSS_PANELS
        out += [((a + b) / 2 + (b - a) / 2 * x, (b - a) / 2 * w) for x, w in zip(nodes, weights, strict=True)]
    return tuple(out)


@dataclass(frozen=True)
class Integrals:
    """The projections, ``[i][j]`` the ``i``-th mode against the ``j``-th's
    derivative: ``B = ∫φᵢφⱼ'``, ``C = ∫φᵢφⱼ''``, ``D = ∫ξ·φᵢφⱼ''``; ``S = ∫φᵢ'φⱼ'``
    (the slope's square, for the cap); ``P = ∫ξ²·φⱼ`` (the nudge's profile);
    ``E = ∫φᵢφⱼ``, one on the diagonal."""

    lam: tuple[float, ...]
    b: Matrix
    c: Matrix
    d: Matrix
    s: Matrix
    p: tuple[float, ...]
    e: Matrix


@cache
def modal_integrals(n: int = MODES) -> Integrals:
    """The projections of the first ``n`` modes, by the rule."""
    if not 1 <= n <= 12:
        raise ValueError("one to twelve modes")
    modes = [mode(r) for r in range(1, n + 1)]
    sums = {key: [[0.0] * n for _ in range(n)] for key in "bcdse"}
    p = [0.0] * n
    for xi, w in quadrature_points():
        v = [mode_values(m, xi) for m in modes]
        for i in range(n):
            p[i] += w * xi * xi * v[i][0]
            for j in range(n):
                sums["b"][i][j] += w * v[i][0] * v[j][1]
                sums["c"][i][j] += w * v[i][0] * v[j][2]
                sums["d"][i][j] += w * xi * v[i][0] * v[j][2]
                sums["s"][i][j] += w * v[i][1] * v[j][1]
                sums["e"][i][j] += w * v[i][0] * v[j][0]
    frozen = {key: tuple(tuple(row) for row in rows) for key, rows in sums.items()}
    return Integrals(lam=tuple(m.lam for m in modes), p=tuple(p), **frozen)


def matrices(beta: float, gamma: float, u: float) -> tuple[Matrix, Matrix]:
    """``(2√β·u·B, Λ + (u² − γ)·C + γ·D + γ·B)``: the damping and the stiffness."""
    check_numbers(beta, gamma, u)
    a = modal_integrals()
    n = len(a.lam)
    damping = tuple(tuple(2 * math.sqrt(beta) * u * a.b[i][j] for j in range(n)) for i in range(n))
    stiffness = tuple(
        tuple(
            (a.lam[i] ** 4 if i == j else 0.0) + (u * u - gamma) * a.c[i][j] + gamma * a.d[i][j] + gamma * a.b[i][j]
            for j in range(n)
        )
        for i in range(n)
    )
    return damping, stiffness


def check_numbers(beta: float, gamma: float, u: float) -> None:
    if not 0 <= beta <= 1:
        raise ValueError("the mass ratio lies between 0 and 1")
    if not 0 <= gamma <= 500:
        raise ValueError("the gravity parameter lies between 0 and 500 (hanging)")
    if not 0 <= u <= 100:
        raise ValueError("the flow speed u lies between 0 and 100")


# ── the roots ────────────────────────────────────────────────────────────────


def _mul(a: Pair, b: Pair) -> Pair:
    return (a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0])


def _div(a: Pair, b: Pair) -> Pair:
    d = b[0] * b[0] + b[1] * b[1]
    return ((a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d)


def determinant(damping: Matrix, stiffness: Matrix, s: Pair) -> Pair:
    """``det(s²·I + s·damping + stiffness)``: Gauss's elimination with the
    largest pivot (by ``|re| + |im|``) in each column."""
    n = len(stiffness)
    s2 = _mul(s, s)
    a = [
        [
            (
                stiffness[i][j] + s[0] * damping[i][j] + (s2[0] if i == j else 0.0),
                s[1] * damping[i][j] + (s2[1] if i == j else 0.0),
            )
            for j in range(n)
        ]
        for i in range(n)
    ]
    det: Pair = (1.0, 0.0)
    for k in range(n):
        pivot = max(range(k, n), key=lambda i: abs(a[i][k][0]) + abs(a[i][k][1]))
        if a[pivot][k] == (0.0, 0.0):
            return (0.0, 0.0)
        if pivot != k:
            a[k], a[pivot] = a[pivot], a[k]
            det = (-det[0], -det[1])
        det = _mul(det, a[k][k])
        for i in range(k + 1, n):
            f = _div(a[i][k], a[k][k])
            for j in range(k + 1, n):
                fa = _mul(f, a[k][j])
                a[i][j] = (a[i][j][0] - fa[0], a[i][j][1] - fa[1])
    return det


def _round(damping: Matrix, stiffness: Matrix, z: list[Pair]) -> tuple[list[Pair], float]:
    """One round of Durand and Kerner: every root moved by the determinant
    over the product of its distances to the others (the polynomial is
    monic), all from the last round's guesses; and the largest move."""
    moved, out = 0.0, []
    for i, zi in enumerate(z):
        den: Pair = (1.0, 0.0)
        for j, zj in enumerate(z):
            if j != i:
                den = _mul(den, (zi[0] - zj[0], zi[1] - zj[1]))
        step = _div(determinant(damping, stiffness, zi), den)
        out.append((zi[0] - step[0], zi[1] - step[1]))
        moved = max(moved, abs(step[0]) + abs(step[1]))
    return out, moved


def _snap(r: Pair) -> Pair:
    """A part that is only rounding made naught (:data:`AXIS_SHARE`)."""
    size = abs(r[0]) + abs(r[1])
    return (0.0 if abs(r[0]) <= AXIS_SHARE * size else r[0], 0.0 if abs(r[1]) <= AXIS_SHARE * size else r[1])


def settle(damping: Matrix, stiffness: Matrix, start: list[Pair]) -> list[Pair]:
    """The roots from guesses near them, the guesses' order kept."""
    z = list(start)
    for _ in range(ROOT_ROUNDS):
        z, moved = _round(damping, stiffness, z)
        if moved <= ROOT_SETTLED * max(abs(r[0]) + abs(r[1]) for r in z):
            break
    return [_snap(r) for r in z]


def _nudge_off_pairs(z: list[Pair]) -> list[Pair]:
    """Guesses turned a little, all the same way: a conjugate pair's two
    guesses mirror each other, and the iteration could not then let them
    meet on the real axis and part along it."""
    return [(r[0] - 1e-6 * r[1], r[1] + 1e-6 * r[0]) for r in z]


def rest_roots(beta: float, gamma: float) -> list[Pair]:
    """The roots without flow, mode by mode: ``±i·√Kⱼⱼ`` as the guesses
    (the stiffness is nearly diagonal), the upper one of each mode first."""
    damping, stiffness = matrices(beta, gamma, 0.0)
    start: list[Pair] = []
    for j, row in enumerate(stiffness):
        w = math.sqrt(abs(row[j]))
        start += [(-0.01 * w, 1.001 * w), (-0.013 * w, -0.999 * w)]
    return settle(damping, stiffness, start)


def walk(beta: float, gamma: float, z: list[Pair], u_from: float, u_to: float) -> list[Pair]:
    """The roots at ``u_to`` from those at ``u_from``, in steps of at most
    :data:`U_WALK`: each root stays its mode's."""
    steps = max(1, math.ceil(abs(u_to - u_from) / U_WALK))
    for k in range(1, steps + 1):
        z = settle(*matrices(beta, gamma, u_from + (u_to - u_from) * k / steps), _nudge_off_pairs(z))
    return z


def eigenvalues(beta: float, gamma: float, u: float) -> list[Pair]:
    """The ``2N`` roots ``s`` at ``u``, as ``(re, im)``, followed from the
    flowless hose: ``[2j]`` and ``[2j + 1]`` are the ``j``-th mode's, the one
    that started above the real axis first."""
    z = rest_roots(beta, gamma)
    return z if u == 0 else walk(beta, gamma, z, 0.0, u)


def omegas(z: list[Pair]) -> list[Pair]:
    """Each root's ``ω = −i·s``, ``(Re ω, Im ω)``: the frequency and the
    damping, in ``τ``'s units. A root and its conjugate are one motion; the
    one with ``Re ω ≥ 0`` is Païdoussis's. Followed by the flow, a mode's two
    roots can meet on the axis and part, so either may be that one."""
    return [(r[1], -r[0]) for r in z]


def growth(z: list[Pair]) -> float:
    """The largest ``Re s``: the fastest-growing mode's rate, or the slowest
    one's dying away, in ``τ``'s units."""
    return max(r[0] for r in z)


def growing(z: list[Pair]) -> bool:
    return growth(z) > GROWING * max(abs(r[0]) + abs(r[1]) for r in z)


def critical_speed(beta: float, gamma: float, u_max: float = U_MAX) -> float | None:
    """``u_cr``: the least ``u`` at which a mode grows, scanned in steps of
    :data:`U_WALK` and the first change halved; ``None`` below ``u_max``."""
    check_numbers(beta, gamma, u_max)
    z, u = rest_roots(beta, gamma), 0.0
    while u < u_max:
        hi = min(u_max, u + U_WALK)
        z_hi = walk(beta, gamma, z, u, hi)
        if growing(z_hi):
            return _halve(beta, gamma, z, u, hi)
        z, u = z_hi, hi
    return None


def flutter_rate(beta: float, gamma: float, u_cr: float) -> float:
    """The frequency in ``τ``'s units, ``|Im s|``, of the root furthest right
    at ``u_cr``: the motion that starts to grow there."""
    z = eigenvalues(beta, gamma, u_cr)
    return abs(max(z, key=lambda r: r[0])[1])


def _halve(beta: float, gamma: float, z: list[Pair], lo: float, hi: float) -> float:
    for _ in range(CRITICAL_HALVINGS):
        mid = (lo + hi) / 2
        z_mid = walk(beta, gamma, z, lo, mid)
        if growing(z_mid):
            hi = mid
        else:
            z, lo = z_mid, mid
    return (lo + hi) / 2


# ── what the page shows ──────────────────────────────────────────────────────


@dataclass(frozen=True)
class Figures:
    beta: float
    gamma: float
    u: float
    #: ``None`` if the hose does not flutter below :data:`U_MAX`.
    u_cr: float | None
    critical_flow_l_min: float | None
    #: How often the mode that starts to grow at ``u_cr`` swings, Hz.
    flutter_hz: float | None
    #: ``sways`` without water (no damping in the model), ``settles`` below
    #: ``u_cr``, ``whips`` above it.
    verdict: str
    #: The fastest-growing (positive) or slowest-dying motion's rate, 1/s.
    rate_per_s: float
    thrust_n: float


def verdict(u: float, z: list[Pair]) -> str:
    """``sways`` without water (no damping in the model), ``whips`` where a
    mode grows, ``settles`` otherwise."""
    return "sways" if u == 0 else "whips" if growing(z) else "settles"


def figures(h: Hose, flow: float) -> Figures:
    beta, gamma, u = mass_ratio(h), gravity_parameter(h), flow_u(h, flow)
    u_cr = critical_speed(beta, gamma)
    z = eigenvalues(beta, gamma, u)
    omega = time_scale_per_s(h)
    critical_flow_l_min = None if u_cr is None else flow_l_min(h, u_cr)
    flutter_hz = None if u_cr is None else flutter_rate(beta, gamma, u_cr) * omega / (2 * math.pi)
    return Figures(
        beta=beta,
        gamma=gamma,
        u=u,
        u_cr=u_cr,
        critical_flow_l_min=critical_flow_l_min,
        flutter_hz=flutter_hz,
        verdict=verdict(u, z),
        rate_per_s=growth(z) * omega,
        thrust_n=thrust_n(h, flow),
    )


def loci(beta: float, gamma: float, us: tuple[float, ...]) -> list[list[Pair]]:
    """Every root at each of the rising ``us``, followed from one flow to the
    next, so ``[k][i]`` is one root's path (the ``i // 2``-th mode's at rest):
    through :func:`omegas`, Païdoussis's Argand diagram."""
    if any(b < a for a, b in itertools.pairwise(us)):
        raise ValueError("the flows rise")
    z, u, out = rest_roots(beta, gamma), 0.0, []
    for v in us:
        z = walk(beta, gamma, z, u, v) if v != u else z
        u = v
        out.append(z)
    return out


# ── the time loop ────────────────────────────────────────────────────────────


def rhs(beta: float, gamma: float, u: float):
    """``(q, q̇)' = (q̇, −damping·q̇ − stiffness·q)``."""
    damping, stiffness = matrices(beta, gamma, u)
    n = len(stiffness)

    def f(_t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        q, p = y[:n], y[n:]
        acc = tuple(-sum(damping[i][j] * p[j] + stiffness[i][j] * q[j] for j in range(n)) for i in range(n))
        return (*p, *acc)

    return f


def slope_rms(y: tuple[float, ...]) -> float:
    """``√(∫η'² dξ) = √(qᵀ·S·q)``: the hose's slope as a root mean square, rad."""
    s = modal_integrals().s
    n = len(s)
    return math.sqrt(max(0.0, sum(y[i] * s[i][j] * y[j] for i in range(n) for j in range(n))))


def capped(y: tuple[float, ...]) -> tuple[float, ...]:
    """The state scaled down to :data:`CAP_SLOPE` where it passes it."""
    rms = slope_rms(y)
    return y if rms <= CAP_SLOPE else tuple(v * CAP_SLOPE / rms for v in y)


def advance(f, y: tuple[float, ...], steps: int, step_tau: float = STEP_TAU) -> tuple[float, ...]:
    """``steps`` Runge–Kutta steps, the cap after each."""
    for _ in range(steps):
        y = capped(rk4(f, 0.0, y, step_tau))
    return y


def at_rest() -> tuple[float, ...]:
    return (0.0,) * (2 * MODES)


def nudged(h: Hose, y: tuple[float, ...], side: float = 1.0) -> tuple[float, ...]:
    """A push sideways, to the right (``side`` 1) or the left (−1): ``q̇ⱼ``
    gains ``V·∫ξ²φⱼ``, ``V`` the end's speed :data:`NUDGE_M_S` in ``τ``'s
    units, ``NUDGE_M_S/(L·dτ/dt)``."""
    v = side * NUDGE_M_S / (h.length_m * time_scale_per_s(h))
    p = modal_integrals().p
    n = len(p)
    return (*y[:n], *(y[n + j] + v * p[j] for j in range(n)))


def deflection(y: tuple[float, ...], xi: float) -> tuple[float, float]:
    """``(η, η')`` at ``ξ``: the mode sums."""
    a = modal_integrals()
    values = [mode_values(mode(r), xi) for r in range(1, len(a.lam) + 1)]
    return (sum(y[j] * v[0] for j, v in enumerate(values)), sum(y[j] * v[1] for j, v in enumerate(values)))


@dataclass(frozen=True)
class HoseRun:
    t: tuple[float, ...]
    #: The end's sideways deflection, m.
    end_m: tuple[float, ...]
    #: The slope's root mean square along the hose, rad.
    slope_rms: tuple[float, ...]


def run(h: Hose, flow: float, duration_s: float, every: int = 20) -> HoseRun:
    """The hose nudged once at rest and stepped for ``duration_s`` at the
    flow, sampled every ``every`` steps."""
    if not 0 < duration_s <= 120 or every < 1:
        raise ValueError("a run lasts up to 120 s, sampled at least every step")
    beta, gamma, u = mass_ratio(h), gravity_parameter(h), flow_u(h, flow)
    f, y, omega = rhs(beta, gamma, u), nudged(h, at_rest()), time_scale_per_s(h)
    steps, done = math.ceil(duration_s * omega / STEP_TAU), 0
    rows = [(0.0, deflection(y, 1.0)[0] * h.length_m, slope_rms(y))]
    while done < steps:
        k = min(every, steps - done)
        y, done = advance(f, y, k), done + k
        rows.append((done * STEP_TAU / omega, deflection(y, 1.0)[0] * h.length_m, slope_rms(y)))
    return HoseRun(t=tuple(r[0] for r in rows), end_m=tuple(r[1] for r in rows), slope_rms=tuple(r[2] for r in rows))
