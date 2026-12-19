"""The tippe top (the page ``tippe``): a ball-shaped top spun on its round side
turns over within seconds, spins on its stem and raises its centre of mass.

**The top** (:class:`Top`). A ball of radius ``R`` and mass ``M`` whose centre
of mass G lies ``a = α·R`` from its middle O along its axis of symmetry, on the
side away from the stem; ``C`` its moment of inertia about that axis, ``A``
about any axis across it through G. This is the eccentric ball Ueda, Sasaki and
Watanabe ("Motion of the tippe top: gyroscopic balance condition and stability",
*SIAM J. Appl. Dyn. Syst.* 4, 1159, 2005; arXiv:physics/0507198), Bou-Rabee,
Marsden and Romero ("Dissipation-induced heteroclinic orbits in tippe tops",
*SIAM Rev.* 50, 325, 2008, first in *SIAM J. Appl. Dyn. Syst.* 3, 352, 2004),
Ebenfeld and Scheck (*Ann. Phys.* 243, 195, 1995) and Rauch-Wojciechowski and
Rutstam (*SIGMA* 10, 017, 2014) compute: a real tippe top is a ball cut off
with a stem, "but if applied to the case of a commercial tippe top with a stem,
our assertions would be valid up to the point when the stem touched the table
surface" (Ueda et al.). The stem is left out, so the ball turns over onto its
other pole. The page's top is the one Rauch-Wojciechowski and Rutstam give as
Cohen's (*Am. J. Phys.* 45, 12, 1977, not read): 15 g, ``R`` = 2.5 cm,
``α`` = 0.2, ``A = C = (2/5)·M·R²``, ``μ`` = 0.3, spun at 100 rad/s about an
axis tilted 0.1 rad.

**The motion** (:func:`run`). Newton and Euler with gravity, the table's push
``N`` and friction ``F`` at the contact point P, the vector ``r = a·k − R·ẑ``
from G (``k`` the axis towards the stem):
``M·r̈_G = (N − M·g)·ẑ + F``, ``dL/dt = r × (N·ẑ + F)``, ``L = A·ω + (C − A)(ω·k)·k``,
``k̇ = ω × k``; G stays ``R − a·k_z`` above the table, which fixes ``N``.
Friction is Coulomb's, softened as Ueda et al. do (their eq. 2.14):
``F = −μ·N·v_P/√(|v_P|² + Λ²)``, ``v_P = v_G + ω × r`` the contact point's
slip, ``Λ`` = 1 cm/s. The state is ``k``, ``ω``, G's sideways velocity and
place, and a mark across the axis for the drawing; the step is the classical
Runge–Kutta step of ``numerics.py``, 0.5 ms or shorter where friction is
stiff (:func:`step_s`). A run stops where ``N`` would fall to naught: there
the top would leave the table.

**What holds whatever the friction.** Jellett's integral ``λ = −L·r`` (Bou-Rabee
et al., Theorem 3.2): spun at ``n₀`` about an axis tilted ``θ₀``, turned fully
over it spins at ``n₀·(cos θ₀ − α)/(1 + α)`` about the vertical, the same way
seen from above and backwards about its own axis. The energy falls by
``μ·N·|v_P|²/|v_P(Λ)|``; so turning over takes at least the spin of
:func:`energy_rad_s` (derived here from the two).

**When it turns over** (:func:`figures`). Ebenfeld and Scheck's and Ueda et
al.'s three kinds: ``A/C ≤ 1 − α`` stays upright ("never flip over however
large a spin they are given"); ``1 − α < A/C < 1 + α`` turns fully over, the
tippe top; ``A/C ≥ 1 + α`` stops part way, near ``θ_f = arccos(α/(1 − A/C))``.
Upright is unstable above Ueda's ``n₁`` (their eq. 4.18), the full turn stable
above their ``n₄`` (eq. 4.34), Bou-Rabee et al.'s Theorem 4.1 in other words.

**What it leaves out.** The stem and the cut-off ball's flat; rolling and
pivoting friction, so a turned top spins on for ever; the air; a hop: where
``N`` would go below naught the run ends.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import SOLID_BALL_INERTIA, G
from staunlabor.domain.experiments.numerics import rk4

#: Λ: Ueda et al.'s softening of Coulomb's friction at a slip of naught, m/s.
SOFT_M_S = 0.01
#: The longest Runge–Kutta step, s, and how stiff friction may make it:
#: ``h·κ`` at most this, well inside the step's stable reach of 2.78.
STEP_S = 5e-4
STIFF = 2.0
#: The page's run and its samples, s; the longest run the engine takes.
RUN_S = 12.0
SAMPLE_S = 0.002
MOST_S = 60.0
#: A run's end: turned over past this tilt, or still up below the other, degrees.
OVER_DEG = 150.0
UP_DEG = 30.0

#: The page's top: Cohen's, as Rauch-Wojciechowski and Rutstam give it.
RADIUS_M = 0.025
MASS_KG = 0.015
OFFSET = 0.2
AXIAL = SOLID_BALL_INERTIA
RATIO = 1.0
FRICTION = 0.3
SPIN_RAD_S = 100.0
TILT_RAD = 0.1

Kind = Literal["stays", "turns", "part"]
Outcome = Literal["over", "part", "up", "lifted"]
Vector = tuple[float, float, float]


@dataclass(frozen=True)
class Top:
    #: R and M.
    radius_m: float = RADIUS_M
    mass_kg: float = MASS_KG
    #: α = a/R: the centre of mass below the middle, as a share of the radius.
    offset: float = OFFSET
    #: C/(M·R²), and A/C.
    axial: float = AXIAL
    ratio: float = RATIO
    #: μ: Coulomb's coefficient of sliding friction.
    friction: float = FRICTION
    #: n₀: the spin about the axis at the start, rad/s, and the axis's tilt then.
    spin_rad_s: float = SPIN_RAD_S
    tilt_rad: float = TILT_RAD

    def __post_init__(self) -> None:
        if not (math.isfinite(self.radius_m) and 0.005 <= self.radius_m <= 0.1):
            raise ValueError("the ball is 5 mm to 10 cm in radius")
        if not (math.isfinite(self.mass_kg) and 0.001 <= self.mass_kg <= 1):
            raise ValueError("the top weighs 1 g to 1 kg")
        if not (math.isfinite(self.offset) and 0.01 <= self.offset <= 0.5):
            raise ValueError("the centre of mass lies 0.01 to 0.5 of the radius off the middle")
        if not (math.isfinite(self.axial) and 0.1 <= self.axial <= 1):
            raise ValueError("C is 0.1 to 1 times M·R²")
        if not (math.isfinite(self.ratio) and 0.5 <= self.ratio <= 2):
            raise ValueError("A/C is 0.5 to 2")
        if not (math.isfinite(self.friction) and 0.01 <= self.friction <= 1):
            raise ValueError("the friction coefficient is 0.01 to 1")
        if not (math.isfinite(self.spin_rad_s) and 0 <= self.spin_rad_s <= 500):
            raise ValueError("the top is spun at naught to 500 rad/s")
        if not (math.isfinite(self.tilt_rad) and 0.001 <= self.tilt_rad <= 1):
            raise ValueError("the axis starts 0.001 to 1 rad off the vertical")


@dataclass(frozen=True)
class _Body:
    """What the steps need of the top: R, a, M, A, C, μ."""

    r: float
    a: float
    m: float
    big_a: float
    big_c: float
    mu: float


def _body(top: Top) -> _Body:
    c = top.axial * top.mass_kg * top.radius_m * top.radius_m
    return _Body(top.radius_m, top.offset * top.radius_m, top.mass_kg, top.ratio * c, c, top.friction)


def step_s(top: Top) -> float:
    """The run's step: :data:`STEP_S`, or the largest whole fraction of it with
    ``h·κ ≤`` :data:`STIFF`, ``κ = (μ·g/Λ)·(1 + M·(R + a)²/A)`` the rate at
    which friction stops a small slip."""
    reach = 1 + top.offset
    kappa = top.friction * G / SOFT_M_S * (1 + reach * reach / (top.axial * top.ratio))
    return STEP_S / math.ceil(STEP_S * kappa / STIFF)


def _inverse(b: _Body, k: Vector, x: Vector) -> Vector:
    """``I⁻¹·x`` about G, ``I = A·1 + (C − A)·k·kᵀ``."""
    d = (1 / b.big_c - 1 / b.big_a) * (x[0] * k[0] + x[1] * k[1] + x[2] * k[2])
    return (x[0] / b.big_a + d * k[0], x[1] / b.big_a + d * k[1], x[2] / b.big_a + d * k[2])


def _contact(b: _Body, y: tuple[float, ...]) -> tuple[float, Vector, Vector, float, float]:
    """The table's push ``N`` and what the rates need with it: ``ω̇ = β + N·γ``
    and the slip's direction, softened."""
    kx, ky, kz, wx, wy, wz, vx, vy = y[0], y[1], y[2], y[3], y[4], y[5], y[6], y[7]
    w3 = wx * kx + wy * ky + wz * kz
    lx = b.big_a * wx + (b.big_c - b.big_a) * w3 * kx
    ly = b.big_a * wy + (b.big_c - b.big_a) * w3 * ky
    lz = b.big_a * wz + (b.big_c - b.big_a) * w3 * kz
    dkx, dky = wy * kz - wz * ky, wz * kx - wx * kz
    rx, ry, rz = b.a * kx, b.a * ky, b.a * kz - b.r
    sx = vx + (wy * rz - wz * ry)
    sy = vy + (wz * rx - wx * rz)
    soft = math.sqrt(sx * sx + sy * sy + SOFT_M_S * SOFT_M_S)
    ux, uy = sx / soft, sy / soft
    k = (kx, ky, kz)
    beta = _inverse(b, k, (wz * ly - wy * lz, wx * lz - wz * lx, wy * lx - wx * ly))
    # The torque of a push N·(ẑ − μ·u) at P, per newton of N.
    fx, fy = -b.mu * ux, -b.mu * uy
    gamma = _inverse(b, k, (ry - rz * fy, rz * fx - rx, rx * fy - ry * fx))
    # z̈_G = −a·((ω̇ × k)_z + (ω × k̇)_z) and M·z̈_G = N − M·g.
    tilt_b = beta[0] * ky - beta[1] * kx
    tilt_c = gamma[0] * ky - gamma[1] * kx
    swing = wx * dky - wy * dkx
    n = (G - b.a * (tilt_b + swing)) / (1 / b.m + b.a * tilt_c)
    return n, beta, gamma, ux, uy


