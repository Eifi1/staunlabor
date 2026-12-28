"""The mill that turns the wrong way (the page ``lightmill``): Crookes's radiometer, four vanes in thin air, black on one side and mirrors on
the other, and why the black sides flee though light presses twice as hard on the mirrors.

**The light's push** (:func:`figures`). Light that is swallowed presses with ``I/c``, light that is thrown back with ``2·I/c`` (Wikipedia,
"Radiation pressure"). Lit evenly from all round, a vane whose black swallows all and whose mirror throws all back is pushed with
``(I/c)·A`` towards its *black* side. That is the ideal case, the most light can do.

**The gas's push.** Tomita, Taguchi and Tsuji ("Radiometer effect on an infinitely thin circular disk", arXiv 2610.02896, 2026) solved the
linearised BGK equation for a thin disk of radius ``L``, one side warmer by ``ΔT``: the gas pushes it towards the cold side with
``F = ½·p·L²·(ΔT/T)·f_R(κ)`` (their eq. 17a). ``κ`` says how thin the air is against the vane. Their table II has ``f_R`` from κ = 0.02 to 10;
between its rows it is taken by a smooth curve through their logarithms, below them by their law ``f_R ∝ κ^{3/2}``, above them it closes in on
their limit π/2 as 1/κ (derived).

**The drag.** Their table I has the speed at which a free disk's drag balances the push, ``u*/(ΔT/T)`` in units of ``√(2RT)``; the drag
is ``p·L²·f_U·u`` with ``f_U = f_R/(2·u*)`` (their eq. 18). It comes out as in the table of the paper before it (arXiv 2504.13493), and in dense air
as Stokes's ``16·μ·L·U``.

**How thin the air is.** The BGK equation's viscosity is ``μ = p·κ·L/√(2RT)``, so air's own viscosity gives ``κ = μ·√(2RT)/(p·L)``. A gas with
one free time for momentum and heat cannot have both of air's constants right: matched by its heat instead, ``κ`` would be some 1.4 times as
large, and every pressure on the page with it.

**The wheel** (:func:`spin`). Four such disks on arms, each moving as if alone; the bearing holds back with the same small torque at any speed.
The speed closes in on its end value exponentially, so each step is exact.

**Assumed:** that the black side gets warmer in proportion to the light (``gap_k`` at 1000 W/m²; Marsh and others measured 0.1 to 0.5 K, as
Scandurra, arXiv physics/0402011, tells it); the bearing's torque; the arm; 0.1 mm of mica for the wheel's weight.

**What it leaves out.** The vane's thickness, which lets the push fall a little; the glass, which is only a few free paths away in thin air;
the other vanes' wake; that the vanes need a moment to warm up; that a square vane has more edge than a round one; and lamps that light the
wheel from one side only.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The room, K; dry air's gas constant, J/(kg·K); its viscosity at 20 °C, Pa·s (``2.791·10⁻⁷·T^0.7355``: Wikipedia, "Viscosity", §Air).
ROOM_K = 293.15
GAS_J_KG_K = 287.05
VISCOSITY = 2.791e-7 * ROOM_K**0.7355
#: Light, m/s.
LIGHT_M_S = 299_792_458.0
#: The full sun of the slider's words, W/m².
SUN_W_M2 = 1000.0
#: The wheel: vanes, the arm to a vane's middle, m, and a vane's mass by its area, kg/m² (0.1 mm of mica).
VANES = 4
ARM_M = 0.02
VANE_KG_M2 = 0.28
#: The speed molecules are measured by, m/s: √(2RT).
THERMAL_M_S = math.sqrt(2 * GAS_J_KG_K * ROOM_K)

#: κ; −f_R (table II); 100·u*/(ΔT/T) (table I) of arXiv 2610.02896.
TABLE = (
    (0.02, 0.01088, 1.7207),
    (0.03, 0.01950, 2.0737),
    (0.04, 0.02942, 2.3650),
    (0.05, 0.04033, 2.6152),
    (0.06, 0.05204, 2.8356),
    (0.07, 0.06443, 3.0327),
    (0.08, 0.07734, 3.2114),
    (0.09, 0.09070, 3.3743),
    (0.1, 0.10441, 3.5240),
    (0.15, 0.17591, 4.1212),
    (0.2, 0.24872, 4.5520),
    (0.3, 0.38671, 5.1197),
    (0.4, 0.50827, 5.4664),
    (0.5, 0.61270, 5.6928),
    (0.6, 0.70192, 5.8480),
    (0.7, 0.77829, 5.9585),
    (0.8, 0.84398, 6.0394),
    (0.9, 0.90083, 6.1001),
    (1.0, 0.95034, 6.1464),
    (1.5, 1.12351, 6.2654),
    (2.0, 1.22474, 6.3035),
    (3.0, 1.33662, 6.3210),
    (4.0, 1.39572, 6.3171),
    (5.0, 1.43161, 6.3086),
    (6.0, 1.45576, 6.3004),
    (7.0, 1.47299, 6.2929),
    (8.0, 1.48581, 6.2862),
    (9.0, 1.49576, 6.2804),
    (10.0, 1.50369, 6.2753),
)
#: Their limits for very thin air, and the powers of κ for dense air: the push's, then the speed's.
LIMITS = (math.pi / 2, 100 * math.sqrt(math.pi) / (4 * math.pi + 16))
POWERS = (1.5, 0.5)
#: How far in from the rim the push has fallen half-way to the middle's, by κ·L: the slope of their eq. 24, which holds for κ up to 0.1 and is
#: carried on here until the rim is the whole face; its offset, a thousandth of L, is left out.
EDGE = 1.1463

PRESSURE_PA = (0.001, 1000.0)
LIGHT_W_M2 = (0.0, 1000.0)
GAP_K = (0.1, 5.0)
VANE_MM = (6.0, 30.0)
FRICTION_NNM = (0.0, 3.0)


@dataclass(frozen=True)
class Setup:
    """The air's pressure in the bulb, Pa; the light on every side, W/m²; by how much the black side is warmer in full sun, K; a vane's
    diameter, mm; the bearing's torque, nN·m."""

    pressure_pa: float = 3.0
    light_w_m2: float = 1000.0
    gap_k: float = 0.5
    vane_mm: float = 15.0
    friction_nnm: float = 1.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the pressure, Pa,", self.pressure_pa, PRESSURE_PA),
            ("the light, W/m²,", self.light_w_m2, LIGHT_W_M2),
            ("the warmth, K,", self.gap_k, GAP_K),
            ("the vane, mm,", self.vane_mm, VANE_MM),
            ("the friction, nN·m,", self.friction_nnm, FRICTION_NNM),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class MillFigures:
    """What pushes a vane, and where the wheel's speed ends."""

    #: How thin the air is against the vane, and how far a molecule flies between two hits, mm.
    kappa: float
    free_path_mm: float
    #: The gas's push on one vane, black side fleeing, and the light's, the other way, nN.
    gas_nn: float
    light_nn: float
    #: The push the bearing takes, shared among the vanes, nN.
    needed_nn: float
    #: The wheel's end speed, turns a minute: above naught the black sides flee.
    rpm: float
    #: How long until some two thirds of the way to it are done, s.
    settle_s: float
    #: How wide the pushed rim is, mm, at most the vane's radius.
    rim_mm: float
    #: The pressure at which the gas pushes most, Pa.
    best_pa: float


