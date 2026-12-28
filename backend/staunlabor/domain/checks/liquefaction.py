"""The ground that turns to soup, checked: the load on the grains and the shear of an even cycle at Kawagishi-cho, and the shear at Niigata's
Old Town, against Idriss and Boulanger's table of real places; the factor of safety at Kawagishi-cho, worked by hand from their curve and
their table's rounded factors (derived); the cycles after which the water carries half of the grains' load, against Seed, Martin and Lysmer's
curve; and how far the empty shaft floats up, against Archimedes worked by hand (derived).

The task named three Wikipedia articles; only the shear's formula and the floating manholes are theirs. The model comes from two reports of the
University of California, Davis, read as its own PDFs. Seed, Martin and Lysmer's report of 1975 was not reached: their curve is quoted from
Hubler, Athanasopoulos-Zekkos and Zekkos (2023).

No time loop: the page draws the browser port (``simulate/liquefaction.ts``), held to this engine by ``simulate/cases``. The expected values are
the sources' figures, or their formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import soil_liquefaction as engine

_URL_2010 = "https://faculty.engineering.ucdavis.edu/boulanger/wp-content/uploads/sites/71/2014/09/Idriss_Boulanger_SPT_Liquefaction_CGM-10-02.pdf"
_CITE_2010 = "I. M. Idriss, R. W. Boulanger, “SPT-based liquefaction triggering procedures”, UCD/CGM-10/02 (2010)"
_URL_WIKI = "https://en.wikipedia.org/wiki/Soil_liquefaction"

_KAWAGISHI = Source(
    cite=f"{_CITE_2010}, Table 3.1",
    url=_URL_2010,
    quote="1964 M=7.6 Niigata earthquake - June 16 … Kawagishi-cho … M 7.6 … amax (g) 0.162 … Liq? Yes … Avg depth (m) 3.8 … Depth GWT (m) 2.0 … "
    "σv (kPa) 71 … σ'v (kPa) 53 … (N1)60cs 6.8 … rd 0.98 … Kσ 1.05 … MSF 0.97 … CSR 0.136",
)
_OLD_TOWN = Source(
    cite=f"{_CITE_2010}, Table 3.1",
    url=_URL_2010,
    quote="1964 M=7.6 Niigata earthquake - June 16 … Old Town -1 … M 7.6 … amax (g) 0.18 … Liq? No … Avg depth (m) 7.0 … Depth GWT (m) 1.8 … "
    "σv (kPa) 132 … σ'v (kPa) 81 … (N1)60cs 22.7 … rd 0.94 … Kσ 1.03 … MSF 0.97 … CSR 0.179",
)
_WEIGHTS = Source(
    cite=f"{_CITE_2010}, appendix C, Kawagishi-cho",
    url=_URL_2010,
    quote="Compute representative values given the above average (N1)60cs: 3.8 2.0 71 53 4.5 6.8 … γtot above water table 18.1, γtot below water "
    "table 19.6",
)
_TERZAGHI = Source(
    cite="Wikipedia, “Effective stress”, §Description",
    url="https://en.wikipedia.org/wiki/Effective_stress",
    quote="The effective stress (σ′) acting on a soil is calculated from the total normal stress (σ) and pore water pressure (u) according to: "
    "σ′ = σ − u",
)
_CSR = Source(
    cite="Wikipedia, “Soil liquefaction”, §Liquefaction potential: simplified empirical analysis",
    url=_URL_WIKI,
    quote="The earthquake load, measured as cyclic stress ratio CSR = τav/σ'v = 0,65 (amax/g)(σv/σ'v) rd",
)
_CRR = Source(
    cite=f"{_CITE_2010}, eq. (2.13)",
    url=_URL_2010,
    quote="The correlation between the cyclic resistance ratio (CRR) adjusted to M = 7.5 and σ'v = 1 atm and the equivalent clean sand (N1)60cs "
    "value for cohesionless soils … is expressed as, CRR(M=7.5, σ'v=1atm) = exp((N1)60cs/14.1 + ((N1)60cs/126)² − ((N1)60cs/23.6)³ + "
    "((N1)60cs/25.4)⁴ − 2.8)",
)
_SEED = Source(
    cite="J. F. Hubler, A. Athanasopoulos-Zekkos, D. Zekkos, J. Geotech. Geoenviron. Eng. 149(2), 04022130 (2023), eq. (1), after Seed, Martin "
    "and Lysmer (1975)",
    url="https://par.nsf.gov/servlets/purl/10447873",
    quote="ru = 1/2 + (1/π) arcsin[2 × (N/NL)^(1/α) − 1] where α is an empirical constant that is a function of the soil properties and test "
    "conditions. An α value of 0.70 was found to best fit the sand data in Seed et al. (1975).",
)
_FLOATS = Source(
    cite="Wikipedia, “Soil liquefaction”, §Effects",
    url=_URL_WIKI,
    quote="Buried tanks and manholes may float in the liquefied soil due to buoyancy.",
)
_ARCHIMEDES = Source(
    cite="Wikipedia, “Soil liquefaction”, §Quicksand",
    url=_URL_WIKI,
    quote="Objects in the liquefied sand sink to the level at which the weight of the object is equal to the weight of the displaced sand/water mix "
    "and the object floats due to its buoyancy.",
)

_HALF_CYCLES = 3.9156
_OLD = engine.Setup(accel_g=0.18, magnitude=7.6, water_m=1.8, blows=22.7, depth_m=7.0)
_HIGH_WATER = engine.Setup(water_m=0.5)


def _setting(s: engine.Setup, cycles: float) -> dict[str, float | str]:
    return {
        "accel_g": s.accel_g,
        "magnitude": s.magnitude,
        "water_m": s.water_m,
        "blows": s.blows,
        "depth_m": s.depth_m,
        "cycles": cycles,
    }


def _safety_by_hand() -> float:
    """The curve at 6.8 blows, times the table's factors for the length and the load, over its shear."""
    strength = math.exp(6.8 / 14.1 + (6.8 / 126) ** 2 - (6.8 / 23.6) ** 3 + (6.8 / 25.4) ** 4 - 2.8)
    return strength * 0.97 * 1.05 / 0.136


