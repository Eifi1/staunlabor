"""The gas in the cellar, checked: UNSCEAR's model masonry house, 56 Bq/m³ at one
air change an hour; a Finnish masonry house's 180 at half an air change; a cellar
in Kazakhstan aired by a fan, against the readings in its authors' figure; radon's
half-life in a cellar nothing enters or leaves; the month until a sealed cellar is
full, against Bateman's equation for radium and radon (derived); and bismuth-214
after three hours, against his formula for a chain of five (derived).

The task's references were written from memory. The half-lives named there, 3.10,
27.1 and 19.9 minutes and 22 years, are older ones: LNHB's evaluations have 3.071,
26.916 and 19.8 minutes and 22.23 years. The Finnish and Kazakh values are
measured or fitted, so those two cases are held to a tolerance of a few percent
and of a fifth; the paper's figure was read off by eye, its last three points at
320 to 345 Bq/m³, and its authors took the inflow from the same curve.

There is no time loop: the page draws the browser port (``simulate/radon.ts``),
held to this engine by ``engine-cases.json``. The expected values are the sources'
numbers, or Bateman's sums worked here with radium as the first station, never the
engine's balance with an inflow.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import decay_chain as engine

_URL_UN = "https://www.unscear.org/unscear/uploads/documents/publications/UNSCEAR_2000_Annex-B.pdf"
_CITE_UN = "UNSCEAR 2000 Report, vol. I, Annex B: Exposures from natural radiation sources"
_URL_BATEMAN = "https://en.wikipedia.org/wiki/Bateman_equation"
_CITE_LNHB = "LNE–LNHB/CEA, Table de Radionucléides"

_ENTRY = Source(
    cite=f"{_CITE_UN}, Table 22",
    url=_URL_UN,
    quote="Representative radon entry rates of the model masonry house … Radon entry rate (Bq m⁻³ h⁻¹) … "
    "Outdoor air, Infiltration 10 … Total 56",
)
_HOUSES = Source(
    cite=f"{_CITE_UN}, Table 23",
    url=_URL_UN,
    quote="Representative radon entry rates in low-rise residential houses in Finland compared to the model masonry "
    "house … Masonry house: Outdoor air, Infiltration 3 (3) … Total 90 (100) … c Radon concentration indoors "
    "180 Bq m⁻³; air exchange rate 0.5 h⁻¹. d Radon concentration indoors 56 Bq m⁻³; air exchange rate 1.0 h⁻¹.",
)
_OUTSIDE = Source(
    cite=f"{_CITE_UN}, §121",
    url=_URL_UN,
    quote="Recent results of radon measurements outdoors tend to confirm the estimates of typical outdoor ²²²Rn and "
    "²²⁰Rn concentrations made in the UNSCEAR 1993 Report of 10 Bq m⁻³ for each",
)
_BASEMENT = Source(
    cite="S. Spotar, N. Ibrayev, A. Uyzbayeva, J. Atabayev, Int. J. Environ. Res. Public Health 15 (2018) 2826, §5 "
    "and Figure 5",
    url="https://doi.org/10.3390/ijerph15122826",
    quote="Figure 5 shows the typical result of the measurement of the radon concentration vs. time under impact of "
    "the induced forced ventilation; the experiments were accomplished in the basement room in the Kostanay region of "
    "Kazakhstan. The application of a procedure based on Equation (1) to this data yields the estimation of the radon "
    "entry rate S ≈ 300 Bq∙m⁻³h⁻¹. … Change of the radon concentration in the basement with time upon activation of "
    "the ventilation of λ = 0.8 h⁻¹.",
)
_RADON = Source(
    cite=f"{_CITE_LNHB}: Rn-222 (2010), §2",
    url="https://www.lnhb.fr/nuclides/Rn-222_tables.pdf",
    quote="T1/2(²²²Rn): 3,8232 (8) d. T1/2(²¹⁸Po): 3,071 (22) min.",
)
_RADIUM = Source(
    cite=f"{_CITE_LNHB}: Ra-226, §2",
    url="https://www.lnhb.fr/nuclides/Ra-226_tables.pdf",
    quote="T1/2(²²⁶Ra): 1600 (7) a. T1/2(²²²Rn): 3,8232 (8) d.",
)
_CHILDREN = Source(
    cite=f"{_CITE_LNHB}: Pb-214, §2",
    url="https://www.lnhb.fr/nuclides/Pb-214_tables.pdf",
    quote="T1/2(²¹⁴Pb): 26,916 (44) min. T1/2(²¹⁴Bi): 19,8 (1) min.",
)
_BATEMAN_TWO = Source(
    cite="Wikipedia, “Bateman equation”",
    url=_URL_BATEMAN,
    quote="Which gives the following formula for activity of isotope B (by substituting A = λN): "
    "A_B = λ_B/(λ_B − λ_A) · A_A0 · (e^(−λ_A t) − e^(−λ_B t))",
)
_BATEMAN_ALL = Source(
    cite="Wikipedia, “Bateman equation”",
    url=_URL_BATEMAN,
    quote="Bateman found a general explicit formula for the amounts by taking the Laplace transform of the variables. "
    "N_n(t) = N_1(0) × (∏_{i=1}^{n−1} λ_i) × Σ_{i=1}^{n} e^(−λ_i t)/∏_{j=1, j≠i}^{n} (λ_j − λ_i)",
)

#: The sources' half-lives, written out again by hand, in hours: radium-226, radon-222,
#: polonium-218, lead-214, bismuth-214.
_HALF_H = (1600 * 365.2422 * 24, 3.8232 * 24, 3.071 / 60, 26.916 / 60, 19.8 / 60)
_LAMBDA = tuple(math.log(2) / half for half in _HALF_H)
_OUT = 10.0
#: The page's cellar: what enters UNSCEAR's model house without the outdoor air.
_HOUSE = 56.0 - 10.0
#: The Finnish masonry house likewise.
_FINNISH = 90.0 - 3.0
#: The last three points of the Kazakh figure, read off by eye.
_READ_OFF = 330.0


def _activity(rates: tuple[float, ...], first: float, hours: float) -> float:
    """The last station's activity, Bateman's formula times its own rate, from the
    first station's activity ``first`` and nothing else at the start."""
    fading = 0.0
    for i, own in enumerate(rates):
        fading += math.exp(-own * hours) / math.prod(other - own for j, other in enumerate(rates) if j != i)
    return first * math.prod(rates[1:]) * fading


