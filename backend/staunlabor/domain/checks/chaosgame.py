"""The chaos game, checked: the triangle's dimension, the area of its small copies and the shares at which a pentagon's and a
hexagon's copies touch, against the sources; and, worked out from the sources' rule, how many of the small copies ten thousand
jumps find and where the point ends up if the corners come in turn.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import chaos_game as engine

_SIERPINSKI = "https://en.wikipedia.org/wiki/Sierpi%C5%84ski_triangle"
_CHAOS_GAME = "https://en.wikipedia.org/wiki/Chaos_game"

_DIMENSION = Source(
    cite="Wikipedia, “Sierpiński triangle”, Properties",
    url=_SIERPINSKI,
    quote="For the Sierpiński triangle, when the figure is scaled by a factor of 2, the enlarged version can be exactly partitioned "
    "into 3 scaled copies of itself, each of scale ratio 1/2. Therefore, the relationship 3 = 2^d holds, and solving for d gives "
    "the Hausdorff dimension d = log 3/log 2 ≈ 1.585.",
)
_AREA = Source(
    cite="Wikipedia, “Sierpiński triangle”, Properties",
    url=_SIERPINSKI,
    quote="At each iterative stage of its construction, the area that remains equals 3/4 of that from the previous stage. "
    "Consequently, after n iterations, the total area is (3/4)^n of the original.",
)
_DENSE = Source(
    cite="Wikipedia, “Sierpiński triangle”, Chaos game",
    url=_SIERPINSKI,
    quote="If one takes a point and applies each of the transformations d_A, d_B, and d_C to it randomly, the resulting points will "
    "be dense in the Sierpiński triangle",
)
_RULE = Source(
    cite="Wikipedia, “Sierpiński triangle”, Chaos game",
    url=_SIERPINSKI,
    quote="Move half the distance from your current position to the selected vertex.",
)
_KISSING = Source(
    cite="Wikipedia, “Chaos game”, Optimal value of r for every regular polygon",
    url=_CHAOS_GAME,
    quote="The optimal ratio r_opt has also been called the kissing ratio K_n. Abdulaziz & Said showed that K_n is […] "
    "1/(1 + 2 sin(π/2n)) if n ≡ 1,3 mod 4 […] 1/(1 + sin(π/n)) if n ≡ 2 mod 4",
)


def _setting(sides: int = 3, share: float = 0.5, draw: engine.Draw = "free") -> dict[str, float | str]:
    return {"sides": sides, "share": share, "draw": draw, "points": 10_000, "seed": 1}


def _figures(sides: int = 3, share: float = 0.5, draw: engine.Draw = "free") -> engine.Figures:
    return engine.figures(engine.Setup(sides, share, draw, 10_000, 1))


#: The pentagon's and the hexagon's shares by the source's formulas, worked out here so that the page can be set to them.
_FIVE = 1 / (1 + 2 * math.sin(math.pi / 10))
_SIX = 1 / (1 + math.sin(math.pi / 6))


def _gap() -> float:
    gap = _figures(draw="in_turn").corner_gap
    return math.nan if gap is None else gap


CASES: tuple[Case, ...] = (
    Case(
        key="dimension",
        unit="",
        expected=lambda: math.log(3) / math.log(2),
        measured=lambda: _figures().dimension or math.nan,
        tolerance=1e-6,
        sources=(_DIMENSION,),
        setting=_setting(),
    ),
    Case(
        key="area",
        unit="",
        expected=lambda: (3 / 4) ** 5,
        measured=lambda: _figures().covered or math.nan,
        tolerance=1e-6,
        sources=(_AREA,),
        setting=_setting(),
    ),
    Case(
        key="copies",
        unit="",
        expected=lambda: 3**5,
        # Drawn, yet certain but for three runs in 10^16: 243 · (242/243)^9996.
        measured=lambda: _figures().hit,
        tolerance=1e-6,
        sources=(_DIMENSION, _DENSE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="pentagon",
        unit="",
        expected=lambda: _FIVE,
        measured=lambda: _figures(5, _FIVE).touch_share,
        tolerance=1e-6,
        sources=(_KISSING,),
        setting=_setting(5, _FIVE),
    ),
    Case(
        key="hexagon",
        unit="",
        expected=lambda: _SIX,
        measured=lambda: _figures(6, _SIX).touch_share,
        tolerance=1e-6,
        sources=(_KISSING,),
        setting=_setting(6, _SIX),
    ),
    Case(
        key="turn",
        unit="",
        expected=lambda: 1 / math.sqrt(7),
        measured=_gap,
        tolerance=1e-6,
        sources=(_RULE,),
        derived=True,
        setting=_setting(draw="in_turn"),
    ),
)
