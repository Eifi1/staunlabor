"""Water taken apart into two gases, checked: the hydrogen after ten minutes at half an
ampere, against Faraday's law and the molar volume at 25 °C; the two gases of William
Nicholson and Anthony Carlisle's experiment of 1800, 142 and 72 grains of water pushed
aside; the least voltage, against the table's 1.229 V; the work for a kilogram of hydrogen
at 1.48 V, against its whole energy, 39.4 kWh; at an industrial cell's 1.9 V, against the
51 kWh the U.S. Department of Energy gives for it; and the share of that work the hydrogen
holds, against German Wikipedia's 77.9 %.

The task's references were written from memory. Nicholson and Carlisle's paper itself
(Nicholson's Journal, volume 4, 1800) was found in no open scan; their two readings are
read in the scan of the Philosophical Magazine's report of the same year, p. 341 (its
machine-read text has 143 for the scan's 142). That report's "whole volume of gas",
1.17 cubic inches, does not go with its own 214 grains of water, 0.85 cubic inches; the
page uses the grains.

There is no time loop: the page draws the browser port (``simulate/electrolysis.ts``),
held to this engine by ``engine-cases.json``. The expected values are worked here from
the sources' numbers, never by the engine's functions.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import water_electrolysis as engine

_WATER_URL = "https://en.wikipedia.org/wiki/Electrolysis_of_water"
_OPENSTAX_URL = "https://openstax.org/books/chemistry-2e/pages/17-7-electrolysis"

_FARADAY = Source(
    cite="Wikipedia, “Faraday's laws of electrolysis”, §Mathematical form",
    url="https://en.wikipedia.org/wiki/Faraday%27s_laws_of_electrolysis",
    quote="In the simple case of constant-current electrolysis, Q = It, leading to m = ItM/(Fv) and then to "
    "n = It/(Fv) where: n is the amount of substance (“number of moles”) liberated: n = m/M; t is the total time the "
    "constant current was applied.",
)
_HALVES = Source(
    cite="Wikipedia, “Electrolysis of water”, §Equations",
    url=_WATER_URL,
    quote="In basic solutions, water molecules are the oxidant: 2 H2O + 2 e– → H2 (g) + 2 OH–(aq) … In acidic "
    "solutions, water molecules are the reductant: 2 H2O → O2 (g) + 4 H+(aq) + 4 e− … overall redox reaction: "
    "2 H2O → 2 H2 (g) + O2 (g)",
)
_MOLAR = Source(
    cite="Wikipedia, “Molar volume”, §Ideal gases",
    url="https://en.wikipedia.org/wiki/Molar_volume",
    quote="The molar volume of an ideal gas at 1 atmosphere of pressure is 0.022413969545014... m3/mol at 0 °C, "
    "0.024465403697038... m3/mol at 25 °C.",
)
_GRAINS = Source(
    cite="“Experiments in Galvanic Electricity, by Messrs. Nicholson, Carlisle, Cruickshank, &c.”, The Philosophical "
    "Magazine 7 (1800) 337–347, p. 341 (the scan at the Internet Archive, ſ read as s)",
    url="https://archive.org/details/s2id13415780",
    quote="On measuring the quantities, which was done by weighing the bottles, it was found that the quantities of "
    "water displaced by the gases were, respectively, 72 grains by the gas from the zinc side, and 142 grains by the "
    "gas from the silver side … These are nearly the proportions in bulk of what are stated to be the component parts "
    "of water.",
)
_IDEAL = Source(
    cite="Wikipedia, “Electrolysis of water”, §Principles",
    url=_WATER_URL,
    quote="Assuming ideal faradaic efficiency, the amount of hydrogen generated is twice the amount of oxygen, and both "
    "are proportional to the total electrical charge conducted by the solution.",
)
_STANDARD = Source(
    cite="OpenStax, Chemistry 2e, §17.7 Electrolysis",
    url=_OPENSTAX_URL,
    quote="cell: 2H2O(l) ⟶ 2H2(g) + O2(g) E°cell = −1.229 V. Again, the cell potential as written is negative, "
    "indicating a nonspontaneous cell reaction that must be driven by imposing a cell voltage greater than +1.229 V.",
)
_FREE = Source(
    cite="Wikipedia, “Electrolysis of water”, §Thermodynamics",
    url=_WATER_URL,
    quote="ΔG°= −n F E° (where E° is the cell potential and F the Faraday constant, 96,485 C/mol). For two water "
    "molecules electrolysed and hence two hydrogen molecules formed, n = 4, and ΔG° = 474.48 kJ/2 mol(water) = "
    "237.24 kJ/mol(water) … ΔH° = 571.66 kJ/2 mol(water) = 285.83 kJ/mol(water)",
)
_WHOLE = Source(
    cite="Wikipedia, “Electrolysis of water”, §Industrial output",
    url=_WATER_URL,
    quote="a 100%-efficient electrolyser would consume 39.4 kilowatt-hours per kilogram (142 MJ/kg) (higher heating "
    "value) of hydrogen",
)
_NEUTRAL = Source(
    cite="Wikipedia, “Electrolysis of water”, §Efficiency, Thermodynamics",
    url=_WATER_URL,
    quote="Potentially, an electrolyzer operating at 1.48 V would operate isothermally at a temperature of 25°C as the "
    "electrical energy supplied would be equal to the enthalpy (heat) of water decomposition and this would require 20% "
    "more electrical energy than the minimum.",
)
_DOE = Source(
    cite="U.S. Department of Energy, “Technical Targets for Liquid Alkaline Electrolysis”, table, 2022 status, stack, "
    "and note d",
    url="https://www.energy.gov/eere/fuelcells/technical-targets-liquid-alkaline-electrolysis",
    quote="Performance: 0.5 A/cm2 @ 1.9 V/cell … Electrical Efficiency (d), kWh/kg H2 (% LHV): 51 (65%) … d Includes "
    "2.5% efficiency loss due to H2 crossover (2.5% is included as an upper limit to allow for safety margins).",
)
_SHARE = Source(
    cite="Wikipedia (de), “Wasserelektrolyse”, §Wirkungsgrade und deren Berechnung",
    url="https://de.wikipedia.org/wiki/Wasserelektrolyse",
    quote="Beim Spannungswirkungsgrad εI wird die theoretische Zellspannung, in diesem Fall die thermoneutrale Spannung "
    "(1,48 Volt bei Standardbedingungen), durch die reale Zellspannung geteilt und mit 100 multipliziert. … Liegt die "
    "reale Zellspannung beispielsweise bei 1,9 Volt, so ergibt sich ein Spannungswirkungsgrad von 77,9 Prozent.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_F = 96_485.33212331
_MOLAR_25_L = 24.465403697038
#: Half an ampere for ten minutes.
_CHARGE_C = 0.5 * 600
#: The charge at which the page's hydrogen is the 9.20 mL that 142 grains of water are, at 20 °C.
_NICHOLSON_C = 73.81


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's cell and its tubes full of water, and
    what the case changes."""
    out: dict[str, float | str] = {"current_a": 0.5, "volts": 1.9, "room_c": 20.0, "charge_c": 0.0}
    out.update(values)
    return out


