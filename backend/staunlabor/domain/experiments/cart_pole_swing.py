"""Swinging the inverted pendulum's links up from hanging: by energy for one
link, along a precomputed path for two and three.

**One link: energy control** (Åström and Furuta, IFAC 1996, and *Automatica*
36, 2000). The link's energy seen from the cart, ``E = ½·m·l²·θ'² + m·g·l·cos θ``
(``θ`` from upright), changes as ``E' = −m·a·l·θ'·cos θ``: the cart's
acceleration pumps it in or takes it out. Their law,
``a = sat(k·(E − E₀))·sign(θ'·cos θ)``, drives it to the upright's ``E₀``;
here ``(E − E₀)/(m·l)`` is in m/s² and saturated at :data:`SWING_ACCEL`
(:func:`energy_law`). Their pivot had no rail's end; the cart here has, so a
centring term ``−kₓ·x − kᵥ·v`` keeps it near the middle, and within
:data:`CATCH_RAD` of the top the balance controller takes over
(``cart_pole_run``).

**Two and three links: a path and a controller that holds to it** (Graichen,
Treuer and Zeitz, *Automatica* 43, 2007, for two, as Käpernick and Graichen,
NOLCOS 2013, describe it: the 2007 paper itself was not open; Glück, Eder and
Kugi, *Automatica* 49, 2013, for three). The cart's acceleration over the swing-up's
``T`` seconds is a short sine series, ``a(t) = Σ pᵢ·sin(hᵢ·π·t/T)``
(:class:`SwingPath`), zero at both ends; the cart's speed and place follow in
closed form (:func:`path_cart`). The links must start hanging at rest and end
upright at rest, and the cart must end at rest in the middle: a two-point
boundary-value problem for the ``pᵢ``, solved by :func:`find_path` by multiple
shooting (the ``T`` cut into pieces, each piece's start a further unknown, so
the links' sensitivity near the top is split up) and Gauss–Newton with
Levenberg and Marquardt's damping, from the angles interpolated straight from hanging to
upright and no acceleration, as Glück et al. start their collocation. A small
weight on the ``pᵢ`` picks a gentle path among the many and is lowered step by
step to none (:data:`EFFORT_WEIGHTS`), and penalties keep the drive within its
limits. The paths for the page's chains are found once
and kept (``cart_pole_paths.py``, written by ``scripts/write-cartpole-paths.py``).

A path alone fails: the links' unstable motion near the top magnifies every
error. :func:`tracking` linearises the plant along the path at every sample,
discretises it with the zero-order hold and runs the Riccati equation
backwards from the balance controller's ``P`` (a time-varying LQR, as Glück et
al. hold their pendulum to its path), so the controller adds ``−Kⱼ·(z − zⱼ*)``
to the path's acceleration.

What it leaves out: a search over the paths' durations and harmonics (the
papers' own); swing-ups for other links than the page's.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.cart_pole import (
    ACCEL_MAX,
    RAIL_M,
    SPEED_MAX,
    Chain,
    accelerations,
    energy,
    rhs,
)
from staunlabor.domain.experiments.cart_pole_control import (
    Controller,
    continuous,
    dare,
    discretised,
    gain,
    period,
    weights,
)
from staunlabor.domain.experiments.cart_pole_matrix import Matrix, added, cos, matmul, sin, solve, transpose
from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The energy law's gain ``k`` and its saturation, m/s² (about 0.8 g).
SWING_GAIN = 10.0
SWING_ACCEL = 8.0
#: The centring term's ``kₓ``, 1/s², and ``kᵥ``, 1/s.
CENTRE_X = 10.0
CENTRE_V = 5.0
#: How near the top the balance controller takes the one link over, rad.
CATCH_RAD = 0.35

#: The plant's step along a path, s: what the time loop steps at most.
PATH_STEP_S = 1e-3


def energy_law(chain: Chain, y: tuple[float, ...]) -> float:
    """Åström and Furuta's acceleration for one link, with the centring term:
    ``sat(k·(E − E₀)/(m·l))·sign(θ'·cos θ) − kₓ·x − kᵥ·v``, cut to the drive."""
    x, theta, v, omega = y
    m, length = chain.weight_kg, chain.length_m
    short = SWING_GAIN * (energy(chain, y) - m * G * length) / (m * length)
    turn = omega * cos(theta)
    # Hanging at rest the sign is naught: push one way to start.
    sign = 1.0 if turn >= 0 else -1.0
    a = max(-SWING_ACCEL, min(SWING_ACCEL, short)) * sign - CENTRE_X * x - CENTRE_V * v
    return max(-ACCEL_MAX, min(ACCEL_MAX, a))


@dataclass(frozen=True)
class SwingPath:
    """The cart's acceleration over a swing-up: ``Σ pᵢ·sin(hᵢ·π·t/T)``."""

    duration_s: float
    harmonics: tuple[int, ...]
    coefficients: tuple[float, ...]

    def __post_init__(self) -> None:
        if len(self.harmonics) != len(self.coefficients):
            raise ValueError("one coefficient for each harmonic")
        if not 0.5 <= self.duration_s <= 10:
            raise ValueError("a swing-up lasts 0.5 to 10 s")


def path_accel(path: SwingPath, t: float) -> float:
    """The path's acceleration at ``t``, m/s²; naught before and after it."""
    if not 0 <= t <= path.duration_s:
        return 0.0
    w = math.pi * t / path.duration_s
    return sum(p * sin(h * w) for h, p in zip(path.harmonics, path.coefficients, strict=True))


def path_cart(path: SwingPath, t: float) -> tuple[float, float]:
    """The cart's place and speed along the path, m and m/s, from rest at the
    middle: each term's ``pᵢ·(t − sin(ωᵢt)/ωᵢ)/ωᵢ`` and ``pᵢ·(1 − cos(ωᵢt))/ωᵢ``."""
    t = min(max(t, 0.0), path.duration_s)
    x = v = 0.0
    for h, p in zip(path.harmonics, path.coefficients, strict=True):
        w = h * math.pi / path.duration_s
        x += p * (t - sin(w * t) / w) / w
        v += p * (1 - cos(w * t)) / w
    return x, v


def _links_rhs(chain: Chain, path: SwingPath):
    n = chain.links

    def f(t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        return (*y[n:], *accelerations(chain, list(y[:n]), list(y[n:]), path_accel(path, t)))

    return f


def hanging(chain: Chain) -> tuple[float, ...]:
    """The links hanging at rest: ``(θ, ω)``."""
    return (math.pi,) * chain.links + (0.0,) * chain.links


def _links_from(chain: Chain, path: SwingPath, start: tuple[float, ...], t0: float, t1: float, step: float):
    f = _links_rhs(chain, path)
    steps = max(1, round((t1 - t0) / step))
    h = (t1 - t0) / steps
    y = start
    for i in range(steps):
        y = rk4(f, t0 + i * h, y, h)
    return y


def path_states(chain: Chain, path: SwingPath, every_s: float, step_s: float = PATH_STEP_S) -> list[tuple[float, ...]]:
    """The full state ``(x, θ, v, ω)`` along the path every ``every_s``, from
    hanging; the links stepped at ``step_s`` or the nearest share of ``every_s``."""
    n = chain.links
    samples = round(path.duration_s / every_s)
    links = hanging(chain)
    out = []
    for k in range(samples + 1):
        x, v = path_cart(path, k * every_s)
        out.append((x, *links[:n], v, *links[n:]))
        if k < samples:
            sub = max(1, math.ceil(every_s / step_s - 1e-9))
            links = _links_from(chain, path, links, k * every_s, (k + 1) * every_s, every_s / sub)
    return out


def path_end(chain: Chain, path: SwingPath, step_s: float = PATH_STEP_S) -> tuple[float, ...]:
    """Where the path leaves the links: ``(θ, ω)`` at its end, from hanging."""
    return _links_from(chain, path, hanging(chain), 0.0, path.duration_s, step_s)


def path_limits(path: SwingPath, samples: int = 400) -> tuple[float, float, float]:
    """The most acceleration, speed and travel the path asks of the drive."""
    worst = [0.0, 0.0, 0.0]
    for i in range(samples + 1):
        t = i * path.duration_s / samples
        x, v = path_cart(path, t)
        worst = [max(worst[0], abs(path_accel(path, t))), max(worst[1], abs(v)), max(worst[2], abs(x))]
    return worst[0], worst[1], worst[2]


# ── finding a path ───────────────────────────────────────────────────────────

#: The search's pieces, its weights on the coefficients (lowered in turn) and
#: on the drive's limits, the share of each limit the path may use, its
#: iterations and its plant step.
PIECES = 16
EFFORT_WEIGHTS = (1e-6, 1e-7, 1e-8, 1e-9, 1e-10, 1e-12)
LIMIT_WEIGHT = 10.0
LIMIT_SHARE = (0.9, 0.9, 0.85)
ITERATIONS = 200
SETTLED = 1e-3
#: Iterations at each of the lower weights: the path moves only a little there.
LOWER_ITERATIONS = 60
SEARCH_STEP_S = 2e-3


@dataclass(frozen=True)
class _Problem:
    chain: Chain
    duration_s: float
    harmonics: tuple[int, ...]
    pieces: int
    step_s: float
    effort: float
    iterations: int = ITERATIONS
    #: Stop once three steps in a row gain less than :data:`SETTLED`.
    settle: bool = False


def _path(pb: _Problem, p: list[float]) -> SwingPath:
    return SwingPath(pb.duration_s, pb.harmonics, tuple(p))


def _piece_ends(pb: _Problem, p: list[float], starts: list[tuple[float, ...]]) -> list[tuple[float, ...]]:
    dt = pb.duration_s / pb.pieces
    path = _path(pb, p)
    return [_links_from(pb.chain, path, s, j * dt, (j + 1) * dt, pb.step_s) for j, s in enumerate(starts)]


def _penalties(pb: _Problem, p: list[float]) -> list[float]:
    """The drive's limits as residuals, naught within them."""
    path = _path(pb, p)
    out = []
    for i in range(61):
        t = i * pb.duration_s / 60
        x, v = path_cart(path, t)
        for value, limit, share in zip(
            (path_accel(path, t), v, x), (ACCEL_MAX, SPEED_MAX, RAIL_M), LIMIT_SHARE, strict=True
        ):
            out.append(LIMIT_WEIGHT * max(0.0, abs(value) - share * limit) / limit)
    return out


def _residual(pb: _Problem, p: list[float], nodes: list[tuple[float, ...]], ends=None) -> list[float]:
    starts = [hanging(pb.chain), *nodes]
    ends = _piece_ends(pb, p, starts) if ends is None else ends
    r: list[float] = []
    for j, node in enumerate(nodes):
        r += [e - s for e, s in zip(ends[j], node, strict=True)]
    r += list(ends[-1])
    x, v = path_cart(_path(pb, p), pb.duration_s)
    r += [x, v]
    r += [math.sqrt(pb.effort) * c for c in p]
    return r + _penalties(pb, p)


def _jacobian(pb: _Problem, p: list[float], nodes: list[tuple[float, ...]], base: list[float]) -> Matrix:
    """The residual's derivative by forward differences, column by column; a
    node moves its own piece only."""
    eps = 1e-7
    starts = [hanging(pb.chain), *nodes]
    ends = _piece_ends(pb, p, starts)
    cols = []
    for c in range(len(p)):
        q = p[:]
        q[c] += eps
        cols.append([(a - b) / eps for a, b in zip(_residual(pb, q, nodes), base, strict=True)])
    dt = pb.duration_s / pb.pieces
    path = _path(pb, p)
    for j, node in enumerate(nodes):
        for i in range(len(node)):
            moved = list(node)
            moved[i] += eps
            shifted = list(ends)
            shifted[j + 1] = _links_from(pb.chain, path, tuple(moved), (j + 1) * dt, (j + 2) * dt, pb.step_s)
            nodes2 = [*nodes[:j], tuple(moved), *nodes[j + 1 :]]
            cols.append([(a - b) / eps for a, b in zip(_residual(pb, p, nodes2, shifted), base, strict=True)])
    return cols


def _straight(pb: _Problem) -> list[tuple[float, ...]]:
    """The angles from hanging to upright in a straight line, their rates even."""
    n = pb.chain.links
    rate = -math.pi / pb.duration_s
    return [(math.pi * (1 - j / pb.pieces),) * n + (rate,) * n for j in range(1, pb.pieces)]


def _step(cols: Matrix, r: list[float], damping: float) -> list[float]:
    """Levenberg and Marquardt's step: ``(JᵀJ + λ·diag(JᵀJ))·Δ = −Jᵀr``."""
    jtj = matmul(cols, transpose(cols))
    for i in range(len(jtj)):
        jtj[i][i] *= 1 + damping
        jtj[i][i] += 1e-12
    jtr = [sum(c * x for c, x in zip(col, r, strict=True)) for col in cols]
    return solve(jtj, [-x for x in jtr])


def _solve(pb: _Problem, p: list[float], nodes: list[tuple[float, ...]]):
    """Levenberg's damped Gauss–Newton until a step no longer helps, the
    problem's iterations are spent or, settling, the steps gain little."""
    r = _residual(pb, p, nodes)
    cost = sum(x * x for x in r)
    damping = 1e-3
    size = 2 * pb.chain.links
    slow = 0
    for _ in range(pb.iterations):
        cols = _jacobian(pb, p, nodes, r)
        before = cost
        while damping < 1e10:
            dz = _step(cols, r, damping)
            q = [a + b for a, b in zip(p, dz, strict=False)]
            rest = dz[len(p) :]
            nodes2 = [tuple(v + rest[j * size + i] for i, v in enumerate(node)) for j, node in enumerate(nodes)]
            r2 = _residual(pb, q, nodes2)
            cost2 = sum(x * x for x in r2)
            if cost2 < cost:
                p, nodes, r, cost = q, nodes2, r2, cost2
                damping = max(damping / 3, 1e-12)
                break
            damping *= 5
        # Three steps in a row that gain less than SETTLED of the cost: settled.
        slow = slow + 1 if pb.settle and cost > before * (1 - SETTLED) else 0
        if damping >= 1e10 or cost < 1e-24 or slow >= 3:
            break
    return p, nodes


def find_path(chain: Chain, duration_s: float, harmonics: tuple[int, ...]) -> SwingPath:
    """A swing-up path by multiple shooting from the straight start: first
    with a weight on the coefficients, which picks a gentle path, until it
    settles; then with the weight lowered step by step (:data:`EFFORT_WEIGHTS`,
    :data:`LOWER_ITERATIONS` each), so the search follows the gentle path to
    one that meets the end conditions; then without it at the search's step
    until they are met, and once more at the time loop's own."""
    first, *lower = EFFORT_WEIGHTS
    pb = _Problem(chain, duration_s, harmonics, PIECES, SEARCH_STEP_S, first, settle=True)
    p, nodes = _solve(pb, [0.0] * len(harmonics), _straight(pb))
    for effort in lower:
        p, nodes = _solve(
            _Problem(chain, duration_s, harmonics, PIECES, SEARCH_STEP_S, effort, LOWER_ITERATIONS), p, nodes
        )
    for step in (SEARCH_STEP_S, PATH_STEP_S):
        p, nodes = _solve(_Problem(chain, duration_s, harmonics, PIECES, step, 0.0), p, nodes)
    return SwingPath(duration_s, harmonics, tuple(p))


def polish(chain: Chain, path: SwingPath, step_s: float = PATH_STEP_S, iterations: int = 8) -> SwingPath:
    """Gauss–Newton's least change of the coefficients that meets the end
    conditions with one shot at the time loop's step: the multiple shooting's
    path, found at a coarser step, ends a little off at the finer one."""
    p = list(path.coefficients)
    for _ in range(iterations):
        base = _end_residual(chain, path.duration_s, path.harmonics, p, step_s)
        if max(abs(x) for x in base) < 1e-12:
            break
        cols = []
        for c in range(len(p)):
            q = p[:]
            q[c] += 1e-7
            cols.append(
                [
                    (a - b) / 1e-7
                    for a, b in zip(_end_residual(chain, path.duration_s, path.harmonics, q, step_s), base, strict=True)
                ]
            )
        # The least change: Δ = Jᵀ·(J·Jᵀ)⁻¹·(−r).
        jjt = matmul(transpose(cols), cols)
        y = solve(jjt, [-x for x in base])
        p = [pc + sum(col[i] * y[i] for i in range(len(y))) for pc, col in zip(p, cols, strict=True)]
    return SwingPath(path.duration_s, path.harmonics, tuple(p))


def _end_residual(chain: Chain, duration_s: float, harmonics: tuple[int, ...], p: list[float], step_s: float):
    path = SwingPath(duration_s, harmonics, tuple(p))
    x, v = path_cart(path, duration_s)
    return [*path_end(chain, path, step_s), x, v]


# ── holding to a path ────────────────────────────────────────────────────────

#: The step of the central differences that linearise the plant along a path.
LINEAR_STEP = 1e-4


def _linearised(chain: Chain, z: tuple[float, ...], a: float) -> tuple[Matrix, list[float]]:
    """``A`` and ``B`` of the plant at ``(z, a)`` by central differences over
    :data:`LINEAR_STEP`: their error goes with its square, 10⁻⁸ of the
    entries, and the rounding's with its inverse; a step of 10⁻⁶ let a last
    bit of a sine, the browser's or Python's, move the gains by 10⁻⁹."""
    f = rhs(chain, a)
    eps = LINEAR_STEP
    cols = []
    for i in range(len(z)):
        up = list(z)
        down = list(z)
        up[i] += eps
        down[i] -= eps
        cols.append([(p - q) / (2 * eps) for p, q in zip(f(0.0, tuple(up)), f(0.0, tuple(down)), strict=True)])
    fa, fb = rhs(chain, a + eps), rhs(chain, a - eps)
    b = [(p - q) / (2 * eps) for p, q in zip(fa(0.0, z), fb(0.0, z), strict=True)]
    return transpose(cols), b


@dataclass(frozen=True)
class Tracking:
    """The path at the controller's samples: the states it passes, the
    accelerations held over each sample (the path's at the sample's middle),
    the plant linearised along it and the time-varying gains."""

    states: list[tuple[float, ...]]
    inputs: list[float]
    phis: list[Matrix]
    gammas: list[list[float]]
    gains: list[list[float]]


def tracking(chain: Chain, path: SwingPath, ctrl: Controller) -> Tracking:
    """The time-varying LQR along ``path``: from the balance controller's
    ``P`` at the top, ``Kⱼ = (R + ΓⱼᵀPⱼ₊₁Γⱼ)⁻¹·ΓⱼᵀPⱼ₊₁Φⱼ`` and
    ``Pⱼ = Q + ΦⱼᵀPⱼ₊₁Φⱼ − (R + ΓⱼᵀPⱼ₊₁Γⱼ)·KⱼᵀKⱼ``, backwards."""
    ts = period(ctrl)
    states = path_states(chain, path, ts)
    inputs = [path_accel(path, (j + 0.5) * ts) for j in range(len(states))]
    q, r = weights(chain)
    a_top, b_top = continuous(chain)
    phi_top, gamma_top = discretised(a_top, b_top, ts)
    p = dare(phi_top, gamma_top, q, r)
    phis, gammas = [], []
    for z, a in zip(states, inputs, strict=True):
        ac, bc = _linearised(chain, z, a)
        phi, gamma = discretised(ac, bc, ts)
        phis.append(phi)
        gammas.append(gamma)
    gains: list[list[float]] = [[]] * len(states)
    for j in range(len(states) - 1, -1, -1):
        k = gain(phis[j], gammas[j], p, r)
        pg = [sum(pi * g for pi, g in zip(row, gammas[j], strict=True)) for row in p]
        scale = r + sum(g * x for g, x in zip(gammas[j], pg, strict=True))
        phi_p_phi = matmul(matmul(transpose(phis[j]), p), phis[j])
        n = len(p)
        p = added(phi_p_phi, [[(q[i] if i == m else 0.0) - scale * k[i] * k[m] for m in range(n)] for i in range(n)])
        gains[j] = k
    return Tracking(states=states, inputs=inputs, phis=phis, gammas=gammas, gains=gains)
