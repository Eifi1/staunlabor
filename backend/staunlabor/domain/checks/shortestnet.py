"""The shortest network, checked: the square's network and its three sides as others give them, the angle at a crossing, the number of ways to join
ten towns, and where the film comes to rest: once at a network that is not the shortest, once after parting the other way.

Read on 2026-12-28: P. Dutta, S. P. Khastgir and A. Roy 2008 (arXiv:0806.1340, sections 1 to 6), S. Aaronson 2005 (arXiv:quant-ph/0502072, section 3),
Wikipedia, "Steiner tree problem", "Gilbert–Pollak conjecture", "Unrooted binary tree".

No source gives a rectangle's length, so the film's two cases are derived from the 120° by the triangles' sides. The expected values are worked by
hand, never by the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import steiner_tree as engine

_PINS_CITE = (
    "P. Dutta, S. P. Khastgir, A. Roy, “Steiner trees and spanning trees in six-pin soap films”, arXiv:0806.1340 (2008)"
)
_PINS_URL = "https://arxiv.org/abs/0806.1340"
_SQUARE = Source(
    cite=f"{_PINS_CITE}, section 1",
    url=_PINS_URL,
    quote="If each side of the square is taken as one unit, the total length of the stems connecting the four terminals are 1+√3, "
    "1+(1/√2)(1+√3), 3 and 2+√2 units, respectively, in (a), (b), (c) and (d). In this case, the Fig. 1(a) is the Steiner minimal tree.",
)
_PINS = Source(
    cite=f"{_PINS_CITE}, section 1",
    url=_PINS_URL,
    quote="At Steiner point, three branches of the tree meet and make 120 degree angle with one another.",
)
_ANGLE = Source(
    cite="Wikipedia, “Steiner tree problem”, Euclidean Steiner tree",
    url="https://en.wikipedia.org/wiki/Steiner_tree_problem",
    quote="points added to the graph (Steiner points) must have a degree of three, and the three edges incident to such a point must form "
    "three 120 degree angles",
)
_FILM = Source(
    cite="S. Aaronson, “NP-complete Problems and Physical Reality”, SIGACT News 36 (1), 30 (2005), section 3",
    url="https://arxiv.org/abs/quant-ph/0502072",
    quote="with 3 or 4 pegs, the optimum tree usually is found. However, by no means is it always found, especially with more pegs.",
)
_COUNT = Source(
    cite="Wikipedia, “Unrooted binary tree”, Enumeration",
    url="https://en.wikipedia.org/wiki/Unrooted_binary_tree",
    quote="The numbers of trees on 2, 3, 4, 5, ... labeled leaves are 1, 1, 3, 15, 105, 945, 10395, 135135, 2027025, 34459425, ...",
)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"width": s.width, "height": s.height, "way": s.way, "gap": s.gap}


#: The square at its rest, 100 − 100/√3 = 42.265 km; a rectangle at its own, 140 − 80/√3 = 93.812 km.
_REST = engine.Setup(gap=100 - 100 / math.sqrt(3))
_OBLONG = engine.Setup(140.0, 80.0, "across", 140 - 80 / math.sqrt(3))
_PAGE = engine.Setup()
_TRAP = engine.Setup(100.0, 75.0, "up", 0.0)
_TURN = engine.Setup(150.0, 50.0, "up", 50.0)
#: Long enough for any film to come to rest, s.
_LONG = 30.0

CASES: tuple[Case, ...] = (
    Case(
        key="square",
        unit="km",
        expected=lambda: 100 * (1 + math.sqrt(3)),
        measured=lambda: engine.figures(_REST).length_km,
        tolerance=1e-9,
        sources=(_SQUARE,),
        setting=_setting(_REST),
    ),
    Case(
        key="sides",
        unit="km",
        expected=lambda: 3 * 100.0,
        measured=lambda: engine.figures(_PAGE).sides_km,
        tolerance=1e-12,
        sources=(_SQUARE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="angle",
        unit="°",
        expected=lambda: 120.0,
        measured=lambda: engine.figures(_OBLONG).angle_deg,
        tolerance=1e-9,
        sources=(_ANGLE, _PINS),
        setting=_setting(_OBLONG),
    ),
    Case(
        key="trap",
        unit="km",
        # Two crossings, each 100/2 km from the towns' side line: four roads of 50/sin 60°, and 75 − 2·50/tan 60° between them.
        expected=lambda: 4 * 50 / math.sin(math.radians(60)) + 75 - 2 * 50 / math.tan(math.radians(60)),
        measured=lambda: engine.figures(engine.film(_TRAP, _LONG)).length_km,
        tolerance=1e-9,
        sources=(_ANGLE, _FILM),
        setting=_setting(_TRAP),
        derived=True,
    ),
    Case(
        key="turn",
        unit="km",
        # The same with 25 km to the side line and 150 km along: the film has parted the other way.
        expected=lambda: 4 * 25 / math.sin(math.radians(60)) + 150 - 2 * 25 / math.tan(math.radians(60)),
        measured=lambda: engine.figures(engine.film(_TURN, _LONG)).length_km,
        tolerance=1e-9,
        sources=(_ANGLE, _FILM),
        setting=_setting(_TURN),
        derived=True,
    ),
    Case(
        key="count",
        unit="",
        expected=lambda: 2_027_025.0,
        measured=lambda: float(engine.wirings(10)),
        tolerance=1e-12,
        sources=(_COUNT,),
        setting=_setting(_PAGE),
    ),
)
