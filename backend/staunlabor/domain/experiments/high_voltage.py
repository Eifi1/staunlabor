"""Why the power goes so high: one overhead line at any voltage, the page ``powerline``.

A power station, a line of three bare wires and a small town. The visitor sets
the voltage, the power the town asks for, the line's length and how much
aluminium is in each wire, and sees what of the station's power arrives and what
warms the air along the way.

**The heat in the wire** (:func:`simple_share`). Three-phase current carries
``P = √3·U·I`` with ``U`` the voltage between two of the wires, and each wire of
resistance ``R`` makes ``I²·R`` of heat, so ``P_loss = 3·I²·R = R·(P/U)²``: ten
times the voltage, a tenth of the current, a hundredth of the heat. (Wikipedia,
"Electric power transmission": "reducing the current by a factor of two lowers
the energy lost to conductor resistance by a factor of four".) That a full
three-phase line and a single loop give the same formula is worked out here.

**What arrives** (:func:`lost_share`). The wire takes voltage as well, so less
than ``U`` arrives, and the town needs more current for the same power. With the
station's voltage ``U`` held, the voltage in the town solves ``U_r² − U·U_r +
P·R = 0``: ``U_r = (U + √(U² − 4·P·R))/2`` (derived; the other root is the same
power at a low voltage and a huge current, at which no grid is run). The lost
share of the station's power is ``1 − U_r/U``.

**The limit** (:func:`limit_w`). Where ``U² < 4·P·R`` there is no answer: no
more than ``U²/(4·R)`` gets over the line, at which half is lost. This is the
maximum power transfer theorem, with the line as the source's inner resistance.

**The wire** (:data:`WIRE_OHM_KM`). Aluminium round a steel core, 240/40 by DIN
48204: 243.05 mm² of aluminium, 0.1188 Ω/km at 20 °C, 645 A (Alfanar,
*Overhead Conductors*; the current for a wire of 80 °C in 35 °C of air, a wind of
0.6 m/s and the sun). Other cross-sections are taken in inverse proportion
(:func:`ohm_per_km_of`), as if all were aluminium of this wire's make. ``645 A``
in it make 49 W of heat a metre (:data:`HOT_W_M`); the page calls more than this
too hot.

**Aluminium instead of voltage** (:func:`needed_mm2`). The cross-section that
keeps the loss at :data:`FAIR_SHARE`: it falls with the square of the voltage, so
the wire's thickness falls with the voltage itself.

**The bird** (:func:`bird_mv`). Between two feet :data:`FEET_M` apart lies only
the voltage the current drops along that bit of wire, ``I·r·a``.

**The exhibit's line** (:class:`Line`). 10 MW, 50 km, at first 16 kV: all three,
like the 5 % and the bird's 5 cm, are this module's choice.

**What it leaves out.** Coils and capacitors in the grid: the line's own
inductance and capacitance and currents that swing to and fro without carrying
power, which bound a real long line more than its resistance does; the corona,
whose loss grows with the voltage (American Electric Power's figures are in
``checks/powerline.py``); the transformers' own losses; the wire's warming, which
raises its resistance; the crowding of alternating current to a thick wire's
skin; several wires a phase, as real lines of 380 kV have them.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The wire of the page, 240/40 by DIN 48204: its aluminium, its resistance at 20 °C, its current.
WIRE_MM2 = 243.05
WIRE_OHM_KM = 0.1188
WIRE_A = 645.0
#: The heat that current makes in a metre of that wire.
HOT_W_M = WIRE_A**2 * WIRE_OHM_KM / 1000
#: The loss the needed cross-section is worked out for.
FAIR_SHARE = 0.05
#: How far apart the bird's feet stand.
FEET_M = 0.05


@dataclass(frozen=True)
class Line:
    #: U: the voltage between two of the three wires, at the station.
    voltage_v: float = 16_000.0
    #: P: what the town asks for.
    power_w: float = 10e6
    length_km: float = 50.0
    #: r: a wire's resistance per kilometre.
    ohm_per_km: float = WIRE_OHM_KM

    def __post_init__(self) -> None:
        if not (math.isfinite(self.voltage_v) and 10 <= self.voltage_v <= 2e6):
            raise ValueError("the voltage is 10 V to 2 million volts")
        if not (math.isfinite(self.power_w) and 1 <= self.power_w <= 1e10):
            raise ValueError("the town asks for 1 W to 10 GW")
        if not (math.isfinite(self.length_km) and 0.01 <= self.length_km <= 2000):
            raise ValueError("the line is 10 m to 2000 km long")
        if not (math.isfinite(self.ohm_per_km) and 0.001 <= self.ohm_per_km <= 100):
            raise ValueError("a wire has 0.001 to 100 ohms a kilometre")


def ohm_per_km_of(area_mm2: float) -> float:
    """The resistance per kilometre of a wire with ``area_mm2`` of aluminium."""
    if not (math.isfinite(area_mm2) and area_mm2 > 0):
        raise ValueError("a wire has some aluminium")
    return WIRE_OHM_KM * WIRE_MM2 / area_mm2


def resistance_ohm(line: Line) -> float:
    """``R = r·L``, of one wire."""
    return line.ohm_per_km * line.length_km


def simple_share(line: Line) -> float:
    """``P·R/U²``: the heat over the town's power, as if the full voltage arrived."""
    return line.power_w * resistance_ohm(line) / line.voltage_v**2