def _rates(b: _Body, y: tuple[float, ...]) -> tuple[float, ...]:
    """``(k̇, ω̇, v̇_G, ė, ẋ_G)`` for ``y = (k, ω, v_G, e, x_G)``."""
    kx, ky, kz, wx, wy, wz = y[0], y[1], y[2], y[3], y[4], y[5]
    ex, ey, ez = y[8], y[9], y[10]
    n, beta, gamma, ux, uy = _contact(b, y)
    push = b.mu * n / b.m
    return (
        wy * kz - wz * ky,
        wz * kx - wx * kz,
        wx * ky - wy * kx,
        beta[0] + n * gamma[0],
        beta[1] + n * gamma[1],
        beta[2] + n * gamma[2],
        -push * ux,
        -push * uy,
        wy * ez - wz * ey,
        wz * ex - wx * ez,
        wx * ey - wy * ex,
        y[6],
        y[7],
    )


@dataclass(frozen=True)
class State:
    t_s: float
    #: k: the axis towards the stem; e: a mark across it, both turning with the top.
    axis: Vector
    mark: Vector
    #: ω, rad/s.
    omega: Vector
    #: G's sideways velocity and place on the table.
    velocity: tuple[float, float]
    place: tuple[float, float]


def start(top: Top) -> State:
    """Spun at ``n₀`` about its axis, tilted ``θ₀`` towards ``x``, G at rest."""
    s, c = math.sin(top.tilt_rad), math.cos(top.tilt_rad)
    n0 = top.spin_rad_s
    return State(0.0, (s, 0.0, c), (c, 0.0, -s), (n0 * s, 0.0, n0 * c), (0.0, 0.0), (0.0, 0.0))


