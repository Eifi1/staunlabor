"""A spark from a crystal: a gas lighter without a battery, whose small hammer hits a rod of piezoelectric ceramic.

The exhibit is the igniter of a gas lighter or a grill. The thumb tensions a spring; it lets go and throws a small hammer
against a rod of lead zirconate titanate. Pressed along its length the rod carries charge on its two ends, and as it is
its own, very small capacitor, a little charge is a high voltage. Across a gap in air it ends in a spark.

**From force to voltage** (:func:`figures`). The force ``F`` moves the charge ``Q = d·F`` to the ends, whose capacitance
is ``C = ε·A/h``; so the voltage is ``U = Q/C = (d/ε)·F·h/A``, as Philips' data handbook C19 (*Piezoelectric ceramics*,
1986) draws it for a cylinder of 20 mm: a straight line up to 50 MPa and 25 kV. **The ceramic** is its grade PXE 21,
"developed for ignition purposes", with the handbook's charge constant, permittivity, compliance and resistivity.

**The gap** breaks down at 3 MV/m, "about 3 MV/m or 3 kV/mm" (Wikipedia, "Electrical breakdown"), the constant the
pages ``kelvin`` and ``spark`` take. Then the voltage starts from naught, and a force that keeps growing charges the rod
anew (:func:`across_v`). **The spark's energy** is ``½·C·(1 − k²)·U²``: in the 30 ns a spark lasts (Jaenicke and others,
*Appl. Phys. Lett.* 117, 093901, 2020) the ceramic has no time to move, and held still it stores only the part ``1 − k²``
(``k² = d²/(s·ε)``, the coupling). Both together are a simplification: if only the held-still ceramic's charge leaves, the
part ``k²`` of the voltage comes back as the ceramic gives way, and further sparks come sooner than counted here. It is set against the 0.25 mJ that light butane at best (Wikipedia, "Flammability
limit", after Britton in NFPA 77).

**The spring** is that paper's grill igniter: 867 N/m over 12 mm; pushing it takes the thumb 10 N.

Assumed here: the rod's size and the hammer's force; no source read gives either for a lighter. Left out: how the hammer's blow
runs through the rod as a wave; what the ceramic does beyond 50 MPa; what happens when the force lets go; points, humidity
and small gaps, which change the breakdown voltage (between balls a millimetre apart Paschen measured 5.0 kV); the gas's flow.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: PXE 21 along its poling axis: C/N, relative permittivity at constant stress, 1/Pa at constant field, Ω·m; ε₀ as printed.
CHARGE_C_N = 385e-12
PERMITTIVITY = 1750.0
COMPLIANCE_PER_PA = 18.6e-12
RESISTIVITY_OHM_M = 1e11
EPSILON_0 = 8.85e-12
#: Up to here the handbook draws the voltage as proportional to the stress, MPa.
STRAIGHT_MPA = 50.0
#: Air's breakdown field, V/m, and the least energy that lights butane in air, mJ.
BREAKDOWN_V_M = 3.0e6
IGNITION_MJ = 0.25
#: The measured igniter's spring, N/m, and how far it is pressed, m.
SPRING_N_M = 867.0
SPRING_M = 0.012

#: The page's bounds: force, N; the rod's length and diameter and the gap, mm. The least force is the thumb's.
FORCES_N = (10.0, 2000.0)
LENGTHS_MM = (5.0, 20.0)
DIAMETERS_MM = (4.0, 10.0)
GAPS_MM = (1.0, 10.0)


@dataclass(frozen=True)
class Strike:
    #: F: the largest force on the rod.
    force_n: float = 1000.0
    #: h: the rod's length, and its diameter.
    length_mm: float = 16.0
    diameter_mm: float = 6.5
    #: The gap in air between the two wires.
    gap_mm: float = 3.0

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the force, N,", self.force_n, FORCES_N),
            ("the rod's length, mm,", self.length_mm, LENGTHS_MM),
            ("the rod's diameter, mm,", self.diameter_mm, DIAMETERS_MM),
            ("the gap, mm,", self.gap_mm, GAPS_MM),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class IgniterFigures:
    #: The pressure in the rod at the full force, MPa, and whether the handbook's straight line reaches so far.
    stress_mpa: float
    straight: bool
    #: Q = d·F at the full force, nC, and the rod's capacitance, pF.
    charge_nc: float
    capacitance_pf: float
    #: The voltage the full force would give without a spark, and the one at which the gap breaks down, V.
    open_v: float
    breakdown_v: float
    #: The force at which the first spark jumps, N, how many jump, and the voltage left at the full force, V.
    spark_n: float
    sparks: int
    left_v: float
    #: k, the coupling factor, and the energy of one spark, mJ.
    coupling: float
    spark_mj: float
    #: Whether a spark jumps that has the energy butane needs at least.
    lights: bool
    #: How much the rod is squeezed as long as no charge flows, µm, and the work that takes, mJ.
    squeeze_um: float
    work_mj: float
    #: The energy of the tensioned spring, mJ.
    spring_mj: float
    #: How long the charge stays in the rod by itself: resistivity times permittivity, minutes.
    leak_min: float


def _v_per_n(strike: Strike) -> float:
    """``U/F = (d/ε)·h/A``, V/N."""
    area = math.pi * (strike.diameter_mm / 1000) ** 2 / 4
    return CHARGE_C_N / (PERMITTIVITY * EPSILON_0) * (strike.length_mm / 1000) / area


def _spark_n(strike: Strike) -> float:
    return BREAKDOWN_V_M * strike.gap_mm / 1000 / _v_per_n(strike)


def across_v(strike: Strike, force_n: float) -> float:
    """The voltage across the gap while the force has grown to ``force_n``: up with it, and from naught again after
    each spark."""
    if not (math.isfinite(force_n) and 0 <= force_n <= strike.force_n):
        raise ValueError("the force grows from naught to the strike's")
    step = _spark_n(strike)
    return (force_n - math.floor(force_n / step) * step) * _v_per_n(strike)


def figures(strike: Strike) -> IgniterFigures:
    """Everything the page shows of one strike."""
    force = strike.force_n
    length = strike.length_mm / 1000
    area = math.pi * (strike.diameter_mm / 1000) ** 2 / 4
    epsilon = PERMITTIVITY * EPSILON_0
    capacitance = epsilon * area / length
    stress = force / area / 1e6
    breakdown = BREAKDOWN_V_M * strike.gap_mm / 1000
    spark_n = _spark_n(strike)
    sparks = math.floor(force / spark_n)
    squared = CHARGE_C_N**2 / (COMPLIANCE_PER_PA * epsilon)
    spark_mj = 1000 * capacitance * (1 - squared) * breakdown**2 / 2
    # With no charge flowing the voltage itself resists: the rod is stiffer by the same part.
    squeeze = COMPLIANCE_PER_PA * (1 - squared) * force * length / area
    return IgniterFigures(
        stress_mpa=stress,
        straight=stress <= STRAIGHT_MPA,
        charge_nc=1e9 * CHARGE_C_N * force,
        capacitance_pf=1e12 * capacitance,
        open_v=force * _v_per_n(strike),
        breakdown_v=breakdown,
        spark_n=spark_n,
        sparks=sparks,
        left_v=across_v(strike, force),
        coupling=math.sqrt(squared),
        spark_mj=spark_mj,
        lights=sparks > 0 and spark_mj >= IGNITION_MJ,
        squeeze_um=1e6 * squeeze,
        work_mj=1000 * force * squeeze / 2,
        spring_mj=1000 * SPRING_N_M * SPRING_M**2 / 2,
        leak_min=RESISTIVITY_OHM_M * epsilon / 60,
    )
