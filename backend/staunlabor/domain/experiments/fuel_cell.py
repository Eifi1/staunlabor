"""Power from hydrogen without a fire (the page ``fuelcell``): a fuel cell, whose skin lets
the hydrogen's nuclei through and sends its electrons the long way round, through a lamp.

The exhibit is one cell of 5 by 5 cm. Hydrogen streams along one side, air along the other,
between them stands a skin of Nafion with platinum on both faces. On the left the platinum
takes hydrogen apart, ``H₂ → 2 H⁺ + 2 e⁻``; the nuclei (protons) pass the skin, the electrons
cannot and take the wire; on the right both meet oxygen, ``½ O₂ + 2 H⁺ + 2 e⁻ → H₂O``
(Wikipedia, "Proton-exchange membrane fuel cell"). It is the electrolysis of the page
``electrolysis`` run backwards, and takes its energies from there.

**The most there is** (:func:`ideal_v`). A mole of hydrogen gives up 285.83 kJ in all, of
which at most 237.24 can become electric work, 83 %; two moles of electrons carry it, so the
voltage is at most ``ΔG/(2F)`` = 1.229 V at 25 °C. It falls by 0.8456 mV a kelvin (Bratsch 1989,
in Wikipedia's article): 1.200 V at the cell's 60 °C.

**What the current costs** (:func:`losses`). Three losses, each its own law, as the US
Department of Energy's Fuel Cell Handbook (7th edition, 2004, §2.5) gives them and B. Özsan
fitted them to her measured cell (master's thesis, METU Ankara, 2012, eq. 4.1):

* the reaction needs a push, ``R·T/(α·F)·ln(I/I₀)`` (Tafel), nearly all of it on the
  oxygen's side;
* the skin and the contacts resist, ``I·R_s``;
* the gas must reach the platinum, ``−R·T/(2F)·ln(1 − I/I_L)``, which soars as the current
  nears the most the supply can feed; the model follows it to 99.9 % of that (:func:`most_a`).

The four numbers α, I₀, R_s and I_L are Özsan's fit for 60 °C, hydrogen fully and air 30 %
humid (table 4.5). Her eq. 4.1 prints the third term with its fraction upside down; her
program in appendix B has it as here. Her twelve measured points (:data:`MEASURED`) lie within
25 mV of the curve.

**Power and share.** ``P = U·I`` has one peak, where ``dP/dI`` is naught (:func:`peak_a`).
Every electron carries the same charge, so the share of the hydrogen's energy that becomes
current is ``U/1.481 V``, whatever the current (the handbook's eq. 2-19); the rest is heat.

**From the power station to the wheel** (:data:`HYDROGEN_WAY`, :data:`BATTERY_WAY`). The
steps' efficiencies for 2030 in a briefing of Transport & Environment (December 2020, annex II),
multiplied.

**What it leaves out.** Hydrogen that seeps through the skin: it pulls the measured cell at
rest to 0.97 V, and below some 25 mA the model says nothing. That air holds only a fifth
oxygen, which the fit has taken into I₀. Fuel that leaves unused; the pumps and the cooling
round a real stack; water that floods the pores or a skin that dries out, both of which
change the resistance with the load; ageing. A changed catalyst, skin or supply is the same
formula with another number, not a measured cell.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.water_electrolysis import (
    FARADAY_C_MOL,
    GAS_J_MOL_K,
    HYDROGEN_ELECTRONS,
    HYDROGEN_G_MOL,
    LEAST_V,
    THERMO_V,
    WATER_G_MOL,
    ZERO_C_K,
    kwh_per_kg,
)

#: The measured cell: its face (cm²) and its warmth (°C).
AREA_CM2 = 25.0
CELL_C = 60.0
#: How the ideal voltage falls with warmth, V a kelvin.
SLOPE_V_K = -0.8456e-3
#: Özsan's fit: the transfer coefficient, the exchange current (A), the resistance (mΩ), the supply's limit (A).
ALPHA = 0.778
EXCHANGE_A = 8.834e-7 * AREA_CM2
SKIN_MOHM = 0.495 / AREA_CM2 * 1000
SUPPLY_A = 0.720 * AREA_CM2
#: What she measured: the voltage (V) and the current (A) through the whole cell.
MEASURED = (
    (0.97, 0.0),
    (0.90, 0.10),
    (0.85, 0.43),
    (0.80, 1.04),
    (0.75, 1.94),
    (0.70, 3.05),
    (0.65, 4.34),
    (0.60, 6.04),
    (0.55, 7.88),
    (0.50, 10.07),
    (0.45, 12.37),
    (0.40, 14.78),
    (0.35, 16.43),
)

#: The share of the hydrogen's energy that could at most become current, at 25 °C.
BEST_SHARE = LEAST_V / THERMO_V

#: The least current the model speaks of: 1 mA on each square centimetre.
LEAST_A = 0.025
#: How near the supply's limit the model goes: beyond, a logarithm drops to naught within a hair.
NEARLY_ALL = 0.999
#: Under this voltage the cell is short-circuited.
NAUGHT_V = 1e-9
#: Halvings of a current's bracket: to the last bits.
HALVINGS = 60

#: From the power station to the wheel, step by step, as shares passed on.
HYDROGEN_WAY = (("electrolysis", 0.79), ("transport", 0.89), ("cell", 0.56), ("inverter", 0.95), ("motor", 0.95))
BATTERY_WAY = (("grid", 0.95), ("charger", 0.95), ("battery", 0.96), ("inverter", 0.95), ("motor", 0.95))


@dataclass(frozen=True)
class Setup:
    #: I: the current the lamp is allowed to draw.
    current_a: float = 6.0
    #: How many times the measured cell's exchange current the platinum has.
    catalyst: float = 1.0
    #: R_s: the skin's resistance with the contacts'.
    skin_mohm: float = SKIN_MOHM
    #: I_L: the most current the supplied air can feed.
    supply_a: float = SUPPLY_A
    #: Cells one behind the other, each with the same current.
    cells: int = 1

    def __post_init__(self) -> None:
        if not (math.isfinite(self.current_a) and LEAST_A <= self.current_a <= 100):
            raise ValueError("the current is 25 mA to 100 A")
        if not (math.isfinite(self.catalyst) and 0.001 <= self.catalyst <= 1000):
            raise ValueError("the catalyst is a thousandth to a thousand times the measured one")
        if not (math.isfinite(self.skin_mohm) and 1 <= self.skin_mohm <= 200):
            raise ValueError("the skin has 1 to 200 milliohms")
        if not (math.isfinite(self.supply_a) and 2 <= self.supply_a <= 100):
            raise ValueError("the supply feeds 2 to 100 A")
        if isinstance(self.cells, bool) or not isinstance(self.cells, int) or not 1 <= self.cells <= 400:
            raise ValueError("a stack has 1 to 400 whole cells")


def ideal_v() -> float:
    """``ΔG/(2F)`` at the cell's warmth: what no current reaches."""
    return LEAST_V + SLOPE_V_K * (CELL_C - 25)


