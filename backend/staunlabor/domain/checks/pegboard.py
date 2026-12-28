"""Counting an area, checked: the rule against the corners' coordinates, with and without a hole; the longest triangle that is half a square; a
star cut into such triangles; and the nails' pieces of a turn, for a round band and for one with a hole.

Read on 2026-12-28: Wikipedia, "Pick's theorem"; A. Bogomolny's cut-the-knot, "Pick's Theorem: Proof".

What is measured is the engine's (:mod:`pick_theorem`), which the browser port (``simulate/pegboard.ts``) is held to. The expected values are
worked by hand from nails counted on the drawing, never by the engine's code.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pick_theorem as engine

_PICK_URL = "https://en.wikipedia.org/wiki/Pick%27s_theorem"
_RULE = Source(
    cite="Wikipedia, “Pick's theorem”, Formula",
    url=_PICK_URL,
    quote="Let i be the number of integer points interior to the polygon, and let b be the number of integer points on its boundary "
    "(including both vertices and points along the sides). Then the area A of this polygon is: A = i + b/2 − 1.",
)
_HALF = Source(
    cite="Wikipedia, “Pick's theorem”, Via Euler's formula",
    url=_PICK_URL,
    quote="The first part of this proof shows that a triangle with three integer vertices and no other integer points has area exactly 1/2, "
    "as Pick's formula states.",
)
_CUT = Source(
    cite="Wikipedia, “Pick's theorem”, Via Euler's formula",
    url=_PICK_URL,
    quote="Because each special triangle has area 1/2, a polygon of area A will be subdivided into 2A special triangles.",
)
_HOLES = Source(
    cite="Wikipedia, “Pick's theorem”, Generalizations",
    url=_PICK_URL,
    quote="For instance, a polygon with h holes bounded by simple integer polygons, disjoint from each other and from the boundary, has area "
    "A = i + b/2 + h − 1.",
)
_KNOT_URL = "https://www.cut-the-knot.org/ctk/Pick_proof.shtml"
_ANGLES = Source(
    cite="A. Bogomolny, cut-the-knot, “Pick's Theorem: Proof”",
    url=_KNOT_URL,
    quote="For every lattice point p in the interior or boundary of P, let a_p denote the angle of visibility of P from p.",
)
_SUM = Source(
    cite="A. Bogomolny, cut-the-knot, “Pick's Theorem: Proof”",
    url=_KNOT_URL,
    quote="The sum of internal angles of P is (n - 2)*π. At all other boundary points p (whose number is b), a_p = π.",
)


def _case(
    key: str,
    look: str,
    shape: str,
    expected: float,
    sources: tuple[Source, ...],
    *,
    measured: str = "measured",
    derived: bool = False,
) -> Case:
    setup = engine.Setup(shape, look)
    bands = engine.SHAPES[setup.shape]
    return Case(
        key=key,
        unit="",
        expected=lambda: expected,
        measured=lambda: getattr(engine.figures(bands), measured),
        # Whole and half squares: only the turns are rounded, in the last digit.
        tolerance=1e-9,
        sources=sources,
        setting={"shape": setup.shape, "look": setup.look},
        derived=derived,
    )


CASES: tuple[Case, ...] = (
    _case("fish", "nails", "fish", 23 + 14 / 2 - 1, (_RULE,)),
    _case("splinter", "halves", "splinter", 1 / 2, (_HALF,)),
    Case(
        key="star",
        unit="",
        # The square in the star's middle, 2 by 2, and four points, each 2 wide and 3 high: 4 + 4 · 3 = 16 squares.
        expected=lambda: 2 * (2 * 2 + 4 * (2 * 3 / 2)),
        measured=lambda: len(engine.halves(engine.SHAPES["star"])),
        tolerance=1e-9,
        sources=(_CUT,),
        setting={"shape": "star", "look": "halves"},
    ),
    _case("frame", "nails", "frame", 12 + 32 / 2 + 1 - 1, (_HOLES,)),
    # Twelve corners: (12 − 2) · 180° are five turns.
    _case("round", "turns", "round", 37 + (12 - 2) / 2, (_ANGLES, _SUM), measured="turns", derived=True),
    # Outside 24 nails, 24/2 − 1 turns; at the hole 8, 8/2 + 1.
    _case("hole", "turns", "frame", 12 + (24 / 2 - 1) + (8 / 2 + 1), (_SUM, _HOLES), measured="turns", derived=True),
)
