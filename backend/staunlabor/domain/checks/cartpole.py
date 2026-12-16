"""The inverted pendulum, checked: the upright links' growth rates against the
single and the double pendulum's linearised equations, the zero-order hold
against its matrix exponential, the controller's gain against the discrete
Riccati equation iterated by hand, the swing-up's energy law against Åström
and Furuta's rate of the energy, and the stored swing-up paths against their
end conditions.

The page asks the browser port (``simulate/cartpole.ts``, ``cartpole-run.ts``,
``cartpole-swing.ts``), held to this engine by ``engine-cases.json``; what is
measured here is the engine the port copies. The expected values are this
module's own: its own series for the matrix exponential, its own iteration of
the Riccati equation, its own energy.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import cart_pole as engine
from staunlabor.domain.experiments import cart_pole_control as control
from staunlabor.domain.experiments import cart_pole_paths as paths
from staunlabor.domain.experiments import cart_pole_run as loop
from staunlabor.domain.experiments import cart_pole_swing as swing
from staunlabor.domain.experiments.numerics import rk4

_INVERTED = Source(
    cite="Wikipedia, “Inverted pendulum”, §“Stationary pivot point”",
    url="https://en.wikipedia.org/wiki/Inverted_pendulum",
    quote="θ̈ = (g/ℓ) sin θ. Thus, the inverted pendulum accelerates away from the vertical unstable equilibrium in the direction initially displaced, and the acceleration is inversely proportional to the length. Tall pendulums fall more slowly than short ones.",
)
_CART = Source(
    cite="Wikipedia, “Inverted pendulum”, §“Inverted pendulum on a cart”, Lagrange's equations",
    url="https://en.wikipedia.org/wiki/Inverted_pendulum",
    quote="ℓθ̈ − g sin θ = ẍ cos θ.",
)
_MODES = Source(
    cite="S. Anlage, University of Maryland, Phys 410 (Fall 2015), Lecture #23 Summary, p. 3",
    url="https://www.physics.umd.edu/courses/Phys410/Anlage_Fall15/Phys%20410%20F15%20Lecture%2023%20Summary.pdf",
    quote="We then considered the special case of a double pendulum with equal masses (m) and equal lengths (L), and introduce the natural frequency (ω₀² ≡ g/L). The determinant yields two normal mode frequency solutions: ω₁ = ω₀√(2 − √2), and ω₂ = ω₀√(2 + √2).",
)
_HOLD = Source(
    cite="Wikipedia, “Discretization”, §“Discretization of linear state space models”",
    url="https://en.wikipedia.org/wiki/Discretization",
    quote="A_d = e^(AT) … B_d = (∫₀ᵀ e^(Aτ) dτ) B … A clever trick to compute A_d and B_d in one step is by utilizing the following property: e^([[A, B], [0, 0]]T) = [[A_d, B_d], [0, I]]",
)
_LQR = Source(
    cite="Wikipedia, “Linear–quadratic regulator”, §“Infinite-horizon, discrete-time”",
    url="https://en.wikipedia.org/wiki/Linear%E2%80%93quadratic_regulator",
    quote="u_k = −F x_k, where F = (R + BᵀPB)⁻¹(BᵀPA + Nᵀ), and P is the unique positive definite solution to the discrete time algebraic Riccati equation (DARE) P = AᵀPA − (AᵀPB + N)(R + BᵀPB)⁻¹(BᵀPA + Nᵀ) + Q. … The algebraic Riccati equation can be solved by iterating the dynamic Riccati equation of the finite-horizon case until it converges.",
)
_ENERGY = Source(
    cite="K. J. Åström and K. Furuta, “Swinging up a pendulum by energy control”, IFAC 13th World Congress, San Francisco, 1996, Eqs. (2)–(4) (the journal version: Automatica 36, 287–295, 2000)",
    url="https://doi.org/10.1016/S1474-6670(17)57951-3",
    quote="E = mgl(½(θ̇/ω₀)² + cos θ − 1) … dE/dt = J_p θ̇θ̈ − mglθ̇ sin θ = −mulθ̇ cos θ (3) … Let the desired energy be E₀. The following control law is a simple strategy for achieving the desired energy: u = sat_ng(k(E − E₀)) sign(θ̇ cos θ) (4)",
)
_TRIPLE = Source(
    cite="T. Glück, A. Eder and A. Kugi, “Swing-up control of a triple pendulum on a cart with experimental validation”, Automatica 49, 801–808 (2013), Eqs. (10)–(11)",
    url="https://doi.org/10.1016/j.automatica.2012.12.006",
    quote="The swing-up maneuver performed in a finite transition time T corresponds to a point-to-point motion from the initial setpoint y(0) = s₀ = 0, ẏ(0) = 0, η(0) = η₀ᵀ = [π π π], η̇(0) = η̇₀ = 0, to the terminal setpoint y(T) = s_T = 0, ẏ(T) = 0, η(T) = η_Tᵀ = [0 0 0], η̇(T) = η̇_T = 0.",
)
_DOUBLE = Source(
    cite="B. Käpernick and K. Graichen, “Transformation of output constraints in optimal control applied to a double pendulum on a cart”, 9th IFAC Symposium on Nonlinear Control Systems, Toulouse, 2013, §3.1",
    url="https://doi.org/10.3182/20130904-3-FR-2041.00199",
    quote="In Graichen et al. (2007) a swing-up maneuver of the double pendulum without direct incorporation of constraints is demonstrated. Thereby, an inversion-based feedforward control design was used to compute the required trajectories.",
)

#: One link of the page's 20 cm with its 100 g.
_LINK_M = 0.2
_WEIGHT_KG = 0.1
#: The slow controller where the hold's effect shows: 10 Hz.
_SLOW_HZ = 10.0
#: The page's controller: 100 Hz.
_PAGE_HZ = 100.0
#: Bryson's bounds, as the page states them: rail, angle, speed, turn, acceleration.
_BRYSON = (0.5, 0.2, 2.0, 2.0, 20.0)
#: A state of the swing-up: 2.5 rad from upright, turning at 4 rad/s.
_SWING_STATE = (0.0, 2.5, 0.0, 4.0)


def _pole_one() -> float:
    """``θ'' = (g/l)·θ`` near the top: ``θ ∝ e^(√(g/l)·t)``."""
    return math.sqrt(G / _LINK_M)


def _pole_two() -> float:
    """The double pendulum's faster mode, ``ω₀√(2 + √2)``, upside down: with
    ``g → −g`` the ``ω²`` become ``−λ²``."""
    return math.sqrt(G / _LINK_M) * math.sqrt(2 + math.sqrt(2))


def _one_link() -> tuple[list[list[float]], list[float]]:
    """``A`` and ``B`` for ``(x, θ, v, ω)`` of one link, from Wikipedia's
    ``ℓθ'' − g·sin θ = ẍ·cos θ`` linearised, its ``θ`` measured the other way
    round (positive towards ``−x``), so ``θ'' = (g/ℓ)·θ − a/ℓ`` here."""
    a = [[0.0, 0.0, 1.0, 0.0], [0.0, 0.0, 0.0, 1.0], [0.0, 0.0, 0.0, 0.0], [0.0, G / _LINK_M, 0.0, 0.0]]
    return a, [0.0, 0.0, 1.0, -1 / _LINK_M]


def _series(m: list[list[float]], terms: int = 60) -> list[list[float]]:
    """``e^m`` by Taylor's series alone, this module's own."""
    n = len(m)
    total = [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]
    term = [row[:] for row in total]
    for k in range(1, terms):
        term = [[sum(term[i][p] * m[p][j] for p in range(n)) / k for j in range(n)] for i in range(n)]
        total = [[total[i][j] + term[i][j] for j in range(n)] for i in range(n)]
    return total


def _held(rate_hz: float) -> tuple[list[list[float]], list[float]]:
    """``A_d`` and ``B_d`` read off ``exp([[A, B], [0, 0]]·T)``."""
    a, b = _one_link()
    t = 1 / rate_hz
    big = [[x * t for x in row] + [b[i] * t] for i, row in enumerate(a)] + [[0.0] * 5]
    e = _series(big)
    return [row[:4] for row in e[:4]], [e[i][4] for i in range(4)]


def _hold_hand() -> float:
    """``A_d``'s angle-on-angle entry: ``cosh(√(g/l)·T)``, the series of
    ``e^(A·T)`` summed in closed form."""
    return math.cosh(math.sqrt(G / _LINK_M) / _SLOW_HZ)


def _hold_measured() -> float:
    chain = engine.Chain(1)
    a, b = control.continuous(chain)
    phi, _ = control.discretised(a, b, 1 / _SLOW_HZ)
    return phi[1][1]


def _gain_hand() -> float:
    """The gain on the angle, ``F``'s second entry, by iterating the dynamic
    Riccati equation from ``P = Q``, written with its ``F`` put in:
    ``P ← (A − BF)ᵀP(A − BF) + FᵀRF + Q``, the same equation. Written as the
    source subtracts, ``AᵀPA − AᵀPB(R + BᵀPB)⁻¹BᵀPA + Q``, the iteration reaches
    the gain and then, after some six hundred steps, loses the cart's part of
    ``P`` to rounding and settles on a solution that does not hold the cart."""
    ad, bd = _held(_PAGE_HZ)
    rail, angle, speed, turn, accel = _BRYSON
    q = [1 / rail**2, 1 / angle**2, 1 / speed**2, 1 / turn**2]
    r = 1 / accel**2
    p = [[q[i] if i == j else 0.0 for j in range(4)] for i in range(4)]
    f = [0.0] * 4
    for _ in range(2000):
        pa = [[sum(p[i][k] * ad[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
        pb = [sum(p[i][k] * bd[k] for k in range(4)) for i in range(4)]
        scale = r + sum(bd[i] * pb[i] for i in range(4))
        f = [sum(bd[k] * pa[k][j] for k in range(4)) / scale for j in range(4)]
        closed = [[ad[i][j] - bd[i] * f[j] for j in range(4)] for i in range(4)]
        pc = [[sum(p[i][k] * closed[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
        p = [
            [
                sum(closed[k][i] * pc[k][j] for k in range(4)) + r * f[i] * f[j] + (q[i] if i == j else 0.0)
                for j in range(4)
            ]
            for i in range(4)
        ]
    return f[1]


def _gain_measured() -> float:
    return control.design(engine.Chain(1), control.Controller(_PAGE_HZ, 0.0)).gain[1]


def _energy_rate_hand() -> float:
    """``−m·u·l·θ'·cos θ`` with Åström and Furuta's ``u``: ``E − E₀`` from
    their Eq. (2) in J, ``k(E − E₀)`` as ``SWING_GAIN·(E − E₀)/(m·l)`` in m/s²,
    saturated at the page's 8 m/s²."""
    _, theta, _, omega = _SWING_STATE
    m, length = _WEIGHT_KG, _LINK_M
    w0 = math.sqrt(G / length)
    short = m * G * length * ((omega / w0) ** 2 / 2 + math.cos(theta) - 1)
    u = max(-8.0, min(8.0, 10.0 * short / (m * length))) * math.copysign(1.0, omega * math.cos(theta))
    return -m * u * length * omega * math.cos(theta)


