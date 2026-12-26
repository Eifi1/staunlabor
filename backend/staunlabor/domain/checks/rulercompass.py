"""What ruler and compass cannot do, checked: the marked ruler and the folded paper against what their constructions promise, the
halvings against the series they sum, the mark's place against the cubic equation of 20 degrees, and which whole degrees can be cut
against the theorem on ``360°/N``.
"""

from __future__ import annotations

import math
from fractions import Fraction

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import angle_trisection as engine

_TRISECTION = "https://en.wikipedia.org/wiki/Angle_trisection"

_RULER = Source(
    cite="Wikipedia, “Neusis construction”, Trisection of an angle by line–circle neusis",
    url="https://en.wikipedia.org/wiki/Neusis_construction",
    quote="Keeping the ruler (but not the mark) touching B, slide and rotate the ruler so that the mark A touches ℓ₁, until mark B "
    "again touches the circle. … The angle β = ADB equals one-third of α",
)
_PAPER = Source(
    cite="T. Hull, “Origami and Geometric Constructions”, How to Trisect an Angle via Folding (after H. Abe, 1980)",
    url="https://web.archive.org/web/20190618084941/http://mars.wne.edu/~thull/omfiles/geoconst.html",
    quote="Make two parallel, equidistant horizontal creases at the bottom. … Fold p1 onto L1 and p2 onto L2.",
)
_SERIES = Source(
    cite="Wikipedia, “Angle trisection”, Approximation by successive bisections",
    url=_TRISECTION,
    quote="1/3 = 1/2 − 1/4 + 1/8 − 1/16 + ⋯ can be used as a basis for the bisections.",
)
_CUBIC = Source(
    cite="Wikipedia, “Angle trisection”, Proof of impossibility",
    url=_TRISECTION,
    quote="Now let x = cos 20°. … Thus 8x³ − 6x − 1 = 0.",
)
_WHICH = Source(
    cite="Wikipedia, “Angle trisection”, Angles which can be trisected",
    url=_TRISECTION,
    quote="For a positive integer N, an angle of measure 2π/N is trisectible if and only if 3 does not divide N.",
)

_COS_20 = math.cos(math.radians(20.0))
_AT_RULER = engine.Setup("ruler", 60, mark_cm=10 * _COS_20)
_AT_PAPER = engine.Setup("paper", 75, corner_cm=3 / math.tan(math.radians(25.0)))
_AT_SERIES = engine.Setup("halve", 60, steps=4)
_AT_NINE = engine.Setup("halve", 72, steps=1)
#: Exact but for the last digits of a float.
_EXACT = 1e-9


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"way": s.way, "angle_deg": s.angle_deg, "steps": s.steps, "mark_cm": s.mark_cm, "corner_cm": s.corner_cm}


def _root() -> float:
    """The root of 8x³ − 6x − 1 between 0.9 and 1, by halving the interval."""
    low, high = 0.9, 1.0
    for _ in range(60):
        middle = (low + high) / 2
        if 8 * middle**3 - 6 * middle - 1 < 0:
            low = middle
        else:
            high = middle
    return low


def _direction() -> float:
    """The direction of the second point from the corner, where the fold puts it."""
    x, y = engine.second_point(_AT_PAPER.corner_cm)
    return math.degrees(math.atan2(y, x))


CASES: tuple[Case, ...] = (
    Case(
        key="ruler",
        unit="cm",
        # Both marks fit: circle to line is the circle's radius.
        expected=lambda: 5.0,
        measured=lambda: engine.RADIUS_CM + engine.figures(_AT_RULER).miss_cm,
        tolerance=_EXACT,
        sources=(_RULER,),
        setting=_setting(_AT_RULER),
    ),
    Case(
        key="paper",
        unit="°",
        expected=lambda: 75.0,
        measured=_direction,
        tolerance=_EXACT,
        sources=(_PAPER,),
        setting=_setting(_AT_PAPER),
    ),
    Case(
        key="series",
        unit="°",
        expected=lambda: 60 * (1 / 2 - 1 / 4 + 1 / 8 - 1 / 16),
        measured=lambda: engine.figures(_AT_SERIES).found_deg,
        tolerance=_EXACT,
        sources=(_SERIES,),
        setting=_setting(_AT_SERIES),
    ),
    Case(
        key="cubic",
        unit="cm",
        # The mark fits at twice the radius times cos 20°.
        expected=lambda: 2 * 5.0 * _root(),
        measured=lambda: engine.figures(_AT_RULER).mark_fit_cm,
        tolerance=_EXACT,
        sources=(_CUBIC, _RULER),
        setting=_setting(_AT_RULER),
        derived=True,
    ),
    Case(
        key="which",
        unit="",
        expected=lambda: float(sum(Fraction(d, 360).denominator % 3 != 0 for d in range(1, 91))),
        measured=lambda: float(sum(engine.can_third(d) for d in range(1, 91))),
        tolerance=_EXACT,
        sources=(_WHICH,),
        setting=_setting(_AT_NINE),
        derived=True,
    ),
)
