"""Weighed by a wire (the page ``straingauge``): a scale whose bending bar stretches fine wires, and the bridge of
four resistances that makes a voltage of it which is nought when nobody stands there.

**The bar** (:func:`strain`). The scale stands on four bars, each clamped at one end, and in this model each carries a
quarter of the visitor: ``F = m·g/4``. At the gauges, ``L`` from the force, the bar's upper face is stretched and its
lower one squeezed by ``ε = M/(S·E) = 6FL/(E·b·h²)``: the bending moment ``F·L`` over the rectangle's section modulus
``S = b·h²/6`` (Wikipedia, "Section modulus") is the stress, and Hooke's law makes the strain of it (derived).

**The wire** (:func:`resistances`). A gauge's resistance follows the strain, ``ΔR/R = k·ε`` with ``k`` about 2
(Wikipedia, "Strain gauge", "Gauge factor"). Warmed by ``ΔT`` it changes too: by the temperature coefficient ``α`` of
its constantan, and because the bar grows more than the wire glued to it, ``k·(β_bar − β_wire)·ΔT``. Together
``R = R₀·(1 + k·(±ε + (β_bar − β_wire)·ΔT))·(1 + α·ΔT)``.

**The bridge** (:func:`bridge_v`). Two pairs of resistances across one battery, the voltage taken between their middles:
``U = U₀·(R₃/(R₃ + R₄) − R₂/(R₁ + R₂))`` (Wikipedia, "Load cell"). With one gauge (R₃) it is close to ``k·ε·U₀/4``,
with two (R₃ stretched, R₄ squeezed) twice, with four exactly four times that (Cimbala, Penn State). Two gauges in one
pair, warmed alike, change their ratio hardly at all: the temperature falls out.

**The balance** (:func:`balance`). Real gauges are never quite equal: here R₁ is a thousandth too large, so the empty
bridge gives a voltage and the scale shows kilograms for nobody. R₂ can be trimmed until ``R₂/R₁ = R₃/R₄``.

**The display** takes the voltage as exactly proportional to the load, as many millivolts a kilogram as the bar, the
gauge factor and the number of gauges make.

**The exhibit's scale.** Aluminium (6061: 68 GPa, 23.2 millionths a kelvin; Wikipedia), constantan gauges of 350 Ω
(8 and 14.9 millionths a kelvin), 5 V. The bar's 24 mm by 9 mm with the force 45 mm from the gauges are assumed, so
that 50 kg on it stretch a gauge by a thousandth: two such gauges then give the 1.0 ± 0.1 mV/V of SparkFun's SEN-10245,
the 50 kg cell of bathroom scales. The unequal thousandth is assumed as well (its data sheet allows ±0.1 mV/V).

**What it leaves out.** Gauges matched to their metal, which cancel most of the warming by themselves; the bar growing
softer as it warms; creep, moisture, the wires' own resistance, gauges warmed by their current, a load off the middle;
how the four bars of a real bathroom scale, two gauges each, are wired into one bridge.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Standard gravity, m/s².
G0 = 9.80665
#: The bar: aluminium 6061's stiffness, its width, and how far from the gauges the force bears down (both assumed).
E_PA = 68e9
WIDTH_M = 0.024
ARM_M = 0.045
#: The scale stands on so many bars.
BARS = 4
#: A gauge: its resistance, its gauge factor, constantan's temperature coefficient, 1/K.
R0_OHM = 350.0
K = 2.0
ALPHA = 8e-6
#: Thermal expansion of the bar's aluminium and of the gauge's constantan, 1/K.
BETA_BAR = 23.2e-6
BETA_WIRE = 14.9e-6
#: The battery, V, and the temperature the scale was built at, °C.
SUPPLY_V = 5.0
ROOM_C = 20.0
#: How much too large R₁ is (assumed).
UNEQUAL = 0.001
#: The noise at the input of the HX711, a converter made for scales, V (rms, ten readings a second).
NOISE_V = 50e-9
#: The gauges that can stand in the bridge, and the ends of what the visitor sets.
GAUGES = (1, 2, 4)
MASS_KG = (0.0, 200.0)
THICK_MM = (8.0, 16.0)
TEMP_C = (0.0, 40.0)
TRIM = (-0.003, 0.003)


@dataclass(frozen=True)
class Scale:
    """Who stands on it, how many of the four resistances are gauges, the bar's thickness, the bridge's temperature
    and by what share R₂ is trimmed."""

    mass_kg: float = 0.0
    gauges: int = 4
    thick_mm: float = 9.0
    temp_c: float = ROOM_C
    trim: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.mass_kg) and MASS_KG[0] <= self.mass_kg <= MASS_KG[1]):
            raise ValueError("the scale carries 0 to 200 kg")
        if self.gauges not in GAUGES:
            raise ValueError("one, two or four of the resistances are gauges")
        if not (math.isfinite(self.thick_mm) and THICK_MM[0] <= self.thick_mm <= THICK_MM[1]):
            raise ValueError("the bar is 8 to 16 mm thick")
        if not (math.isfinite(self.temp_c) and TEMP_C[0] <= self.temp_c <= TEMP_C[1]):
            raise ValueError("the bridge is 0 to 40 °C warm")
        if not (math.isfinite(self.trim) and TRIM[0] <= self.trim <= TRIM[1]):
            raise ValueError("R2 is trimmed by three thousandths at most")


@dataclass(frozen=True)
class ScaleFigures:
    #: The force on one bar, N, and the strain at its gauges.
    force_n: float
    strain: float
    #: R₁ to R₄, Ω, and how far the gauge R₃ is from its 350.
    ohms: tuple[float, float, float, float]
    change_ohm: float
    #: The two middles against the battery's lower end, V, and the voltage between them.
    left_v: float
    right_v: float
    bridge_v: float
    #: What a kilogram gives, V; what the scale shows, and what it would show with nobody on it, kg.
    per_kg_v: float
    shown_kg: float
    empty_kg: float
    #: The converter's noise as a mass, g.
    noise_g: float


def strain(mass_kg: float, thick_mm: float) -> float:
    """``ε = 6FL/(E·b·h²)`` with ``F = m·g/4``: how much longer, as a share, the bar's upper face is at the gauges."""
    force = mass_kg * G0 / BARS
    return 6 * force * ARM_M / (E_PA * WIDTH_M * (thick_mm / 1000) ** 2)


