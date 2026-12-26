"""Sauerkraut, checked: how fast the others double without acid; the pH of a measured barrel after two and four days; and derived, the
pace of the early lactic bacteria by hand, the acid at which the others stop, and the acid at which the late ones stop.

Read on 2026-12-26: Presser, Ross and Ratkowsky (1998); Wijtzes's and Zwietering's theses (Wageningen 1996 and 1993);
Wolkers-Rooijackers, Thomas and Nout (2013); de J. C. Munanga et al. (2016).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lactic_ferment as engine

_PRESSER = "K. A. Presser, T. Ross, D. A. Ratkowsky, Appl. Environ. Microbiol. 64 (1998) 1773"
_PRESSER_URL = "https://pmc.ncbi.nlm.nih.gov/articles/PMC106229/"

_GENERATION = Source(
    cite=f"{_PRESSER}, 'Culture preparation'",
    url=_PRESSER_URL,
    quote="the generation time of E. coli at 15°C is approximately 120 min",
)
_LIMITS = Source(
    cite=f"{_PRESSER}, 'Modelling'",
    url=_PRESSER_URL,
    quote="T min = 4.0; a w min = 0.934; pH min = 3.90; D min = 823.4; and U min = 10.7.",
)
_PK = Source(
    cite=f"{_PRESSER}, 'Model development'",
    url=_PRESSER_URL,
    quote="pK a is the acid dissociation constant (which for lactic acid is 3.86 [6])",
)
_SALTED = Source(
    cite=f"{_PRESSER}, 'Water activity growth/no growth experiment'",
    url=_PRESSER_URL,
    quote="NaCl … was added at the following concentrations: 7, 5.25, 3.5, and 2% (wt/vol) for water activities of 0.955, 0.965, "
    "0.975, and 0.985, respectively, in nutrient broth.",
)
_CURVATUS = Source(
    cite="T. Wijtzes, 'Modelling the microbial quality and safety of foods', PhD thesis, Wageningen, 1996, chapter 3, table 2, p. 48",
    url="https://publications.tno.nl/publication/34626984/wUGrLw/wijtzes-1996-modelling.pdf",
    quote="Tmin (°C) -3.32 … pHmin 4.23 … pHmax 9.53 … aw,min 0.926",
)
_BARREL = Source(
    cite="J. C. M. Wolkers-Rooijackers, S. M. Thomas, M. J. R. Nout, LWT 54 (2013) 383, table 3, treatment A (15 g/kg NaCl, 12 °C)",
    url="https://edepot.wur.nl/291541",
    quote="pH … 2 [d] 4.5 … 4 [d] 4.1 … 9 [d] 3.9 … 37 [d] 3.6",
)
_PLANTARUM = Source(
    cite="B. de J. C. Munanga et al., Microorganisms 4 (2016) 44, section 3.2",
    url="https://doi.org/10.3390/microorganisms4040044",
    quote="acid tolerant (pHmin = 3.2) with a minimum inhibitory concentration (MIC) of undissociated lactic acid of 35.6 mM",
)

_PAGE = engine.Crock()
_COLD = engine.Crock(10.0, 3.5, 5.0)
_CELLAR = engine.Crock(12.0, 1.5, 5.0)
_WARM = engine.Crock(28.0, 2.0, 5.0)
_ONLY_SALT = engine.Crock(15.0, 0.0, 5.0, lactic=False)


def _setting(crock: engine.Crock, day: float) -> dict[str, float | str]:
    return {
        "temp_c": crock.temp_c,
        "salt_pct": crock.salt_pct,
        "start_log": crock.start_log,
        "lactic": 1.0 if crock.lactic else 0.0,
        "day": day,
    }


def _at(crock: engine.Crock, day: float) -> engine.Moment:
    return engine.course(crock)[round(48 * day)]


def _acid_with(free_mm: float) -> float:
    """The lactic acid, g/L, of which ``free_mm`` is undissociated: the juice, pH 6, takes up 25 mmol/L for a step of pH."""
    low, high = 3.0, 6.0
    for _ in range(60):
        ph = (low + high) / 2
        low, high = (ph, high) if free_mm * 10 ** (ph - 3.86) < 25 * (6 - ph) else (low, ph)
    return (free_mm + 25 * (6 - high)) * 90.08 / 1000


def _stop_acid() -> float:
    stop = engine.stop(_PAGE)
    return stop.acid_g_l if stop else math.nan


CASES: tuple[Case, ...] = (
    Case(
        key="double",
        unit="min",
        expected=lambda: 120.0,
        measured=lambda: 1440 / _at(_ONLY_SALT, 0).others_a_day,
        # The page starts at pH 6, which costs the bacteria 0.8 % of their pace.
        tolerance=0.01,
        sources=(_GENERATION,),
        setting=_setting(_ONLY_SALT, 0),
    ),
    Case(
        key="barrel2",
        unit="",
        expected=lambda: 4.5,
        measured=lambda: _at(_CELLAR, 2).ph,
        # A real barrel against three species from the laboratory: 0.2 of pH apart.
        tolerance=0.06,
        sources=(_BARREL,),
        setting=_setting(_CELLAR, 2),
    ),
    Case(
        key="barrel4",
        unit="",
        expected=lambda: 4.1,
        measured=lambda: _at(_CELLAR, 4).ph,
        tolerance=0.06,
        sources=(_BARREL,),
        setting=_setting(_CELLAR, 4),
    ),
    Case(
        key="early",
        unit="",
        # 0.00235 · 0.050 · 1.77 · 3.53 · 13.32² = 0.1303 an hour, 4.51 doublings a day.
        expected=lambda: 2.35e-3 * (0.976 - 0.926) * (6 - 4.23) * (9.53 - 6) * (10 + 3.32) ** 2 * 24 / math.log(2),
        measured=lambda: _at(_COLD, 0).early_a_day,
        tolerance=1e-9,
        sources=(_CURVATUS, _SALTED),
        derived=True,
        setting=_setting(_COLD, 0),
    ),
    Case(
        key="stop",
        unit="g/L",
        expected=lambda: _acid_with(10.7),
        measured=_stop_acid,
        # The page looks every half hour and goes between by proportion.
        tolerance=1e-3,
        sources=(_LIMITS, _PK),
        derived=True,
        setting=_setting(_PAGE, 1.25),
    ),
    Case(
        key="end",
        unit="g/L",
        expected=lambda: _acid_with(35.59),
        measured=lambda: _at(_WARM, 14).acid_g_l,
        tolerance=1e-6,
        sources=(_PLANTARUM, _PK),
        derived=True,
        setting=_setting(_WARM, 14),
    ),
)
