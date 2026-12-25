"""The one red thing pops out, checked: the two-to-one of the slopes without and with the target,
against Treisman and Gelade's serial search that ends with the find; the ratio of the slopes they
measured, as they state it; the slope halved by a colour that half the things have, against Wolfe
and Horowitz; and three times worked out by hand from the two papers' rules (derived).

Read on 2026-12-25: Treisman and Gelade 1980 (Experiment I, a scanned copy of a Princeton course), Wolfe and
Horowitz 2017 at the authors' laboratory, English Wikipedia's "Discrete uniform distribution".
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import visual_search as engine

_TREISMAN = (
    "A. M. Treisman, G. Gelade, “A feature-integration theory of attention”, Cognitive Psychology 12 (1980) 97–136"
)
_TREISMAN_URL = "https://doi.org/10.1016/0010-0285(80)90005-5"
_SERIAL = Source(
    cite=f"{_TREISMAN}, Experiment II, Discussion",
    url=_TREISMAN_URL,
    quote="The slopes are linear and the positives give approximately half the slope of the negatives.",
)
_RATIO = Source(
    cite=f"{_TREISMAN}, Experiment I, Results",
    url=_TREISMAN_URL,
    quote="The ratio of the positive to the negative slopes in the conjunction condition was 0.43, which is quite "
    "close to half. These results suggest that search is serial and self-terminating with a scanning rate of about "
    "60 msec per item.",
)
_GUIDED = Source(
    cite="J. M. Wolfe, T. S. Horowitz, “Five factors that guide attention in visual search”, Nature Human Behaviour "
    "1 (2017) 0058",
    url="https://doi.org/10.1038/s41562-017-0058",
    quote="If half the items are red (and if guidance is perfect), the slope will be reduced by about half",
)
_UNIFORM = Source(
    cite="Wikipedia, “Discrete uniform distribution”, variance",
    url="https://en.wikipedia.org/wiki/Discrete_uniform_distribution",
    quote="variance = ((b − a + 1)² − 1)/12",
)

_PAGE = engine.Search()
_HALF = engine.Search(red_share=0.5)
_BLUE = engine.Search(things=48, red_share=0.0)


def _setting(s: engine.Search) -> dict[str, float | str]:
    return {"things": s.things, "red_share": s.red_share, "look_ms": s.look_ms}


def _slope(s: engine.Search, there: bool) -> float:
    """The slope between 11 and 41 things, from the model's times."""
    few, many = (engine.figures(replace(s, things=n)) for n in (11, 41))
    return (many.there_ms - few.there_ms if there else many.gone_ms - few.gone_ms) / 30


CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: _slope(_PAGE, True) / _slope(_PAGE, False),
        tolerance=1e-9,
        sources=(_SERIAL,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="ratio",
        unit="",
        expected=lambda: 0.43,
        measured=lambda: engine.JOINED_THERE[1] / engine.JOINED_GONE[1],
        # The source gives two digits.
        tolerance=0.012,
        sources=(_RATIO,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="guided",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: _slope(_HALF, True) / _slope(_PAGE, True),
        tolerance=1e-9,
        sources=(_GUIDED,),
        setting=_setting(_HALF),
    ),
    Case(
        key="all_red",
        unit="ms",
        expected=lambda: 400 + 60 * (1 + 30) / 2,
        measured=lambda: engine.figures(_PAGE).there_ms,
        tolerance=1e-9,
        sources=(_RATIO,),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="pops",
        unit="ms",
        expected=lambda: 400.0 + 60.0,
        measured=lambda: engine.figures(_BLUE).there_ms,
        tolerance=1e-9,
        sources=(_GUIDED,),
        setting=_setting(_BLUE),
        derived=True,
    ),
    Case(
        key="spread",
        unit="ms",
        expected=lambda: 60 * math.sqrt((30**2 - 1) / 12),
        measured=lambda: engine.figures(_PAGE).spread_ms,
        tolerance=1e-9,
        sources=(_RATIO, _UNIFORM),
        setting=_setting(_PAGE),
        derived=True,
    ),
)