def _packed(s: State) -> tuple[float, ...]:
    return (*s.axis, *s.omega, *s.velocity, *s.mark, *s.place)


def _unpacked(t: float, y: tuple[float, ...]) -> State:
    return State(t, (y[0], y[1], y[2]), (y[8], y[9], y[10]), (y[3], y[4], y[5]), (y[6], y[7]), (y[11], y[12]))


def tilt_rad(s: State) -> float:
    """θ: the axis against the vertical; π once the top stands on its stem."""
    k = s.axis
    return math.acos(max(-1.0, min(1.0, k[2] / math.sqrt(k[0] * k[0] + k[1] * k[1] + k[2] * k[2]))))


def height_m(top: Top, s: State) -> float:
    """G above the table, ``R − a·cos θ``."""
    return top.radius_m - top.offset * top.radius_m * s.axis[2]


def own_rad_s(s: State) -> float:
    """``ω·k``: the spin about the top's own axis, anticlockwise seen from the stem's tip."""
    return s.omega[0] * s.axis[0] + s.omega[1] * s.axis[1] + s.omega[2] * s.axis[2]


def normal_n(top: Top, s: State) -> float:
    """``N``: how hard the table pushes up."""
    return _contact(_body(top), _packed(s))[0]


def energy_j(top: Top, s: State) -> float:
    """``½·M·v_G² + ½·ω·L + M·g·z_G``."""
    b = _body(top)
    k, w = s.axis, s.omega
    w3 = own_rad_s(s)
    vz = -b.a * (w[0] * k[1] - w[1] * k[0])
    v2 = s.velocity[0] * s.velocity[0] + s.velocity[1] * s.velocity[1] + vz * vz
    spin = b.big_a * (w[0] * w[0] + w[1] * w[1] + w[2] * w[2]) + (b.big_c - b.big_a) * w3 * w3
    return 0.5 * b.m * v2 + 0.5 * spin + b.m * G * height_m(top, s)


