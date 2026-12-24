"""Power from hydrogen without a fire, checked: the share that can become current at all,
against the US Department of Energy's Fuel Cell Handbook; the share at a voltage, against
its rule of 0.675 a volt; the page's cell against three readings on the cell it is fitted
to, at 0.6 V, at 0.4 V and at its most power; and how much further a kilowatt-hour goes
through a battery than through hydrogen, against the Paul Scherrer Institute.

Read: the Fuel Cell Handbook (7th edition, 2004), §§2.4 and 2.5; B. Özsan's master's thesis
(METU, Ankara, 2012), chapters 3 and 4 and appendices A and B; Transport & Environment's
briefing of December 2020, annex II; the Paul Scherrer Institute's "What kind of juice?"
(2025); Wikipedia's "Fuel cell", "Proton-exchange membrane fuel cell", "Hydrogen economy" and
"Tafel equation". Not read: J. Kim and others (1995), whose curve many models use, as the open
copy stands behind a bot check; Larminie and Dicks's book.

The two readings and the peak are of the very cell the four fitted numbers come from, so they
show that the page has the fit right, not that the model foretells another cell.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import fuel_cell as engine

_HANDBOOK = "EG&G Technical Services, “Fuel Cell Handbook”, 7th edition, U.S. Department of Energy (2004), "
_HANDBOOK_URL = "https://www.netl.doe.gov/sites/default/files/netl-file/FCHandbook7.pdf"
_THESIS = (
    "B. Özsan, “Effect of Relative Humidity of Reactant Gases on Proton Exchange Membrane Fuel Cell Performance”, "
    "M.Sc. thesis, Middle East Technical University, Ankara (2012), "
)
_THESIS_URL = "https://open.metu.edu.tr/bitstream/handle/11511/21553/index.pdf"

_IDEAL = Source(
    cite=_HANDBOOK + "§2.4, eq. 2-17",
    url=_HANDBOOK_URL,
    quote="At standard conditions of 25°C (298°K) and 1 atmosphere, the thermal energy (∆H) in the hydrogen/oxygen "
    "reaction is 285.8 kJ/mole, and the free energy available for useful work is 237.1 kJ/mole. Thus, the thermal "
    "efficiency of an ideal fuel cell operating reversibly on pure hydrogen and oxygen at standard conditions is: "
    "ηideal = 237.1/285.8 = 0.83",
)
_RULE = Source(
    cite=_HANDBOOK + "§2.4, eq. 2-19",
    url=_HANDBOOK_URL,
    quote="Thus, the thermal efficiency of an actual fuel cell operating at a voltage of Vcell, based on the higher "
    "heating value of hydrogen, is given by η = 0.83 x Vcell / Eideal = 0.83 x Vcell /1.229 = 0.675 x Vcell",
)
_TAFEL = Source(
    cite=_HANDBOOK + "§2.5, eq. 2-20",
    url=_HANDBOOK_URL,
    quote="it is possible to approximate the voltage drop due to activation polarization by a semi-empirical equation, "
    "called the Tafel equation (5).",
)
_FIT = Source(
    cite=_THESIS + "table 4.5 and appendix B",
    url=_THESIS_URL,
    quote="60 [oC] … 100 [% RH of H2] … 30 [% RH of air] … 0.778 [α] … 8.834x10-7 [A/cm2] … 0.720 [A/cm2] … 0.495 "
    "[Ω-cm2] … E0=1.2; % Volt … E0-((R*T)./(alpha*F)).*log(x./I0)-((R*T)./(n*F)).*log(IL./(IL-x))-x.*Ri;",
)
_POINTS = Source(
    cite=_THESIS + "table A.1 (60 °C, 100 % RH H2, 30 % RH air)",
    url=_THESIS_URL,
    quote="Voltage (V) … Current (A) … 0.60 … 6.04 … 0.40 … 14.78",
)
_AREA = Source(
    cite=_THESIS + "table 3.2",
    url=_THESIS_URL,
    quote="Active area … 25 cm2",
)
_PEAK = Source(
    cite=_THESIS + "§4.1.1",
    url=_THESIS_URL,
    quote="the maximum power density is 0.23 W/cm2 for 30 % RH and 0.26 W/cm2 for 50 % RH.",
)
_PSI = Source(
    cite="Paul Scherrer Institute, Laboratory for Energy Systems Analysis, “What kind of juice?”, 2 September 2025",
    url="https://www.psi.ch/de/lea/news/what-kind-of-juice",
    quote="BEVs are about 60% efficient, looking at the energy they consume “from well to wheel”. Hydrogen cars are "
    "approximately 25% efficient … This means that a hydrogen car needs two and a half times as much electricity, and "
    "an e-fuel car around six times as much, as a BEV to cover the same distance.",
)
_STEPS = Source(
    cite="Transport & Environment, “Electrofuels? Yes, we can … if we’re efficient” (December 2020), annex II, 2030",
    url="https://transportenvironment.org/uploads/files/2020_12_Briefing_feasibility_study_renewables_decarbonisation.pdf",
    quote="Electricity transmission and distribution 95% … Conversion AC/DC 95% … Battery charge efficiency 96% … "
    "Inversion DC/AC 95% … Motor efficiency 95% … Electrolysis 79% … Transport, storage and distribution incl. "
    "compression 89% … Hydrogen to electricity conversion (PEM) 56% … Inversion DC/AC 95% … Motor efficiency 95%",
)

#: The page's current, A.
_CURRENT_A = 6.0


def _by_hand(current_a: float) -> float:
    """The thesis's program with its own numbers, on a square centimetre, at 333.15 K, and the
    voltage at rest worked out as 1.2294 V less 0.8456 mV for each of 35 kelvin."""
    density = current_a / 25
    per_f = 8.31446261815324 * 333.15 / 96_485.33212331
    rest = 237_240 / (2 * 96_485.33212331) - 35 * 0.8456e-3
    push = per_f / 0.778 * math.log(density / 8.834e-7)
    return rest - push - per_f / 2 * math.log(0.720 / (0.720 - density)) - density * 0.495


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the measured cell, alone, and what the case changes."""
    out: dict[str, float | str] = {
        "current_a": _CURRENT_A,
        "catalyst": 1.0,
        "skin_mohm": engine.SKIN_MOHM,
        "supply_a": engine.SUPPLY_A,
        "cells": 1.0,
    }
    out.update(values)
    return out


