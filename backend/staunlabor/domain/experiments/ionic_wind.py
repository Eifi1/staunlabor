"""Wind without a fan (the page ``ionwind``): thin wires at a high voltage, an earthed grid behind them, and the wind that
leans a candle's flame.

**The current.** Near a thin wire the field tears air molecules into charged ones, ions, once the voltage passes an onset
``V₀``. The ions drift to the grid, and their own charge holds the next ones back: more than ``J = 9·μ·ε₀·(V − V₀)²/(8·d³)``
does not flow through a square metre (R. S. Vaddi, Y. Guan, A. Mamishev, I. Novosselov, "Analytical Model for
Electrohydrodynamic Thrust", arXiv:2002.11662v1, eq. 2.16: the Mott-Gurney law with the onset taken off). The page takes that
bound as the current, over the whole face ``A``.

**The push.** An ion in air does not speed up; it drifts at ``μ·E`` and hands every push of the field on to the molecules it
hits. So the air is pushed with ``F = I·d/μ`` (the same paper, eq. 2.22; Wikipedia, "Ion-propelled aircraft"), and the wind the
pressure ``F/A`` can drive is ``v = √(2·I·d/(μ·ρ·A))`` (eq. 2.26). The mobility cancels out of both once the current is put in.

**The cost.** The current takes ``P = I·V``, so a watt buys ``F/P = d/(μ·V)``. Derived: behind an open grid the air passes the
grid at half the speed it ends with (momentum theory), so of the power ``F·v/2`` is in the wind, and the rest is heat.

**One ion.** On its way it hands on ``e·d/μ``. Derived: the same ion falling through the same voltage in a vacuum would
arrive with ``√(2·e·m·V)``, here for an ion as heavy as a nitrogen molecule.

**Assumed, and said:** an onset of 7 kV (the paper's thrust became measurable there); a spark above 1 kV a millimetre
(Wikipedia gives 1 mm of gap per kV as the usual width; the paper's own gaps of 10, 20 and 30 mm held 13, 24 and 29.5 kV), and
no wind while it sparks; hot gas rising in the flame at 1.5 m/s, which sets the lean and nothing else.

**What it leaves out.** The drag of the wires and the grid, by which the paper brings its model down to its measurements. How the onset
follows from the wire's thickness, the gap and the weather. Single wires with gaps between them: a strip as wide as the
gap for each wire is what fits the paper's own measurements (for others' it takes 17 mm, with drag), and at low voltages the
model gives far less than was measured there: 3 mN for a metre of wire at 10 kV over 30 mm, against some 8.5. The wind's
slowing behind the grid. Ozone, the hiss, the glow. The field's own pull on the flame, which holds ions too; the candle
stands behind the earthed grid.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: ε₀, the field constant, F/m (air's own differs by less than a thousandth), and e, the elementary charge, C.
EPS0_F_M = 8.8541878188e-12
CHARGE_C = 1.602176634e-19
#: μ: how fast ions drift in air in a field of one volt a metre, m²/(V·s).
MOBILITY = 1.5e-4
#: ρ: air at 20 °C, kg/m³.
AIR_KG_M3 = 1.204
#: The mass of a nitrogen molecule, kg.
ION_KG = 28.0134 * 1.66053906892e-27
#: More than so many kilovolts a millimetre, and it sparks (assumed).
SPARK_KV_MM = 1.0
#: The hot gas's rise in the flame, m/s (assumed).
FLAME_M_S = 1.5
G_M_S2 = 9.80665
#: The sliders' ends.
VOLTAGES_KV = (0.0, 30.0)
GAPS_MM = (10.0, 100.0)
ONSETS_KV = (3.0, 12.0)
AREAS_CM2 = (25.0, 1000.0)


@dataclass(frozen=True)
class Blower:
    #: V: between the wires and the grid.
    voltage_kv: float = 20.0
    #: d: from the wires to the grid.
    gap_mm: float = 30.0
    #: V₀: where the wires begin to make ions.
    onset_kv: float = 7.0
    #: A: the face the wind comes out of.
    area_cm2: float = 100.0

    def __post_init__(self) -> None:
        if not VOLTAGES_KV[0] <= self.voltage_kv <= VOLTAGES_KV[1]:
            raise ValueError("the voltage, in kV, is 0 to 30")
        if not GAPS_MM[0] <= self.gap_mm <= GAPS_MM[1]:
            raise ValueError("the gap, in mm, is 10 to 100")
        if not ONSETS_KV[0] <= self.onset_kv <= ONSETS_KV[1]:
            raise ValueError("the onset, in kV, is 3 to 12")
        if not AREAS_CM2[0] <= self.area_cm2 <= AREAS_CM2[1]:
            raise ValueError("the face, in cm², is 25 to 1000")


@dataclass(frozen=True)
class WindFigures:
    #: "spark", "off" (below the onset) or "wind".
    state: str
    #: The most the gap holds before it sparks, kV.
    spark_kv: float
    current_ua: float
    power_w: float
    force_mn: float
    #: The mass whose weight is the force, g.
    lift_g: float
    wind_m_s: float
    #: The ions' mean speed across the gap.
    ion_m_s: float
    #: The flame's lean from upright, degrees.
    lean_deg: float
    #: Newtons for a kilowatt, and the share of the power that ends in the wind, %; None without a current.
    n_per_kw: float | None
    wind_pct: float | None
    #: What one ion hands on in air, N·s, what it would arrive with in a vacuum, and the first over the second.
    push_air_ns: float | None
    push_vacuum_ns: float | None
    push_times: float | None


def figures(b: Blower) -> WindFigures:
    """The page's numbers for ``b``."""
    volts, gap_m, area_m2 = b.voltage_kv * 1e3, b.gap_mm * 1e-3, b.area_cm2 * 1e-4
    spark_kv = SPARK_KV_MM * b.gap_mm
    over = volts - b.onset_kv * 1e3
    if b.voltage_kv > spark_kv or over <= 0:
        state = "spark" if b.voltage_kv > spark_kv else "off"
        return WindFigures(state, spark_kv, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, None, None, None, None, None)
    current_a = 9 * MOBILITY * EPS0_F_M * over**2 / (8 * gap_m**3) * area_m2
    power_w = current_a * volts
    force_n = current_a * gap_m / MOBILITY
    wind = math.sqrt(2 * force_n / (AIR_KG_M3 * area_m2))
    push_air = CHARGE_C * gap_m / MOBILITY
    push_vacuum = math.sqrt(2 * CHARGE_C * ION_KG * volts)
    return WindFigures(
        state="wind",
        spark_kv=spark_kv,
        current_ua=current_a * 1e6,
        power_w=power_w,
        force_mn=force_n * 1e3,
        lift_g=force_n / G_M_S2 * 1e3,
        wind_m_s=wind,
        ion_m_s=MOBILITY * over / gap_m,
        lean_deg=math.degrees(math.atan2(wind, FLAME_M_S)),
        n_per_kw=force_n / power_w * 1e3,
        wind_pct=100 * force_n * wind / 2 / power_w,
        push_air_ns=push_air,
        push_vacuum_ns=push_vacuum,
        push_times=push_air / push_vacuum,
    )
