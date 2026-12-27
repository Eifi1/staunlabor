"""The metal that current sets free, checked: the ampere-hours a kilogram takes; the energy of a modern cell and the voltage
of one with the carbon a centimetre lower; the metal a cell of 1999 made in a day; the carbon dioxide of the reaction; and
the share of the energy no cell can do without, at the best cells' 13 kWh.

All six are read in one report, "U.S. Energy Requirements for Aluminum Production" (2007). Its voltages are the engine's own
constants, so `modern` and `closer` hold the arithmetic, not the voltages; `day` is a reading of its own. The expected
values are the report's printed ones, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import aluminium_smelting as engine

_REPORT = (
    "“U.S. Energy Requirements for Aluminum Production”, prepared for the U.S. Department of Energy, February 2007"
)
_URL = "https://www.energy.gov/sites/prod/files/2013/11/f4/al_theoretical.pdf"

_FARADAY = Source(
    cite=f"{_REPORT}, §5.3",
    url=_URL,
    quote="This law states that 96,485 coulombs of electricity are passed through a cell to produce a one gram equivalent "
    "of an element or compound. Aluminum has an atomic weight of 26.98, a charge of 3+ and therefore, has an 8.99 gram "
    "equivalent weight. … The value 2,980 Ah/kg of aluminum is the theoretical minimum amperage (current) required for "
    "production.",
)
_MODERN = Source(
    cite=f"{_REPORT}, §5.6.1, and Table M.1, “Cell Total”, ACD = 4.5 cm: 4.60 V (dc), 14.43 kWh/kg Al",
    url=_URL,
    quote="This report defines a modern cell as one that operates at 4.6 V(dc) and 95 percent current efficiency with the "
    "voltage distribution shown in Figure 5.7",
)
_CLOSER = Source(
    cite=f"{_REPORT}, §6.1.1",
    url=_URL,
    quote="If the ACD were lowered from 4.5 cm to 3.5 cm, as shown in Figure 6.1 (b), the voltage associated with the bath "
    "would be proportionally lowered to 1.36 V(dc). The total voltage would decrease to 4.21 V(dc), which would provide an "
    "8 percent reduction in the electrical energy usage.",
)
_DAY = Source(
    cite=f"{_REPORT}, Table 5.1, “Typical Parameters of Aluminum Reduction Cells 1948 vs. 1999”, column 1999",
    url=_URL,
    quote="Current Rating (kA) … 300 - 325 … Aluminum Production (kg Al /pot day) … 2,475",
)
_GAS = Source(
    cite=f"{_REPORT}, §6.1.2",
    url=_URL,
    quote="Both wetted and traditional cathodes will produce 1.22 kg of carbon dioxide from the reduction reaction "
    "(2Al2O3 + 3C → 4Al + 3CO2), 0.30 kg of carbon dioxide for each kilogram of aluminum produced from air burning of the "
    "carbon anode",
)
_BEST = Source(
    cite=f"{_REPORT}, §5.3.1",
    url=_URL,
    quote="Today’s state-of-the-art reduction cells are achieving current efficiency levels of more than 96 percent and "
    "energy consumption levels of less than 13.0 kWh/kg of aluminum. The theoretical minimum energy requirement at 100 "
    "percent current efficiency is 5.99 kWh/kg of aluminum. The energy efficiency levels of present state-of-the-art "
    "carbon anode reduction cells are about 46 percent.",
)


def _day(cell: engine.Cell) -> engine.AluminiumFigures:
    return engine.figures(cell, 24.0)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: a modern cell after a day, and what the case changes."""
    out: dict[str, float | str] = {"current_ka": 300.0, "gap_cm": 4.5, "yield_pct": 95.0, "hours": 24.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="charge",
        unit="Ah/kg",
        expected=lambda: 2980.0,
        # 300 000 A for 24 hours over the metal of the day.
        measured=lambda: 300_000 * 24 / _day(engine.Cell(yield_pct=100.0)).metal_kg,
        # Printed to ten ampere-hours: half of that is 0.17 %.
        tolerance=0.002,
        sources=(_FARADAY,),
        setting=_setting(yield_pct=100.0),
    ),
    Case(
        key="modern",
        unit="kWh/kg",
        expected=lambda: 14.43,
        measured=lambda: _day(engine.Cell()).kwh_per_kg,
        # Printed to a hundredth.
        tolerance=0.001,
        sources=(_MODERN,),
        setting=_setting(),
    ),
    Case(
        key="closer",
        unit="V",
        expected=lambda: 4.21,
        measured=lambda: _day(engine.Cell(gap_cm=3.5)).volts,
        # Printed to a hundredth: half of that is 0.12 %.
        tolerance=0.0012,
        sources=(_CLOSER,),
        setting=_setting(gap_cm=3.5),
    ),
    Case(
        key="day",
        unit="kg",
        expected=lambda: 2475.0,
        # The middle of the printed 300 to 325 kA.
        measured=lambda: _day(engine.Cell(current_ka=312.5)).metal_kg,
        # Either end of the printed currents is 4 % from the middle.
        tolerance=0.04,
        sources=(_DAY,),
        setting=_setting(current_ka=312.5),
    ),
    Case(
        key="gas",
        unit="kg",
        expected=lambda: 1.22,
        # No metal lost: at 95 % of the current the metal kept is less, the carbon the same.
        measured=lambda: _day(engine.Cell(yield_pct=100.0)).dioxide_kg / _day(engine.Cell(yield_pct=100.0)).metal_kg,
        # Printed to a hundredth: half of that is 0.41 %.
        tolerance=0.0041,
        sources=(_GAS,),
        setting=_setting(yield_pct=100.0),
    ),
    Case(
        key="best",
        unit="%",
        expected=lambda: 46.0,
        # 96 % of the current and the carbon at 3.44 cm are what gives 13.0 kWh/kg here.
        measured=lambda: 100 * _day(engine.Cell(gap_cm=3.44, yield_pct=96.0)).needed,
        # Printed as "about 46 percent": half a per cent of it is 1.1 %.
        tolerance=0.011,
        sources=(_BEST,),
        setting=_setting(gap_cm=3.44, yield_pct=96.0),
    ),
)
