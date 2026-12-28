"""One more metre of rope round the Earth (the page ``ropeearth``): a rope lies tight round a ball, gets a little longer, and is either held
at the same height all round or pulled up at one point.

**All round.** A circle of radius ``R`` has the girth ``2πR``; raised by ``h`` it has ``2π(R + h)``. The added rope ``d`` is ``2πh``, and the
ball's size drops out: ``h = d/2π`` (Wikipedia, "String girdling Earth").

**At one point** (:func:`pulled`). From the highest point the rope runs straight down to the ball on both sides, touches it there and
lies on it the rest of the way. With θ the angle at the ball's centre between the highest point and where it touches, each straight piece
is ``R·tan θ`` long and lies over an arc of ``R·θ``, so ``2R(tan θ − θ) = d``; the highest point stands ``R(1/cos θ − 1)`` above the ball (IBM
Research, "Ponder This", May 1998; Colin Wright, "The Other Rope Around The Earth"). No formula solves this for θ; Newton's rule does, on
``t = tan θ``. For a small θ, ``h ≈ ½·R^⅓·(3d/2)^⅔``.

**The balls**: a football of 69 cm girth, the middle of the Laws of the Game's 68 to 70 cm; a sphere of the Atomium in Brussels, 18 m across;
the Moon's mean radius; the Earth's at the equator; the Sun's nominal one (Wikipedia's articles of these names).

**What it leaves out.** Mountains, seas and the Earth's flattening; the rope's thickness, its weight and its stretch. A real rope of
40 000 km would stretch by far more than the metre in question.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal, NamedTuple

Ball = Literal["football", "atomium", "moon", "earth", "sun"]
Lift = Literal["even", "point"]

#: The balls' radii, m.
RADIUS_M: dict[Ball, float] = {
    "football": 0.69 / (2 * math.pi),
    "atomium": 9.0,
    "moon": 1_737_151.3,
    "earth": 6_378_137.0,
    "sun": 695_700_000.0,
}
LIFTS: tuple[Lift, ...] = ("even", "point")
#: The rope that is added, m.
EXTRA_M = (0.001, 10.0)
#: What stands beside the rope for comparison, and its height, m: a cat's shoulders (Wikipedia, "Cat": 23 to 25 cm), Bern's minster and the
#: Eiffel Tower as Wikipedia gives them; the die, the person and the house are round numbers of the page's own.
COMPANIONS_M: dict[str, float] = {
    "die": 0.01,
    "cat": 0.25,
    "person": 1.7,
    "house": 10.0,
    "minster": 100.6,
    "eiffel": 330.0,
}
#: Below this tangent, ``t − arctan t`` is summed as its series: the difference of two nearly equal numbers would lose its digits.
SERIES_BELOW = 0.1


@dataclass(frozen=True)
class Setup:
    """The ball, the rope that is added, m, and how it is raised: evenly all round, or at one point."""

    ball: Ball = "earth"
    extra_m: float = 1.0
    lift: Lift = "even"

    def __post_init__(self) -> None:
        if self.ball not in RADIUS_M:
            raise ValueError("the ball must be football, atomium, moon, earth or sun")
        if self.lift not in LIFTS:
            raise ValueError("the rope is raised even or at one point")
        if not EXTRA_M[0] <= self.extra_m <= EXTRA_M[1]:
            raise ValueError(f"the added rope, m, must be {EXTRA_M[0]:g} to {EXTRA_M[1]:g}")


class Pulled(NamedTuple):
    """The rope's highest point above the ball, m, and how far from under it, along the ball, the rope touches down on either side, m."""

    height_m: float
    touch_m: float


@dataclass(frozen=True)
class RopeearthFigures:
    """The ball's radius and girth, m; the rope's height raised evenly, and pulled up at one point, m; how far from there it touches down, m,
    and how steeply it rises, °; the height of the way chosen, m, and what stands beside it."""

    radius_m: float
    girth_m: float
    even_m: float
    pulled_m: float
    touch_m: float
    slope_deg: float
    height_m: float
    companion: str


def _beyond(t: float) -> float:
    """``t − arctan t``: how much longer the tangent is than its arc, on a ball of radius 1."""
    if t >= SERIES_BELOW:
        return t - math.atan(t)
    return sum((-1) ** (k + 1) * t ** (2 * k + 1) / (2 * k + 1) for k in range(1, 9))


def pulled(radius_m: float, extra_m: float) -> Pulled:
    """The rope pulled up at one point until it is tight."""
    if not (radius_m > 0 and extra_m > 0):
        raise ValueError("the radius and the added rope must be more than naught")
    wanted = extra_m / (2 * radius_m)
    # arctan t stays under π/2, so the root lies below this start; the curve bends upwards, so each step comes nearer from above.
    t = wanted + math.pi / 2
    while True:
        nearer = t - (_beyond(t) - wanted) * (1 + t * t) / (t * t)
        if not nearer < t:
            break
        t = nearer
    return Pulled(radius_m * t * t / (1 + math.sqrt(1 + t * t)), radius_m * math.atan(t))


def _companion(height_m: float) -> str:
    """The thing whose height is nearest to the rope's, by how many times the one is the other."""
    return min(COMPANIONS_M, key=lambda name: abs(math.log(COMPANIONS_M[name] / height_m)))


def figures(setup: Setup) -> RopeearthFigures:
    """How high the added rope comes, both ways."""
    radius = RADIUS_M[setup.ball]
    even = setup.extra_m / (2 * math.pi)
    point = pulled(radius, setup.extra_m)
    height = even if setup.lift == "even" else point.height_m
    return RopeearthFigures(
        radius_m=radius,
        girth_m=2 * math.pi * radius,
        even_m=even,
        pulled_m=point.height_m,
        touch_m=point.touch_m,
        slope_deg=math.degrees(point.touch_m / radius),
        height_m=height,
        companion=_companion(height),
    )
