"""Two falls into a climbing rope: a short one on a short rope beside a deep one on a long rope, and which pulls harder.

Two equal weights are tied to ropes of one kind, each rope to a fixed point. Each weight falls ``h`` metres before its
rope is straight; then the rope stretches until the weight stands still. The page asks how hard the ropes pull at that
moment.

**The model** is the undamped spring of the standard equation (Wikipedia, "Fall factor"; Wexler 1950, as MIT's ES.255
"Rope Behavior" has it). A rope of length ``L`` is a spring of ``k = M/L``; ``M``, the force that would stretch it by its
own length, belongs to the rope and not to its length (MIT's "rope modulus", 24,000 N for a run-of-the-mill rope). The
energy, ``m·g·(h + x) = ½·k·x²``, gives the greatest pull ``F = m·g + √((m·g)² + 2·m·g·M·h/L)``: of the fall and the rope
only the fall factor ``f = h/L`` is left in it. The stretch ``x = F·L/M`` grows with the rope, and so does the time it
takes (:func:`brake_s`, from the spring's motion): the deeper fall brings more momentum and takes longer to stop.

**The ropes.** The climbing rope is MIT's; in the drop of the standard (80 kg, 4.6 m on 2.6 m of rope, factor 1.77) the
model has it pull with 9.0 kN (other summaries of the standard give 4.8 m on 2.8 m), where the standard allows 12 kN (Petzl) and 40 % of stretch (BMC). The static rope just
meets UIAA 110: 2.5 % more at 150 kg than at the 50 kg it is measured from, pulled slowly. A climbing rope is stiffer in a fall than when pulled slowly, so the
static rope's pull here is rather too small.

**What it leaves out.** The body, the harness and the knot, which give; the rope slipping in the belayer's hands or
device; friction in the carabiners, which leaves only part of the rope to stretch; a real rope's curve, which is no
straight line, and its losses, which bring the weight to rest almost without a bounce: so the film ends at the lowest
point. The rope's own mass, the air, and whatever stands in the way of the fall. It is no tool for climbing.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: The static rope: what 100 kg more, from a preload of 50 to 150 kg, stretch by 2.5 %, in kilonewtons for its whole length.
STATIC_KN = 100 * G / 0.025 / 1000
#: The standard's drop: the weight, the fall and the rope.
TEST_KG = 80.0
TEST_FALL_M = 4.6
TEST_ROPE_M = 2.6
#: The bounds of the page's settings.
LEAST_ROPE_M = 1.0
MOST_ROPE_M = 40.0
#: From a rope's length above its fixed point to as far below: no fall is deeper than twice the rope.
MOST_FACTOR = 2.0
LEAST_KG = 40.0
MOST_KG = 120.0
LEAST_KN = 20.0
MOST_KN = 80.0


@dataclass(frozen=True)
class Setup:
    #: L and h of the fall on the left, m.
    left_rope_m: float = 5.0
    left_fall_m: float = 4.0
    #: And on the right.
    right_rope_m: float = 20.0
    right_fall_m: float = 16.0
    #: m: each of the two weights.
    mass_kg: float = 80.0
    #: M: the force that would stretch the rope to twice its length.
    stiffness_kn: float = 24.0

    def __post_init__(self) -> None:
        for rope, fall in ((self.left_rope_m, self.left_fall_m), (self.right_rope_m, self.right_fall_m)):
            if not (math.isfinite(rope) and LEAST_ROPE_M <= rope <= MOST_ROPE_M):
                raise ValueError("a rope is 1 to 40 m long")
            if not (math.isfinite(fall) and 0 <= fall <= MOST_FACTOR * rope):
                raise ValueError("a fall is at most twice as deep as the rope is long")
        if not (math.isfinite(self.mass_kg) and LEAST_KG <= self.mass_kg <= MOST_KG):
            raise ValueError("the weight is 40 to 120 kg")
        if not (math.isfinite(self.stiffness_kn) and LEAST_KN <= self.stiffness_kn <= MOST_KN):
            raise ValueError("the rope's stiffness is 20 to 80 kN")


@dataclass(frozen=True)
class Drop:
    #: f: how many metres of fall come to each metre of rope.
    factor: float
    #: How long the weight falls freely, and how fast it is then.
    fall_s: float
    speed_m_s: float
    #: The rope's greatest pull, how far it is then stretched, and how long that took from when it was straight.
    peak_kn: float
    stretch_m: float
    brake_s: float


@dataclass(frozen=True)
class Figures:
    left: Drop
    right: Drop
    #: The same rope in the standard's drop: its greatest pull, and its stretch as a share of its length.
    test_kn: float
    test_stretch: float


def peak_kn(mass_kg: float, stiffness_kn: float, factor: float) -> float:
    """``F = m·g + √((m·g)² + 2·m·g·M·f)``: the rope's greatest pull."""
    weight = mass_kg * G / 1000
    return weight + math.sqrt(weight * weight + 2 * weight * stiffness_kn * factor)


