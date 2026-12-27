"""Writing that shows when warmed, checked: filter paper heated in an oven at two temperatures, the pace for ten degrees, cotton
soaked in citric acid; and derived, when the ink turns and how much cooler it keeps pace with the paper.

What is measured is the engine's :func:`lemon_ink.browning`, :func:`lemon_ink.colour` and :func:`lemon_ink.figures`, which the browser
port (``simulate/invisibleink.ts``) is held to. The readings of the oven were read off the source's figure 2, to about half a unit.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lemon_ink as engine

_MATSUO = (
    "M. Matsuo, K. Umemura, S. Kawai, “Kinetic analysis of color changes in cellulose during heat treatment”, Journal of Wood "
    "Science 58, 113 (2012), authors’ copy"
)
_MATSUO_URL = (
    "https://repository.kulib.kyoto-u.ac.jp/server/api/core/bitstreams/8254a6aa-9319-4bc8-8506-f79fbd2a148d/content"
)
_READING = Source(
    cite=f"{_MATSUO}, section 3.1 with figure 2",
    url=_MATSUO_URL,
    quote="the color of cellulose turned brown and dark with increasing treatment time. Figure 2 shows the changes of the color "
    "parameters according to the duration and temperature of treatment.",
)
_ENERGY = Source(
    cite=f"{_MATSUO}, abstract",
    url=_MATSUO_URL,
    quote="The values of apparent activation energy calculated from the changes of L*, a*, b* and ΔE*ab were 125, 124, 118 and 120 "
    "kJ/mol, respectively.",
)
_TEN = Source(
    cite=f"{_MATSUO}, section 2.1",
    url=_MATSUO_URL,
    quote="They were planned under the assumption that a 10°C increase of the reaction temperature halves the reaction time to "
    "obtain a similar intensity of reaction",
)
_PATENT = Source(
    cite="C. M. Welch, B. A. K. Andrews, US patent 4,820,307 (1989), example 10; table XIV gives the whiteness 41 without bleaching",
    url="https://patents.google.com/patent/US4820307A/en",
    quote="was heat-cured in a second forced draft oven at 180° C. for 90 seconds. All of the samples were yellowed by the treatment.",
)
_WHITENESS = Source(
    cite="Wikipedia, “Whiteness (colorimetry)”",
    url="https://en.wikipedia.org/wiki/Whiteness_(colorimetry)",
    quote="W10=Y10+800(xn,10−x10)+1700(yn,10−y10)",
)
_SEEN = Source(
    cite="Colour Developers, documentation of colour.difference.JND_CIE1976, notes",
    url="https://colour.readthedocs.io/en/latest/generated/colour.difference.JND_CIE1976.html",
    quote="5 < ΔE*ab : Observer notices two different colours.",
)

_PAGE = engine.Sheet()
_DAY = replace(_PAGE, seconds=24 * 3600.0)
_COOLER = engine.Sheet(temperature_c=150.0, seconds=384 * 3600.0)
_WARMER = engine.Sheet(temperature_c=190.0)
_CLOTH = replace(_PAGE, seconds=90.0)
#: Daylight D65 as the 10° observer sees it: its place in the chart.
_XN, _YN = 0.31382, 0.33100


def _whiteness(lab: engine.Lab) -> float:
    """The CIE whiteness of a colour, by hand from CIELAB back to X, Y, Z."""

    def back(f: float) -> float:
        return f**3 if f > 6 / 29 else 3 * (6 / 29) ** 2 * (f - 4 / 29)

    middle = (lab[0] + 16) / 116
    x = 100 * _XN / _YN * back(middle + lab[1] / 500)
    y = 100 * back(middle)
    z = 100 * (1 - _XN - _YN) / _YN * back(middle - lab[2] / 200)
    total = x + y + z
    return y + 800 * (_XN - x / total) + 1700 * (_YN - y / total)


def _where(goal: Callable[[float], float], low: float, high: float) -> float:
    """Where a growing ``goal`` passes naught, by halving."""
    for _ in range(200):
        middle = (low + high) / 2
        low, high = (middle, high) if goal(middle) < 0 else (low, middle)
    return (low + high) / 2


def _ink_turns_by_halving() -> float:
    """The seconds at which ink a hundred times as fast is 5 away from white at 180 °C."""

    def short(seconds: float) -> float:
        grown = (100 * seconds / 3600 / 38.5) ** 0.75
        return 69.5 * grown / (1 + grown) - 5

    return _where(short, 0.0, 3600.0)


def _matching_by_halving() -> float:
    """The temperature at which the paper's pace is a hundredth of that at 180 °C."""

    def short(celsius: float) -> float:
        return 120_000 / 8.314462618 * (1 / 453.15 - 1 / (celsius + 273.15)) + math.log(100)

    return _where(short, 0.0, 180.0)


CASES: tuple[Case, ...] = (
    Case(
        key="day",
        unit="",
        expected=lambda: 29.5,
        measured=lambda: engine.browning(_DAY, False),
        # Read off a figure; the curve was fitted to this reading and nine others.
        tolerance=0.05,
        sources=(_READING,),
        setting=asdict(_DAY),
    ),
    Case(
        key="cooler",
        unit="",
        expected=lambda: 32.5,
        measured=lambda: engine.browning(_COOLER, False),
        # Not fitted: the curve of 180 °C, slowed down by the source's 120 kJ/mol.
        tolerance=0.1,
        sources=(_READING, _ENERGY),
        setting=asdict(_COOLER),
    ),
    Case(
        key="ten",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: engine.figures(_PAGE).paper_turns_s / engine.figures(_WARMER).paper_turns_s,
        # A rule of thumb; between 90 and 100 °C the formula gives 2.9.
        tolerance=0.01,
        sources=(_TEN, _ENERGY),
        setting=asdict(_WARMER),
    ),
    Case(
        key="cloth",
        unit="",
        expected=lambda: 41.0,
        measured=lambda: _whiteness(engine.colour(engine.browning(_CLOTH, True))),
        # The hundred is this trial's, rounded: 112 would meet it.
        tolerance=0.1,
        sources=(_PATENT, _WHITENESS),
        setting=asdict(_CLOTH),
    ),
    Case(
        key="turns",
        unit="s",
        expected=_ink_turns_by_halving,
        measured=lambda: engine.figures(_PAGE).ink_turns_s,
        tolerance=1e-6,
        sources=(_READING, _SEEN),
        derived=True,
        setting=asdict(replace(_PAGE, seconds=46.0)),
    ),
    Case(
        key="matching",
        unit="°C",
        expected=_matching_by_halving,
        measured=lambda: engine.figures(_PAGE).matching_c,
        tolerance=1e-6,
        sources=(_ENERGY,),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
