"""The golden ratio, checked: the pentagram's line against its longer part, by the angle's cosine, and all three of its cuts at the
finest tolerance; the Parthenon's front twice, by the lengths Livio quotes and the ratios he works out; Zeising's cut of the
whole height at the columns' top, from Wilson's round feet (derived); and how many pairs of sticks drawn by lot hit (derived).

Read on 2026-12-26: Wikipedia's "Golden ratio", "Pentagram" and "Parthenon", four pages of Livio's "The Golden Ratio" (2002), and
Wilson's booklet at Project Gutenberg. Markowsky's paper of 1992 stood behind a bot check and was not read; what it says is
told after Livio and after a review that disputes it.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import golden_ratio as engine

_COSINE = Source(
    cite="Wikipedia, “Pentagram”, §Golden ratio",
    url="https://en.wikipedia.org/wiki/Pentagram",
    quote="The golden ratio, φ = (1 + √5)/2 = 2 cos 36°, plays an important role in regular pentagons and pentagrams. Each "
    "intersection of edges sections the edges in the golden ratio",
)
_CUTS = Source(
    cite="Wikipedia, “Pentagram”, §Golden ratio",
    url="https://en.wikipedia.org/wiki/Pentagram",
    quote="the ratio of the length of the edge to the longer segment is φ, as is the length of the longer segment to the "
    "shorter. Also, the ratio of the length of the shorter segment to the segment bounded by the two intersecting edges (a "
    "side of the pentagon in the pentagram's center) is φ.",
)
_LIVIO = Source(
    cite="M. Livio, “The Golden Ratio” (2002), p. 74",
    url="https://www.goldennumber.net/wp-content/uploads/Mario_Livio-The_Golden_Ratio-The_Parthenon.pdf",
    quote="These authors give the height as 45 feet 1 inch and the width as 101 feet 3.75 inches. These dimensions give a ratio of "
    "width/height of approximately 2.25",
)
_APEX = Source(
    cite="M. Livio, “The Golden Ratio” (2002), p. 74",
    url="https://www.goldennumber.net/wp-content/uploads/Mario_Livio-The_Golden_Ratio-The_Parthenon.pdf",
    quote="the height of the apex above the pedestal upon which the series of columns stands (given as 59 feet by Stuart "
    "Rossiter in his 1977 book Greece), we still would obtain a width/height ratio of about 1.72",
)
_ZEISING = Source(
    cite="M. Livio, “The Golden Ratio” (2002), p. 73",
    url="https://www.goldennumber.net/wp-content/uploads/Mario_Livio-The_Golden_Ratio-The_Parthenon.pdf",
    quote="Zeising claims that the height of the façade from the top of its tympanum to the bottom of the pedestal below the "
    "columns is also divided in a Golden Ratio by the top of the columns.",
)
_WILSON = Source(
    cite="B. F. Wilson, “The Parthenon at Athens, Greece and at Nashville, Tennessee”",
    url="https://www.gutenberg.org/files/58665/58665-h/58665-h.htm",
    quote="The Parthenon is sixty-five feet high with its superstructure resting on the base or stylobate of the temple, "
    "consisting of three steps. … The columns of the peristyle are thirty-four feet high",
)
_DEFINITION = Source(
    cite="Wikipedia, “Golden ratio”",
    url="https://en.wikipedia.org/wiki/Golden_ratio",
    quote="two quantities are in the golden ratio if their ratio is the same as the ratio of their sum to the larger of the two "
    "quantities.",
)

_STAR = engine.Setup()
_FINE = engine.Setup(tolerance_pct=0.01)
#: The top step's width by the height up to the beams' upper edge, and by the height up to the apex.
_FRONT = engine.Setup(thing="parthenon", first=1, second=9)
_GABLE = engine.Setup(thing="parthenon", first=1, second=10)
#: The whole height by the part below the columns' top.
_COLUMN = engine.Setup(thing="parthenon", first=7, second=5)
_LOTS = engine.Setup(thing="sticks")


def _over(ratio: float) -> float:
    """The chance that the longer of two sticks is more than ``ratio`` times the shorter, summed up over the longer one's length:
    a stick of length ``x`` is the longer with the density ``2x``, and the other shorter than ``x/ratio`` with ``1/ratio``."""
    many = 1000
    return sum(2 * (k + 0.5) / many * (1 / ratio) for k in range(many)) / many


CASES: tuple[Case, ...] = (
    Case(
        key="cosine",
        unit="",
        # 2·cos 36° = 1.6180340.
        expected=lambda: 2 * math.cos(math.radians(36)),
        measured=lambda: engine.figures(_STAR).ratio,
        tolerance=1e-12,
        sources=(_COSINE,),
        setting=asdict(_STAR),
    ),
    Case(
        key="cuts",
        unit="",
        # The line by the longer part, that by the shorter, that by the middle: 3 of 6 pairs, at a hundredth of a percent.
        expected=lambda: 3.0,
        measured=lambda: float(len(engine.figures(_FINE).hits)),
        tolerance=1e-12,
        sources=(_CUTS,),
        setting=asdict(_FINE),
    ),
    Case(
        key="front",
        unit="",
        expected=lambda: 2.25,
        measured=lambda: engine.figures(_FRONT).ratio,
        # The book rounds to two places: 2.2472.
        tolerance=2.5e-3,
        sources=(_LIVIO,),
        setting=asdict(_FRONT),
    ),
    Case(
        key="gable",
        unit="",
        expected=lambda: 1.72,
        measured=lambda: engine.figures(_GABLE).ratio,
        # The book rounds to two places: 1.7172.
        tolerance=3e-3,
        sources=(_APEX,),
        setting=asdict(_GABLE),
    ),
    Case(
        key="column",
        unit="",
        # The steps are 65 − 59 = 6 feet, the columns' top is at 6 + 34 = 40: 65/40 = 1.625.
        expected=lambda: 65 / (65 - 59 + 34),
        measured=lambda: engine.figures(_COLUMN).ratio,
        tolerance=1e-9,
        sources=(_ZEISING, _WILSON, _APEX),
        derived=True,
        setting=asdict(_COLUMN),
    ),
    Case(
        key="lots",
        unit="",
        # 91 pairs, each hitting with 2.47 %: 2.25.
        expected=lambda: 14 * 13 / 2 * (_over(0.98 * (1 + math.sqrt(5)) / 2) - _over(1.02 * (1 + math.sqrt(5)) / 2)),
        measured=lambda: engine.figures(_LOTS).expected,
        tolerance=1e-9,
        sources=(_DEFINITION,),
        derived=True,
        setting=asdict(_LOTS),
    ),
)
