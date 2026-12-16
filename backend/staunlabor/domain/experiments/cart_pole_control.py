"""The controller that keeps the inverted pendulum's links up: a discrete
linear–quadratic regulator at the controller's sample rate, planning for its
own latency.

**The plant it plans with** is the links' equations linearised at the top
(``cart_pole.upright_matrices``) with the cart's position and speed:
``z = (x, θ, v, ω)``, ``z' = A·z + B·a``. The controller samples the state at
``f_s`` and holds its command until the next sample (a zero-order hold), so it
plans with the plant over one period ``T = 1/f_s``: ``Φ = e^(A·T)`` and
``Γ = ∫₀ᵀ e^(A·s) ds·B`` (:func:`discretised`), both read off one matrix
exponential, ``exp([[A, B], [0, 0]]·T) = [[Φ, Γ], [0, 1]]``.

**The latency** is a whole number ``d`` of samples (:func:`delay`): a command
reaches the drive ``d`` samples after the state it answers. The inputs still
in flight are part of the state, ``ξ = (z, u₋d, …, u₋₁)`` (:func:`augmented`),
and the LQR plans with it. With no weight on the inputs in flight, its gain is
the undelayed gain ``K`` applied to the state ``d`` samples on, predicted from
the inputs in flight: ``u = −K·(Φᵈ·z + Σ Φᵈ⁻¹⁻ⁱ·Γ·uᵢ)`` (:func:`planned_gain`;
a test holds it to the Riccati equation solved for ``ξ`` itself). Its closed
loop's eigenvalues are then those without the latency and ``d`` at naught:
the latency never moves one outside the unit circle. What fails a late or slow
controller is the drive: it has to answer a push that has grown for longer,
and asks for more acceleration and more rail than there is
(``cart_pole_run.holds``).

**The weights** by Bryson's rule, ``Q = diag(1/zᵢ,max²)``, ``R = 1/a_max²``:
the cart within :data:`~cart_pole.RAIL_M` and :data:`~cart_pole.SPEED_MAX`, a
link within :data:`ANGLE_RAD` and :data:`TURN_RAD_S`, the command within
:data:`~cart_pole.ACCEL_MAX`. The discrete algebraic Riccati equation
``P = ΦᵀPΦ − ΦᵀPΓ(R + ΓᵀPΓ)⁻¹ΓᵀPΦ + Q`` is solved by doubling (:func:`dare`)
and ``K = (R + ΓᵀPΓ)⁻¹ΓᵀPΦ``.

What it leaves out: an observer (the state is measured exactly), noise, and a
drive that lags; the plan knows the drive's limits only through ``R``.
"""

from __future__ import annotations

from dataclasses import dataclass

from staunlabor.domain.experiments.cart_pole import (
    ACCEL_MAX,
    RAIL_M,
    SPEED_MAX,
    Chain,
    size,
    upright_matrices,
)
from staunlabor.domain.experiments.cart_pole_matrix import (
    Matrix,
    added,
    expm,
    identity,
    inverse,
    matmul,
    matvec,
    norm1,
    spectral_radius,
    transpose,
    zeros,
)

#: Bryson's bounds on a link's angle, rad, and its turning rate, rad/s.
ANGLE_RAD = 0.2
TURN_RAD_S = 2.0

#: The controller's sample rate, Hz: the page's start and its slider's ends.
RATE_HZ = 100.0
RATE_MIN_HZ = 2.0
RATE_MAX_HZ = 200.0

#: The controller's latency, s: the page's start and its slider's end.
LATENCY_S = 0.01
LATENCY_MAX_S = 0.2

#: Doublings of :func:`dare` at most; it stops once a doubling changes ``P``
#: by less than ``10⁻¹³`` of its size.
DOUBLINGS = 60


@dataclass(frozen=True)
class Controller:
    rate_hz: float = RATE_HZ
    latency_s: float = LATENCY_S

    def __post_init__(self) -> None:
        if not RATE_MIN_HZ <= self.rate_hz <= RATE_MAX_HZ:
            raise ValueError(f"the controller samples at {RATE_MIN_HZ:g} to {RATE_MAX_HZ:g} Hz")
        if not 0 <= self.latency_s <= LATENCY_MAX_S:
            raise ValueError(f"the latency is 0 to {LATENCY_MAX_S:g} s")


