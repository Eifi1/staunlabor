"""The line behind the bar (the page ``brokenline``): a slanting line runs behind an upright bar, and
where it comes out on the other side the eye expects it nearer to the height at which it went in.

The visitor moves the far piece until the two look like one line; the page then lifts the bar and tells
by how much the hidden piece of his own line is turned. Beside it the same task without a bar.

**The rule** (:func:`figures`) is geometry with one measured number. A line that makes the angle ``α`` with
the bar's edge and crosses a bar of width ``w`` climbs ``w·cot α`` behind it. The eye joins the two pieces by
a line of its own; that one is turned by ``δ`` towards the straight way across, so it climbs only
``w·cot(α + δ)``. The far piece looks right when it is set lower than it should be by

``E = w·(cot α − cot(α + δ)) = w·sin δ / (sin α·sin(α + δ))``.

``δ`` starts at 7 degrees, the middle of the 6 to 8 Morgan and Dillenburger measured for the illusion (Vision
Research 2016, abstract only); that these are the turn of the hidden piece is this site's reading. That it is the same at every angle is this site's assumption. The rule then grows with the bar's
width and with a steeper line, as Weintraub and Krantz found (1971, via Howe, Yang and Purves 2005).

**Reading a setting** (:func:`reading`) turns the rule round: ``δ = arccot(h/w) − α``. The mean of several
settings and its range come from ``size_illusions.summary``, Student's t as there.

**What it leaves out**, and the page says: why the eye turns the hidden piece, on which nobody agrees; a
line square to the bar, for which the error must vanish by symmetry and the rule's does not, so the angles
end at 70 degrees; a figure lying on its side, where the error is smaller; and that people differ.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The settings' rounds: the line's angle to the bar's edge, degrees, the bar's width and the height at which the
#: far piece starts, in the drawing's units; too high and too low in turn, since a setting leans towards its start.
ROUNDS = (
    (45, 60, 95),
    (55, 80, 20),
    (40, 50, 95),
    (50, 90, 35),
    (60, 70, 80),
    (45, 80, 40),
    (35, 50, 110),
    (55, 60, 10),
    (40, 70, 120),
    (50, 55, 15),
)
#: The angles the page's chart runs over, degrees.
ANGLES = tuple(range(30, 71, 2))


def _angle_ok(angle_deg: float) -> None:
    if not 30 <= angle_deg <= 70:
        raise ValueError("the line makes 30 to 70 degrees with the bar's edge")


@dataclass(frozen=True)
class Setup:
    #: α: the line's angle to the bar's edge, degrees.
    angle_deg: float = 45.0
    #: w: the bar's width, in the drawing's units.
    width: float = 60.0
    #: δ: by how much the eye turns the hidden piece towards the straight way across, degrees.
    turn_deg: float = 7.0

    def __post_init__(self) -> None:
        _angle_ok(self.angle_deg)
        if not 20 <= self.width <= 100:
            raise ValueError("the bar is 20 to 100 wide")
        if not -5 <= self.turn_deg <= 15:
            raise ValueError("the hidden piece is turned by -5 to 15 degrees")


def _climb(angle_deg: float) -> float:
    """``cot α``: how far a line climbs behind a bar of width one."""
    return 1 / math.tan(math.radians(angle_deg))


@dataclass(frozen=True)
class BrokenlineFigures:
    #: w·cot α: how much higher the line really comes out than it went in.
    height: float
    #: w·cot(α + δ): where it looks right.
    expected: float
    #: E: the first less the second, and the same as a share of the width.
    offset: float
    share: float


def figures(s: Setup) -> BrokenlineFigures:
    true, seen = _climb(s.angle_deg), _climb(s.angle_deg + s.turn_deg)
    return BrokenlineFigures(
        height=s.width * true, expected=s.width * seen, offset=s.width * (true - seen), share=true - seen
    )


@dataclass(frozen=True)
class Reading:
    #: How much lower than the straight line's the far piece was set; below naught: higher.
    offset: float
    #: The turn of the hidden piece that makes this, degrees.
    turn_deg: float


def reading(angle_deg: float, width: float, height: float) -> Reading:
    """What a setting of the far piece, ``height`` above the near one, comes to."""
    _angle_ok(angle_deg)
    if not (math.isfinite(width) and width > 0 and math.isfinite(height) and height >= 0):
        raise ValueError("a width above naught and a height of naught or more")
    return Reading(
        offset=width * _climb(angle_deg) - height,
        turn_deg=math.degrees(math.atan2(width, height)) - angle_deg,
    )


def by_angle(turn_deg: float) -> list[tuple[int, float]]:
    """The offset over the line's angle, as a share of the bar's width."""
    return [(a, figures(Setup(angle_deg=a, turn_deg=turn_deg)).share) for a in ANGLES]