def _volts(current_a: float) -> float:
    return engine.figures(engine.Setup(current_a=current_a)).volts


CASES: tuple[Case, ...] = (
    Case(
        key="ideal",
        unit="",
        # 237.1/285.8 = 0.8296.
        expected=lambda: 237.1 / 285.8,
        measured=lambda: engine.BEST_SHARE,
        # The handbook gives both energies to four digits; the page has 237.24 and 285.83 kJ/mol.
        tolerance=1e-3,
        sources=(_IDEAL,),
        setting=_setting(),
    ),
    Case(
        key="rule",
        unit="",
        # 0.675 · 0.6135 V = 0.4141.
        expected=lambda: 0.675 * _by_hand(_CURRENT_A),
        measured=lambda: engine.figures(engine.Setup()).share,
        # 0.675 is rounded to three digits: 1/1.4812 is 0.6751.
        tolerance=1e-3,
        sources=(_RULE, _FIT, _TAFEL),
        setting=_setting(),
    ),
    Case(
        key="six_tenths",
        unit="V",
        # Read on the real cell: 6.04 A at 0.60 V.
        expected=lambda: 0.60,
        measured=lambda: _volts(6.04),
        # No point of the row lies further from the fitted curve than 24 mV: 4 % of 0.6 V.
        tolerance=0.04,
        sources=(_POINTS, _AREA),
        setting=_setting(current_a=6.04),
    ),
    Case(
        key="four_tenths",
        unit="V",
        # Read on the real cell: 14.78 A at 0.40 V.
        expected=lambda: 0.40,
        measured=lambda: _volts(14.78),
        # The same 24 mV: 6 % of 0.4 V.
        tolerance=0.06,
        sources=(_POINTS, _AREA),
        setting=_setting(current_a=14.78),
    ),
    Case(
        key="peak",
        unit="W",
        # 0.23 W on each of 25 cm²: 5.75 W.
        expected=lambda: 0.23 * 25,
        measured=lambda: engine.figures(engine.Setup()).peak_w,
        # 0.23 is rounded to two digits: 0.005/0.23 = 2.2 %.
        tolerance=0.022,
        sources=(_PEAK, _AREA),
        setting=_setting(current_a=14.67),
    ),
    Case(
        key="wheel",
        unit="",
        # "two and a half times as much electricity": 2.5; the steps here give 0.7819/0.3553 = 2.20.
        expected=lambda: 2.5,
        measured=lambda: engine.way(engine.BATTERY_WAY)[-1] / engine.way(engine.HYDROGEN_WAY)[-1],
        # Two studies with other steps and years; the institute's 60 % and 25 % are round themselves.
        tolerance=0.15,
        sources=(_PSI, _STEPS),
        setting=_setting(),
    ),
)