def pace(mass_kg: float, stiffness_kn: float, rope_m: float) -> float:
    """``ω = √(M/(m·L))``: how fast the weight would swing on this rope, radians a second."""
    return math.sqrt(1000 * stiffness_kn / (mass_kg * rope_m))


def brake_s(mass_kg: float, stiffness_kn: float, rope_m: float, fall_m: float) -> float:
    """From the rope straight to the lowest point: ``(π − atan(ω·v/g))/ω``."""
    omega = pace(mass_kg, stiffness_kn, rope_m)
    return (math.pi - math.atan(omega * math.sqrt(2 * G * fall_m) / G)) / omega


def pull_kn(mass_kg: float, stiffness_kn: float, rope_m: float, fall_m: float, t_s: float) -> float:
    """The rope's pull ``t`` seconds after it was straight: ``m·g·(1 − cos ωt) + m·v·ω·sin ωt``."""
    omega = pace(mass_kg, stiffness_kn, rope_m)
    speed = math.sqrt(2 * G * fall_m)
    return mass_kg * (G * (1 - math.cos(omega * t_s)) + speed * omega * math.sin(omega * t_s)) / 1000


def moment(mass_kg: float, stiffness_kn: float, rope_m: float, fall_m: float, t_s: float) -> tuple[float, float]:
    """``t`` seconds after the weight was let go: how far it is below the rope's fixed point (above it, less than
    naught), m, and the rope's pull, kN. From the lowest point on it stays there: the model ends."""
    free = math.sqrt(2 * fall_m / G)
    if t_s < free:
        return rope_m - fall_m + G * t_s * t_s / 2, 0.0
    into = min(t_s - free, brake_s(mass_kg, stiffness_kn, rope_m, fall_m))
    pull = pull_kn(mass_kg, stiffness_kn, rope_m, fall_m, into)
    return rope_m * (1 + pull / stiffness_kn), pull


def drop(mass_kg: float, stiffness_kn: float, rope_m: float, fall_m: float) -> Drop:
    """One fall's numbers."""
    peak = peak_kn(mass_kg, stiffness_kn, fall_m / rope_m)
    return Drop(
        factor=fall_m / rope_m,
        fall_s=math.sqrt(2 * fall_m / G),
        speed_m_s=math.sqrt(2 * G * fall_m),
        peak_kn=peak,
        stretch_m=rope_m * peak / stiffness_kn,
        brake_s=brake_s(mass_kg, stiffness_kn, rope_m, fall_m),
    )


def figures(setup: Setup) -> Figures:
    """The page's numbers: both falls, and the rope in the standard's drop."""
    test = peak_kn(TEST_KG, setup.stiffness_kn, TEST_FALL_M / TEST_ROPE_M)
    return Figures(
        left=drop(setup.mass_kg, setup.stiffness_kn, setup.left_rope_m, setup.left_fall_m),
        right=drop(setup.mass_kg, setup.stiffness_kn, setup.right_rope_m, setup.right_fall_m),
        test_kn=test,
        test_stretch=test / setup.stiffness_kn,
    )