def _thermal_v() -> float:
    """``R·T/F``: 28.7 mV at the cell's warmth."""
    return GAS_J_MOL_K * (CELL_C + ZERO_C_K) / FARADAY_C_MOL


def losses(s: Setup, current_a: float) -> tuple[float, float, float]:
    """What the reaction, the skin and the supply each take off the ideal voltage at ``current_a``."""
    reaction = _thermal_v() / ALPHA * math.log(current_a / (EXCHANGE_A * s.catalyst))
    skin = current_a * s.skin_mohm / 1000
    supply = -_thermal_v() / HYDROGEN_ELECTRONS * math.log(1 - current_a / s.supply_a)
    return reaction, skin, supply


def volts(s: Setup, current_a: float) -> float:
    """``U = E − R·T/(α·F)·ln(I/I₀) − I·R_s + R·T/(2F)·ln(1 − I/I_L)``: a cell's voltage at ``current_a``."""
    reaction, skin, supply = losses(s, current_a)
    return ideal_v() - reaction - skin - supply


def most_a(s: Setup) -> float:
    """The most current this cell gives: where its voltage has fallen to naught, as through a bare
    wire, or :data:`NEARLY_ALL` of what the supply feeds, if that comes first."""
    low, high = LEAST_A, s.supply_a * NEARLY_ALL
    if volts(s, high) >= 0:
        return high
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if volts(s, mid) > 0:
            low = mid
        else:
            high = mid
    return low


def peak_a(s: Setup) -> float:
    """The current of the most power: where ``dP/dI = U − R·T/(α·F) − I·R_s − R·T/(2F)·I/(I_L − I)``
    changes sign, which it does once."""
    low, high = LEAST_A, most_a(s)
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        falls = _thermal_v() / ALPHA + mid * s.skin_mohm / 1000
        falls += _thermal_v() / HYDROGEN_ELECTRONS * mid / (s.supply_a - mid)
        if volts(s, mid) > falls:
            low = mid
        else:
            high = mid
    return low


def way(steps: tuple[tuple[str, float], ...]) -> list[float]:
    """What is left after each step, from 1."""
    left = [1.0]
    for _, share in steps:
        left.append(left[-1] * share)
    return left


@dataclass(frozen=True)
class FuelcellFigures:
    #: The current that flows: the one asked for, or the most the cell gives.
    current_a: float
    #: The ideal voltage, a cell's own, and what each loss takes.
    ideal_v: float
    volts: float
    reaction_v: float
    skin_v: float
    supply_v: float
    #: The whole stack: voltage, electric power, heat.
    stack_v: float
    power_w: float
    heat_w: float
    #: The share of the hydrogen's energy that becomes current.
    share: float
    #: What a kilogram of hydrogen gives.
    kwh_per_kg: float
    #: Hydrogen used and water made, the whole stack's, g/h.
    hydrogen_g_h: float
    water_g_h: float
    #: The most current, and the current, voltage and stack's power of the most power.
    most_a: float
    peak_a: float
    peak_v: float
    peak_w: float


def figures(s: Setup) -> FuelcellFigures:
    """The page's numbers for ``s``."""
    most, peak = most_a(s), peak_a(s)
    current = min(s.current_a, most)
    reaction, skin, supply = losses(s, current)
    # Short-circuited, the voltage is naught, not the last bits the halvings leave.
    cell_v = 0.0 if volts(s, current) < NAUGHT_V else volts(s, current)
    moles_h = current * s.cells / (HYDROGEN_ELECTRONS * FARADAY_C_MOL) * 3600
    peak_v = volts(s, peak)
    return FuelcellFigures(
        current_a=current,
        ideal_v=ideal_v(),
        volts=cell_v,
        reaction_v=reaction,
        skin_v=skin,
        supply_v=supply,
        stack_v=cell_v * s.cells,
        power_w=cell_v * s.cells * current,
        heat_w=(THERMO_V - cell_v) * s.cells * current,
        share=cell_v / THERMO_V,
        kwh_per_kg=kwh_per_kg(cell_v),
        hydrogen_g_h=moles_h * HYDROGEN_G_MOL,
        water_g_h=moles_h * WATER_G_MOL,
        most_a=most,
        peak_a=peak,
        peak_v=peak_v,
        peak_w=peak * peak_v * s.cells,
    )
