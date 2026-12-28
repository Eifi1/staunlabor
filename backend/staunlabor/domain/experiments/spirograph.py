"""The flower drawn by a cogwheel (the page ``spirograph``): a wheel rolls inside a ring, teeth in teeth, with a pen in one of its holes.

**The line** is a hypotrochoid (Wikipedia "Hypotrochoid", "Spirograph"): the wheel's centre goes round the ring's, and the pen goes round the
wheel's centre the other way. With ``R`` teeth in the ring and ``r`` on the wheel, both radii are as the teeth, so
``x = (R − r)·cos t + d·cos((R − r)/r·t)`` and ``y = (R − r)·sin t − d·sin((R − r)/r·t)``.

**The petals.** The pen is farthest out each time ``r`` teeth more have gone by. It is back where it began when that has happened ``p`` times
and the wheel has been round ``u`` times, for the smallest whole numbers with ``p·r = u·R``: ``p = R/gcd(R, r)`` petals after
``u = r/gcd(R, r)`` rounds (K. Steckles, "The Mathematics of Spirograph", 2021; Wikipedia "Hypocycloid"). The hole does not enter, except
that a pen in the wheel's middle draws a circle, closed after one round.

**Left out:** the play between the teeth, a slipping wheel, the pen's thickness; and that a real wheel has holes only at some places, none on
the rim. The wheel rolling round the ring's outside (an epitrochoid) is not modelled.
"""

from __future__ import annotations

import math
from dataclasses import dataclass


def _within(name: str, v: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(v) and lowest <= v <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Setup:
    #: The teeth on the ring's inside and on the wheel.
    ring_teeth: int = 96
    wheel_teeth: int = 60
    #: How far the pen's hole is from the wheel's middle, in hundredths of the wheel's radius.
    hole_pct: float = 70.0

    def __post_init__(self) -> None:
        _within("ring_teeth", self.ring_teeth, 90, 120)
        _within("wheel_teeth", self.wheel_teeth, 20, 84)
        _within("hole_pct", self.hole_pct, 0, 100)
        if self.ring_teeth != int(self.ring_teeth) or self.wheel_teeth != int(self.wheel_teeth):
            raise ValueError("teeth must be whole numbers")


@dataclass(frozen=True)
class Place:
    #: The wheel's centre and the pen, from the ring's centre, in ring radii.
    centre_x: float
    centre_y: float
    pen_x: float
    pen_y: float
    #: How far the wheel is turned as seen from the paper, degrees, within a turn; backwards, so never above naught.
    turned_deg: float


def place(s: Setup, rounds: float) -> Place:
    """The wheel and its pen when the wheel has been ``rounds`` times round the ring; the pen starts farthest out, on the x axis."""
    if not (math.isfinite(rounds) and rounds >= 0):
        raise ValueError("rounds must be a number from 0")
    wheel = s.wheel_teeth / s.ring_teeth
    arm = 1 - wheel
    pen = s.hole_pct / 100 * wheel
    own = rounds * (s.ring_teeth - s.wheel_teeth) / s.wheel_teeth
    around = 2 * math.pi * (rounds - math.floor(rounds))
    back = 2 * math.pi * (own - math.floor(own))
    x, y = arm * math.cos(around), arm * math.sin(around)
    return Place(
        centre_x=x,
        centre_y=y,
        pen_x=x + pen * math.cos(back),
        pen_y=y - pen * math.sin(back),
        turned_deg=-360 * (own - math.floor(own)),
    )


@dataclass(frozen=True)
class Figures:
    #: The greatest number that divides both counts of teeth.
    shared: int
    #: How often the pen is farthest out until the line closes; naught for a pen in the wheel's middle.
    petals: int
    #: How often the wheel has been round the ring by then, how often it has turned as seen from the paper, and how many teeth have gone by.
    rounds: int
    own_turns: float
    teeth: int
    #: From one petal's tip to the next that is drawn, round the ring, degrees.
    step_deg: float
    #: The pen farthest from the ring's centre and nearest to it, in hundredths of the ring's radius.
    far_pct: float
    near_pct: float


def figures(s: Setup) -> Figures:
    """The page's numbers of the flower ``s``."""
    ring, wheel = s.ring_teeth, s.wheel_teeth
    shared = math.gcd(ring, wheel)
    circle = s.hole_pct == 0
    rounds = 1 if circle else wheel // shared
    arm, pen = 100 * (ring - wheel) / ring, s.hole_pct * wheel / ring
    return Figures(
        shared=shared,
        petals=0 if circle else ring // shared,
        rounds=rounds,
        own_turns=rounds * (ring - wheel) / wheel,
        teeth=rounds * ring,
        step_deg=360 * wheel / ring,
        far_pct=arm + pen,
        near_pct=abs(arm - pen),
    )