def resistances(scale: Scale) -> tuple[float, float, float, float]:
    """R₁ to R₄, Ω: R₁ and R₃ on the stretched face, R₂ and R₄ on the squeezed one, as far as they are gauges; plain
    resistors stay as they are. R₁ is a thousandth too large, R₂ trimmed."""
    e = strain(scale.mass_kg, scale.thick_mm)
    warmer = scale.temp_c - ROOM_C

    def gauge(side: int) -> float:
        return (1 + K * (side * e + (BETA_BAR - BETA_WIRE) * warmer)) * (1 + ALPHA * warmer)

    r1 = R0_OHM * (1 + UNEQUAL) * (gauge(1) if scale.gauges == 4 else 1)
    r2 = R0_OHM * (1 + scale.trim) * (gauge(-1) if scale.gauges == 4 else 1)
    r4 = R0_OHM * (gauge(-1) if scale.gauges >= 2 else 1)
    return r1, r2, R0_OHM * gauge(1), r4


def bridge_v(ohms: tuple[float, float, float, float]) -> tuple[float, float]:
    """The voltages of the two middles, left ``U₀·R₂/(R₁ + R₂)`` and right ``U₀·R₃/(R₃ + R₄)``."""
    r1, r2, r3, r4 = ohms
    return SUPPLY_V * r2 / (r1 + r2), SUPPLY_V * r3 / (r3 + r4)


def balance(scale: Scale) -> float:
    """The trim of R₂ that brings the empty bridge to nought at this temperature: ``R₂ = R₁·R₃/R₄``."""
    r1, r2, r3, r4 = resistances(replace(scale, mass_kg=0.0, trim=0.0))
    return r1 * r3 / r4 / r2 - 1


def per_kg_v(scale: Scale) -> float:
    """What the display takes a kilogram for, V: ``n·k·ε₁·U₀/4``, ``ε₁`` the strain of one kilogram."""
    return scale.gauges / 4 * K * strain(1.0, scale.thick_mm) * SUPPLY_V


def figures(scale: Scale) -> ScaleFigures:
    """The page's numbers for ``scale``."""
    ohms = resistances(scale)
    left, right = bridge_v(ohms)
    empty_left, empty_right = bridge_v(resistances(replace(scale, mass_kg=0.0)))
    a_kg = per_kg_v(scale)
    return ScaleFigures(
        force_n=scale.mass_kg * G0 / BARS,
        strain=strain(scale.mass_kg, scale.thick_mm),
        ohms=ohms,
        change_ohm=ohms[2] - R0_OHM,
        left_v=left,
        right_v=right,
        bridge_v=right - left,
        per_kg_v=a_kg,
        shown_kg=(right - left) / a_kg,
        empty_kg=(empty_right - empty_left) / a_kg,
        noise_g=1000 * NOISE_V / a_kg,
    )
