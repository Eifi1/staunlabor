"""The egg that grows in water, checked: the pressure of glucose at body temperature
against OpenStax's worked example, that of a one per cent sugar solution against van 't
Hoff's Nobel lecture, the particles in normal saline, the salt at which a red blood cell
bursts against measured cells, sea water's pressure, and the egg after half a day (derived).

The task's references were written from memory. OpenStax's section 11.4 holds, with 0.30
mol/L and 7.6 atm; its "approximately 7.7 atm" for blood is a separate statement. Sea water's
27 atm is measured on the sea's own mixture of salts, some 7 % under what the page's thin-
solution law gives for as much table salt: the case shows how far that law is off, and its
tolerance is wide on purpose. The bursting point is no fit: it follows from the red cell's
skin, its volume and the part that takes no share in the osmosis (0.46; not water is only
0.39) as Mlekoday, Moore and Levitt used them. What it is held against is a rough mark: the
25 women with 4.2 to 4.7 g/L are a group Siqueira et al. picked out of 71 people for a fit
on their cholesterol, so 4.45 is the middle of a window, not an average.

The page draws the browser port (``simulate/osmosis.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers or their formulas worked
by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import osmotic_pressure as engine

ATM_BAR = 1.01325

_OPENSTAX = Source(
    cite="P. Flowers et al., Chemistry 2e (OpenStax 2019), §11.4 Colligative Properties, Example 11.10",
    url="https://openstax.org/books/chemistry-2e/pages/11-4-colligative-properties",
    quote="Assuming ideal solution behavior, what is the osmotic pressure (atm) of a 0.30 M solution of glucose in water "
    "that is used for intravenous infusion at body temperature, 37 °C? … Π = M R T = 0.30 mol/L × 0.08206 L atm/mol K × "
    "310 K = 7.6 atm",
)
_VANT_HOFF = Source(
    cite="J. H. van 't Hoff, “Osmotic pressure and chemical equilibrium”, Nobel Lecture, 13 December 1901",
    url="https://www.nobelprize.org/uploads/2018/06/hoff-lecture.pdf",
    quote="It was the botanist Pfeffer who first measured this pressure in 1877 by making a membrane which satisfied the "
    "following three conditions: It was permeable to water, impermeable to sugar, and it withstood the by no means "
    "negligible pressure to which it was subjected. Osmotic forces are in fact unexpectedly great: with a 1% sugar "
    "solution they are equal to no less than 2/3 atm.",
)
_SALINE = Source(
    cite="Wikipedia, “Saline (medicine)”, §Normal concentration",
    url="https://en.wikipedia.org/wiki/Saline_(medicine)",
    quote="Normal saline (NSS, NS or N/S) is the commonly used phrase for a solution of 0.90% w/v of NaCl, 308 mOsm/L or "
    "9.0 g/L.",
)
_RED = Source(
    cite="H. J. Mlekoday, R. Moore, D. G. Levitt, “Osmotic water permeability of the human red cell”, "
    "J. Gen. Physiol. 81 (1983) 213–220",
    url="https://doi.org/10.1085/jgp.81.2.213",
    quote="The values of the cell surface area (Ac) and the isotonic cell volume (Vc iso) were assumed to be 137 μm2 and 104 "
    "μm3 (Jay, 1975). … In six experiments of this type we found an average b = 0.46 ± 0.01 (SEM) "
    "and f = 0.39 ± 0.01.",
)
_FRAGILITY = Source(
    cite="A. F. Siqueira et al., “Stochastic modeling of hyposmotic lysis and characterization of different osmotic "
    "stability subgroups of human erythrocytes” (2019), arXiv:1910.03491",
    url="https://arxiv.org/abs/1910.03491",
    quote="H50, an osmotic fragility variable that represents the saline concentration capable of promoting 50% lysis … In "
    "a group of 25 female subjects, with H50 values between 0.42 and 0.47 g/dL NaCl … The stratification of the sample by "
    "gender (45 females and 26 males) … only for the female group with H50 values in a central range (0.42-0.47) of the "
    "variability spectrum of this variable in the female population of the sample",
)
_SEA = Source(
    cite="Wikipedia, “Osmotic pressure”, §Applications",
    url="https://en.wikipedia.org/wiki/Osmotic_pressure",
    quote="The osmotic pressure of ocean water is approximately 27 atm.",
)
_SALINITY = Source(
    cite="Wikipedia, “Seawater”",
    url="https://en.wikipedia.org/wiki/Seawater",
    quote="On average, seawater in the world's oceans has a salinity of about 3.5% (35 g/L, 35 ppt, 600 mM).",
)
_EGG = Source(
    cite="Carolina Knowledge Center, “Osmosis Eggsperiment”, sample data",
    url="https://knowledge.carolina.com/discipline/life-science/osmosis-eggsperiment/",
    quote="Egg … Mass After Soaking in Vinegar (g) … Mass After Soaking Water or Corn Syrup (g) … Change in Mass: 1 … 75.5 "
    "… 110.0 … +34.5; 2 … 83.5 … 66.5 … -17.0 … the egg in distilled water was plump and gained mass, while the egg that "
    "was in corn syrup was shriveled and lost mass.",
)


def _burst_g_l() -> float:
    """What the engine says: the salt at which its red cell is a full ball."""
    return engine.figures(engine.Bath(cell="red")).burst_g_l or 0.0


def _half_day_g() -> float:
    """The water in the egg grows by its square evenly: half way in time, half way in the square."""
    wet, after = 0.75, 110.0 / 75.5 - 0.25
    return 75.5 * (0.25 + math.sqrt((wet**2 + after**2) / 2))


CASES: tuple[Case, ...] = (
    Case(
        key="glucose",
        unit="atm",
        expected=lambda: 0.30 * 0.08206 * 310,
        measured=lambda: (
            engine.figures(engine.Bath(solute="glucose", grams_l=54.048, celsius=37)).outside_bar / ATM_BAR
        ),
        tolerance=1e-3,
        sources=(_OPENSTAX,),
        setting={"cell": "red", "solute": "glucose", "grams_l": 54.048, "celsius": 37.0, "time_s": 0.0},
    ),
    Case(
        key="pfeffer",
        unit="atm",
        expected=lambda: 2 / 3,
        measured=lambda: engine.figures(engine.Bath(solute="sugar", grams_l=10, celsius=15)).outside_bar / ATM_BAR,
        tolerance=0.05,
        sources=(_VANT_HOFF,),
        setting={"cell": "leaf", "solute": "sugar", "grams_l": 10.0, "celsius": 15.0, "time_s": 0.0},
    ),
    Case(
        key="saline",
        unit="mmol/L",
        expected=lambda: 308.0,
        measured=lambda: 1000 * engine.figures(engine.Bath(cell="red", grams_l=9)).outside_mol_l,
        tolerance=1e-3,
        sources=(_SALINE,),
        setting={"cell": "red", "solute": "salt", "grams_l": 9.0, "celsius": 20.0, "time_s": 0.0},
    ),
    Case(
        key="burst",
        unit="g/L",
        expected=lambda: (4.2 + 4.7) / 2,
        measured=_burst_g_l,
        tolerance=0.06,
        sources=(_FRAGILITY, _RED),
        setting={"cell": "red", "solute": "salt", "grams_l": 4.6, "celsius": 20.0, "time_s": 0.0},
    ),
    Case(
        key="sea",
        unit="atm",
        expected=lambda: 27.0,
        measured=lambda: engine.figures(engine.Bath(cell="leaf", grams_l=35)).outside_bar / ATM_BAR,
        tolerance=0.1,
        sources=(_SEA, _SALINITY),
        setting={"cell": "leaf", "solute": "salt", "grams_l": 35.0, "celsius": 20.0, "time_s": 0.0},
    ),
    Case(
        key="halfday",
        unit="g",
        expected=_half_day_g,
        measured=lambda: 75.5 * engine.figures(engine.Bath(time_s=43_200)).now,
        tolerance=1e-6,
        sources=(_EGG,),
        setting={"cell": "egg", "solute": "salt", "grams_l": 0.0, "celsius": 20.0, "time_s": 43_200.0},
        derived=True,
    ),
)