def _rise_by_hand() -> float:
    """36 kPa under the shaft's foot: 9.05 from half a metre of damp sand, the rest from wet sand of 19.6 kN a cubic metre."""
    return 3.0 - (0.5 + (12.0 * 3.0 - 18.1 * 0.5) / 19.6)


CASES: tuple[Case, ...] = (
    Case(
        key="grains",
        unit="kPa",
        expected=lambda: 53.0,
        measured=lambda: engine.figures(engine.Setup(), 0).grains_kpa,
        # The table rounds to whole kPa and the depths to 0.1 m, which alone is 1 kPa.
        tolerance=0.02,
        sources=(_KAWAGISHI, _WEIGHTS, _TERZAGHI),
        setting=_setting(engine.Setup(), 0),
    ),
    Case(
        key="shear",
        unit="",
        expected=lambda: 0.136,
        measured=lambda: engine.figures(engine.Setup(), 0).shear,
        # Three digits in the table.
        tolerance=0.005,
        sources=(_KAWAGISHI, _CSR),
        setting=_setting(engine.Setup(), 0),
    ),
    Case(
        key="old_town",
        unit="",
        expected=lambda: 0.179,
        measured=lambda: engine.figures(_OLD, 0).shear,
        # The table's loads there come from a borehole of its own, 132 and 81 kPa.
        tolerance=0.02,
        sources=(_OLD_TOWN, _CSR),
        setting=_setting(_OLD, 0),
    ),
    Case(
        key="safety",
        unit="",
        expected=_safety_by_hand,
        measured=lambda: engine.figures(engine.Setup(), 0).safety or 0.0,
        # The table's three factors are rounded to two and three digits.
        tolerance=0.01,
        sources=(_CRR, _KAWAGISHI),
        derived=True,
        setting=_setting(engine.Setup(), 0),
    ),
    Case(
        key="half",
        unit="",
        # The sine's middle: (N/N_L)^(1/0.7) = 1/2, so N = 0.6156 · 6.361.
        expected=lambda: 0.5,
        measured=lambda: engine.figures(engine.Setup(), _HALF_CYCLES).share,
        # The setting's cycles are rounded to four decimals.
        tolerance=1e-4,
        sources=(_SEED,),
        setting=_setting(engine.Setup(), _HALF_CYCLES),
    ),
    Case(
        key="shaft",
        unit="m",
        expected=_rise_by_hand,
        measured=lambda: engine.figures(_HIGH_WATER, 60).rise_m,
        tolerance=1e-9,
        sources=(_ARCHIMEDES, _FLOATS),
        derived=True,
        setting=_setting(_HIGH_WATER, 60),
    ),
)
