"""The inverted pendulum on a cart: one, two or three links stand upright on a
cart that a drive moves along a rail, and a controller keeps them up.

**The plant.** ``n`` links (1, 2 or 3), each a light rod with a point mass at
its end, hinged one on the other, the first on the cart; the links are 20 cm
long and the weights 100 g each, chosen, not measured (as the chaotic
pendulum's arms are). ``θₖ`` is link ``k``'s angle from upright, positive
leaning towards ``+x``. The drive is stiff: what the controller sets is the
cart's acceleration ``a`` itself, as Glück, Eder and Kugi's test bench treats
its belt drive, so the links do not push the cart back. Lagrange's equations
of the links then read

    M(θ)·θ'' + C(θ, θ')·θ' − G(θ) = −b(θ)·a

with ``Mₖⱼ = μₖⱼ·lₖ·lⱼ·cos(θₖ − θⱼ)``, ``Gₖ = g·μₖ·lₖ·sin θₖ``,
``bₖ = μₖ·lₖ·cos θₖ`` and the centripetal terms
``μₖⱼ·lₖ·lⱼ·sin(θₖ − θⱼ)·θⱼ'²``, where ``μₖ`` is the mass at and above link
``k`` and ``μₖⱼ`` the mass above the later of two links. A push on the top
weight enters as its generalised forces. :func:`rhs` gives the state's rate for
``numerics.rk4``; at ``a = 0`` :func:`energy` is conserved (a test holds it).

**At the top**, linearised: ``M₀·θ'' = G₀·θ − b₀·a``. Its unstable poles
(:func:`unstable_poles`) are ``√(g/l)`` for one link, ``√((2 ± √2)·g/l)`` for two
equal ones, and grow with the links.

**The drive's limits** (:data:`ACCEL_MAX`, :data:`SPEED_MAX`, :data:`RAIL_M`):
the controller's command is cut to the acceleration the drive has and to the
speed it may reach; at the rail's end the cart stops dead (:func:`stopped`),
which jerks the links.

**What it leaves out.** Friction in the hinges and the air, the rods' own mass
and the cart's (the drive moves it whatever the load), a drive that lags or
slips, the sensors' noise: the controller sees the state exactly, only late.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.cart_pole_matrix import cos, sin, solve, symmetric_eigenvalues
from staunlabor.domain.experiments.constants import G

#: A link's length, m, and its weight, kg: chosen, not measured.
LINK_M = 0.2
WEIGHT_KG = 0.1

#: The most the drive accelerates the cart, m/s² (about 2 g), the fastest it
#: moves it, m/s, and how far the cart may go either way from the middle, m.
ACCEL_MAX = 20.0
SPEED_MAX = 2.0
RAIL_M = 0.5


@dataclass(frozen=True)
class Chain:
    """``links`` equal links of ``length_m`` with ``weight_kg`` at each end."""

    links: int = 1
    length_m: float = LINK_M
    weight_kg: float = WEIGHT_KG

    def __post_init__(self) -> None:
        if self.links not in (1, 2, 3):
            raise ValueError("one, two or three links")
        if not 0.05 <= self.length_m <= 1:
            raise ValueError("a link is between 5 cm and 1 m long")
        if not 0.01 <= self.weight_kg <= 1:
            raise ValueError("a weight is between 10 g and 1 kg")


def size(chain: Chain) -> int:
    """The state's length: the cart's position and the angles, then their rates."""
    return 2 * (chain.links + 1)


def above(chain: Chain, k: int) -> float:
    """``μₖ``: the mass at and above link ``k`` (from 0), kg."""
    return (chain.links - k) * chain.weight_kg


def _mass_matrix(chain: Chain, theta: list[float]) -> list[list[float]]:
    n, length = chain.links, chain.length_m
    return [[above(chain, max(k, j)) * length * length * cos(theta[k] - theta[j]) for j in range(n)] for k in range(n)]


def accelerations(
    chain: Chain, theta: list[float], omega: list[float], a: float, force: tuple[float, float] = (0.0, 0.0)
) -> list[float]:
    """``θ''``: the links' angular accelerations under the cart's acceleration
    ``a`` and a force ``(Fx, Fy)`` on the top weight, N."""
    n, length = chain.links, chain.length_m
    fx, fy = force
    rhs = []
    for k in range(n):
        spin = sum(
            above(chain, max(k, j)) * length * length * sin(theta[k] - theta[j]) * omega[j] ** 2 for j in range(n)
        )
        pushed = length * (fx * cos(theta[k]) - fy * sin(theta[k]))
        rhs.append(above(chain, k) * length * (G * sin(theta[k]) - a * cos(theta[k])) - spin + pushed)
    return solve(_mass_matrix(chain, theta), rhs)


def rhs(chain: Chain, a: float, force: tuple[float, float] = (0.0, 0.0)):
    """``y'`` for ``y = (x, θ₁…θₙ, v, ω₁…ωₙ)``: the cart driven at ``a``, the
    links by Lagrange's equations."""
    n = chain.links

    def f(_t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        theta, omega = list(y[1 : n + 1]), list(y[n + 2 :])
        return (*y[n + 1 :], a, *accelerations(chain, theta, omega, a, force))

    return f


def energy(chain: Chain, y: tuple[float, ...]) -> float:
    """The links' energy seen from the cart, J: their motion and their height
    above the cart. Kept while the cart does not accelerate."""
    n = chain.links
    theta, omega = list(y[1 : n + 1]), list(y[n + 2 :])
    m = _mass_matrix(chain, theta)
    kinetic = sum(m[k][j] * omega[k] * omega[j] for k in range(n) for j in range(n)) / 2
    height = sum(G * above(chain, k) * chain.length_m * cos(theta[k]) for k in range(n))
    return kinetic + height


def top_weight(chain: Chain, y: tuple[float, ...]) -> tuple[float, float]:
    """Where the top weight is, m: along the rail and above the cart."""
    n, length = chain.links, chain.length_m
    return (
        y[0] + sum(length * sin(t) for t in y[1 : n + 1]),
        sum(length * cos(t) for t in y[1 : n + 1]),
    )


def _kicked(chain: Chain, y: tuple[float, ...], kick: list[float], cart_speed: float) -> tuple[float, ...]:
    """``y`` with the links' rates changed by ``M⁻¹·kick`` and the cart's speed set."""
    n = chain.links
    theta = list(y[1 : n + 1])
    change = solve(_mass_matrix(chain, theta), kick)
    return (*y[: n + 1], cart_speed, *(y[n + 2 + k] + change[k] for k in range(n)))


def pushed(chain: Chain, y: tuple[float, ...], impulse_n_s: float) -> tuple[float, ...]:
    """A short push along the rail on the top weight, N·s: each link's rate
    changes by ``M⁻¹`` times the push's generalised impulse ``J·lₖ·cos θₖ``.
    Hanging still, a push on the top weight turns the top link alone."""
    n = chain.links
    kick = [impulse_n_s * chain.length_m * cos(t) for t in y[1 : n + 1]]
    return _kicked(chain, y, kick, y[n + 1])


def stopped(chain: Chain, y: tuple[float, ...]) -> tuple[float, ...]:
    """The cart stopped dead at the rail's end: its speed ``v`` gone at once is
    an impulse ``−v`` in its acceleration, which turns the links by
    ``M⁻¹·b·v``."""
    n = chain.links
    v = y[n + 1]
    kick = [above(chain, k) * chain.length_m * cos(y[1 + k]) * v for k in range(n)]
    x = max(-RAIL_M, min(RAIL_M, y[0]))
    return (x, *_kicked(chain, y, kick, 0.0)[1:])


def upright_matrices(chain: Chain) -> tuple[list[list[float]], list[float], list[float]]:
    """``M₀``, the diagonal of ``G₀`` and ``b₀``: the equations at the top,
    ``M₀·θ'' = G₀·θ − b₀·a``."""
    n, length = chain.links, chain.length_m
    m0 = [[above(chain, max(k, j)) * length * length for j in range(n)] for k in range(n)]
    g0 = [G * above(chain, k) * length for k in range(n)]
    b0 = [above(chain, k) * length for k in range(n)]
    return m0, g0, b0


def unstable_poles(chain: Chain) -> list[float]:
    """The growth rates of the upright links' falls, 1/s, fastest first: the
    roots ``λ`` of ``det(G₀ − λ²·M₀) = 0``. With ``D = G₀^(−1/2)`` the matrix
    ``D·M₀·D`` is symmetric and its eigenvalues are the ``1/λ²``."""
    m0, g0, _ = upright_matrices(chain)
    n = chain.links
    scaled = [[m0[k][j] / math.sqrt(g0[k] * g0[j]) for j in range(n)] for k in range(n)]
    return sorted((1 / math.sqrt(s) for s in symmetric_eigenvalues(scaled)), reverse=True)


def wrapped(angle: float) -> float:
    """An angle in ``(−π, π]``."""
    return angle - 2 * math.pi * math.floor((angle + math.pi) / (2 * math.pi))


def fallen(chain: Chain, y: tuple[float, ...]) -> bool:
    """Whether a link has fallen past the horizontal."""
    return any(cos(t) < 0 for t in y[1 : chain.links + 1])
