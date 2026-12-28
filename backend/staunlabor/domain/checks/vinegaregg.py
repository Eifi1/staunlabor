"""The egg without a shell, checked: the calcium of one shell and the chalk a litre of acetic acid takes, against others' figures; the least
vinegar, the gas, the shell left after a day and the time with fresh vinegar, each worked by hand from the sources' numbers.

Read on 2026-12-28: Wikipedia, "Eggshell", "Calcium carbonate", "Calcium acetate", "Molar volume", "Essig" (de); I. Strelec and others 2023
(open, whole); M. Au-Yeung and others, a student report of the University of British Columbia (open, whole); the Exploratorium's "Making Naked
Eggs" (whole).

No weighing of a shell in vinegar over the hours was found, so the two cases with a time rest on the one average the pace is fitted to and test
the reckoning, not the pace. The expected values are the sources' numbers worked by hand, never the engine's code: the course of the shell is
stepped through in small steps here, where the engine has it in closed form.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import eggshell_acid as engine

_SHELL = Source(
    cite="Wikipedia, “Eggshell”",
    url="https://en.wikipedia.org/wiki/Eggshell",
    quote="A single eggshell has a mass of six grams which yields around 2200 mg of calcium (6000 mg × 0.95 × 0.4= 2280 mg).",
)
_LITRE = Source(
    cite="Wikipedia, “Calcium carbonate”, §Solubility in a strong or weak acid solution, table for acetic acid",
    url="https://en.wikipedia.org/wiki/Calcium_carbonate",
    quote="In the case of a weak monoacid (here we take acetic acid with pKa = 4.76) … [A] (mol/L) 1 … Initial pH 2.38 … Final pH 6.75 … "
    "Dissolved CaCO3 (g/L of acid) 49.5",
)
_REACTION = Source(
    cite="Wikipedia, “Calcium acetate”, §Production",
    url="https://en.wikipedia.org/wiki/Calcium_acetate",
    quote="Calcium acetate can be prepared by soaking calcium carbonate (found in eggshells, or in common carbonate rocks such as limestone or "
    "marble) or hydrated lime in vinegar: CaCO3(s) + 2 CH3COOH(aq) → Ca(CH3COO)2(aq) + H2O(l) + CO2(g)",
)
_VINEGAR = Source(
    cite="Wikipedia (de), “Essig”",
    url="https://de.wikipedia.org/wiki/Essig",
    quote="Essig aus dem Handel hat meistens eine Essigsäurekonzentration von 5 % bis 6 %. Die Prozentangaben beziehen sich hier auf den "
    "Gesamtsäuregehalt in Gramm pro 100 Milliliter",
)
_GAS = Source(
    cite="Wikipedia, “Molar volume”, §Ideal gases",
    url="https://en.wikipedia.org/wiki/Molar_volume",
    quote="The molar volume of an ideal gas at 1 atmosphere of pressure is 0.022413969545014... m3/mol at 0 °C, 0.024465403697038... m3/mol at "
    "25 °C.",
)
_STUDENTS = Source(
    cite="M. Au-Yeung, K. Hou, L. Lam, A. Yong Ton, “The Effect of Acidity Levels on Eggshells”, The Expedition, University of British Columbia",
    url="https://ojs.library.ubc.ca/index.php/expedition/article/view/195647/191143",
    quote="According to Fig. 5, the time to fully dissolve egg shells took 132.75, 83.75, and 70.5 hours at vinegar concentrations of 50%, 75%, "
    "and 100%, respectively. … to ensure that each cup had a total liquid volume of 200 mL.",
)
_FRESH = Source(
    cite="Exploratorium, “Making Naked Eggs”",
    url="https://annex.exploratorium.edu/cooking/eggs/activity-naked.html",
    quote="Carefully dump out the vinegar. Put the eggs back in the container and cover them with fresh vinegar. Leave the eggs in the "
    "refrigerator for another 24 hours.",
)

#: The sources' numbers, written out again: g/mol, the shell's chalk in mol, the acid of 200 mL with 5 g in 100 mL in mol.
_CHALK, _ACID = 100.0869, 60.052
_SHELL_MOL = 6.0 * 0.95 / _CHALK
_GLASS_MOL = 10.0 / _ACID
#: The share of the acid lost in an hour, so that after 70.5 hours twice the shell's moles are used up.
_AN_HOUR = -math.log(1 - 2 * _SHELL_MOL / _GLASS_MOL) / 70.5
_STEPS = 2000


def _step(chalk: float, acid: float, hours: float) -> tuple[float, float]:
    """One small step by the middle's slope: the acid falls by its share, and half as much chalk with it."""
    used = _AN_HOUR * (acid - _AN_HOUR * acid * hours / 2) * hours
    return chalk - used / 2, acid - used


