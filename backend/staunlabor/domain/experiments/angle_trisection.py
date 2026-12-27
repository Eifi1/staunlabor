"""What ruler and compass cannot do (the page ``rulercompass``): cutting an angle in three, by halving, with a marked ruler and by
folding paper.

**Halving** (``halve``). Ruler and compass halve every angle (Euclid; Wikipedia, "Bisection"). Halving, step by step, the angle
between the last two lines found gives a half of the angle, then a quarter, three eighths, five sixteenths: the sums of
``1/2 − 1/4 + 1/8 − 1/16 + …``, whose limit is a third (Wikipedia, "Angle trisection"). After ``n`` steps the share is
``(1 − (−1/2)^n)/3``: never a third, and half as far from it with every step.

**The marked ruler** (``ruler``). The neusis of the *Book of Lemmas* that is attributed to Archimedes (Wikipedia, "Neusis
construction"): a circle about the angle's vertex, a ruler with two marks one radius apart, laid through the point where the upper leg
meets the circle, its first mark on the lower leg's extension. The mark is slid until the second one lies on the circle; then the ruler
lies at a third of the angle.

**The folded paper** (``paper``). Abe's fold as T. Hull describes it: two creases parallel to the lower edge, equally far apart; one
fold brings the corner onto the first crease and the second crease's end onto the angle's upper leg. The line from the corner to
where it landed then lies at a third of the angle. Here the reader sets where the corner lands; the fold follows from that.

**Which angles** (:func:`can_third`). Wikipedia, after MacHale and McLean: ``360°/N`` can be cut in three with ruler and compass if and
only if 3 does not divide ``N``. An angle of a whole number of degrees is ``p/q`` of a full turn in lowest terms, and from it
``1/q`` is found by laying it off again and again, and the other way round; so ``q`` decides. ``q`` is ``360/gcd(degrees, 360)``, and
since 360 holds the factor 3 twice, 3 does not divide it just when 9 divides the degrees.

Left out: the proof itself (Wantzel, 1837; the page tells its idea), the thickness of a line and of the paper, and the hand's error:
in this model the marks and folds fit exactly once they fit.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

__all__ = [
    "ANGLE_DEG",
    "CORNER_CM",
    "CREASE_CM",
    "FITS_CM",
    "MARK_CM",
    "RADIUS_CM",
    "STEPS",
    "Figures",
    "Setup",
    "can_third",
    "figures",
    "second_point",
]

#: The angles to be cut, whole degrees.
ANGLE_DEG = (30, 90)
#: How many halvings.
STEPS = (1, 8)
#: The circle's radius, and so the distance between the ruler's two marks, centimetres.
RADIUS_CM = 5.0
#: Where the ruler's first mark can lie, centimetres from the angle's vertex.
MARK_CM = (5.0, 15.0)
#: How far apart the two creases are, and the first from the paper's edge, centimetres.
CREASE_CM = 3.0
#: Where on the first crease the corner can land, centimetres from the paper's left edge. Nearer than √3 creases the second point would
#: no longer be on the part folded over.
CORNER_CM = (5.19, 19.0)
#: Nearer than this it fits: half of the last figure the page shows.
FITS_CM = 0.005


@dataclass(frozen=True)
class Setup:
    """The way (``halve``, ``ruler``, ``paper``), the angle, and for each way what the reader sets: how many halvings, where the ruler's
    first mark lies, where the paper's corner lands."""

    way: str = "halve"
    angle_deg: int = 60
    steps: int = 2
    mark_cm: float = 13.0
    corner_cm: float = 12.0

    def __post_init__(self) -> None:
        if self.way not in ("halve", "ruler", "paper"):
            raise ValueError("the way is halve, ruler or paper")
        if not (ANGLE_DEG[0] <= self.angle_deg <= ANGLE_DEG[1] and self.angle_deg == int(self.angle_deg)):
            raise ValueError("the angle is 30 to 90 whole degrees")
        if not (STEPS[0] <= self.steps <= STEPS[1] and self.steps == int(self.steps)):
            raise ValueError("there are 1 to 8 halvings")
        if not MARK_CM[0] <= self.mark_cm <= MARK_CM[1]:
            raise ValueError("the mark lies 5 to 15 cm from the vertex")
        if not CORNER_CM[0] <= self.corner_cm <= CORNER_CM[1]:
            raise ValueError("the corner lands 5.19 to 19 cm from the edge")


@dataclass(frozen=True)
class Figures:
    """A third of the angle and the angle found instead; by how much it misses, in centimetres (halving: along the circle; the ruler: the
    length between circle and line, less the marks' distance; the paper: the second point's distance from the leg, positive below it), and
    whether that fits; where mark and corner would fit; and whether ruler and compass alone can cut this angle in three."""

    third_deg: float
    found_deg: float
    miss_cm: float
    fits: bool
    mark_fit_cm: float
    corner_fit_cm: float
    exact: bool


def can_third(degrees: int) -> bool:
    """Whether ruler and compass alone can cut an angle of so many whole degrees in three."""
    return degrees % 9 == 0


def second_point(corner_cm: float) -> tuple[float, float]:
    """Where the second crease's end comes to lie when the corner lands there: right and up from the corner's old place, centimetres."""
    away = corner_cm**2 + CREASE_CM**2
    return (
        corner_cm - 4 * CREASE_CM**2 * corner_cm / away,
        CREASE_CM + 2 * CREASE_CM * (corner_cm**2 - CREASE_CM**2) / away,
    )


def _found(s: Setup, angle: float) -> tuple[float, float]:
    """The angle found, in radians, and the miss."""
    if s.way == "halve":
        found = angle * (1 - (-0.5) ** s.steps) / 3
        return found, RADIUS_CM * (found - angle / 3)
    if s.way == "ruler":
        up = RADIUS_CM * math.sin(angle)
        tilt = math.atan2(up, s.mark_cm + RADIUS_CM * math.cos(angle))
        # From the mark to the leg's point on the circle, less the chord between the ruler's two crossings.
        return tilt, up / math.sin(tilt) - 2 * RADIUS_CM * math.cos(angle - tilt) - RADIUS_CM
    x, y = second_point(s.corner_cm)
    return math.atan2(CREASE_CM, s.corner_cm), x * math.sin(angle) - y * math.cos(angle)


def figures(s: Setup) -> Figures:
    """What the chosen way finds, and what it should find."""
    angle = math.radians(s.angle_deg)
    found, miss = _found(s, angle)
    return Figures(
        third_deg=s.angle_deg / 3,
        found_deg=math.degrees(found),
        miss_cm=miss,
        fits=s.way != "halve" and abs(miss) < FITS_CM,
        mark_fit_cm=2 * RADIUS_CM * math.cos(angle / 3),
        corner_fit_cm=CREASE_CM / math.tan(angle / 3),
        exact=can_third(s.angle_deg),
    )
