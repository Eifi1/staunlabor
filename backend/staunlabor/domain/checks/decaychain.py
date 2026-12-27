"""Fourteen steps to lead, checked: old uranium decays fourteen times as often as fresh uranium-238, after a year three times;
the radium in it against the USGS's figure, the uranium-234 against what is measured; radon's children after four and a half
hours; and, derived, the radon that a month brings back beside radium.

Expected values are the sources' numbers and formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import uranium_chain as engine

_NUBASE_CITE = "NUBASE2020, F. G. Kondev and others, Chinese Physics C 45, 030001 (2021), data file nubase_4.mas20"
_NUBASE_URL = "https://www-nds.iaea.org/amdc/ame2020/nubase_4.mas20.txt"

_SERIES = Source(
    cite="Wikipedia, “Decay chain”, § Uranium series",
    url="https://en.wikipedia.org/wiki/Decay_chain",
    quote="The series terminates with lead-206, 8 alpha decays and 6 beta decays from uranium.",
)
_EQUAL = Source(
    cite="Tetra Tech for the US EPA, RAES Task Order 0001, appendix D, “Uranium Equilibrium Report”, § 1.2",
    url="https://19january2021snapshot.epa.gov/sites/static/files/2020-04/documents/"
    "ep-s9-17-03-tronox-northern-rse-appendix_d_equilibrium_report.pdf",
    quote="When equilibrium is reached, the activity of every member of the decay series is the same.",
)
_THREE = Source(
    cite="Wikipedia, “Uranium-238”",
    url="https://en.wikipedia.org/wiki/Uranium-238",
    quote="When the two first isotopes in the decay chain reach their relatively small equilibrium concentrations, a sample "
    "of initially pure ²³⁸U will emit three times the radiation due to ²³⁸U itself",
)
_USGS = Source(
    cite="J. N. Rosholt, “Natural radioactive disequilibrium of the uranium series”, USGS Bulletin 1084-A (1959), p. 6",
    url="https://pubs.usgs.gov/bul/1084a/report.pdf",
    quote="Percent equivalent […] Percent […] U²³⁸ plus U²³⁵ 1.0 1.0 […] Ra²²⁶ 1.0 3.39×10⁻⁷",
)
_NATURAL = Source(
    cite=_NUBASE_CITE,
    url=_NUBASE_URL,
    quote="234U […] 245.5 ky […] IS=0.0054 5; 238U […] 4.463 Gy […] IS=99.2742 10",
)
_EPA = Source(
    cite="US EPA, EMSL-19, “Determination of radium-226 and radium-228 in water, soil, air and biological tissue”, § 1.2",
    url="https://19january2021snapshot.epa.gov/sites/static/files/2015-06/documents/epa-emsl-19.pdf",
    quote="The radon-222 is counted by alpha scintillation 4 ½ hours after de-emanation, at which time the short-lived "
    "progeny have reached 97+% of equilibrium.",
)
_MONTH = Source(
    cite="US EPA, EMSL-19, § 1.2",
    url=_EPA.url,
    quote="the radon allowed to come to equilibrium, approximately 30 days",
)
_BATEMAN = Source(
    cite="Wikipedia, “Bateman equation”",
    url="https://en.wikipedia.org/wiki/Bateman_equation",
    quote="A_B = λ_B/(λ_B − λ_A) A_A0 (e^(−λ_A t) − e^(−λ_B t))",
)
_HALF_LIVES = Source(
    cite=_NUBASE_CITE, url=_NUBASE_URL, quote="222Rn […] 3.8215 d […] A=100; 226Ra […] 1.600 ky […] A=100"
)

_OLD = engine.Sample(0, 1e7 * engine.YEAR_S)
_YEAR = engine.Sample()
_RADON = engine.Sample(6, 4.5 * 3600)
_RADIUM = engine.Sample(5, 30 * engine.DAY_S)

#: Decays per day, by hand.
_RN = math.log(2) / 3.8215
_RA = math.log(2) / (1600 * 365.25)


def _radium() -> float:
    """Milligrams of radium-226 in a kilogram of old uranium-238, from the atoms in the trick's gram."""
    gram = engine.old_gram()
    return 1e6 * gram[5] / gram[0] * 226 / 238


def _natural() -> float:
    atoms = engine.figures(_OLD).atoms
    return 99.2742 * atoms[3] / atoms[0]


def _regrown() -> float:
    ticks = engine.figures(_RADIUM).ticks
    return 100 * ticks[6] / ticks[5]


CASES: tuple[Case, ...] = (
    Case(
        key="fourteen",
        unit="",
        expected=lambda: 14.0,
        measured=lambda: engine.figures(_OLD).total,
        # In ten million years 0.16 per cent of the uranium has gone.
        tolerance=2e-3,
        sources=(_SERIES, _EQUAL),
        setting=dict(asdict(_OLD)),
    ),
    Case(
        key="three",
        unit="",
        expected=lambda: 3.0,
        measured=lambda: engine.figures(_YEAR).total,
        tolerance=1e-4,
        sources=(_THREE,),
        setting=dict(asdict(_YEAR)),
    ),
    Case(
        key="radium",
        unit="mg/kg",
        expected=lambda: 0.339,
        measured=_radium,
        # The source counts all uranium, uranium-235 too, and used the half-lives of 1959.
        tolerance=0.02,
        sources=(_USGS,),
        setting=dict(asdict(_OLD)),
    ),
    Case(
        key="natural",
        unit="%",
        expected=lambda: 0.0054,
        measured=_natural,
        # The measured share is uncertain by 0.0005.
        tolerance=0.1,
        sources=(_NATURAL,),
        setting=dict(asdict(_OLD)),
    ),
    Case(
        key="progeny",
        unit="%",
        expected=lambda: 97.0,
        measured=lambda: 100 * engine.figures(_RADON).ticks[9],
        # "97+" leaves open how much more.
        tolerance=0.03,
        sources=(_EPA,),
        setting=dict(asdict(_RADON)),
    ),
    Case(
        key="month",
        unit="%",
        expected=lambda: 100 * _RN / (_RN - _RA) * (1 - math.exp(-(_RN - _RA) * 30)),
        measured=_regrown,
        tolerance=1e-6,
        sources=(_BATEMAN, _HALF_LIVES, _MONTH),
        setting=dict(asdict(_RADIUM)),
        derived=True,
    ),
)