def _energy_rate_measured() -> float:
    """The engine's energy along the engine's plant under the engine's law,
    by a central difference over ±10 µs."""
    chain = engine.Chain(1)
    a = swing.energy_law(chain, _SWING_STATE)
    f = engine.rhs(chain, a)
    h = 1e-5
    ahead = rk4(f, 0.0, _SWING_STATE, h)
    behind = rk4(f, 0.0, _SWING_STATE, -h)
    return (engine.energy(chain, ahead) - engine.energy(chain, behind)) / (2 * h)


def _swing_measured() -> float:
    """The largest angle off upright, °, where the stored paths for two and
    three links leave them, stepped at the page's time loop's step (1 ms at
    its 100 Hz)."""
    step, _ = loop.plant_step(control.Controller())
    worst = 0.0
    for links, path in paths.PATHS.items():
        end = swing.path_end(engine.Chain(links), path, step)
        worst = max(worst, *(abs(math.degrees(engine.wrapped(t))) for t in end[:links]))
    return worst


CASES: tuple[Case, ...] = (
    Case(
        key="pole",
        unit="1/s",
        expected=_pole_one,
        measured=lambda: engine.unstable_poles(engine.Chain(1))[0],
        tolerance=1e-12,
        sources=(_INVERTED,),
        derived=True,
        setting={"links": 1},
    ),
    Case(
        key="double",
        unit="1/s",
        expected=_pole_two,
        measured=lambda: engine.unstable_poles(engine.Chain(2))[0],
        tolerance=1e-12,
        sources=(_MODES,),
        derived=True,
        setting={"links": 2},
    ),
    Case(
        key="hold",
        unit="–",
        expected=_hold_hand,
        measured=_hold_measured,
        tolerance=1e-12,
        sources=(_HOLD,),
        derived=True,
        setting={"links": 1, "rate_hz": _SLOW_HZ, "latency_ms": 0.0},
    ),
    Case(
        key="riccati",
        unit="m/s²/rad",
        expected=_gain_hand,
        measured=_gain_measured,
        tolerance=1e-9,
        sources=(_LQR, _HOLD, _CART),
        derived=True,
        setting={"links": 1, "rate_hz": _PAGE_HZ, "latency_ms": 0.0},
    ),
    Case(
        key="energy",
        unit="W",
        expected=_energy_rate_hand,
        measured=_energy_rate_measured,
        tolerance=1e-8,
        sources=(_ENERGY,),
        setting={"links": 1, "start": "swing"},
    ),
    Case(
        key="swing",
        unit="°",
        expected=lambda: 0.0,
        measured=_swing_measured,
        tolerance=1e-2,
        sources=(_TRIPLE, _DOUBLE),
        derived=True,
        setting={"links": 3, "start": "swing"},
    ),
)
