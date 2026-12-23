"""Why the bottle fizzes, checked: the gas a soda holds under 4 bar, how much more cold water
takes, against another compilation, a bottler's table, the smallest hollow a bubble grows
from, where a candy stops foaming, and a half-empty bottle shut again (derived).

The first and the fourth case stand in the paper whose Henry constants the engine takes, so
they check the reckoning, not the constants; the constants are held to Sander's compilation
and to the University of Florida's table, which stand on other measurements. The candy's 3.2
g/L is a measurement with an error of 0.4, and so is its hollows' size, which the engine takes.

The page draws the browser port (``simulate/soda.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers or their formulas worked
by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import henry_soda as engine

#: Grams of dissolved gas at a bar of it, from the sources' moles.
_G_MOL = 44.01
#: A litre of drink at 25 °C shut in under 4 bar, with what its neck holds: grams.
_FOUR_BAR_G = 6.1956
#: 4.37 volumes at 1.96 g/L, and with what the neck holds at 10 °C.
_TABLE_G = 4.37 * 1.96
_TABLE_FILLED_G = 8.851

_CANDY = "T. S. Kuntzleman, J. T. Kuntzleman, “Ethanol as a Probe for the Mechanism of Bubble Nucleation in the Diet "
_CANDY_PAPER = _CANDY + "Coke and Mentos Experiment”, Molecules 26 (2021) 1691"
_CANDY_URL = "https://doi.org/10.3390/molecules26061691"

_HELD = Source(
    cite=_CANDY_PAPER,
    url=_CANDY_URL,
    quote="Thus, 1 L of a soda with P CO2 = 4 bar would be expected to contain ~6 g of CO2 at room temperature (298.15 K, "
    "1 kg of beverage, K H = 0.0336 mol kg−1 bar−1).",
)
_SANDER = Source(
    cite="R. Sander, “Compilation of Henry's law constants (version 5.0.0) for water as solvent”, Atmos. Chem. Phys. 23 "
    "(2023) 10901–12440, carbon dioxide",
    url="https://henrys-law.org/henry/casrn/124-38-9",
    quote="H s cp [mol/(m3 Pa)] … d ln H s cp / d (1/T) [K] … 3.4×10−4 2400 Crovetto (1991) L … 3.4×10−4 2400 Weiss (1974) L "
    "… The first column contains Henry's law solubility constant H s cp at the reference temperature of 298.15 K.",
)
_TABLE = Source(
    cite="X. Song, N. Wendrick, C. A. Sims, A. MacIntosh, “A Guide to Carbonating Beverages at Small Scale”, "
    "UF/IFAS Extension FSHN20-34 (2020, revised 2024), Table 2",
    url="https://edis.ifas.ufl.edu/publication/FS379/pdf",
    quote="Pressure of Pure CO2 … 40 PSIg (3.72 atm) … CO2 concentration (Vol/Vol at 10°C [50°F]) … 4.37 … The exact "
    "conversion is 1 vol/vol = 1.96 g/L, which is used for calculations in this guide.",
)
_GERM = Source(
    cite=_CANDY_PAPER,
    url=_CANDY_URL,
    quote="Using Equation (6), a critical radius of 0.5 μm can be estimated for the conditions typically found in a freshly "
    "opened carbonated beverage at room temperature ([CO2] = 6 g L−1, γ = 0.072 N m−1, K H = 0.0336 mol kg−1 bar−1).",
)
_STOP = Source(
    cite=_CANDY_PAPER,
    url=_CANDY_URL,
    quote="The same analysis applied to degassing experiments with 5 separate runs of carbonated water (no ethanol) yielded "
    "averages of [CO2*] = 3.2 ± 0.4 g L−1 and r = 1.8 ± 0.7 μm.",
)
_SEALED = Source(
    cite="G. Liger-Belair, C. Cilindre, “How Many CO2 Bubbles in a Glass of Beer?”, ACS Omega 6 (2021) 9672–9679, §2.2",
    url="https://doi.org/10.1021/acsomega.1c00256",
    quote="In the sealed bottles, the total number of moles of CO2, denoted n T, is a conserved quantity that decomposes into "
    "n G moles in the gas phase and n L moles in the liquid phase. … the gas-phase volume under the cap is ruled by the "
    "ideal gas law … dissolved and gas-phase CO2 follow the system of equations described hereafter",
)


def _held_g() -> float:
    f = engine.figures(engine.Bottle(celsius=25, grams_l=_FOUR_BAR_G))
    return f.dissolved_g_l * 4 / f.gauge_bar


def _cold_g() -> float:
    f = engine.figures(engine.Bottle(celsius=5))
    return f.dissolved_g_l / f.gauge_bar


CASES: tuple[Case, ...] = (
    Case(
        key="held",
        unit="g/L",
        expected=lambda: 0.0336 * 4 * _G_MOL,
        measured=_held_g,
        tolerance=5e-3,
        sources=(_HELD,),
        setting={
            "celsius": 25.0,
            "grams_l": _FOUR_BAR_G,
            "litres": 1.0,
            "germs": "scratch",
            "cap": "new",
            "time_s": 0.0,
        },
    ),
    Case(
        key="cold",
        unit="g/(L·bar)",
        expected=lambda: 0.034 * math.exp(2400 * (1 / 278.15 - 1 / 298.15)) * _G_MOL,
        measured=_cold_g,
        tolerance=0.03,
        sources=(_SANDER,),
        setting={"celsius": 5.0, "grams_l": 7.0, "litres": 1.0, "germs": "scratch", "cap": "new", "time_s": 0.0},
    ),
    Case(
        key="table",
        unit="atm",
        expected=lambda: 3.72,
        measured=lambda: engine.sealed_bar(engine.Bottle(celsius=10, grams_l=_TABLE_FILLED_G)) / engine.AIR_BAR,
        tolerance=0.03,
        sources=(_TABLE,),
        setting={
            "celsius": 10.0,
            "grams_l": _TABLE_FILLED_G,
            "litres": 1.0,
            "germs": "scratch",
            "cap": "new",
            "time_s": 0.0,
        },
    ),
    Case(
        key="germ",
        unit="µm",
        expected=lambda: 0.5,
        measured=lambda: (
            engine.figures(engine.Bottle(celsius=25, grams_l=6, cap="open")).critical_um or math.inf  # none: no bubble
        ),
        tolerance=0.1,
        sources=(_GERM,),
        setting={"celsius": 25.0, "grams_l": 6.0, "litres": 1.0, "germs": "scratch", "cap": "open", "time_s": 0.0},
    ),
    Case(
        key="candy",
        unit="g/L",
        expected=lambda: 3.2,
        measured=lambda: engine.figures(engine.Bottle(germs="mint", cap="open")).stops_g_l or 0.0,
        tolerance=0.4 / 3.2,
        sources=(_STOP,),
        setting={"celsius": 20.0, "grams_l": 4.8, "litres": 0.5, "germs": "mint", "cap": "open", "time_s": 60.0},
    ),
    Case(
        key="half",
        unit="bar",
        expected=lambda: 6.7 / _G_MOL / (0.0382 + 0.54 / (0.5 * 0.0831446 * 293.15)) + 1.01325,
        measured=lambda: engine.figures(engine.Bottle(grams_l=6.7, litres=0.5, cap="again")).gauge_bar,
        tolerance=1e-3,
        sources=(_SEALED,),
        setting={"celsius": 20.0, "grams_l": 6.7, "litres": 0.5, "germs": "scratch", "cap": "again", "time_s": 0.0},
        derived=True,
    ),
)