def jellett(top: Top, s: State) -> float:
    """``λ = −L·r = R·L_z − a·L·k``, kg·m³/s: constant whatever the friction."""
    b = _body(top)
    k, w = s.axis, s.omega
    w3 = own_rad_s(s)
    lz = b.big_a * w[2] + (b.big_c - b.big_a) * w3 * k[2]
    lk = b.big_a * w3 + (b.big_c - b.big_a) * w3 * (k[0] * k[0] + k[1] * k[1] + k[2] * k[2])
    return b.r * lz - b.a * lk


@dataclass(frozen=True)
class Run:
    #: Every sample: the time, the tilt, G's height, the spin about the axis
    #: and about the vertical, the energy, and for the drawing the axis, the
    #: mark and G's place.
    times_s: tuple[float, ...]
    tilts_rad: tuple[float, ...]
    heights_m: tuple[float, ...]
    own_rad_s: tuple[float, ...]
    vertical_rad_s: tuple[float, ...]
    energies_j: tuple[float, ...]
    axes: tuple[Vector, ...]
    marks: tuple[Vector, ...]
    places_m: tuple[tuple[float, float], ...]
    #: When the axis first lay level, linearly within the step; None if never.
    half_s: float | None
    #: When the table's push would have fallen to naught: the run ends there.
    lifted_s: float | None
    #: The least push over the run, over M·g.
    least_push: float
    last: State


def run(top: Top, duration_s: float = RUN_S, every_s: float = SAMPLE_S) -> Run:
    """The top spun and stepped for ``duration_s`` at :func:`step_s`, sampled
    every whole number of steps nearest ``every_s``."""
    if not (math.isfinite(duration_s) and 0 < duration_s <= MOST_S):
        raise ValueError(f"a run lasts more than nothing and at most {MOST_S:g} s")
    h = step_s(top)
    if not (math.isfinite(every_s) and h <= every_s <= duration_s):
        raise ValueError("a run is sampled at most every step, at least once")
    b = _body(top)
    steps, stride = round(duration_s / h), round(every_s / h)
    y = _packed(start(top))
    rows: list[State] = []
    half: float | None = None
    lifted: float | None = None
    least = _contact(b, y)[0]
    for i in range(steps + 1):
        if i % stride == 0 or lifted is not None:
            rows.append(_unpacked(i * h, y))
        if i == steps or lifted is not None:
            break
        after = rk4(lambda _t, z: _rates(b, z), i * h, y, h)
        if half is None and y[2] > 0 >= after[2]:
            half = i * h + h * y[2] / (y[2] - after[2])
        push = _contact(b, after)[0]
        least = min(least, push)
        if push <= 0:
            lifted = (i + 1) * h
        y = after
    return Run(
        times_s=tuple(s.t_s for s in rows),
        tilts_rad=tuple(tilt_rad(s) for s in rows),
        heights_m=tuple(height_m(top, s) for s in rows),
        own_rad_s=tuple(own_rad_s(s) for s in rows),
        vertical_rad_s=tuple(s.omega[2] for s in rows),
        energies_j=tuple(energy_j(top, s) for s in rows),
        axes=tuple(s.axis for s in rows),
        marks=tuple(s.mark for s in rows),
        places_m=tuple(s.place for s in rows),
        half_s=half,
        lifted_s=lifted,
        least_push=least / (top.mass_kg * G),
        last=rows[-1],
    )