def _slope(points: list[tuple[float, float]], i: int) -> float:
    """The curve's slope at a row: through its neighbours, the nearer one counting more; at an end, the one chord there is."""
    chords = [
        ((points[k + 1][1] - points[k][1]) / (points[k + 1][0] - points[k][0]), points[k + 1][0] - points[k][0])
        for k in (i - 1, i)
        if 0 <= k < len(points) - 1
    ]
    if len(chords) == 1:
        return chords[0][0]
    (before, wide), (after, wider) = chords
    return (before * wider + after * wide) / (wide + wider)


def _read(kappa: float, column: int) -> float:
    """The push (column 1) or the speed (column 2) of the paper's tables at ``kappa``."""
    first, last = TABLE[0], TABLE[-1]
    if kappa <= first[0]:
        return first[column] * (kappa / first[0]) ** POWERS[column - 1]
    if kappa >= last[0]:
        limit = LIMITS[column - 1]
        return limit + (last[column] - limit) * last[0] / kappa
    points = [(math.log(row[0]), math.log(row[column])) for row in TABLE]
    x = math.log(kappa)
    i = max(k for k in range(len(points) - 1) if points[k][0] <= x)
    (x0, y0), (x1, y1) = points[i], points[i + 1]
    wide = x1 - x0
    s = (x - x0) / wide
    rise = _slope(points, i) * wide * s * (1 - s) ** 2 - _slope(points, i + 1) * wide * s**2 * (1 - s)
    return math.exp(y0 * (1 + 2 * s) * (1 - s) ** 2 + y1 * s**2 * (3 - 2 * s) + rise)


