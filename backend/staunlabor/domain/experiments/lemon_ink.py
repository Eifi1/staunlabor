"""Writing that shows when warmed (the page ``invisibleink``): lemon juice dries nearly colourless, and in the heat it browns long before the paper does.

**The paper** (:func:`browning`). M. Matsuo, K. Umemura and S. Kawai (*Journal of Wood Science* 58, 113, 2012) kept white filter
paper of cotton cellulose at 90, 120, 150 and 180 °C for an hour up to 1.8 years and measured its colour in CIELAB, where
``ΔE`` is the distance from the white paper. Drawn over the logarithm of the time, the four curves have one shape and are only
shifted: heat changes the pace, not the way. The shift is Arrhenius's, with 120 kJ/mol. The shape is fitted here to their ten
readings at 180 °C, read off their figure 2, by ``ΔE = E_m·x^n/(1 + x^n)``, ``x`` the time over :data:`HALF_H`; that function has no
meaning for the chemistry, and neither has the one the authors used, as they say themselves.

**The ink** is taken to go the paper's way, only ``A`` times as fast. No measurement of lemon juice on paper was found. ``A`` = 100
is set by one trial on cotton cloth (C. M. Welch and B. A. K. Andrews, US patent 4,820,307, example 10): soaked in 7 % citric acid and
a phosphate, it was yellowed after 90 s at 180 °C, to a CIE whiteness of 41, which the plain filter paper needs some three hours for.
That is an order of magnitude, carried over from cloth to paper and from the bought acid to the juice.

**The colours** (:func:`colour`) are the paper's own ``L*, a*, b*`` at the ten times, straight lines between them, for ink and paper alike.

**What it leaves out**: the time the iron takes to warm the sheet and to dry it, the sugar and the vitamin C of the juice, other papers
(those with wood in them yellow sooner), charring and fire. Above 180 °C nothing was measured: the pace is carried on by the
same formula. Past the last reading, ``ΔE`` 59, the colour stands still, while the fitted curve still climbs a little.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

GAS_J_MOLK = 8.314462618
KELVIN = 273.15
#: The activation energy of the paper's ``ΔE``, J/mol.
ENERGY_J_MOL = 120_000.0
#: The temperature of the readings the curve is fitted to, °C.
MEASURED_C = 180.0
#: The fit: where the curve would end, its steepness, and the hours to half of it at :data:`MEASURED_C`.
MOST = 69.5
STEEPNESS = 0.75
HALF_H = 38.5
#: From this ``ΔE`` on an "observer notices two different colours" (the colour library's notes on CIE 1976).
SEEN = 5.0
#: White paper, then the same after 1, 2, 3, 7, 24, 48, 120, 240, 288 and 336 h at 180 °C: L*, a*, b*.
STAGES: tuple[tuple[float, float, float], ...] = (
    (98.11, -0.02, 2.31),
    (94.7, 0.7, 6.2),
    (93.8, 0.8, 8.0),
    (92.9, 1.1, 9.5),
    (89.9, 1.9, 14.1),
    (80.0, 5.5, 25.2),
    (72.6, 8.5, 29.5),
    (62.8, 12.4, 33.1),
    (54.4, 15.0, 32.5),
    (51.3, 15.7, 31.4),
    (48.7, 16.0, 29.8),
)
#: What the engine takes: the temperature, °C; how many times faster the ink browns; the time, s.
TEMPERATURE_C = (90.0, 230.0)
HEAD_START = (1.0, 1000.0)
SECONDS = (0.0, 1e8)

Lab = tuple[float, float, float]


@dataclass(frozen=True)
class Sheet:
    #: How warm the sheet is kept.
    temperature_c: float = 180.0
    #: A: how many times faster than the bare paper the inked spot browns; 1 is plain water.
    head_start: float = 100.0
    #: How long it has been kept so warm.
    seconds: float = 1.0

    def __post_init__(self) -> None:
        if not TEMPERATURE_C[0] <= self.temperature_c <= TEMPERATURE_C[1]:
            raise ValueError("the sheet is 90 to 230 °C warm")
        if not HEAD_START[0] <= self.head_start <= HEAD_START[1]:
            raise ValueError("the ink browns 1 to 1000 times as fast as the paper")
        if not SECONDS[0] <= self.seconds <= SECONDS[1]:
            raise ValueError("the time is 0 to 100000000 s")


@dataclass(frozen=True)
class InvisibleinkFigures:
    #: How far ink and paper are from the white sheet, ΔE, and from each other.
    ink_delta: float
    paper_delta: float
    apart: float
    #: When each of them is :data:`SEEN` away from the white sheet, s.
    ink_turns_s: float
    paper_turns_s: float
    #: How brown the ink is at the moment the paper turns, ΔE.
    ink_then: float
    #: The temperature at which the ink browns as fast as the paper does at the sheet's, °C.
    matching_c: float


def _pace(temperature_c: float) -> float:
    """How many times faster than at :data:`MEASURED_C` the paper browns."""
    inverse = 1 / (MEASURED_C + KELVIN) - 1 / (temperature_c + KELVIN)
    return math.exp(ENERGY_J_MOL / GAS_J_MOLK * inverse)


def browning(sheet: Sheet, inked: bool) -> float:
    """ΔE of the inked spot, or of the bare paper, from the white sheet."""
    faster = sheet.head_start if inked else 1.0
    grown = (faster * _pace(sheet.temperature_c) * sheet.seconds / (3600 * HALF_H)) ** STEEPNESS
    return MOST * grown / (1 + grown)


def _apart(one: Lab, other: Lab) -> float:
    return math.sqrt(sum((a - b) ** 2 for a, b in zip(one, other, strict=True)))


def colour(delta: float) -> Lab:
    """The colour ``delta`` away from the white sheet on the paper's way to brown, in CIELAB; the last measured one beyond it."""
    if not delta >= 0:
        raise ValueError("a colour is naught or more away from white")
    before, reached = STAGES[0], 0.0
    for stage in STAGES[1:]:
        ends = _apart(stage, STAGES[0])
        if delta <= ends:
            share = (delta - reached) / (ends - reached)
            return (
                before[0] + share * (stage[0] - before[0]),
                before[1] + share * (stage[1] - before[1]),
                before[2] + share * (stage[2] - before[2]),
            )
        before, reached = stage, ends
    return before


def figures(sheet: Sheet) -> InvisibleinkFigures:
    """The page's numbers for a sheet kept warm."""
    ink, paper = browning(sheet, True), browning(sheet, False)
    kelvin = sheet.temperature_c + KELVIN
    turns = 3600 * HALF_H * (SEEN / (MOST - SEEN)) ** (1 / STEEPNESS) / _pace(sheet.temperature_c)
    # The paper has then grown to SEEN/(MOST − SEEN), the ink to A^n times that.
    grown = sheet.head_start**STEEPNESS * SEEN / (MOST - SEEN)
    return InvisibleinkFigures(
        ink_delta=ink,
        paper_delta=paper,
        apart=_apart(colour(ink), colour(paper)),
        ink_turns_s=turns / sheet.head_start,
        paper_turns_s=turns,
        ink_then=MOST * grown / (1 + grown),
        matching_c=1 / (1 / kelvin + GAS_J_MOLK * math.log(sheet.head_start) / ENERGY_J_MOL) - KELVIN,
    )