def _sealed(stations: int, hours: float) -> float:
    """The activity of radon (2) or of a later station in a sealed cellar: what radium
    makes that brings in the page's inflow, and what the outdoor air's radon has become."""
    radium = _HOUSE / _LAMBDA[1]
    from_ground = _activity(_LAMBDA[:stations], radium, hours)
    from_outdoors = _activity(_LAMBDA[1:stations], _OUT, hours)
    return from_ground + from_outdoors


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's cellar after a month, and what the case changes."""
    out: dict[str, float | str] = {"inflow_bq_m3_h": _HOUSE, "air_per_h": 0.1, "days": 30.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="house",
        unit="Bq/m³",
        # 56 Bq/(m³·h) at one air change an hour: 56 Bq/m³.
        expected=lambda: 56.0,
        measured=lambda: engine.figures(engine.Cellar(air_per_h=1.0, days=30.0)).radon,
        # The report leaves radon's own decay out, 0.0076 of an air change: 0.75 %.
        tolerance=0.01,
        sources=(_ENTRY, _HOUSES, _OUTSIDE),
        setting=_setting(air_per_h=1.0),
    ),
    Case(
        key="finland",
        unit="Bq/m³",
        # 90 Bq/(m³·h) at half an air change: 180 Bq/m³.
        expected=lambda: 180.0,
        measured=lambda: engine.figures(engine.Cellar(_FINNISH, 0.5, 30.0)).radon,
        # The outdoor air there brings 3 instead of the page's 5, the decay takes 1.5 %.
        tolerance=0.02,
        sources=(_HOUSES,),
        setting=_setting(inflow_bq_m3_h=_FINNISH, air_per_h=0.5),
    ),
    Case(
        key="basement",
        unit="Bq/m³",
        expected=lambda: _READ_OFF,
        measured=lambda: engine.figures(engine.Cellar(300.0, 0.8, 0.5)).radon,
        # A measured room, its points read off a figure, its inflow fitted to them: a fifth.
        tolerance=0.2,
        sources=(_BASEMENT, _OUTSIDE),
        setting=_setting(inflow_bq_m3_h=300.0, air_per_h=0.8, days=0.5),
    ),
    Case(
        key="half_life",
        unit="Bq/m³",
        # Half of the outdoor air's 10 Bq/m³ after one half-life.
        expected=lambda: _OUT / 2,
        measured=lambda: engine.figures(engine.Cellar(0.0, 0.0, 3.8232)).radon,
        # Two to the minus one, by an exponential: rounding only.
        tolerance=1e-9,
        sources=(_RADON, _OUTSIDE),
        setting=_setting(inflow_bq_m3_h=0.0, air_per_h=0.0, days=3.8232),
    ),
    Case(
        key="month",
        unit="Bq/m³",
        # 46/λ = 6089 Bq/m³ of radium's making, 99.57 % of it there after 30 days: 6062.8.
        expected=lambda: _sealed(2, 30 * 24.0),
        measured=lambda: engine.figures(engine.Cellar(air_per_h=0.0, days=30.0)).radon,
        # The page's inflow never tires; radium loses 4 parts in 100,000 in a month.
        tolerance=1e-4,
        sources=(_BATEMAN_TWO, _RADON, _RADIUM),
        derived=True,
        setting=_setting(air_per_h=0.0),
    ),
    Case(
        key="chain",
        unit="Bq/m³",
        # Bismuth-214 after three hours, the fifth station from radium on: 92.9 Bq/m³ beside radon's 146.2.
        expected=lambda: _sealed(5, 3.0),
        measured=lambda: engine.figures(engine.Cellar(air_per_h=0.0, days=0.125)).bismuth,
        # The same sums by another road: radium's decay in three hours and rounding.
        tolerance=1e-6,
        sources=(_BATEMAN_ALL, _RADON, _CHILDREN),
        derived=True,
        setting=_setting(air_per_h=0.0, days=0.125),
    ),
)
