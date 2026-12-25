"""The hill everyone sees differently, checked: the angle against the one Campbell and Robson
state for their own screen; the average hill's top against the four waves a degree they found,
and its foot against the sixty waves an eye can just make out, two numbers the averages of
Tardif and others were not fitted to (that β is the width at a tenth is read from their printed
equation, and the foot speaks for that reading); the flat left side and the tenth of the height from
Tardif's equation 1 and Table 1; and what four times the distance does (derived).

The expected values are worked from the sources' numbers, never from the engine's.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import contrast_sensitivity as engine

_CR = "F. W. Campbell, J. G. Robson, “Application of Fourier analysis to the visibility of gratings”, J. Physiol. 197"
_CR += " (1968) 551, Results"
_CR_URL = "https://doi.org/10.1113/jphysiol.1968.sp008574"
_TARDIF = (
    "J. Tardif, M. R. Watson, D. Giaschi, F. Gosselin, “The Curve Visible on the Campbell-Robson Chart Is Not the "
    "Contrast Sensitivity Function”, Frontiers in Neuroscience 15 (2021) 626466"
)
_TARDIF_URL = "https://doi.org/10.3389/fnins.2021.626466"

_ANGLE = Source(
    cite=_CR,
    url=_CR_URL,
    quote="The results shown as triangles (△) were obtained at the further distance where the 10 × 10 cm aperture "
    "subtended 2° × 2°. […] (Fig. 2) Viewing distance 285 cm",
)
_TOP = Source(
    cite=_CR,
    url=_CR_URL,
    quote="The maximum sensitivity occurred at a spatial frequency of 4 c/deg and the sensitivity decreased at both "
    "higher and lower frequencies.",
)
_LIMIT = Source(
    cite="Wikipedia, “Contrast (vision)”, §Contrast sensitivity and visual acuity",
    url="https://en.wikipedia.org/wiki/Contrast_(vision)",
    quote="The upper limit for the human vision system is about 60 cpd.",
)
_EQUATION = Source(
    cite=f"{_TARDIF}, equation 1",
    url=_TARDIF_URL,
    quote="f(x) = { log10(y_max) − δ, if x < f_max and f(x) < log10(y_max) − δ; log10(y_max) − ((log10 x − log10 f_max)"
    "/(β·log10(2)/2))², otherwise",
)
_TABLE = Source(
    cite=f"{_TARDIF}, Table 1, adults",
    url=_TARDIF_URL,
    quote="QUEST 5.13 (SD = 1.02) 0.90 (SD = 0.36) 3.62 (SD = 0.82) 294.33 (SD = 135.19)",
)
_RUNS = Source(
    cite=f"{_TARDIF}, The Campbell-Robson Chart",
    url=_TARDIF_URL,
    quote="The chart depicts a grating which varies logarithmically in spatial frequency (SF) from left to right and in "
    "contrast from bottom to top.",
)

#: 240 cm from 16 cm: 2·240·(π/180)/16 waves a degree at the left edge, six doublings to the right one.
_TENTH_AT = math.log2(3.62 * 2 ** (5.13 / 2) / (2 * math.radians(240) / 16)) / 6


def _setting(**values: float) -> dict[str, float | str]:
    """The page's start, and what the case changes."""
    out: dict[str, float | str] = {"distance_cm": 60.0, "width_cm": 16.0, "across": 0.5, "up": 0.5}
    out.update(values)
    return out


def _top_per_degree() -> float:
    """The mark set on the measured hill's top: the waves a degree the page reads there."""
    page = engine.Setup()
    return engine.figures(replace(page, across=engine.figures(page).measured.place)).per_deg


def _moved() -> float:
    """How far the measured hill's top moves to the left from 60 cm to 240 cm, of the picture's width."""
    near, far = engine.figures(engine.Setup()), engine.figures(engine.Setup(distance_cm=240.0))
    return near.measured.place - far.measured.place


CASES: tuple[Case, ...] = (
    Case(
        key="angle",
        unit="",
        # Two waves on the 10 cm that fill 2°.
        expected=lambda: 2 / 2,
        measured=lambda: engine.figures(engine.Setup(285.0, 10.0, 0.0)).per_deg,
        # They round 2.01° to 2°.
        tolerance=0.01,
        sources=(_ANGLE,),
        setting=_setting(distance_cm=285.0, width_cm=10.0, across=0.0),
    ),
    Case(
        key="peak",
        unit="",
        expected=lambda: 4.0,
        measured=_top_per_degree,
        # One man against the average of 96, who scatter by 0.82 of 3.62.
        tolerance=0.23,
        sources=(_TOP, _TABLE),
        setting=_setting(across=0.798),
    ),
    Case(
        key="finest",
        unit="mm",
        # A sixtieth of a degree at 60 cm.
        expected=lambda: 600 * math.radians(1) / 60,
        measured=lambda: engine.figures(engine.Setup()).measured.finest_mm,
        # "About 60".
        tolerance=0.05,
        sources=(_LIMIT,),
        setting=_setting(),
    ),
    Case(
        key="foot",
        unit="",
        expected=lambda: 294.33 / 10**0.90,
        measured=lambda: engine.figures(engine.Setup(across=0.0)).average,
        # Rounding only.
        tolerance=1e-9,
        sources=(_EQUATION, _TABLE),
        setting=_setting(across=0.0),
    ),
    Case(
        key="tenth",
        unit="",
        expected=lambda: 294.33 / 10,
        measured=lambda: engine.figures(engine.Setup(240.0, 16.0, _TENTH_AT)).average,
        # Rounding only.
        tolerance=1e-9,
        sources=(_EQUATION, _TABLE),
        derived=True,
        setting=_setting(distance_cm=240.0, across=_TENTH_AT),
    ),
    Case(
        key="step_back",
        unit="",
        expected=lambda: 2 / 6,
        measured=_moved,
        # Rounding only.
        tolerance=1e-9,
        sources=(_RUNS,),
        derived=True,
        setting=_setting(distance_cm=240.0),
    ),
)
