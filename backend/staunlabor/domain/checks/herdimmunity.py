"""Protected without a jab, checked: the threshold for measles, and for the seasonal flu on top of the immunity there is; how many unprotected people an ill person meets at
95 % vaccinated, and the threshold once the unprotected live close together (S. A. Truelove et al. 2019); how many a wave reaches among
people who all meet alike, against the final size of the SIR model; and measles at its most contagious against the World Health
Organization's 95 %.

What is measured is the engine's :func:`threshold`, :func:`reproduction` and :func:`hundred`, which the browser port
(``simulate/herdimmunity.ts``) is held to. The flu's 1.3 is Chowell et al.'s ``R_p``, measured among people partly immune; the 23 % for it is
Wikipedia's table's, which files the number under ``R₀``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import herd_immunity as engine

_TRUELOVE = Source(
    cite="S. A. Truelove et al., “Characterizing the impact of spatial clustering of susceptibility for measles elimination”, Vaccine 37, "
    "732–741 (2019), abstract",
    url="https://doi.org/10.1016/j.vaccine.2018.12.012",
    quote="For measles, assuming R0 = 15 and 95% population immunity, adjustment for high clustering of susceptibility increases R from "
    "0.75 to 1.29, Vc from 93% to 96%, and outbreak probability after a single introduction from <1% to 23%.",
)
_FINE = Source(
    cite="P. Fine, K. Eames, D. L. Heymann, “‘Herd Immunity’: A Rough Guide”, Clinical Infectious Diseases 52, 911–916 (2011), figure 2",
    url="https://doi.org/10.1093/cid/cir007",
    quote="Simple threshold concept of herd immunity. A, Relationship between the herd immunity threshold, (R0 – 1)/R0 = 1 – 1/R0, and "
    "basic reproduction number, R0, in a randomly mixing homogeneous population.",
)
_FLU = Source(
    cite="G. Chowell, M. A. Miller, C. Viboud, “Seasonal influenza in the United States, France, and Australia: transmission and prospects "
    "for control”, Epidemiology and Infection 136, 852–864 (2008), Methods and Discussion",
    url="https://doi.org/10.1017/S0950268807009144",
    quote="In the case of seasonal influenza epidemics, R0 cannot be estimated due to partial immunity in individuals infected in previous "
    "years with antigenically related strains, and annual vaccination of a fraction of the high-risk population. However, we can estimate "
    "a different reproduction number, Rp, which measures the transmissibility at the beginning of an epidemic in a partially immune "
    "population. … We found an average Rp of 1·3 (95% CI 1·2–1·4) across influenza seasons and countries",
)
_FLU_TABLE = Source(
    cite="Wikipedia, “Basic reproduction number”, table “Values of R0 and herd immunity thresholds (HITs) of contagious diseases prior to "
    "intervention”, after G. Chowell, M. A. Miller, C. Viboud, Epidemiology and Infection 136, 852–864 (2008)",
    url="https://en.wikipedia.org/wiki/Basic_reproduction_number",
    quote="The reproduction number across influenza seasons and countries lied in the range 0.9–2.0 with an overall mean of 1.3, and 95% "
    "confidence interval (CI) 1.2–1.4. … Influenza (seasonal strains) … 1.3 (1.2–1.4) … 23% (17–29%)",
)
_FINAL = Source(
    cite="Wikipedia, “Compartmental models (epidemiology)”, §The SIR model without birth and death",
    url="https://en.wikipedia.org/wiki/Compartmental_models_(epidemiology)",
    quote="s∞ = 1 − r∞ = s₀ e^{−R₀(r∞ − r₀)} (note that the infectious compartment empties in this limit).",
)
_WHO = Source(
    cite="World Health Organization, “Measles deaths down 88% since 2000, but cases surge”, 28 November 2025",
    url="https://www.who.int/news/item/28-11-2025-measles-deaths-down-88--since-2000--but-cases-surge",
    quote="According to WHO guidance, at least 95% coverage with two measles vaccine doses is required to stop transmission and protect "
    "communities from outbreaks.",
)

_ALIKE = engine.Setup(r0=2.0, vaccinated=0.0, meet="anyone")


def _final_by_hand() -> float:
    """``r = 1 − e^(−2r)``, put into itself until it stands still: 0.7968."""
    share = 1.0
    for _ in range(200):
        share = 1 - math.exp(-2 * share)
    return share


def _wave() -> float:
    """The mean share who fell ill in those of the hundred outbreaks that reached more than a tenth: the formula knows no wave that dies
    out by chance with its first few."""
    sizes = [size for size in engine.hundred(_ALIKE, engine.town(0.0, 0.0)) if size > engine.PEOPLE / 10]
    return sum(sizes) / len(sizes) / engine.PEOPLE


def _met() -> float:
    setup = engine.Setup(vaccinated=0.95, meet="anyone")
    return engine.reproduction(setup, engine.town(setup.vaccinated, setup.clustered))


CASES: tuple[Case, ...] = (
    Case(
        key="measles",
        unit="",
        expected=lambda: 0.93,
        measured=lambda: engine.threshold(engine.MEASLES_R0),
        # 14/15 = 0.9333, given as 93 %.
        tolerance=0.005,
        sources=(_TRUELOVE, _FINE),
        setting={"r0": 15, "vaccinated": 0.94, "clustered": 0},
    ),
    Case(
        key="flu",
        unit="",
        expected=lambda: 0.23,
        measured=lambda: engine.threshold(engine.FLU_R0),
        # 0.3/1.3 = 0.2308, given as 23 %: of those still unprotected, since 1.3 was measured among people partly immune.
        tolerance=0.005,
        sources=(_FLU, _FLU_TABLE, _FINE),
        setting={"r0": 1.3, "vaccinated": 0.24, "clustered": 0},
    ),
    Case(
        key="met",
        unit="",
        expected=lambda: 0.75,
        measured=_met,
        # Nobody meets themselves: 79 of 1599 others are unprotected, not 80 of 1600; 1.2 % off.
        tolerance=0.02,
        sources=(_TRUELOVE,),
        setting={"r0": 15, "vaccinated": 0.95, "clustered": 0, "meet": "anyone"},
    ),
    Case(
        key="clusters",
        unit="",
        expected=lambda: 0.96,
        # The clustering factor is the source's own: 1.29 against 0.75.
        measured=lambda: engine.threshold(engine.MEASLES_R0, 1.29 / 0.75),
        tolerance=0.005,
        sources=(_TRUELOVE,),
        setting={},
    ),
    Case(
        key="wave",
        unit="",
        expected=_final_by_hand,
        measured=_wave,
        # Eighty-one outbreaks drawn by lot: their mean scatters by a few thousandths.
        tolerance=0.01,
        sources=(_FINAL,),
        setting={"r0": 2, "vaccinated": 0, "clustered": 0, "meet": "anyone"},
    ),
    Case(
        key="who",
        unit="",
        expected=lambda: 0.95,
        measured=lambda: engine.threshold(engine.MEASLES_RANGE[1]),
        # 17/18 = 0.944: the target is a round number just above the highest threshold.
        tolerance=0.01,
        sources=(_WHO,),
        setting={"r0": 18, "vaccinated": 0.95, "clustered": 0},
    ),
)
