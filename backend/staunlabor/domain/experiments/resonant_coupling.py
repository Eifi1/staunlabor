"""Charging without a plug: two flat coils with a table between, the page ``wirelesscharge``.

A flat coil lies in the table's charger, a second one of the same size in the phone's
back. The visitor shifts the phone, lifts it, sets the coils' quality and takes the
phone's capacitor away, and reads what share of the power arrives.

**The coupling.** Each coil is :data:`TURNS` round turns lying in one plane, from
:data:`INNER_M` to :data:`OUTER_M` across. Two turns share ``M = ∮∮ dl₁·dl₂·μ₀/(4πs)``
(Neumann's integral; Wikipedia, "Inductance"). The integral round the first turn is
its vector potential, by complete elliptic integrals (:func:`potential`); the one round
the second is summed at even steps (:func:`mutual_h`). A turn's own inductance is
Wikipedia's ``μ₀·r·(ln(8r/a) − 2 + Y/4)``. All pairs added give ``M`` and ``L``, and
``k = M/L`` for two equal coils. Shifted far enough aside, the phone's coil catches as
much of the field on its way back as on its way up: ``k`` is naught at :func:`null_m`
and negative beyond it, as Waffenschmidt measured (Wireless Power Consortium).

**The share that arrives** (:func:`efficiency`). The charger's coil has the resistance
``R``, the phone's the same and a load in series. With ``Q = ωL/R``, ``U = k·Q`` and the
load as ``x`` times ``R``, ``η = U²x/((1 + x)² + s·Q² + U²·(1 + x))``; ``s`` is naught if
a capacitor cancels the phone's coil's ``ωL`` and 1 without one. The best load is
``x = √(1 + s·Q² + U²)`` (derived; with the capacitor it is WiTricity's equations 5 and
6). A capacitor at the charger's coil changes nothing in ``η``, only the voltage its
source must give, and is not modelled.

**Chosen here**: a coil of ten turns in one layer, 19 to 40 mm across (Wikipedia's
"Qi (standard)" gives a reference transmitter's twenty turns in two layers so), the
wire 1 mm thick; the same coil in the phone, whose reference coil is a rectangle of
44 × 30 mm; the quality 100 (the Wireless Power Consortium: "around 100" in mass
production); 5 W for the phone.

**What it leaves out.** The magnetic sheets behind both coils, which raise the
coupling, and the phone's metal, which takes some of the field; the electronics' own
losses, so a real charger's share is lower; that a real load is not the best one at
every place; several coils in one charger; the talk between phone and charger; that the
quality itself changes with the frequency and with what lies near.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

MU_0 = 4e-7 * math.pi
#: A coil: its turns, how wide the innermost and the outermost are across, and the wire's radius.
TURNS = 10
INNER_M = 0.019
OUTER_M = 0.040
WIRE_M = 0.0005
#: The power the phone is to get.
PHONE_W = 5.0
#: Below this share the page names no heat: the charger would have to put out a hundred times the phone's power.
LEAST_SHARE = 0.01
#: Even steps round half a turn, and halvings of the arithmetic-geometric mean.
STEPS = 32
ROUNDS = 6
#: How far aside the coupling's naught is looked for, and how often that way is halved.
FAR_M = 0.1
HALVINGS = 30

#: The turns' radii, from the innermost to the outermost.
RADII = tuple((INNER_M + (OUTER_M - INNER_M) * n / (TURNS - 1)) / 2 for n in range(TURNS))


@dataclass(frozen=True)
class Setup:
    #: How far the phone's coil is from the charger's, and how far beside it, middle to middle.
    gap_mm: float = 4.0
    offset_mm: float = 0.0
    #: Both coils' quality ``Q = ωL/R``.
    quality: float = 100.0
    #: Whether a capacitor cancels the phone's coil's own voltage.
    tuned: bool = True

    def __post_init__(self) -> None:
        if not (math.isfinite(self.gap_mm) and 3 <= self.gap_mm <= 40):
            raise ValueError("the coils are 3 to 40 mm apart")
        if not (math.isfinite(self.offset_mm) and 0 <= self.offset_mm <= 100):
            raise ValueError("the phone is naught to 100 mm aside")
        if not (math.isfinite(self.quality) and 1 <= self.quality <= 1000):
            raise ValueError("a coil's quality is 1 to 1000")


def potential(a: float, r: float, z: float) -> float:
    """``A/r`` for one ampere in a round turn of radius ``a``: its vector potential
    ``r`` from the axis and ``z`` above it, over ``r``, T·m/(A·m).

    ``A = μ₀/(π·√m)·√(a/r)·((1 − m/2)·K(m) − E(m))`` with ``m = 4ar/((a + r)² + z²)``.
    By the arithmetic-geometric mean the bracket is ``K·Σ 2ⁿ⁻¹·cₙ²`` from ``n = 1`` on,
    without a difference of near equals; ``u`` is ``cₙ/r``, so the axis needs no case of its own.
    """
    far = (a + r) ** 2 + z * z
    g = math.sqrt(((a - r) ** 2 + z * z) / far)
    mean = (1 + g) / 2
    g = math.sqrt(g)
    u = a / (far * mean)
    c = u * r
    total, weight = u * u, 1.0
    for _ in range(ROUNDS):
        mean, g = (mean + g) / 2, math.sqrt(mean * g)
        u = c * u / (4 * mean)
        c = u * r
        weight *= 2
        total += weight * u * u
    return MU_0 * math.sqrt(far) / (4 * mean) * total


def flux_wb(a: float, r: float, z: float) -> float:
    """What one ampere in a turn of radius ``a`` sends through a circle of radius ``r`` round
    the same axis, ``z`` above it. Its levels are the field's lines."""
    return 2 * math.pi * r * r * potential(a, r, z)