#: Where ``p·f_R``, the push at a given warmth, is greatest: κ in steps of a thousandth.
BEST_KAPPA = max((k / 1000 for k in range(200, 501)), key=lambda kappa: _read(kappa, 1) / kappa)


def _rpm_per_nn(setup: Setup, kappa: float) -> float:
    """How fast the wheel turns against the air alone for each nN on every vane, turns a minute."""
    drag = setup.pressure_pa * (setup.vane_mm / 2000) ** 2 * _read(kappa, 1) / (2 * _read(kappa, 2) / 100) / THERMAL_M_S
    return 1e-9 / drag / ARM_M * 30 / math.pi


def figures(setup: Setup) -> MillFigures:
    """The two pushes on a vane of ``setup``'s mill, and the speed the wheel ends at."""
    radius = setup.vane_mm / 2000
    area = math.pi * radius**2
    thin = VISCOSITY * THERMAL_M_S / radius
    kappa = thin / setup.pressure_pa
    warmer = setup.gap_k * setup.light_w_m2 / SUN_W_M2
    gas = 1e9 * 0.5 * setup.pressure_pa * radius**2 * warmer / ROOM_K * _read(kappa, 1)
    light = 1e9 * setup.light_w_m2 / LIGHT_M_S * area
    needed = setup.friction_nnm / (VANES * ARM_M)
    push = gas - light
    pace = _rpm_per_nn(setup, kappa)
    # A vane's mass, seen from the axle as if it sat at the arm's end, by the drag there.
    settle = VANE_KG_M2 * area * (1 + (radius / ARM_M) ** 2 / 4) * pace * 1e9 * ARM_M * math.pi / 30
    return MillFigures(
        kappa=kappa,
        free_path_mm=1000 * VISCOSITY / setup.pressure_pa * math.sqrt(math.pi * GAS_J_KG_K * ROOM_K / 2),
        gas_nn=gas,
        light_nn=light,
        needed_nn=needed,
        rpm=(push - math.copysign(needed, push)) * pace if abs(push) > needed else 0.0,
        settle_s=settle,
        rim_mm=1000 * radius * min(1.0, EDGE * kappa),
        best_pa=thin / BEST_KAPPA,
    )


def spin(setup: Setup, rpm: float, seconds: float) -> float:
    """The wheel's speed, turns a minute, ``seconds`` after it had ``rpm``."""
    if not seconds >= 0:
        raise ValueError("the time must be naught or more")
    shown = figures(setup)
    push = shown.gas_nn - shown.light_nn
    if rpm == 0 and abs(push) <= shown.needed_nn:
        return 0.0
    # The bearing always works against the turning; where it wins, the speed heads for one beyond rest and stops at rest.
    way = math.copysign(1.0, rpm if rpm != 0 else push)
    end = (push - way * shown.needed_nn) * _rpm_per_nn(setup, shown.kappa)
    after = end + (rpm - end) * math.exp(-seconds / shown.settle_s)
    return after if after * way > 0 else 0.0
