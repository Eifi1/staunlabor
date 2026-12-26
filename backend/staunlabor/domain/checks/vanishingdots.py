"""The dots that vanish, checked against the study the page compares with (Bonneh and others, PLoS ONE 2014) and, for three
dots, against counting: the pattern's turn; how the bright dot's disappearances halve without a pattern; how long a dot is gone,
worked out from two of the study's curves and held to its third; the dimmest dot in front of a standing pattern; three dots
counted out case by case (derived); and the distance at which the picture has the study's angles (derived).

The study was read in full at PLOS, with its correction. It prints no table, so what the engine holds of it was read off figure
3; three cases hold those readings to the study's own words or to another of its panels, as closely as a figure can be read.
The first paper (Bonneh, Cooperman, Sagi, Nature 2001) could not be read: the copy the search gave is a web page, no longer the
article.
"""

from __future__ import annotations

import math
from itertools import product

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import motion_blind as engine

_STUDY = (
    "Y. S. Bonneh, T. H. Donner, A. Cooperman, D. J. Heeger, D. Sagi, “Motion-Induced Blindness and Troxler Fading: Common "
    "and Different Mechanisms”, PLoS ONE 9(3), e92894 (2014)"
)
_URL = "https://doi.org/10.1371/journal.pone.0092894"
_STIMULI = Source(
    cite=f"{_STUDY}, Stimuli",
    url=_URL,
    quote="The mask rotated at one of 3 speeds: static (0), slow (0.023 cycle/sec equal to 43s cycles) and fast (0.37 "
    "cycle/sec equal to 2.7 s cycles).",
)
_ABSTRACT = Source(
    cite=f"{_STUDY}, abstract",
    url=_URL,
    quote="Increasing target contrast increased (doubled) the rate of disappearance events for MIB, but decreased the "
    "disappearance rate to half in Troxler fading.",
)
_FIGURE = Source(
    cite="The PLOS ONE Staff, “Correction: Motion-Induced Blindness and Troxler Fading: Common and Different Mechanisms”, "
    "PLoS ONE 9(6), e101913 (2014), figure 3; read off the drawing",
    url="https://doi.org/10.1371/journal.pone.0101913",
    quote="Disappearance as a function of contrast for Troxler (no mask), static mask, slow mask, and fast mask (5 "
    "observers). (a) Mean visible periods. (b) Transition Rate (disappearance events per min). (c) Mean invisible period. "
    "(d) Percentage of time invisible.",
)
_TWO = Source(
    cite=f"{_STUDY}, Data Analysis",
    url=_URL,
    quote="These four parameters are inter-dependent, with two free parameters (i.e., two of the parameters are sufficient "
    "to derive the others, but one is insufficient).",
)
_STATIC = Source(
    cite=f"{_STUDY}, Relation to previous studies of MIB",
    url=_URL,
    quote="While our static mask results were almost identical to the Troxler (no-mask) condition, showing decrease from "
    "50% to almost zero invisibility with contrast, as well as increase from 5 sec to 20 sec in the initial time to fade",
)
_APART = Source(
    cite="Y. S. Bonneh, T. H. Donner, D. Sagi, M. Fried, A. Cooperman, D. J. Heeger, A. Arieli, “Motion-induced blindness "
    "and microsaccades: Cause and effect”, Journal of Vision 10(14):22 (2010), Introduction",
    url="https://doi.org/10.1167/10.14.22",
    quote="First, different patterns tend to disappear independently and in some cases, such as adjacent orthogonal "
    "patches, disappear in a rivalry-like alternation (Bonneh et al., 2001).",
)
_SEAT = Source(
    cite=f"{_STUDY}, Apparatus",
    url=_URL,
    quote="1280×1024 pixels resolution, and 25°×20° field of view. … The viewing distance was 70 cm.",
)

_PAGE = engine.Setup()
_BARE = engine.Setup(pattern="none", dots=1)
_ONE = engine.Setup(dots=1)
_DIM = engine.Setup(pattern="static", step=1, dots=1)
#: The page's picture, 15 degrees, as wide as it stood on the study's screen: 2 · 70 cm · tan 7.5°.
_LAB = engine.Setup(dots=1, wide_cm=2 * 70 * math.tan(math.radians(7.5)))


def _named(s: engine.Setup) -> dict[str, float | str]:
    return {
        "pattern": s.pattern,
        "step": float(s.step),
        "dots": float(s.dots),
        "wide_cm": s.wide_cm,
        "dot_deg": s.dot_deg,
    }


def _turn_s() -> float:
    turn = engine.figures(_PAGE).turn_s
    assert turn is not None
    return turn


def _counted() -> float:
    """At least one of three dots gone: the eight ways they can stand, each dot gone a quarter of the time."""
    ways = product((0.25, 0.75), repeat=3)
    return sum(100 * a * b * c for a, b, c in ways if 0.25 in (a, b, c))


CASES: tuple[Case, ...] = (
    Case(
        key="turn",
        unit="s",
        expected=lambda: 2.7,
        measured=_turn_s,
        # The study rounds 1/0.37 = 2.703.
        tolerance=2e-3,
        sources=(_STIMULI,),
        setting=_named(_PAGE),
    ),
    Case(
        key="half",
        unit="",
        expected=lambda: 0.5,
        # 2.2 against 4.8 a minute, read off the figure; "to half" is a round word.
        measured=lambda: (
            engine.figures(_BARE).per_min / engine.figures(engine.Setup(pattern="none", dots=1, step=1)).per_min
        ),
        tolerance=0.1,
        sources=(_ABSTRACT, _FIGURE),
        setting=_named(_BARE),
    ),
    Case(
        key="gone",
        unit="s",
        expected=lambda: 1.5,
        # 60 · 0.25/10.9 = 1.38: a mean of all, where the panel has the mean of the persons' means (± 1 s).
        measured=lambda: engine.figures(_ONE).gone_s,
        tolerance=0.1,
        sources=(_TWO, _FIGURE),
        setting=_named(_ONE),
    ),
    Case(
        key="dim",
        unit="%",
        expected=lambda: 50.0,
        # 52 in the figure; the text rounds.
        measured=lambda: 100 * engine.figures(_DIM).share,
        tolerance=0.05,
        sources=(_STATIC, _FIGURE),
        setting=_named(_DIM),
    ),
    Case(
        key="three",
        unit="%",
        # All but 0.75³: 57.8125.
        expected=_counted,
        measured=lambda: 100 * engine.figures(_PAGE).share,
        tolerance=1e-9,
        sources=(_APART, _FIGURE),
        derived=True,
        setting=_named(_PAGE),
    ),
    Case(
        key="seat",
        unit="cm",
        expected=lambda: 70.0,
        measured=lambda: engine.figures(_LAB).away_cm,
        tolerance=1e-9,
        sources=(_SEAT,),
        derived=True,
        setting=_named(_LAB),
    ),
)
