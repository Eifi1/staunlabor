"""Elements for the blink of an eye, checked: what three real searches saw, with their own beams and targets (two atoms of
oganesson, sixteen of moscovium, not one of element 119); and derived: the wait for one atom of oganesson, and the chance that a
whole campaign goes by without any.

The cross-sections were worked out by the laboratories from these very counts, so the first three check the page's
reckoning, not the cross-sections. The expected values are worked from the sources' numbers, never the engine's. The page draws the
browser port (``simulate/superheavy.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import superheavy_elements as engine

_OG = (
    'Yu. Ts. Oganessian and others, "Synthesis of the isotopes of elements 118 and 116 in the 249Cf and 245Cm + 48Ca fusion '
    "reactions\", Phys. Rev. C 74, 044602 (2006), the authors' copy at OSTI"
)
_OG_URL = "https://www.osti.gov/servlets/purl/936490"
_RUN = Source(
    cite=f"{_OG}, section on the 249Cf + 48Ca reaction",
    url=_OG_URL,
    quote="The 249Cf target was irradiated by 48Ca ions for 1080 hours, with a total accumulated beam dose of 1.6×10^19 "
    "particles.",
)
_SEEN = Source(
    cite=f"{_OG}, section on the 249Cf + 48Ca reaction",
    url=_OG_URL,
    quote="In the 249Cf+48Ca experiment, with a beam energy of Elab=251 MeV, two correlated decay chains were detected (see "
    "Table II).",
)
_SHARE = Source(
    cite=f"{_OG}, section I",
    url=_OG_URL,
    quote="The transmission efficiency of the separator for Z=116 and 118 nuclei is estimated to be approximately 35%",
)
_SIGMA = Source(
    cite=f"{_OG}, Conclusions; the target's 0.34 mg/cm² in table I",
    url=_OG_URL,
    quote="The nuclei of element 118 are produced in the 3n evaporation channel of the 249Cf+48Ca complete fusion reaction "
    "with a cross section of 0.5 +1.6 −0.3 pb at E*=32.1-36.6 MeV.",
)
_MC = (
    'Yu. Ts. Oganessian and others, "First experiment at the Super Heavy Element Factory: High cross section of 288Mc in the '
    "243Am + 48Ca reaction\", Phys. Rev. C 106, L031301 (2022), the authors' copy at OSTI"
)
_MC_URL = "https://www.osti.gov/servlets/purl/1890311"
_MC_TABLE = Source(
    cite=f"{_MC}, table I",
    url=_MC_URL,
    quote="Target thickness (mg/cm2) … Beam dose × 10^18 … No. of chains 3n/2n … σ3n (pb) … 0.38 240.9 33.1–35.2 2.2 16/1 "
    "17.1 +6.3 −4.7",
)
_MC_SHARE = Source(
    cite=f"{_MC}, page 5",
    url=_MC_URL,
    quote="According to calculations [14, 15], the transmission of 60% was used for estimation of the cross sections.",
)
_119 = 'J. Khuyagbaatar and others, "Search for elements 119 and 120", Phys. Rev. C 102, 064602 (2020), the authors\' copy at OSTI'
_119_URL = "https://www.osti.gov/servlets/purl/1806438"
_119_DOSE = Source(
    cite=f"{_119}, section II",
    url=_119_URL,
    quote="A total beam dose of 3.6×10^19 particles passing the target was accumulated in two experimental campaigns, which "
    "overall resulted in about four months of irradiation.",
)
_119_LIMIT = Source(
    cite=f"{_119}, Summary",
    url=_119_URL,
    quote="This resulted in ”one event” cross-section sensitivities of 65 fb and 200 fb for the 50Ti+249Bk and 50Ti+249Cf "
    "reactions, respectively",
)
_LAW = Source(
    cite='Wikipedia, "Poisson distribution", introduction',
    url="https://en.wikipedia.org/wiki/Poisson_distribution",
    quote="Under a Poisson distribution with the expectation of λ events in a given interval, the probability of k events "
    "in the same interval is: λ^k e^(−λ) / k!.",
)


def _setting(element: str, beam: float, days: int) -> dict[str, float | str]:
    return {"element": element, "beam": beam, "days": days, "seed": engine.Setup().seed}


def _whole(element: str, beam: float, days: int) -> engine.SearchFigures:
    return engine.figures(engine.Setup(element=element, beam=beam, days=days), days)


def _og_ions() -> float:
    """The ions for one atom of oganesson, by hand: one over nuclei per cm² × 0.5 pb × 35 %."""
    nuclei = 0.34e-3 / 249 * 6.02214076e23
    return 1 / (nuclei * 0.5e-36 * 0.35)


CASES: tuple[Case, ...] = (
    Case(
        key="oganesson",
        unit="",
        # 46 days at 4·10^12 a second are the paper's 1.6·10^19 ions.
        expected=lambda: 2.0,
        measured=lambda: _whole("oganesson", 4.0, 46).expected,
        # A whole number of atoms against an average.
        tolerance=0.2,
        sources=(_SEEN, _RUN),
        setting=_setting("oganesson", 4.0, 46),
    ),
    Case(
        key="moscovium",
        unit="",
        # 10 days at 2.5·10^12 a second are the paper's 2.2·10^18 ions.
        expected=lambda: 16.0,
        measured=lambda: _whole("moscovium", 2.5, 10).expected,
        # Sixteen counted atoms are uncertain by four, and the page counts no losses in the detector.
        tolerance=0.35,
        sources=(_MC_TABLE, _MC_SHARE),
        setting=_setting("moscovium", 2.5, 10),
    ),
    Case(
        key="limit",
        unit="",
        # 104 days at 4·10^12 a second are the paper's 3.6·10^19 ions.
        expected=lambda: 1.0,
        measured=lambda: _whole("unknown", 4.0, 104).expected,
        # The target's berkelium is averaged over the months, and the losses in the detector are left out.
        tolerance=0.2,
        sources=(_119_LIMIT, _119_DOSE),
        setting=_setting("unknown", 4.0, 104),
    ),
    Case(
        key="wait",
        unit="d",
        expected=lambda: _og_ions() / 4e12 / 86400,
        measured=lambda: _whole("oganesson", 4.0, 100).wait_days,
        tolerance=1e-9,
        sources=(_SIGMA, _SHARE),
        derived=True,
        setting=_setting("oganesson", 4.0, 100),
    ),
    Case(
        key="none",
        unit="",
        expected=lambda: math.exp(-46 * 86400 * 4e12 / _og_ions()),
        measured=lambda: _whole("oganesson", 4.0, 46).none_share,
        tolerance=1e-9,
        sources=(_LAW, _SIGMA),
        derived=True,
        setting=_setting("oganesson", 4.0, 46),
    ),
)