def _two_gases() -> float:
    f = engine.figures(engine.Cell(), _NICHOLSON_C)
    return f.hydrogen_ml / f.oxygen_ml


CASES: tuple[Case, ...] = (
    Case(
        key="faraday",
        unit="mL",
        # 300 C / (2 · 96485.3 C/mol) · 24.4654 L/mol = 38.03 mL.
        expected=lambda: _CHARGE_C / (2 * _F) * _MOLAR_25_L * 1000,
        measured=lambda: engine.figures(engine.Cell(room_c=25.0), _CHARGE_C).hydrogen_ml,
        # The same law by another hand: rounding only.
        tolerance=1e-9,
        sources=(_FARADAY, _HALVES, _MOLAR),
        setting=_setting(room_c=25.0, charge_c=_CHARGE_C),
    ),
    Case(
        key="grains",
        unit="",
        # Two bottles weighed: 142/72 = 1.972.
        expected=lambda: 142 / 72,
        measured=_two_gases,
        # A grain more or less on each of the two readings: 1/72 + 1/142 = 2.1 %.
        tolerance=0.021,
        sources=(_GRAINS, _IDEAL),
        setting=_setting(charge_c=_NICHOLSON_C),
    ),
    Case(
        key="least",
        unit="V",
        # The table's 1.229 V; the engine's is 237.24 kJ/mol over 2F, 1.2294 V.
        expected=lambda: 1.229,
        measured=lambda: engine.LEAST_V,
        # The table gives three decimals.
        tolerance=5e-4,
        sources=(_STANDARD, _FREE),
        setting=_setting(volts=1.22, charge_c=_CHARGE_C),
    ),
    Case(
        key="whole",
        unit="kWh/kg",
        # The hydrogen's whole energy, 39.4 kWh/kg; at 1.48 V the electric work covers it.
        expected=lambda: 39.4,
        measured=lambda: engine.figures(engine.Cell(volts=1.48), 0.0).kwh_per_kg or 0.0,
        # 39.4 and 1.48 V are rounded to three digits.
        tolerance=5e-3,
        sources=(_WHOLE, _NEUTRAL),
        setting=_setting(volts=1.48),
    ),
    Case(
        key="industry",
        unit="kWh/kg",
        # The department's 51 kWh/kg at 1.9 V a cell.
        expected=lambda: 51.0,
        measured=lambda: engine.figures(engine.Cell(), 0.0).kwh_per_kg or 0.0,
        # Its note: up to 2.5 % for hydrogen that is lost through the cell, which the page leaves out.
        tolerance=0.025,
        sources=(_DOE,),
        setting=_setting(),
    ),
    Case(
        key="share",
        unit="",
        # 1.48 V / 1.9 V = 0.779.
        expected=lambda: 1.48 / 1.9,
        measured=lambda: engine.figures(engine.Cell(), 0.0).stored or 0.0,
        # The source rounds the 1.4812 V to 1.48.
        tolerance=1e-3,
        sources=(_SHARE,),
        setting=_setting(),
    ),
)
