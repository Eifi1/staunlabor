"""Legible alone, lost in a crowd, checked: Bouma's half; the smaller need for space above and below; letters half as
high, which need as much; how high a lone letter has to be at 4°; how near the gaze has to come (derived); and the
letters free at one look in a row, against a word that many people take in whole.

Read on 2026-12-25: Pelli & Tillman 2008 and Kurzawski et al. 2023, whole, at PubMed Central and Europe PMC;
English Wikipedia's "Peripheral vision" and "Visual acuity". Bouma's own paper of 1970 is behind a paywall and was not read:
its half is quoted after Pelli & Tillman. What is measured is what the page shows through its port (``simulate/crowding.ts``).
"""

from __future__ import annotations

from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import visual_crowding as engine

_PELLI = (
    "D. G. Pelli, K. A. Tillman, “The uncrowded window of object recognition”, Nature Neuroscience 11 (2008) 1129–1135"
)
_PELLI_URL = "https://doi.org/10.1038/nn.2187"
_RULE = Source(
    cite=f"{_PELLI}, “The Bouma law”",
    url=_PELLI_URL,
    quote="Herman Bouma reported in 1970, that the critical spacing for identification of small letters is roughly half "
    "the eccentricity",
)
_SIZE = Source(
    cite=f"{_PELLI}, legend “Critical spacing is independent of object and size”",
    url=_PELLI_URL,
    quote="Note that halving object size has no effect on critical spacing.",
)
_WORD = Source(
    cite=f"{_PELLI}, legend “What is your uncrowded span?”",
    url=_PELLI_URL,
    quote="Your uncrowded span is 3 if you can read ‘row’, 4 for ‘crow’, 5 for ‘crowd’ and a whopping 9 for ‘uncrowded’, "
    "which many observers achieve.",
)
_SURVEY = Source(
    cite="J. W. Kurzawski, A. Burchell, D. Thapa, J. Winawer, N. J. Majaj, D. G. Pelli, “The Bouma law accounts for "
    "crowding in 50 observers”, Journal of Vision 23(8):6 (2023), abstract",
    url="https://doi.org/10.1167/jov.23.8.6",
    quote="These additional factors reveal several asymmetries, consistent with previous reports, which can be expressed "
    "as crowding-distance ratios: 0.62 horizontal:vertical, 0.79 lower:upper, 0.78 right:left, 0.55 tangential:radial, "
    "and 0.78 Sloan-font:Pelli-font. … We define a standardized Bouma factor b′ that corrects for differences from Bouma’s "
    "25 choice alternatives, 75% threshold criterion, and linearly symmetric flanker placement. For radial crowding on the "
    "right meridian, the standardized Bouma factor b′ is 0.24 for this study, 0.35 for Bouma (1970), and 0.30 for the "
    "geometric mean across five representative modern studies, including this one",
)
_SPREAD = Source(
    cite="J. W. Kurzawski et al., “The Bouma law accounts for crowding in 50 observers”, Journal of Vision 23(8):6 (2023), "
    "individual differences",
    url="https://doi.org/10.1167/jov.23.8.6",
    quote="The radial Bouma factor for the Sloan font varied approximately twofold across observers (SD of log b = 0.08).",
)
_DECLINE = Source(
    cite="Wikipedia, “Peripheral vision”",
    url="https://en.wikipedia.org/wiki/Peripheral_vision",
    quote="Visual acuity declines systematically up to 30° eccentricity: At 2°, acuity is half the foveal value, at 4° "
    "one-third, at 6° one-fourth etc.",
)
_NORMAL = Source(
    cite="Wikipedia, “Visual acuity”",
    url="https://en.wikipedia.org/wiki/Visual_acuity",
    quote="For 6/6 = 1.0 acuity, the size of a letter on the Snellen chart or Landolt C chart is a visual angle of 5 arc "
    "minutes (1 arc min = 1/60 of a degree)",
)

_START = engine.Setup()
_ACROSS = replace(_START, neighbours="across")
_SMALL = replace(_START, letter_deg=0.5)
_NEAR = replace(_START, angle_deg=4.0)
_PEOPLE = replace(_START, factor=engine.SURVEY)


def _needed(s: engine.Setup) -> float:
    return engine.figures(s).needed_deg


CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: _needed(_START) / _START.angle_deg,
        tolerance=1e-12,
        sources=(_RULE,),
        setting=asdict(_START),
    ),
    Case(
        key="across",
        unit="",
        expected=lambda: 0.55,
        measured=lambda: _needed(_ACROSS) / _needed(_START),
        tolerance=1e-12,
        sources=(_SURVEY,),
        setting=asdict(_ACROSS),
    ),
    Case(
        key="size",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: _needed(_SMALL) / _needed(_START),
        tolerance=1e-12,
        sources=(_SIZE,),
        setting=asdict(_SMALL),
    ),
    Case(
        key="alone",
        unit="′",
        # A third of the acuity asks for three times the 5′.
        expected=lambda: 5.0 * 3,
        measured=lambda: 60 * engine.figures(_NEAR).least_deg,
        tolerance=1e-12,
        sources=(_NORMAL, _DECLINE),
        derived=True,
        setting=asdict(_NEAR),
    ),
    Case(
        key="gaze",
        unit="°",
        # Half the angle to the gaze is 2.5° at 5°.
        expected=lambda: 2.5 / 0.5,
        measured=lambda: engine.figures(_START).free_to_deg,
        tolerance=1e-12,
        sources=(_RULE,),
        derived=True,
        setting=asdict(_START),
    ),
    Case(
        key="word",
        unit="",
        # The nine letters of «uncrowded», against the row at the 50 people's 0.24: another measurement altogether.
        expected=lambda: 9.0,
        measured=lambda: float(engine.figures(_PEOPLE).span),
        tolerance=1e-12,
        sources=(_WORD, _SURVEY, _SPREAD),
        setting=asdict(_PEOPLE),
    ),
)
