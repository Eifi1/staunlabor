"""Among giants, checked: the matched disc among small circles close by and among large ones far away against Urale and Schwarzkopf's
fitted formula, written out here; where small circles change nothing against the place their article names; the fit against the twelve
people's own matches at one distance, averaged here; and two steps of our own from the formula (derived): what lies between the two
rings, and what a doubling of the distance takes away.

The formula and its numbers are a fit of the authors to their own measurement, so the first two cases check that the page draws that fit,
not that eyes obey it; the fourth holds it to the people.
There is no time loop: the page draws the browser port (``simulate/ebbinghaus.ts``), held to this engine by its cases.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ebbinghaus_circles as engine

_PAPER = "P. W. B. Urale, D. S. Schwarzkopf, “Effects of cortical distance on the Ebbinghaus and Delboeuf illusions”, Perception 52 (2023) 459"
_URL = "https://pmc.ncbi.nlm.nih.gov/articles/PMC10291393/"
_DATA = "Data, analysis, and supplementary materials to the same article, Open Science Framework"
_OSF = "https://osf.io/guhsf/"

_FORM = Source(
    cite=f"{_PAPER}, Experiment 1, “Results and Discussion”",
    url=_URL,
    quote="For both large and small inducers, we fit a power function of the form ax b + c , where a, b, and c are free parameters "
    "and x is target-inducer distance.",
)
_SCALE = Source(
    cite=f"{_PAPER}, Experiment 1, “Procedure”",
    url=_URL,
    quote="On a given trial, the size of the test stimulus in degrees of visual angle was 0.56 × 2 g .",
)
_TABLE = Source(
    cite=f"{_DATA}, Supplementary Table 1",
    url=_OSF,
    quote="Experiment 1: Ebbinghaus-distance, y = axb+c … Large inducers … observed … a 0.06759 … b -0.3819 … c -0.3056 … Small "
    "inducers … observed … a -2.22 … b 0.03168 … c 2.227",
)
_TURN = Source(
    cite=f"{_PAPER}, Experiment 1, “Results and Discussion”",
    url=_URL,
    quote="In both studies, the illusion for small inducers does invert at greater differences, although the crossover point for "
    "Roberts et al.'s study (∼3–3.25°) differs considerably to the crossover seen here (∼1.2°).",
)
_PEOPLE = Source(
    cite=f"{_DATA}, rstruct.mat, field “dist”, small inducers, third distance",
    url=_OSF,
    quote="0.1014 0.0065 0.1215 -0.1386 0.0375 0.0740 0.3156 -0.0995 -0.0410 0.0972 -0.0354 0.0457",
)

#: The twelve people's g with small circles 0.7 degrees away.
_TWELVE = (0.1014, 0.0065, 0.1215, -0.1386, 0.0375, 0.0740, 0.3156, -0.0995, -0.0410, 0.0972, -0.0354, 0.0457)


def _small(x: float) -> float:
    return -2.22 * x**0.03168 + 2.227


def _large(x: float) -> float:
    return 0.06759 * x**-0.3819 - 0.3056


def _error(ring: engine.Ring, gap: float) -> float:
    return 100 * engine.figures(engine.Setup(ring, gap)).error


CASES: tuple[Case, ...] = (
    Case(
        key="near",
        unit="%",
        # 0.25 widths of 0.56 degrees are 0.14: g = 0.141.
        expected=lambda: 100 * (2 ** _small(0.14) - 1),
        # The drawn curve begins here, and ends at the next case's distance.
        measured=lambda: 100 * engine.by_gap("small")[0][1],
        # One formula: rounding only.
        tolerance=1e-9,
        sources=(_FORM, _SCALE, _TABLE),
        setting={"ring": "small", "gap": 0.25},
    ),
    Case(
        key="far",
        unit="%",
        # 4 widths are 2.24 degrees: g = −0.256.
        expected=lambda: 100 * (2 ** _large(2.24) - 1),
        measured=lambda: 100 * engine.by_gap("large")[-1][1],
        tolerance=1e-9,
        sources=(_FORM, _SCALE, _TABLE),
        setting={"ring": "large", "gap": 4.0},
    ),
    Case(
        key="turn",
        unit="°",
        expected=lambda: 1.2,
        measured=lambda: engine.turning_gap() * engine.DISC_DEG,
        # The article gives the place roughly ("∼1.2°"); its own fit crosses at 1.10.
        tolerance=0.1,
        sources=(_TURN,),
        setting={"ring": "small", "gap": 1.97},
    ),
    Case(
        key="people",
        unit="%",
        # The mean g of the twelve, 0.0404: a disc of 102.8 per cent.
        expected=lambda: 100 * 2 ** (sum(_TWELVE) / 12),
        measured=lambda: 100 + _error("small", 1.25),
        # A fit through seven means misses each a little: here 0.6 per cent of the disc.
        tolerance=0.01,
        sources=(_PEOPLE, _SCALE),
        setting={"ring": "small", "gap": 1.25},
    ),
    Case(
        key="between",
        unit="%",
        # 110.27 over 89.35 per cent of the same disc.
        expected=lambda: 100 * (2 ** _small(0.14) / 2 ** _large(0.14) - 1),
        measured=lambda: 100 * engine.figures(engine.Setup("large", 0.25)).between,
        tolerance=1e-9,
        sources=(_FORM, _SCALE, _TABLE),
        derived=True,
        setting={"ring": "large", "gap": 0.25},
    ),
    Case(
        key="double",
        unit="%",
        # For an exponent as small as 0.03168 x^b is 1 + b·ln x: a doubling adds a·b·ln 2 = −0.0487 to g.
        expected=lambda: 100 * (2 ** (-2.22 * 0.03168 * math.log(2)) - 1),
        measured=lambda: 100 * ((100 + _error("small", 2.0)) / (100 + _error("small", 1.0)) - 1),
        # What is left out of the series, b·ln x at 0.8 degrees: 0.7 per cent of it.
        tolerance=0.01,
        sources=(_FORM, _TABLE),
        derived=True,
        setting={"ring": "small", "gap": 2.0},
    ),
)