def period(ctrl: Controller) -> float:
    return 1 / ctrl.rate_hz


def delay(ctrl: Controller) -> int:
    """The latency in whole samples, the nearest."""
    return round(ctrl.latency_s * ctrl.rate_hz)


def continuous(chain: Chain) -> tuple[Matrix, list[float]]:
    """``A`` and ``B`` of ``z' = A·z + B·a`` at the top: ``x'' = a`` and
    ``θ'' = M₀⁻¹·(G₀·θ − b₀·a)``."""
    n = chain.links
    m0, g0, b0 = upright_matrices(chain)
    m0_inv = inverse(m0)
    s = size(chain)
    a = zeros(s, s)
    for i in range(n + 1):
        a[i][n + 1 + i] = 1.0
    for k in range(n):
        for j in range(n):
            a[n + 2 + k][1 + j] = m0_inv[k][j] * g0[j]
    b = [0.0] * s
    b[n + 1] = 1.0
    for k in range(n):
        b[n + 2 + k] = -sum(m0_inv[k][j] * b0[j] for j in range(n))
    return a, b


def discretised(a: Matrix, b: list[float], period_s: float) -> tuple[Matrix, list[float]]:
    """``Φ`` and ``Γ`` of the zero-order hold over ``period_s``: the top rows of
    ``exp([[A, B], [0, 0]]·T)``."""
    s = len(a)
    big = [[x * period_s for x in row] + [b[i] * period_s] for i, row in enumerate(a)]
    big.append([0.0] * (s + 1))
    e = expm(big)
    return [row[:s] for row in e[:s]], [e[i][s] for i in range(s)]


def weights(chain: Chain) -> tuple[list[float], float]:
    """Bryson's ``Q`` (its diagonal) and ``R``."""
    n = chain.links
    q = [1 / RAIL_M**2] + [1 / ANGLE_RAD**2] * n + [1 / SPEED_MAX**2] + [1 / TURN_RAD_S**2] * n
    return q, 1 / ACCEL_MAX**2


def dare(phi: Matrix, gamma: list[float], q: list[float], r: float) -> Matrix:
    """``P`` of the discrete algebraic Riccati equation by doubling: with
    ``A₀ = Φ``, ``G₀ = Γ·R⁻¹·Γᵀ``, ``H₀ = Q`` and ``W = I + Gₖ·Hₖ``,
    ``Aₖ₊₁ = Aₖ·W⁻¹·Aₖ``, ``Gₖ₊₁ = Gₖ + Aₖ·W⁻¹·Gₖ·Aₖᵀ``,
    ``Hₖ₊₁ = Hₖ + Aₖᵀ·Hₖ·W⁻¹·Aₖ``; ``Hₖ`` tends to ``P``, each doubling
    doubling the horizon."""
    n = len(phi)
    ak = [row[:] for row in phi]
    gk = [[gamma[i] * gamma[j] / r for j in range(n)] for i in range(n)]
    hk = [[q[i] if i == j else 0.0 for j in range(n)] for i in range(n)]
    for _ in range(DOUBLINGS):
        w_inv = inverse(added(identity(n), matmul(gk, hk)))
        a_w = matmul(ak, w_inv)
        at = transpose(ak)
        next_h = added(hk, matmul(matmul(at, hk), matmul(w_inv, ak)))
        gk = added(gk, matmul(matmul(a_w, gk), at))
        ak = matmul(a_w, ak)
        change = norm1(added(next_h, hk, -1.0))
        hk = next_h
        if change <= 1e-13 * norm1(hk):
            break
    # Symmetric by construction; rounding is averaged out.
    return [[(hk[i][j] + hk[j][i]) / 2 for j in range(n)] for i in range(n)]


def gain(phi: Matrix, gamma: list[float], p: Matrix, r: float) -> list[float]:
    """``K = (R + ΓᵀPΓ)⁻¹·ΓᵀPΦ``, the command being ``u = −K·z``."""
    p_gamma = matvec(p, gamma)
    scale = r + sum(g * pg for g, pg in zip(gamma, p_gamma, strict=True))
    row = matvec(transpose(phi), p_gamma)
    return [x / scale for x in row]


