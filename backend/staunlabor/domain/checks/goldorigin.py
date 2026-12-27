"""Where gold comes from, checked: 197 nucleons end as gold, 198 as platinum when the neutrons came fast (mercury stands in
its shadow); the fast way's gold waits at the closed shell of 126 neutrons; the share of gold that came slowly, against a
model of the whole galaxy; and, derived, the wait for a neutron in an old star and the fork at platinum-197.

Expected values are the sources' numbers and formulas worked by hand, never the engine's. The abundances are those Prantzos
and others print from Lodders and others (2009), which was not opened itself.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import element_origin as engine

_PRANTZOS_CITE = (
    "N. Prantzos, C. Abia, S. Cristallo, M. Limongi and A. Chieffi, “Chemical evolution with rotating massive star yields "
    "II. A new assessment of the solar s- and r- process components”, arXiv 1911.02545 (2019)"
)
_PRANTZOS_URL = "https://arxiv.org/abs/1911.02545"
_NUBASE_CITE = "NUBASE2020, F. G. Kondev and others, Chinese Physics C 45, 030001 (2021), data file nubase_4.mas20"
_NUBASE_URL = "https://www-nds.iaea.org/amdc/ame2020/nubase_4.mas20.txt"

_GOLD = Source(
    cite=_NUBASE_CITE,
    url=_NUBASE_URL,
    quote="197Pt […] 19.8915 h […] B-=100; 197Au […] stbl […] IS=100; 197Hg […] 64.93 h […] EC=100",
)
_PLATINUM = Source(
    cite=_NUBASE_CITE,
    url=_NUBASE_URL,
    quote="197Pt […] 19.8915 h […] B-=100; 198Pt […] stbl […] IS=7.356; 198Au […] 2.69464 d […] B-=100; 198Hg […] stbl",
)
_SHADOW = Source(
    cite=f"{_PRANTZOS_CITE}, § 3.1",
    url=_PRANTZOS_URL,
    quote="we tentatively identify as s-only any nucleus with atomic number Z for which a stable isobar with atomic number "
    "Z-1 (or Z-2) exists: that isobar shields the nucleus from any r-process contribution",
)
_TIMES = Source(
    cite=f"{_PRANTZOS_CITE}, § 1",
    url=_PRANTZOS_URL,
    quote="The former (slow) would occur on timescales long with respect to the lifetimes of radioactive nuclei along the "
    "neutron path, i.e. tens to thousands of years, as a result of low neutron densities Nn ∼10⁶ ÷ 10⁷ cm⁻³",
)
_SHELLS = Source(
    cite="J. J. Cowan and others, “Origin of the heaviest elements: the rapid neutron-capture process”, arXiv 1901.01410",
    url="https://arxiv.org/abs/1901.01410",
    quote="abundance maxima will occur at the top end of the kinks in the r-process path at neutron shell closures N = 50, "
    "82, 126",
)
_STEADY = Source(
    cite=f"{_PRANTZOS_CITE}, § 1 and table 3",
    url=_PRANTZOS_URL,
    quote="leading to a constant product, σA NA, of neutron cross section and s-process abundance […] 79 197 Au 1.95E-01 "
    "[…] 80 198 Hg 4.60E-02",
)
_KADONIS = Source(
    cite="KADoNiS, Karlsruhe Astrophysical Database of Nucleosynthesis in Stars, 198Hg (the same for 197Au)",
    url="https://exp-astro.de/kadonis1.0/selementquery.php?isotope=198Hg",
    quote="Recommended MACS30 (Maxwellian Averaged Cross Section @ 30keV) […] Total MACS at 30keV: 173 ± 15 mb",
)
_BISTERZO = Source(
    cite="S. Bisterzo, C. Travaglio, R. Gallino, M. Wiescher and F. Käppeler, “Galactic chemical evolution and solar "
    "s-process abundances: dependence on the ¹³C-pocket structure”, arXiv 1403.1764 (2014), table 1, column 8",
    url="https://arxiv.org/abs/1403.1764",
    quote="Au 5.9±0.6 | 5.64 | 0.20 | 5.8 ± 0.9 | 6.05 | 0.01 | 6.1 ± 0.7",
)

_SLOW = engine.Shower()
_FAST = engine.Shower(power=24.0)
_FAST_198 = engine.Shower(power=24.0, caught=142)
_FORK = engine.Shower(power=11.0, caught=142)

#: The speed of a neutron at 30 keV, cm/s, by hand: √(2 · 30/939 565) of the speed of light.
_SPEED = 2.9979e10 * math.sqrt(60 / 939_565)
#: How often platinum-197 decays and how often it catches a neutron at 10¹¹ in a cm³, each second.
_DECAYS = math.log(2) / (19.8915 * 3600)
_CATCHES = 1e11 * 1e-25 * _SPEED


def _percent(shower: engine.Shower, protons: int) -> float:
    return 100 * sum(end.share for end in engine.figures(shower).ends if end.z == protons)


CASES: tuple[Case, ...] = (
    Case(
        key="gold",
        unit="%",
        expected=lambda: 100.0,
        measured=lambda: _percent(_FAST, 79),
        tolerance=1e-6,
        sources=(_GOLD,),
        setting=dict(asdict(_FAST)),
    ),
    Case(
        key="shadow",
        unit="%",
        expected=lambda: 100.0,
        measured=lambda: _percent(_FAST_198, 78),
        tolerance=1e-6,
        sources=(_SHADOW, _PLATINUM),
        setting=dict(asdict(_FAST_198)),
    ),
    Case(
        key="shell",
        unit="",
        expected=lambda: 126.0,
        measured=lambda: float(engine.figures(_FAST).last_n),
        tolerance=1e-9,
        sources=(_SHELLS,),
        setting=dict(asdict(_FAST)),
    ),
    Case(
        key="slow_gold",
        unit="%",
        expected=lambda: 6.1,
        measured=lambda: 100 * engine.slow_share(),
        # The flow is only nearly steady, and mercury's cross-section is known to 9 per cent.
        tolerance=0.25,
        sources=(_BISTERZO, _STEADY, _KADONIS),
        setting=dict(asdict(_SLOW)),
    ),
    Case(
        key="wait",
        unit="a",
        expected=lambda: 1 / (1e7 * 1e-25 * _SPEED) / (365.25 * 86_400),
        measured=lambda: engine.figures(_SLOW).wait_s / engine.YEAR_S,
        # The speed of light by hand to five digits.
        tolerance=1e-4,
        sources=(_TIMES,),
        setting=dict(asdict(_SLOW)),
        derived=True,
    ),
    Case(
        key="fork",
        unit="%",
        expected=lambda: 100 * _DECAYS / (_DECAYS + _CATCHES),
        measured=lambda: _percent(_FORK, 80),
        # The engine's table has the half-life's logarithm to three decimals.
        tolerance=1e-3,
        sources=(_PLATINUM, _TIMES),
        setting=dict(asdict(_FORK)),
        derived=True,
    ),
)
