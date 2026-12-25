"""Aluminium out of its oxide by a current, the Hall–Héroult cell (the page ``aluminium``).

Alumina, dissolved in molten cryolite at about 960 °C, lies between carbon blocks above (plus) and liquid aluminium below
(minus). Every atom of aluminium takes three electrons; the oxygen leaves with the carbon, ``2 Al₂O₃ + 3 C → 4 Al + 3 CO₂``.

**The metal.** Faraday's law with the share ``η`` of the current that ends up in metal:
``m = η·I·t·M/(3F)``, 2980 ampere-hours a kilogram where none is lost.

**The voltage.** The parts of "U.S. Energy Requirements for Aluminum Production" (for the U.S. Department of
Energy, February 2007; below: the report), table M.1, a modern cell: 1.20 V for the reaction at 960 °C, 1.75 V through 4.5 cm
of bath, in proportion to the distance, and 1.65 V for all the rest (outside 0.15, anode 0.30, polarisation 0.55 and 0.05,
cathode 0.45, other 0.15). They hold at a modern cell's current density; a stronger current here means a larger cell, not a
denser current, so it leaves the voltage as it is.

**The carbon.** The current sets how much of it goes, three atoms to twelve electrons, the current behind lost metal included:
``I·t/(3F)·¾`` moles, so a kilogram of metal takes ``1/η`` times the reaction's 0.33 kg. The carbon dioxide is counted as the
anode gives it off, before lost metal takes some of its oxygen back (``2 Al + 3 CO₂ → Al₂O₃ + 3 CO``, the report, §5.3.1).

**The energy.** ``w = 3F·U/(η·M)``. The report's least is 5.99 kWh/kg: the reaction from cold alumina and carbon, and the
metal at 960 °C, nothing lost. What a cell takes beyond that leaves it as heat (``heat_kw``). Melting old metal takes no
reaction: 0.39 kWh/kg from 25 °C to liquid at 960 °C, at least (§8.3.1); real furnaces use 20 to 45 % of their fuel's heat.

**What it leaves out.** That the share ``η`` hangs on the distance: nearer, the metal's waves touch the carbon and
short-circuit the cell, and more metal burns back in the gas, so the two are set apart here and an ordinary cell stands at 4
to 5 cm. The heat balance (whether the bath stays molten), the carbon that air burns (0.43 kg a kilogram are used up, not
0.33), the carbon monoxide that lost metal makes of the dioxide, the fluorides, the ore's way to alumina, and how the current is made.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Faraday's constant, C/mol, and the molar masses of aluminium, carbon and carbon dioxide, g/mol.
FARADAY_C_MOL = 96_485.33212331
ALUMINIUM_G_MOL = 26.98
CARBON_G_MOL = 12.011
DIOXIDE_G_MOL = 44.009
#: The electrons an atom of aluminium takes, and the atoms of carbon it uses up: three to four.
ELECTRONS = 3
CARBON_PER_ATOM = 0.75

#: The report's voltages, table M.1: the reaction, the bath at its distance, and all the rest together.
REACTION_V = 1.20
BATH_V = 1.75
BATH_CM = 4.5
REST_V = 1.65

#: The least electric energy for a kilogram from alumina and carbon, and the least heat to melt one, kWh.
LEAST_KWH = 5.99
MELT_KWH = 0.39
#: An empty can (Australian Aluminium Council, 2001), g.
CAN_G = 14.9
#: The clock runs a day.
DAY_H = 24.0


@dataclass(frozen=True)
class Cell:
    #: I: the current through the cell, thousands of amperes.
    current_ka: float = 300.0
    #: d: from the carbon's lower face to the liquid metal.
    gap_cm: float = 4.5
    #: η: the share of the current that ends up in metal.
    yield_pct: float = 95.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.current_ka) and 50 <= self.current_ka <= 500):
            raise ValueError("the current is 50 to 500 kA")
        if not (math.isfinite(self.gap_cm) and 2 <= self.gap_cm <= 6):
            raise ValueError("the carbon hangs 2 to 6 cm above the metal")
        if not (math.isfinite(self.yield_pct) and 70 <= self.yield_pct <= 100):
            raise ValueError("70 to 100 % of the current end up in metal")


@dataclass(frozen=True)
class AluminiumFigures:
    #: The cell's voltage, and the part of it that falls in the bath.
    volts: float
    bath_v: float
    #: What a kilogram takes, and the share of it that no cell can do without.
    kwh_per_kg: float
    needed: float
    #: The metal an hour, the electric power, and what of it leaves the cell as heat.
    kg_per_h: float
    power_kw: float
    heat_kw: float
    #: Since the clock began: metal, electric energy, the carbon used up and the carbon dioxide it gives off
    #: at the anode, before any goes back.
    metal_kg: float
    kwh: float
    carbon_kg: float
    dioxide_kg: float
    #: What one can's metal takes, and how many cans the same energy would at best melt.
    can_wh: float
    melts: float


def figures(cell: Cell, hours: float) -> AluminiumFigures:
    """The page's figures once the cell has run ``hours`` as it is set."""
    if not (math.isfinite(hours) and 0 <= hours <= DAY_H):
        raise ValueError("the clock runs from 0 to 24 hours")
    bath = BATH_V * cell.gap_cm / BATH_CM
    volts = REACTION_V + REST_V + bath
    # Moles of metal the current sets free an hour, three electrons each; a share of it is lost again, its carbon is not spared.
    freed_mol_h = cell.current_ka * 1000 * 3600 / (ELECTRONS * FARADAY_C_MOL)
    carbon_mol = freed_mol_h * hours * CARBON_PER_ATOM
    kg_per_h = cell.yield_pct / 100 * freed_mol_h * ALUMINIUM_G_MOL / 1000
    power = volts * cell.current_ka
    each = power / kg_per_h
    return AluminiumFigures(
        volts=volts,
        bath_v=bath,
        kwh_per_kg=each,
        needed=LEAST_KWH / each,
        kg_per_h=kg_per_h,
        power_kw=power,
        heat_kw=power - LEAST_KWH * kg_per_h,
        metal_kg=kg_per_h * hours,
        kwh=power * hours,
        carbon_kg=carbon_mol * CARBON_G_MOL / 1000,
        dioxide_kg=carbon_mol * DIOXIDE_G_MOL / 1000,
        can_wh=each * CAN_G,
        melts=each / MELT_KWH,
    )
