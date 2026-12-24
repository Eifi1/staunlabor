"""Scale in the kettle, stone in the cave, checked: the stone in a litre and its
pH against the worked example in the manual of PHREEQC, the U.S. Geological
Survey's program for such waters; the stone under the page's own soil by the cube
root a chemist takes by hand (derived); the stalagmite's tip by Dreybrodt and
Romanov's formula; and the kettle's year (derived).

The task's references were written from memory. Plummer and Busenberg's abstract
holds and prints one of the constants' formulas and the values at 25 °C; the
others are taken from ``wateq4f.dat``, a file of the same agency, and give those
values. Wikipedia's table ("Calcium carbonate": 47 mg/L under ordinary air at 25
°C) takes other constants and lets every ion count whole; the page has 54 there,
so the table is no check. The Swiss classes of hardness are the water trade's.

There is no time loop: the page draws the browser port
(``simulate/limescale.ts``), held to this engine by ``engine-cases.json``. The
values by hand come from the cube root with Davies's correction for the ions,
never from the engine's charge balance.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import carbonate_water as engine

_MANUAL = Source(
    cite="D. L. Parkhurst, C. A. J. Appelo, Description of Input and Examples for PHREEQC Version 3 "
    "(U.S. Geological Survey 2013), Example 3, Table 16, simulation A",
    url="https://water.usgs.gov/water-resources/software/PHREEQC/documentation/phreeqc3-html/phreeqc3-65.htm",
    quote="Carbonate groundwater is defined by equilibrating pure water with calcite at a … of 10 -2.0 atm. … "
    "Simulation … pH … Mole transfer, millimoles … Calcite … A 7.292 … -1.657 … Likewise, about 1.7 mmol of calcite "
    "dissolved.",
)
_PLUMMER = Source(
    cite="L. N. Plummer, E. Busenberg, The solubilities of calcite, aragonite and vaterite in CO2-H2O solutions "
    "between 0 and 90°C, Geochimica et Cosmochimica Acta 46 (1982) 1011, abstract (doi:10.1016/0016-7037(82)90056-4)",
    url="https://pubs.usgs.gov/publication/70011789",
    quote="Calculations based on approximately 350 new measurements (CaT-PCO2) of the solubilities of calcite, aragonite "
    "and vaterite in CO2-H2O solutions between 0 and 90°C … At 25°C the logarithms of the equilibrium constants are "
    "−8.480 ± 0.020 … log K2 = −107.8871 − 0.03252849 T + 5151.79/T + 38.92561 log T − 563713.9/T2",
)
_FILE = Source(
    cite="U.S. Geological Survey, PHREEQC 3, database wateq4f.dat",
    url="https://raw.githubusercontent.com/usgs-coupled/phreeqc3/master/database/wateq4f.dat",
    quote="Calcite 12 CaCO3 = Ca+2 + CO3-2 … -analytical -171.9065 -0.077993 2839.319 71.595 0 … CO2(g) CO2 = CO2 … "
    "-analytical 108.3865 0.01985076 -6919.53 -40.45154 669365",
)
_CUBE = Source(
    cite="W. Dreybrodt, Physik von Stalagmiten, Physik Journal 8 (2009) Nr. 2, S. 26, box “Die Chemie der Kalkabscheidung”",
    url="https://pro-physik.de/restricted-files/96336",
    quote="Man erhält Ceq = χ(PCO2)1/3. Dabei ist χ eine Konstante, die nur von den MWG-Konstanten abhängt. Die Menge an "
    "Kalk, die gelöst wird, wächst also nichtlinear mit dem CO2-Gehalt in der Lösung.",
)
_DAVIES = Source(
    cite="Wikipedia, “Davies equation”",
    url="https://en.wikipedia.org/wiki/Davies_equation",
    quote="−log f± = 0.5 z1 z2 (√I/(1 + √I) − 0.30 I)",
)
_GROWTH = Source(
    cite="W. Dreybrodt, D. Romanov, Regular stalagmites: The theory behind their shape, Acta Carsologica 37 (2008) "
    "175, eqs. 3 and 5",
    url="https://ojs.zrc-sazu.si/carsologica/article/view/145",
    quote="α = (0.52 + 0.04·TC + 0.004·TC²)·10−5 cm/s … W = R·(M/ρ)·NS = 1.168·109 α (c − ceq) cm/year",
)
_BOILING = Source(
    cite="Wikipedia, “Limescale”, §Chemical composition",
    url="https://en.wikipedia.org/wiki/Limescale",
    quote="Calcium carbonate is less soluble in hot water than in cold, and heating also drives off dissolved CO₂; both "
    "effects cause CaCO₃ to precipitate.",
)

#: The sources' numbers, written out again by hand.
_MOLE_MG = 100_087.0
_SOIL, _CAVE, _OUTSIDE = 0.02, 0.001, 0.00042


def _log_k(t: float, a: float, b: float, c: float, d: float, e: float) -> float:
    return a + b * t + c / t + d * math.log10(t) + e / t**2


def _by_hand(pressure: float, celsius: float) -> float:
    """``[Ca²⁺]³ = KH·K1·KC·P/(4·K2·γ₁²·γ₂)``, mol/L, with Davies's ``γ`` at ``I = 3[Ca²⁺]``."""
    t = celsius + 273.15
    log_k = (
        _log_k(t, 108.3865, 0.01985076, -6919.53, -40.45154, 669365)
        + _log_k(t, -356.3094, -0.06091964, 21834.37, 126.8339, -1684915)
        + _log_k(t, -171.9065, -0.077993, 2839.319, 71.595, 0)
        - _log_k(t, -107.8871, -0.03252849, 5151.79, 38.92561, -563713.9)
    )
    calcium = 0.001
    for _ in range(40):
        root = math.sqrt(3 * calcium)
        one = -0.5 * (root / (1 + root) - 0.3 * root**2)
        # γ₁² of two hydrogen carbonates and γ₂ of the calcium: six times the single ion's logarithm.
        calcium = (10 ** (log_k - 6 * one) * pressure / 4) ** (1 / 3)
    return calcium