def _after_a_day() -> float:
    chalk, acid = _SHELL_MOL, _GLASS_MOL
    for _ in range(24 * _STEPS):
        chalk, acid = _step(chalk, acid, 1 / _STEPS)
    return chalk


def _hours_with_fresh_vinegar() -> float:
    chalk, acid, hours = _after_a_day(), _GLASS_MOL, 24.0
    while True:
        after, acid = _step(chalk, acid, 1 / _STEPS)
        if after <= 0:
            return hours + chalk / (chalk - after) / _STEPS
        chalk, hours = after, hours + 1 / _STEPS


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {
        "vinegar_ml": s.vinegar_ml,
        "strength": s.strength,
        "shell_g": s.shell_g,
        "change": s.change,
        "hours": s.hours,
    }


_END = engine.Setup(hours=120.0)
_MOLAR = engine.Setup(vinegar_ml=100.0, strength=6.0052)
_START = engine.Setup()
_DAY = engine.Setup(hours=24.0)
_CHANGED = engine.Setup(change="day", hours=60.0)

CASES: tuple[Case, ...] = (
    Case(
        key="calcium",
        unit="g",
        expected=lambda: 2.280,
        measured=lambda: engine.figures(_END).now.calcium_g,
        # The source rounds calcium's share of the carbonate, 0.4004, to 0.4.
        tolerance=0.002,
        sources=(_SHELL,),
        setting=_setting(_END),
    ),
    Case(
        key="litre",
        unit="g",
        # A tenth of a litre of the source's acid, 1 mol/L.
        expected=lambda: 4.95,
        measured=lambda: engine.figures(_MOLAR).takes_g,
        # The source leaves the last of the acid in balance with the chalk; the engine uses all of it, 1.1 % more.
        tolerance=0.015,
        sources=(_LITRE,),
        setting=_setting(_MOLAR),
    ),
    Case(
        key="need",
        unit="mL",
        expected=lambda: 2 * _SHELL_MOL * _ACID / 5.0 * 100,
        measured=lambda: engine.figures(_START).need_ml,
        tolerance=1e-6,
        sources=(_REACTION, _SHELL, _VINEGAR),
        setting=_setting(_START),
        derived=True,
    ),
    Case(
        key="gas",
        unit="L",
        # The source's volume at 0 °C, warmed to 20 °C.
        expected=lambda: _SHELL_MOL * 22.413969545014 * 293.15 / 273.15,
        measured=lambda: engine.figures(_END).now.gas_l,
        tolerance=1e-6,
        sources=(_REACTION, _GAS, _SHELL),
        setting=_setting(_END),
        derived=True,
    ),
    Case(
        key="day",
        unit="g",
        expected=lambda: _after_a_day() * _CHALK,
        measured=lambda: engine.figures(_DAY).now.chalk_g,
        tolerance=1e-6,
        sources=(_STUDENTS, _REACTION, _VINEGAR),
        setting=_setting(_DAY),
        derived=True,
    ),
    Case(
        key="changed",
        unit="h",
        expected=_hours_with_fresh_vinegar,
        measured=lambda: engine.figures(_CHANGED).done_h or 0.0,
        tolerance=1e-6,
        sources=(_STUDENTS, _FRESH, _REACTION),
        setting=_setting(_CHANGED),
        derived=True,
    ),
)
