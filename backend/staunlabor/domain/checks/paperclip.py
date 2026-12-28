"""The bent paper clip, checked: the bends that a steel lasts, against the University of Waterloo's table of its fit to S. Keshevan's tests, and
against the tests themselves; the strain in the bent wire's outermost layer, against the beam's formula; the sum of large and small bends, and
bending to one side only, against the sources' formulas solved another way.

The task named Wikipedia's "Fatigue (material)", "August Wöhler" and "de Havilland Comet". The first has the strain-life relation and Miner's
rule, but no steel's numbers; those come from Waterloo's fatigue data files, with every bar tested. No source was found that counts a paper
clip's bends against the angle, so the page's counts are checked against the bars, not against a clip.

The expected values are the sources' formulas worked here a second way (Newton's method on the logarithm), never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import metal_fatigue as engine

_FATIGUE = "https://en.wikipedia.org/wiki/Fatigue_(material)"
_WATERLOO = "https://fde.uwaterloo.ca/Fde/Materials/Steel/Lowcarbon"
_CITE_FIT = "University of Waterloo, F.D.+E. Committee, fatigue data files: SAE1015, S. Keshevan 1967, fitted"

_FIT = Source(
    cite=_CITE_FIT,
    url=f"{_WATERLOO}/sae1015_Keshevan_fitted.html",
    quote="F. STRG COEF= 128.2 KSI … F.STRG EXP, b=-0.1235 … FAT DUCT COEF= 0.7290 … F.DUCT EXP, c=-0.5814",
)
_TWENTY = Source(
    cite=f"{_CITE_FIT}; the table's columns are total strain amplitude and 2Nf",
    url=f"{_WATERLOO}/sae1015_Keshevan_fitted.html",
    quote="0.13070 20",
)
_LONG = Source(
    cite=f"{_CITE_FIT}; the table's columns are total strain amplitude and 2Nf",
    url=f"{_WATERLOO}/sae1015_Keshevan_fitted.html",
    quote="0.00155 200000",
)
_BARS = Source(
    cite="University of Waterloo, F.D.+E. Committee, fatigue data files: SAE1015, S. Keshevan 1967, raw data",
    url=f"{_WATERLOO}/sae1015_Keshevan.html",
    quote="AISI 1015 LOW CARBON Steel, NORMALIZED, BAR … Tested by S.Keshevan, PHD, WATERLOO, 1967 … NO. FAT. PTS.= 31",
)
_LIFE = Source(
    cite="Wikipedia, “Low-cycle fatigue”, §Mechanics",
    url="https://en.wikipedia.org/wiki/Low-cycle_fatigue",
    quote="A commonly used equation that describes the behavior of low-cycle fatigue is the Coffin-Manson relation",
)
_BEAM = Source(
    cite="Wikipedia, “Euler–Bernoulli beam theory”, §Derivation of the bending equation",
    url="https://en.wikipedia.org/wiki/Euler%E2%80%93Bernoulli_beam_theory",
    quote="The length of a fiber with a radial distance z below the neutral axis is (ρ + z)dθ. Therefore, the strain of this fiber is … z/ρ.",
)
_MINER = Source(
    cite="Wikipedia, “Fatigue (material)”, §Miner's rule",
    url=_FATIGUE,
    quote="This can be thought of as assessing what proportion of life is consumed by a linear combination of stress reversals at varying magnitudes.",
)

_PAGE = {"angle_deg": 90.0, "wire_mm": 1.0, "length_mm": 6.0, "sides": "both", "bends": 0.0}


def _strain(count: float) -> float:
    """The source's formula with the source's numbers, written out again."""
    return 128.2 / 29979.0 * math.exp(-0.1235 * math.log(count)) + 0.7290 * math.exp(-0.5814 * math.log(count))


def _count(strain: float) -> float:
    """Its inverse by Newton's method on ln ε over ln n, where the engine halves an interval."""
    x = 1.0
    for _ in range(60):
        elastic = 128.2 / 29979.0 * math.exp(-0.1235 * x)
        plastic = 0.7290 * math.exp(-0.5814 * x)
        slope = -(0.1235 * elastic + 0.5814 * plastic) / (elastic + plastic)
        x -= (math.log(elastic + plastic) - math.log(strain)) / slope
    return math.exp(x)


def _strain_of(turn_deg: float) -> float:
    """Half of thickness/2 times the turn over the length, for the page's wire: 1 mm thick, bent over 6 mm."""
    return 0.5 * 0.5 * (turn_deg * math.pi / 180) / 6.0


def _within_two() -> float:
    """The bars that broke after no less than half and no more than twice the formula's bends: read off the strains, with no inverse."""
    return float(sum(_strain(2 * n) <= strain <= _strain(n / 2) for strain, n in engine.MEASURED))


CASES: tuple[Case, ...] = (
    Case(
        key="twenty",
        unit="",
        # The table's line: 20 reversals at a strain of ±13.07 %; the page's wire has ±13.09 %.
        expected=lambda: 20.0,
        measured=lambda: engine.reversals(0.13070),
        # The table's strain has five digits, its four constants four.
        tolerance=1e-3,
        sources=(_TWENTY, _FIT),
        setting={**_PAGE, "bends": 20.0},
    ),
    Case(
        key="long",
        unit="",
        # The table's line: 200 000 reversals at ±0.155 %. The page comes to ±0.153 % with a thin wire, a long bend, 14° and one side.
        expected=lambda: 200_000.0,
        measured=lambda: engine.reversals(0.00155),
        # The strain is rounded to three digits, ±0.3 %, and the curve is flat here: ±1.3 % in the count.
        tolerance=0.015,
        sources=(_LONG, _FIT),
        setting={"angle_deg": 14.0, "wire_mm": 0.5, "length_mm": 20.0, "sides": "one", "bends": 0.0},
    ),
    Case(
        key="scatter",
        unit="",
        expected=_within_two,
        measured=lambda: float(sum(0.5 <= engine.reversals(strain) / n <= 2 for strain, n in engine.MEASURED)),
        # A whole number: 29.
        tolerance=0.0,
        sources=(_BARS, _FIT),
        setting=_PAGE,
        derived=True,
    ),
    Case(
        key="strain",
        unit="%",
        # Half a millimetre over the radius of 6 mm/(π/2) = 3.820 mm: 13.09 %.
        expected=lambda: 100 * 0.5 / (6.0 / (math.pi / 2)),
        measured=lambda: 100 * engine.figures(engine.Setup()).strain,
        tolerance=1e-9,
        sources=(_BEAM,),
        setting=_PAGE,
    ),
    Case(
        key="sum",
        unit="%",
        # The first bend, from straight, is half as far: 1/67.62 + 9/19.94 = 46.6 %.
        expected=lambda: 100 * (1 / _count(_strain_of(90.0)) + 9 / _count(_strain_of(180.0))),
        measured=lambda: 100 * engine.bend(engine.Setup(), engine.Clip(), 10).used,
        # Two ways to solve one equation.
        tolerance=1e-6,
        sources=(_MINER, _LIFE, _FIT),
        setting={**_PAGE, "bends": 10.0},
        derived=True,
    ),
    Case(
        key="one_side",
        unit="",
        # Every bend is 90° instead of 180°: 67.62 bends, so the wire breaks at the 68th.
        expected=lambda: float(math.ceil(_count(_strain_of(90.0)))),
        measured=lambda: float(engine.figures(engine.Setup(sides="one")).bends),
        tolerance=0.0,
        sources=(_LIFE, _FIT, _BEAM),
        setting={**_PAGE, "sides": "one"},
        derived=True,
    ),
)
