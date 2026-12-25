"""First nothing, then all of it (the page ``ketchup``): ketchup in a tube turned over.

The exhibit is a straight tube, open at both ends, filled with ketchup over 12 cm and tilted with its mouth down.
Nothing comes; a jolt, and it runs out by itself, in the same tube under the same weight.

**The push at the wall** (:func:`wall_pa`). What drives the ketchup, its weight along the tube and the jolt, is borne
by the wall: ``τ_w = −(∂P/∂z)·R/2`` (Sanfins, Ramos and Naiff, "Similarity Learning with neural networks",
arXiv:2410.07214), here with ``ρ·g·(sin α + a)`` for the pressure's fall, ``α`` the tilt from the horizontal and ``a``
the jolt in multiples of ``g``. The density is 1.15 times water's, the grade "Fancy" with
33 % solids (Wikipedia, "Ketchup").

**The flowing ketchup** (:func:`speed_m_s`). ``τ = τ₀ + K·γ̇ⁿ`` (Herschel and Bulkley 1926) with the values Ha and Choi
(Korean J. Food Sci. Technol. 20 (1988) 812) found for ketchup of 33 % at 30 °C and shear rates of 0 to 210 a second:
8.544 Pa, 22.5047 Pa·sⁿ, 0.2131. Integrated over the tube (arXiv:2410.07214, eqs. 50 to 53) it gives a core that moves
as one piece, ``R_p/R = τ₀/τ_w``, and the mean speed.

**The rested ketchup.** Left standing it holds more: 20 ketchups off the shelf, each measured at 23 and at 45 °C (40
results), took 25 to 65 Pa, 45 Pa on average, before they gave way (static yield stress; Panovská and others, Czech J.
Food Sci. 27 (2009) 165). So one ketchup is put together here from two measurements of different ones. Standing again,
the structure comes back: in the same paper's oscillation test both moduli, the stiffness under small strains, were at
their starting values "after a few minutes". The strength's return was not measured; that it follows the stiffness,
exponentially with a time constant of one minute (:func:`start_pa`), is an **assumption**.

**All at once, another assumption.** Once the push at the wall reaches the strength, **all** the ketchup in the tube
counts as loosened and the flow curve holds for it. In reality the break begins at the wall, where the pull is greatest,
and spreads inwards. After the page's jolt that hardly matters; at the width where the ketchup just comes by itself, only
a thin layer at the wall would be loose at first, and the leap from standstill to 8.7 mm/s is the model's.

**What it leaves out.** A real bottle: its wide body pushes on the neck, and air must get in past the ketchup, which
holds a full bottle back longer than this open tube. Ketchup slipping along a smooth wall (the measurements were made so
that it does not), the film it leaves there, the pull of what hangs from the mouth, surface tension, the moment it takes
to come up to speed. During the jolt itself no speed is given: it is over before a steady flow stands. Outside 0 to 210
a second the curve is carried on beyond its measurement.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G = 9.81
#: ρ: 1.15 times water's 1000 kg/m³, the grade of 33 % solids.
DENSITY = 1150.0
#: Ha and Choi's ketchup, 33 %, 30 °C: τ₀ (Pa), K (Pa·sⁿ), n; fitted up to 210 a second.
FLOW_PA = 8.544
CONSISTENCY = 22.5047
FLOW_INDEX = 0.2131
#: The time constant with which the rested structure returns, minutes: assumed.
RETURN_MIN = 1.0
#: The ketchup's length in the tube, m.
LENGTH_M = 0.12
#: The widest tube the engine takes, mm, the longest wait, minutes, and the hardest jolt, in g.
MOST_MM = 30.0
MOST_MIN = 60.0
MOST_JOLT = 10.0


@dataclass(frozen=True)
class Tube:
    #: Across the inside, mm.
    diameter_mm: float = 14.0
    #: α: the mouth's tilt below the horizontal, degrees; 90 is upside down.
    tilt_deg: float = 90.0
    #: τ_s: what the fully rested ketchup holds, Pa.
    rest_pa: float = 45.0
    #: How long it has stood since it last flowed or was shaken, minutes.
    wait_min: float = 10.0
    #: a: the jolt along the tube, in multiples of g.
    jolt_g: float = 1.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.diameter_mm) and 2 <= self.diameter_mm <= MOST_MM):
            raise ValueError(f"the tube is 2 to {MOST_MM:g} mm across")
        if not (math.isfinite(self.tilt_deg) and 0 <= self.tilt_deg <= 90):
            raise ValueError("the tube is tilted 0 to 90 degrees")
        if not (math.isfinite(self.rest_pa) and FLOW_PA <= self.rest_pa <= 200):
            raise ValueError(f"rested ketchup holds {FLOW_PA:g} to 200 Pa")
        if not (math.isfinite(self.wait_min) and 0 <= self.wait_min <= MOST_MIN):
            raise ValueError(f"the ketchup stands naught to {MOST_MIN:g} minutes")
        if not (math.isfinite(self.jolt_g) and 0 <= self.jolt_g <= MOST_JOLT):
            raise ValueError(f"the jolt is naught to {MOST_JOLT:g} g")


def wall_pa(diameter_mm: float, pull_g: float) -> float:
    """``τ_w = ρ·g·f·R/2``: the stress at the wall under ``pull_g`` times the ketchup's own weight along the tube."""
    return DENSITY * G * pull_g * diameter_mm / 1000 / 4


