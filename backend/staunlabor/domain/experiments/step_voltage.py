"""The voltage between two feet: how a lightning current spreads in the ground, and what a stride bridges of it.

The exhibit is a meadow, a stroke of lightning some way off, and somebody standing there: a person striding or with the feet
together, or a cow. The page is ``stepvoltage``.

**The model.** The current ``I`` enters the ground at one point and spreads evenly to all sides in it, over half-spheres: at
the distance ``r`` it runs through ``2πr²``, so its density is ``J = I/(2πr²)``. Ohm's law in the ground, ``E = ρJ``, and the
field added up from far away give the potential ``V(r) = ρI/(2πr)``, as English Wikipedia's "Earth potential rise" has it for
a point outside the electrode. Between two feet stands the difference (:func:`figures`). The distance is that of the middle
between the feet, and the angle is the one between the line from foot to foot and the way to the strike: 0 is a step towards
it, 90 a step along the circle round it, where both feet have the same potential (the VDE: "erzeugt eine minimale
Schrittspannung").

**The numbers.** 30 kA is the average negative stroke (Wikipedia, "Lightning"); the grounds are the mean values of German
Wikipedia's "Erdungswiderstand": bog 30, humus and loamy sand 100, damp gravel 1000, rocky ground 2000 Ωm. A stride of 0.6 m
is the "2 feet" the US National Weather Service gives between the contact points of a person standing. **Assumed here**: feet
together still 0.1 m apart (the middles of the soles), a cow's front and hind hooves 1.5 m.

**Left out.** How fast the current rises: a study for a launch pad (Chai and others, NASA, 1991) reckons with it and finds a
higher step voltage at every distance. Layers in the ground, roots, pipes and wires; sparks along and in the ground close to
the strike; shoes and the body, which itself changes the voltage. So the engine says nothing of the current through a body,
nor of what is dangerous.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The bounds of the inputs: kA, ohm metres, metres, metres, degrees.
CURRENT_KA = (5.0, 120.0)
RESISTIVITY_OHM_M = (10.0, 5000.0)
DISTANCE_M = (3.0, 100.0)
SPAN_M = (0.1, 2.0)
ANGLE_DEG = (0.0, 90.0)

#: The feet together, a person's stride, a cow's front to hind hooves, m.
TOGETHER_M = 0.1
STRIDE_M = 0.6
COW_M = 1.5


@dataclass(frozen=True)
class Stance:
    """The stroke, the ground, and how somebody stands there."""

    current_ka: float = 30.0
    resistivity_ohm_m: float = 100.0
    distance_m: float = 20.0
    span_m: float = STRIDE_M
    angle_deg: float = 0.0

    def __post_init__(self) -> None:
        for value, (low, high), message in (
            (self.current_ka, CURRENT_KA, "the current is from 5 to 120 kA"),
            (self.resistivity_ohm_m, RESISTIVITY_OHM_M, "the ground has 10 to 5000 ohm metres"),
            (self.distance_m, DISTANCE_M, "the strike is 3 to 100 m away"),
            (self.span_m, SPAN_M, "the feet are 0.1 to 2 m apart"),
            (self.angle_deg, ANGLE_DEG, "the angle is from 0 to 90 degrees"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


@dataclass(frozen=True)
class StepFigures:
    """The two feet's distances from the strike, m, their potentials and the voltage between them, V, and what would stand
    between the feet if they were together at the same place and turned the same way, V."""

    near_m: float
    far_m: float
    near_v: float
    far_v: float
    step_v: float
    together_v: float


def potential_v(stance: Stance, r_m: float) -> float:
    """The potential of the ground at ``r_m`` from the strike against ground far away, V."""
    if not (math.isfinite(r_m) and r_m > 0):
        raise ValueError("the potential is asked at a distance above naught")
    return stance.resistivity_ohm_m * 1000 * stance.current_ka / (2 * math.pi * r_m)


def feet_m(stance: Stance, span_m: float) -> tuple[float, float]:
    """The distances of the nearer and the farther foot from the strike, ``span_m`` apart, m."""
    d, half = stance.distance_m, span_m / 2
    along = half * math.cos(math.radians(stance.angle_deg))
    across = half * math.sin(math.radians(stance.angle_deg))
    return math.hypot(d - along, across), math.hypot(d + along, across)


def step_v(stance: Stance, span_m: float) -> float:
    """The voltage between two feet ``span_m`` apart at the stance's place, V."""
    near, far = feet_m(stance, span_m)
    return potential_v(stance, near) - potential_v(stance, far)


def figures(stance: Stance) -> StepFigures:
    """What the page shows of a stance."""
    near, far = feet_m(stance, stance.span_m)
    return StepFigures(
        near_m=near,
        far_m=far,
        near_v=potential_v(stance, near),
        far_v=potential_v(stance, far),
        step_v=step_v(stance, stance.span_m),
        together_v=step_v(stance, TOGETHER_M),
    )
