"""Four pieces and a hole, checked: the areas of the pieces and of the figure with its hole, the angle between the two slopes, the strip between
the two edges, and a larger figure that hides the same square in a longer strip.

Read on 2026-12-28: Wikipedia, "Missing square puzzle" and "Chessboard paradox"; A. Bogomolny, "Curry's Paradox" (cut-the-knot). No source gives
the strip's width or the larger figure's area as a number: those two are derived. The expected values are worked by hand, never by the engine's
code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import curry_triangle as engine

_PUZZLE_CITE = "Wikipedia, “Missing square puzzle”, Solution"
_PUZZLE_URL = "https://en.wikipedia.org/wiki/Missing_square_puzzle"
_BOARD_URL = "https://en.wikipedia.org/wiki/Chessboard_paradox"
_PIECES = Source(
    cite=_PUZZLE_CITE,
    url=_PUZZLE_URL,
    quote="The four figures (the yellow, red, blue and green shapes) total 32 units of area.",
)
_BOTH = Source(
    cite=_PUZZLE_CITE,
    url=_PUZZLE_URL,
    quote="With the bent hypotenuse, the first figure actually occupies a combined 32 units, while the second figure occupies 33, including the "
    "“missing” square.",
)
_STRIP = Source(
    cite=_PUZZLE_CITE,
    url=_PUZZLE_URL,
    quote="Overlaying the “hypotenuses” from both figures results in a very thin parallelogram (represented with the four red dots in the above "
    "image) with an area of exactly one grid square",
)
_ANGLE = Source(
    cite="Wikipedia, “Chessboard paradox”, Analysis: the angle between the same two slopes",
    url=_BOARD_URL,
    quote="90° − arctan(5/2) − arctan(3/8) … ≈ 1.24536°",
)
_SIDES = Source(
    cite="Wikipedia, “Chessboard paradox”, Analysis: the sides of the same parallelogram",
    url=_BOARD_URL,
    quote="|DF| = |EB| = √(3² + 8²) = √73",
)
_CUT = Source(
    cite="A. Bogomolny, “Curry’s Paradox: How Is It Possible?”, cut-the-knot",
    url="https://www.cut-the-knot.org/Curriculum/Fallacies/CurryParadox.shtml",
    quote="The two rectangles then have dimensions Fₙ₋₁×Fₙ₋₂ and Fₙ×Fₙ₋₃, with areas that always differ by 1",
)

_FULL = engine.Setup()
_GAP = engine.Setup(laid="gap")
_LARGE = engine.Setup(size=8, laid="gap")


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"size": s.size, "width_cm": s.width_cm, "laid": s.laid}


CASES: tuple[Case, ...] = (
    Case(
        key="pieces",
        unit="",
        expected=lambda: 32.0,
        measured=lambda: engine.figures(_FULL).pieces,
        tolerance=1e-12,
        sources=(_PIECES,),
        setting=_setting(_FULL),
    ),
    Case(
        key="hole",
        unit="",
        expected=lambda: 33.0,
        measured=lambda: engine.figures(_GAP).outline,
        tolerance=1e-12,
        sources=(_BOTH,),
        setting=_setting(_GAP),
    ),
    Case(
        key="angle",
        unit="°",
        expected=lambda: 1.24536,
        measured=lambda: engine.figures(_FULL).bend_deg,
        # The source gives five decimals.
        tolerance=1e-5,
        sources=(_ANGLE,),
        setting=_setting(_FULL),
    ),
    Case(
        key="strip",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: engine.figures(_GAP).strip,
        tolerance=1e-12,
        sources=(_STRIP,),
        setting=_setting(_GAP),
    ),
    Case(
        key="width",
        unit="mm",
        # One square of 20 mm by 20 mm, spread along the strip's longer side, √73 squares.
        expected=lambda: 20 / math.sqrt(73),
        measured=lambda: engine.figures(_GAP).strip_mm,
        tolerance=1e-9,
        sources=(_STRIP, _SIDES),
        setting=_setting(_GAP),
        derived=True,
    ),
    Case(
        key="larger",
        unit="",
        # The triangles 21 by 8 and 13 by 5, and the larger rectangle, 21 by 5.
        expected=lambda: 21 * 8 / 2 + 13 * 5 / 2 + 21 * 5,
        measured=lambda: engine.figures(_LARGE).outline,
        tolerance=1e-12,
        sources=(_CUT,),
        setting=_setting(_LARGE),
        derived=True,
    ),
)