def mutual_h(a: float, b: float, gap_m: float, offset_m: float) -> float:
    """``M`` of two round turns in parallel planes, their axes ``offset_m`` apart: the
    potential along the second turn, summed at even steps round half of it."""
    total = 0.0
    for n in range(STEPS + 1):
        cos = math.cos(math.pi * n / STEPS)
        r = math.sqrt(max(0.0, b * b + offset_m * offset_m + 2 * b * offset_m * cos))
        end = 0.5 if n in (0, STEPS) else 1.0
        total += end * potential(a, r, gap_m) * b * (b + offset_m * cos)
    return total * 2 * math.pi / STEPS


def coil_h() -> float:
    """One coil's inductance: every turn's own and what the turns share."""
    total = 0.0
    for i, a in enumerate(RADII):
        # Y = 1: the current fills the wire evenly, as fine strands make it.
        total += MU_0 * a * (math.log(8 * a / WIRE_M) - 2 + 1 / 4)
        total += 2 * sum(flux_wb(a, b, 0.0) for b in RADII[:i])
    return total


COIL_H = coil_h()


def coupling(gap_m: float, offset_m: float) -> float:
    """``k = M/L`` of the two equal coils; a pair of unequal turns counts twice."""
    total = 0.0
    for i, a in enumerate(RADII):
        total += mutual_h(a, a, gap_m, offset_m)
        total += 2 * sum(mutual_h(a, b, gap_m, offset_m) for b in RADII[:i])
    return total / COIL_H


def null_m(gap_m: float) -> float:
    """How far aside the coupling is naught: halved between the middle and :data:`FAR_M`."""
    near, far = 0.0, FAR_M
    for _ in range(HALVINGS):
        middle = (near + far) / 2
        if coupling(gap_m, middle) > 0:
            near = middle
        else:
            far = middle
    return (near + far) / 2


def efficiency(k: float, quality: float, tuned: bool) -> float:
    """The largest share of the power that reaches the load, over all loads."""
    u2 = (k * quality) ** 2
    rest = 0.0 if tuned else quality * quality
    x = math.sqrt(1 + rest + u2)
    return u2 * x / ((1 + x) ** 2 + rest + u2 * (1 + x))


@dataclass(frozen=True)
class WirelesschargeFigures:
    #: The coupling here and with the phone in the middle at the same height.
    coupling: float
    middle_coupling: float
    #: ``U = |k|·Q``.
    merit: float
    #: The share that arrives: here, in the middle, and here if the capacitor were the other way round.
    share: float
    middle_share: float
    other_share: float
    #: The heat in the two coils while the phone gets its 5 W; none named below :data:`LEAST_SHARE`.
    heat_w: float | None
    #: The phone's power against the middle's if the charger's current and the load stay as they were.
    held: float
    #: How far aside nothing arrives.
    null_mm: float


def figures(setup: Setup) -> WirelesschargeFigures:
    """The page's numbers."""
    gap = setup.gap_mm / 1000
    k = coupling(gap, setup.offset_mm / 1000)
    middle = coupling(gap, 0.0)
    share = efficiency(k, setup.quality, setup.tuned)
    return WirelesschargeFigures(
        coupling=k,
        middle_coupling=middle,
        merit=abs(k) * setup.quality,
        share=share,
        middle_share=efficiency(middle, setup.quality, setup.tuned),
        other_share=efficiency(k, setup.quality, not setup.tuned),
        heat_w=PHONE_W * (1 / share - 1) if share >= LEAST_SHARE else None,
        held=(k / middle) ** 2,
        null_mm=null_m(gap) * 1000,
    )
