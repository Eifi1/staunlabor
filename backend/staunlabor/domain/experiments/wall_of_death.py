"""Round the wall on a motorbike (the page ``wallrider``): how fast one must ride round the inside of an upright, round
wall so that the tyres carry the weight, how far the bike then leans up from the level, and what that weighs on the rider.

**The balance** (:func:`figures`). The wall presses inwards, and that push is all that bends the way into a circle; the
friction of the tyres points up the wall and has to carry the weight. It can be ``μ`` times the push at most (Wikipedia,
"Friction", Coulomb's model). So the wall must press with ``1/μ`` times the weight, whatever the wall's size: ScienceABC,
"Science behind the Wall of Death", writes the same as ``v ≥ √(gR/μ)`` for a point on the wall. The mass cancels.

**Where the mass is.** The common centre of mass of bike and rider is ``h`` from the wall, so it goes round on a smaller
circle, ``r = R − h·cos φ``, and slower than the tyres, by ``r/R``; the push is ``m·v²·r/R²`` and the least speed
``R·√(g/(μ·r))``. German Wikipedia ("Steilwand", physical estimates) says it in words: the centre nearer the axis has less
centrifugal force, and the rider needs a little more speed to hold on. The formula is derived here.

**The lean.** Nobody tips over while the wall's push and the friction together point from the tyre through the centre of
mass: ``tan φ = weight/push``, measured from the level. As ``r`` depends on ``φ``, the angle is found by halving. The bike
can lean ``arctan μ`` at most; there the tyres let go.

**The slide.** Below the least speed the friction, still ``μ`` times the push, carries only a part of the weight, and the
rest pulls him down, ``g·(1 − v²/v_least²)``. That he keeps his speed and his balance meanwhile, and that sliding tyres
hold as well as gripping ones, is assumed.

**The numbers.** The grip of 0.7 for rubber on wood is ScienceABC's round figure, not a measurement on such a wall; the
10 m across and about 30 mph (48 km/h) are Hugh Hunt's (University of Cambridge, 2016). The centre 0.6 m from the wall and
the 2.5 m down to the slope are assumed.

**What it leaves out.** The tyres' width, which asks for some more lean on the road and here; their give; the grip that
driving forwards uses up; the wheels' spin; the air; the way up over the slope; that head and feet, at different distances
from the wall, feel different loads.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: From the tyre down to where the upright wall ends and the slope begins, m.
WAY_M = 2.5
#: Halvings of the right angle: far past a double's digits.
HALVINGS = 60


@dataclass(frozen=True)
class Setup:
    """The speed of the tyres along the wall, km/h, the wall's diameter, m, the grip between tyre and wall, and the distance
    of the common centre of mass from the wall, m, the bike standing straight out from it."""

    speed_kmh: float = 40.0
    diameter_m: float = 10.0
    grip: float = 0.7
    height_m: float = 0.6

    def __post_init__(self) -> None:
        if not 10 <= self.speed_kmh <= 130:
            raise ValueError("the speed is from 10 to 130 km/h")
        if not 6 <= self.diameter_m <= 40:
            raise ValueError("the wall is from 6 to 40 m across")
        if not 0.3 <= self.grip <= 1.2:
            raise ValueError("the grip is from 0.3 to 1.2")
        if not 0 <= self.height_m <= 0.9:
            raise ValueError("the centre of mass is from 0 to 0.9 m from the wall")


@dataclass(frozen=True)
class WallFigures:
    """The least speed that holds, km/h; the bike's lean up from the level, degrees; the wall's push and all that weighs on
    the rider, both in weights; the grip that would do; a lap, s; and how long he slides down the wall, s, naught if he
    holds."""

    least_kmh: float
    lean_deg: float
    load_g: float
    felt_g: float
    grip_needed: float
    lap_s: float
    down_s: float


def _lean_rad(setup: Setup, turning: float) -> float:
    """The lean at which push and friction point through the centre of mass, ``turning`` the square of the turns' rate."""
    low, high = 0.0, math.pi / 2
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        circle = setup.diameter_m / 2 - setup.height_m * math.cos(middle)
        if turning * circle * math.sin(middle) > G * math.cos(middle):
            high = middle
        else:
            low = middle
    return (low + high) / 2


def figures(setup: Setup) -> WallFigures:
    """What the wall does to a rider at the setup's speed, and the speed below which it lets him go."""
    radius = setup.diameter_m / 2
    speed = setup.speed_kmh / 3.6
    steepest = math.atan(setup.grip)
    least = radius * math.sqrt(G / (setup.grip * (radius - setup.height_m * math.cos(steepest))))
    slides = speed < least
    turning = (speed / radius) ** 2
    lean = steepest if slides else _lean_rad(setup, turning)
    load = turning * (radius - setup.height_m * math.cos(lean)) / G
    pull = G * (1 - (speed / least) ** 2)
    return WallFigures(
        least_kmh=3.6 * least,
        lean_deg=math.degrees(lean),
        load_g=load,
        felt_g=load * math.hypot(1, setup.grip) if slides else math.hypot(1, load),
        grip_needed=1 / load,
        lap_s=2 * math.pi * radius / speed,
        down_s=math.sqrt(2 * WAY_M / pull) if slides else 0.0,
    )