def limit_w(line: Line) -> float:
    """``U²/(4·R)``: the most that can arrive, whatever the station does."""
    return line.voltage_v**2 / (4 * resistance_ohm(line))


def least_v(line: Line) -> float:
    """``2·√(P·R)``: the lowest voltage at which the town gets its power."""
    return 2 * math.sqrt(line.power_w * resistance_ohm(line))


def lost_share(line: Line) -> float | None:
    """``1 − U_r/U``, the share of the station's power the wires take; ``None``
    where the town's power cannot arrive. Written so that a tiny share keeps its digits."""
    x = simple_share(line)
    if 4 * x > 1:
        return None
    return 2 * x / (1 + math.sqrt(1 - 4 * x))


def needed_mm2(line: Line) -> float:
    """The aluminium in each wire that would keep the loss at :data:`FAIR_SHARE`:
    from ``P·R/U² = s·(1 − s)``."""
    ohm = FAIR_SHARE * (1 - FAIR_SHARE) * line.voltage_v**2 / line.power_w
    return WIRE_OHM_KM * WIRE_MM2 * line.length_km / ohm


@dataclass(frozen=True)
class LineFigures:
    resistance_ohm: float
    limit_w: float
    least_v: float
    simple_share: float
    #: Whether the town's power arrives; the rest is ``None`` where it does not.
    arrives: bool
    lost_share: float | None
    arriving_v: float | None
    current_a: float | None
    station_w: float | None
    lost_w: float | None
    #: The heat a metre of one wire gives off, and whether it is more than the page's wire stands.
    heat_w_m: float | None
    hot: bool
    #: The voltage between the feet of a bird on the wire, in thousandths of a volt.
    bird_mv: float | None
    #: For a loss of 5 %: each wire's aluminium, and how thick that is as one round rod.
    needed_mm2: float
    needed_mm: float


def figures(line: Line) -> LineFigures:
    """The page's numbers for ``line``."""
    share = lost_share(line)
    area = needed_mm2(line)
    arriving = current = station = lost = heat = bird = None
    if share is not None:
        arriving = line.voltage_v * (1 - share)
        current = line.power_w / (math.sqrt(3) * arriving)
        station = line.power_w / (1 - share)
        lost = station * share
        heat = current**2 * line.ohm_per_km / 1000
        bird = current * line.ohm_per_km * FEET_M
    return LineFigures(
        resistance_ohm=resistance_ohm(line),
        limit_w=limit_w(line),
        least_v=least_v(line),
        simple_share=simple_share(line),
        arrives=share is not None,
        lost_share=share,
        arriving_v=arriving,
        current_a=current,
        station_w=station,
        lost_w=lost,
        heat_w_m=heat,
        hot=heat is not None and heat > HOT_W_M,
        bird_mv=bird,
        needed_mm2=area,
        needed_mm=2 * math.sqrt(area / math.pi),
    )