def kind(top: Top) -> Kind:
    """Ueda et al.'s groups: upright for good, fully over, or part way."""
    if top.ratio <= 1 - top.offset:
        return "stays"
    if top.ratio >= 1 + top.offset:
        return "part"
    return "turns"


def upright_rad_s(top: Top) -> float | None:
    """Ueda et al.'s ``n₁ = (1 − α)·√(M·g·a/(C·(A/C − (1 − α))))``: spun faster,
    the upright top is unstable; None where it never is."""
    if kind(top) == "stays":
        return None
    b = _body(top)
    return (1 - top.offset) * math.sqrt(b.m * G * b.a / (b.big_c * (top.ratio - (1 - top.offset))))


def inverted_rad_s(top: Top) -> float | None:
    """Ueda et al.'s ``n₄ = (1 + α)²/(1 − α)·√(M·g·a/(C·(1 + α − A/C)))``: spun
    faster at the start, the top turned fully over is stable; None where it never is."""
    if kind(top) == "part":
        return None
    b = _body(top)
    al = top.offset
    return (1 + al) * (1 + al) / (1 - al) * math.sqrt(b.m * G * b.a / (b.big_c * (1 + al - top.ratio)))


def end_spin_rad_s(top: Top) -> float:
    """The spin about the vertical once fully over, the same way seen from
    above: Jellett's integral at the start over its value per rad/s turned
    over, ``λ/(C·(R + a)) = n₀·(cos θ₀ − α)/(1 + α)``."""
    b = _body(top)
    return jellett(top, start(top)) / (b.big_c * (b.r + b.a))


def energy_rad_s(top: Top) -> float:
    """The least start spin whose energy pays for the climb, Jellett's integral
    given: ``½·C·n₀²·(1 − q²) = M·g·a·(1 + cos θ₀)``, ``q = (cos θ₀ − α)/(1 + α)``
    (derived; ``(1 + α)·√(M·g·R/C)`` upright)."""
    b = _body(top)
    q = (math.cos(top.tilt_rad) - top.offset) / (1 + top.offset)
    return math.sqrt(2 * b.m * G * b.a * (1 + math.cos(top.tilt_rad)) / (b.big_c * (1 - q * q)))


def limit_rad(top: Top) -> float | None:
    """``arccos(α/(1 − A/C))``: where the slip's sideways part changes sign,
    Ueda et al.'s ``θ_c`` (upright for good) or ``θ_f`` (part way); None for
    a top that turns fully over."""
    if kind(top) == "turns":
        return None
    # On a kind's very edge the quotient is ±1 and may round past it.
    return math.acos(max(-1.0, min(1.0, top.offset / (1 - top.ratio))))


@dataclass(frozen=True)
class TippeFigures:
    kind: Kind
    #: n₁, the least spin for the climb's energy, n₄; rad/s.
    upright_rad_s: float | None
    energy_rad_s: float
    inverted_rad_s: float | None
    limit_rad: float | None
    #: Once fully over: the spin about the vertical, G's rise, the energy left, J.
    end_spin_rad_s: float
    rise_m: float
    start_j: float
    end_j: float


def figures(top: Top) -> TippeFigures:
    """The page's closed forms for ``top``."""
    b = _body(top)
    end = end_spin_rad_s(top)
    s0 = start(top)
    return TippeFigures(
        kind=kind(top),
        upright_rad_s=upright_rad_s(top),
        energy_rad_s=energy_rad_s(top),
        inverted_rad_s=inverted_rad_s(top),
        limit_rad=limit_rad(top),
        end_spin_rad_s=end,
        rise_m=b.r + b.a - height_m(top, s0),
        start_j=energy_j(top, s0),
        end_j=0.5 * b.big_c * end * end + b.m * G * (b.r + b.a),
    )


def outcome(r: Run) -> Outcome:
    """How a run ends: lifted off, turned over, still up, or part way."""
    if r.lifted_s is not None:
        return "lifted"
    tilt = math.degrees(r.tilts_rad[-1])
    if tilt >= OVER_DEG:
        return "over"
    return "up" if tilt <= UP_DEG else "part"