def start_pa(rest_pa: float, wait_min: float) -> float:
    """``τ₀ + (τ_s − τ₀)·(1 − e^(−t/T))``: what it takes to set ketchup going that has stood ``wait_min`` minutes."""
    return FLOW_PA + (rest_pa - FLOW_PA) * (1 - math.exp(-wait_min / RETURN_MIN))


def shear_per_s(stress_pa: float) -> float:
    """``γ̇ = ((τ − τ₀)/K)^(1/n)``: how fast flowing ketchup shears under ``stress_pa``; naught up to the yield stress."""
    return ((stress_pa - FLOW_PA) / CONSISTENCY) ** (1 / FLOW_INDEX) if stress_pa > FLOW_PA else 0.0


def speed_m_s(diameter_mm: float, stress_pa: float) -> float:
    """The mean speed of ketchup that flows in the tube with ``stress_pa`` at its wall: the flow curve integrated twice
    over the section, ``φ = τ₀/τ_w``; naught up to the yield stress."""
    if stress_pa <= FLOW_PA:
        return 0.0
    n, core = FLOW_INDEX, FLOW_PA / stress_pa
    ring = 1 - core
    section = ring**2 / (3 * n + 1) + 2 * core * ring / (2 * n + 1) + core**2 / (n + 1)
    return n * diameter_mm / 2000 * ring * shear_per_s(stress_pa) * section


@dataclass(frozen=True)
class KetchupFigures:
    #: τ_w under the weight alone and with the jolt on top, Pa.
    weight_pa: float
    jolted_pa: float
    #: What it takes now to set the ketchup going, Pa.
    start_pa: float
    #: Whether it comes by itself, whether the jolt frees it, whether once freed it runs on by its weight.
    comes: bool
    freed: bool
    runs: bool
    #: Once flowing, by its weight: the mean speed, m/s, and how long the 12 cm take, s.
    speed_m_s: float
    empty_s: float | None
    #: The shear rate at the wall, 1/s, and the core's share of the radius that moves as one piece.
    wall_per_s: float
    core: float
    #: The widest tube at this tilt, mm, and the steepest tilt of this tube, degrees, that hold it as it stands; None
    #: where every one does.
    widest_mm: float | None
    steepest_deg: float | None
    #: The least jolt that frees it, in g.
    least_jolt_g: float
    #: How long after shaking it still comes by itself, minutes; None where it always does, naught where never.
    comes_for_min: float | None


def comes_for_min(rest_pa: float, weight_pa: float) -> float | None:
    """``T·ln((τ_s − τ₀)/(τ_s − τ_w))``: when the returning structure holds the weight; None where it never does."""
    if weight_pa >= rest_pa:
        return None
    if weight_pa <= FLOW_PA:
        return 0.0
    return RETURN_MIN * math.log((rest_pa - FLOW_PA) / (rest_pa - weight_pa))


def figures(tube: Tube) -> KetchupFigures:
    """The page's numbers for ``tube``."""
    along = math.sin(math.radians(tube.tilt_deg))
    weight, jolted = wall_pa(tube.diameter_mm, along), wall_pa(tube.diameter_mm, along + tube.jolt_g)
    upright, start = wall_pa(tube.diameter_mm, 1.0), start_pa(tube.rest_pa, tube.wait_min)
    speed = speed_m_s(tube.diameter_mm, weight)
    return KetchupFigures(
        weight_pa=weight,
        jolted_pa=jolted,
        start_pa=start,
        comes=weight >= start and weight > FLOW_PA,
        freed=jolted >= start,
        runs=weight > FLOW_PA,
        speed_m_s=speed,
        empty_s=LENGTH_M / speed if speed > 0 else None,
        wall_per_s=shear_per_s(weight),
        core=min(1.0, FLOW_PA / weight) if weight > 0 else 1.0,
        widest_mm=start / wall_pa(1.0, along) if along > 0 else None,
        steepest_deg=math.degrees(math.asin(start / upright)) if start < upright else None,
        least_jolt_g=max(0.0, start / upright - along),
        comes_for_min=comes_for_min(tube.rest_pa, weight),
    )


@dataclass(frozen=True)
class Doubled:
    """The page's trick: the push doubled, on ketchup and on a syrup that flows as fast as it under the single push."""

    single_m_s: float
    double_m_s: float
    #: How many times as fast the ketchup flows; the syrup, whose speed goes with the push, twice as fast.
    times: float


def doubled(diameter_mm: float) -> Doubled:
    """The ketchup's speed upside down under its weight and under twice as much."""
    single = speed_m_s(diameter_mm, wall_pa(diameter_mm, 1.0))
    double = speed_m_s(diameter_mm, wall_pa(diameter_mm, 2.0))
    if single == 0:
        raise ValueError("under its weight alone the ketchup does not flow in so narrow a tube")
    return Doubled(single_m_s=single, double_m_s=double, times=double / single)