def _setting(soil: float = 2.0, ground: float = 10.0) -> dict[str, float | str]:
    return {"soil_percent": soil, "ground_c": ground, "cave_percent": 0.1, "kettle_c": 90.0}


def _manual_way() -> engine.LimescaleFigures:
    return engine.figures(engine.Way(soil_percent=1.0, ground_c=25.0))


CASES: tuple[Case, ...] = (
    Case(
        key="manual",
        unit="mg/L",
        # 1.657 mmol of calcite in a kilogram of water: 165.8 mg; the page 164.8 in a litre.
        expected=lambda: 1.657e-3 * _MOLE_MG,
        measured=lambda: _manual_way().rock_mg_l,
        # The manual's file of constants is not the page's: 0.6 % between them.
        tolerance=0.01,
        sources=(_MANUAL, _PLUMMER),
        setting=_setting(1.0, 25.0),
    ),
    Case(
        key="acidity",
        unit="",
        expected=lambda: 7.292,
        measured=lambda: _manual_way().rock_ph,
        # 0.005 of a pH unit between the two files.
        tolerance=0.002,
        sources=(_MANUAL,),
        setting=_setting(1.0, 25.0),
    ),
    Case(
        key="cube",
        unit="mg/L",
        # 2.68 mmol/L: 268 mg, the page 273.
        expected=lambda: _by_hand(_SOIL, 10) * _MOLE_MG,
        measured=lambda: engine.figures(engine.Way()).rock_mg_l,
        # By hand the carbonate, the pairs and the acid are left out: 1.9 %.
        tolerance=0.03,
        sources=(_CUBE, _PLUMMER, _FILE, _DAVIES),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="growth",
        unit="mm/a",
        # α = 1.32·10⁻⁵ cm/s; (2.68 − 0.92)·10⁻⁶ mol/cm³: 0.0271 cm a year.
        expected=lambda: 1.168e9 * (0.52 + 0.4 + 0.4) * 1e-5 * (_by_hand(_SOIL, 10) - _by_hand(_CAVE, 10)) / 1000 * 10,
        measured=lambda: engine.figures(engine.Way()).growth_mm_year,
        # The two amounts by hand: 2 %.
        tolerance=0.03,
        sources=(_GROWTH, _CUBE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="year",
        unit="g",
        # (268 − 18) mg out of each of 365 litres: 91.2 g, the page 91.7.
        expected=lambda: (_by_hand(_SOIL, 10) - _by_hand(_OUTSIDE, 90)) * _MOLE_MG * 365 / 1000,
        measured=lambda: engine.figures(engine.Way()).kettle_g_year,
        # The same terms are left out in the ground and in the kettle and partly cancel: 0.6 %.
        tolerance=0.02,
        sources=(_BOILING, _CUBE),
        derived=True,
        setting=_setting(),
    ),
)
