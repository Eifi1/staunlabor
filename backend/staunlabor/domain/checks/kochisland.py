"""The island with an endless shore, checked: the shore and the area after five steps, measured on the very polygon the page draws,
the area the steps lead to, the dimension at Koch's angle and at another, against the sources; and, worked out from two of them, how
long the shore is once its pieces are no longer than an atom is wide.
"""

from __future__ import annotations

import math
from itertools import pairwise

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import koch_snowflake as engine

_KOCH = "https://en.wikipedia.org/wiki/Koch_snowflake"

_EDGE = Source(
    cite="Wikipedia, “Koch snowflake”, Perimeter of the Koch snowflake",
    url=_KOCH,
    quote="The perimeter of the snowflake after n iterations, in terms of the side length s of the original triangle, is "
    "3s · (4/3)^n, which diverges to infinity.",
)
_AREA = Source(
    cite="Wikipedia, “Koch snowflake”, Area of the Koch snowflake",
    url=_KOCH,
    quote="The total area of the snowflake after n iterations is, in terms of the original area A of the original triangle, is the "
    "geometric series […] = A 1/5 (8 − 3 (4/9)^n).",
)
_LIMIT = Source(
    cite="Wikipedia, “Koch snowflake”, Area of the Koch snowflake",
    url=_KOCH,
    quote="the area of the Koch snowflake is 8/5 of the area of the original triangle. Expressed in terms of the side length s of "
    "the original triangle, this is: 2s²√3/5.",
)
_DIMENSION = Source(
    cite="Wikipedia, “Koch snowflake”, Other properties",
    url=_KOCH,
    quote="The Hausdorff dimension of the Koch curve is d = ln 4/ln 3 ≈ 1.26186.",
)
_VARIANTS = Source(
    cite="Wikipedia, “Koch snowflake”, 2D variants",
    url=_KOCH,
    quote="n-sided star polygon Koch snowflakes, with bend angle a=180(n-4)/n. […] log_k 4, k=2+2sin(a/2)",
)
_PIECES = Source(
    cite="Wikipedia, “Koch snowflake”, Construction",
    url=_KOCH,
    quote="divide the line segment into three segments of equal length.",
)
_ATOM = Source(
    cite="Wikipedia, “Atom”, Size, note",
    url="https://en.wikipedia.org/wiki/Atom",
    quote="describes the width of a human hair as 10⁵ nm and 10 carbon atoms as spanning 1 nm.",
)


def _setting(steps: int, bend_deg: float = 60.0) -> dict[str, float | str]:
    return {"steps": steps, "bend_deg": bend_deg, "zoom": 1}


def _figures(steps: int, bend_deg: float = 60.0) -> engine.Figures:
    return engine.figures(engine.Setup(steps, bend_deg))


def _drawn_edge() -> float:
    side = engine.side(5, 60, 1)
    return 3 * engine.SIDE_MM * sum(math.dist(a, b) for a, b in pairwise(side))


def _drawn_area() -> float:
    # The triangle, and what lies between each bumpy side and the straight one.
    side = engine.side(5, 60, 1)
    under = sum((b[0] - a[0]) * (a[1] + b[1]) / 2 for a, b in pairwise(side))
    return engine.SIDE_MM**2 * (math.sqrt(3) / 4 + 3 * under)


def _by_hand_atom() -> float:
    # 20 mm cut in three until no more than 0.1 nm are left: ln(2·10⁸)/ln 3 = 17.4, so 18 times.
    return 60 * (4 / 3) ** math.ceil(math.log(2e8) / math.log(3))


CASES: tuple[Case, ...] = (
    Case(
        key="edge",
        unit="mm",
        expected=lambda: 3 * 20 * (4 / 3) ** 5,
        measured=_drawn_edge,
        tolerance=1e-6,
        sources=(_EDGE,),
        setting=_setting(5),
    ),
    Case(
        key="area",
        unit="mm²",
        expected=lambda: 20**2 * math.sqrt(3) / 4 / 5 * (8 - 3 * (4 / 9) ** 5),
        measured=_drawn_area,
        tolerance=1e-6,
        sources=(_AREA,),
        setting=_setting(5),
    ),
    Case(
        key="limit",
        unit="mm²",
        expected=lambda: 2 * 20**2 * math.sqrt(3) / 5,
        measured=lambda: _figures(80).area_mm2,
        tolerance=1e-6,
        sources=(_LIMIT,),
        setting=_setting(80),
    ),
    Case(
        key="dimension",
        unit="",
        expected=lambda: math.log(4) / math.log(3),
        measured=lambda: _figures(5).dimension,
        tolerance=1e-6,
        sources=(_DIMENSION,),
        setting=_setting(5),
    ),
    Case(
        key="bend",
        unit="",
        # The source's angle is the one at the tent's top: 90° if its sides rise by 45°.
        expected=lambda: math.log(4) / math.log(2 + 2 * math.sin(math.pi / 4)),
        measured=lambda: _figures(5, 45).dimension,
        tolerance=1e-6,
        sources=(_VARIANTS,),
        setting=_setting(5, 45),
    ),
    Case(
        key="atom",
        unit="mm",
        expected=_by_hand_atom,
        measured=lambda: _figures(18).atom_edge_mm,
        tolerance=1e-6,
        sources=(_EDGE, _PIECES, _ATOM),
        derived=True,
        setting=_setting(18),
    ),
)