@dataclass(frozen=True)
class Design:
    """The controller for one chain at one rate and latency."""

    phi: Matrix
    gamma: list[float]
    #: The undelayed gain ``K``.
    gain: list[float]
    #: The gain on ``ξ = (z, u₋d, …, u₋₁)``: ``K·Φᵈ``, then ``K·Φᵈ⁻¹·Γ`` … ``K·Γ``.
    planned: list[float]
    delay: int


def planned_gain(phi: Matrix, gamma: list[float], k: list[float], d: int) -> list[float]:
    """``K`` applied to the state ``d`` samples on: ``K·Φᵈ`` on the state, and
    on the input in flight ``i`` samples old … ``K·Φⁱ⁻¹·Γ``."""
    rows = [k]
    for _ in range(d):
        rows.append(matvec(transpose(phi), rows[-1]))
    # rows[i] = K·Φⁱ (as a row); the oldest input in flight has d − 1 samples
    # of the plant still to go after it lands.
    on_inputs = [sum(x * g for x, g in zip(rows[d - 1 - i], gamma, strict=True)) for i in range(d)]
    return rows[d] + on_inputs


def design(chain: Chain, ctrl: Controller) -> Design:
    a, b = continuous(chain)
    phi, gamma = discretised(a, b, period(ctrl))
    q, r = weights(chain)
    k = gain(phi, gamma, dare(phi, gamma, q, r), r)
    d = delay(ctrl)
    return Design(phi=phi, gamma=gamma, gain=k, planned=planned_gain(phi, gamma, k, d), delay=d)


def augmented(phi: Matrix, gamma: list[float], d: int) -> tuple[Matrix, list[float]]:
    """``ξₖ₊₁ = F·ξₖ + g·uₖ`` for ``ξ = (z, u₋d, …, u₋₁)``: the oldest input in
    flight drives the plant, the others move up one, the new one joins last."""
    s = len(phi)
    if d == 0:
        return [row[:] for row in phi], gamma[:]
    f = zeros(s + d, s + d)
    for i in range(s):
        f[i][:s] = phi[i]
        f[i][s] = gamma[i]
    for i in range(d - 1):
        f[s + i][s + i + 1] = 1.0
    g = [0.0] * (s + d)
    g[-1] = 1.0
    return f, g


def closed_loop(dz: Design) -> Matrix:
    """``F − g·K_planned``: the state and the inputs in flight under the controller."""
    f, g = augmented(dz.phi, dz.gamma, dz.delay)
    return [[fij - g[i] * kj for fij, kj in zip(row, dz.planned, strict=True)] for i, row in enumerate(f)]


def largest_eigenvalue(dz: Design) -> float:
    """The size of the closed loop's largest eigenvalue: below one, a small
    push dies away."""
    return spectral_radius(closed_loop(dz))


def command(dz: Design, z: list[float], in_flight: list[float]) -> float:
    """``u = −K_planned·ξ``, cut to the drive's acceleration."""
    xi = z + in_flight
    u = -sum(k * x for k, x in zip(dz.planned, xi, strict=True))
    return max(-ACCEL_MAX, min(ACCEL_MAX, u))


def riccati_residual(phi: Matrix, gamma: list[float], q: list[float], r: float, p: Matrix) -> float:
    """``‖ΦᵀPΦ − ΦᵀPΓ(R + ΓᵀPΓ)⁻¹ΓᵀPΦ + Q − P‖₁ / ‖P‖₁``: how far ``P`` is
    from solving the equation."""
    k = gain(phi, gamma, p, r)
    p_gamma = matvec(p, gamma)
    scale = r + sum(g * pg for g, pg in zip(gamma, p_gamma, strict=True))
    lhs = matmul(matmul(transpose(phi), p), phi)
    n = len(phi)
    rest = [[lhs[i][j] - scale * k[i] * k[j] + (q[i] if i == j else 0.0) - p[i][j] for j in range(n)] for i in range(n)]
    return norm1(rest) / norm1(p)


def solve_planned(chain: Chain, ctrl: Controller) -> list[float]:
    """The planned gain the long way: the Riccati equation solved for the state
    with the inputs in flight, no weight on them. For the tests: it equals
    :func:`planned_gain`."""
    dz = design(chain, ctrl)
    f, g = augmented(dz.phi, dz.gamma, dz.delay)
    q, r = weights(chain)
    q_aug = q + [0.0] * dz.delay
    return gain(f, g, dare(f, g, q_aug, r), r)
