"""The cart pulls back (the page ``horsecart``): a horse sets off with a cart that pulls on it exactly as hard as it pulls on the cart.

**The puzzle** is as old as the law. "If a horse draws a stone tied to a rope, the horse (if I may so say) will be equally drawn back towards
the stone" (Newton's *Principia*, Motte's translation, the third law). The two pulls do not cancel, because they act on two bodies: "Forces
between components of a system cancel", those on different systems do not (OpenStax, *College Physics 2e*, §4.4, whose professor
with her cart is this model with other numbers).

**The model** (:func:`figures`). Everything is level and on one line. The hooves push the ground back with ``F``, so the ground pushes the
horse on with ``F``. The traces pull the cart on and the horse back, both with ``T``. The ground holds the wheels back with ``R``. Horse and
cart go together: ``m·a = F − T``, ``M·a = T − R``, so ``a = (F − R)/(m + M)`` and ``T = R + M·a``.

**The wheels** hold a standing cart back as hard as it is pulled, but no harder than ``c·M·g``, and a rolling one just so hard; that they start no
harder than they roll is the page's simplification. English Wikipedia's "Rolling resistance" gives ``c`` = 0.0385 to 0.0730 for a stagecoach
on a dirt road, the upper end with soft snow on it.

**The hooves** hold up to ``μ_s·m·g``; a horse that tries to push harder slips, and both
forces of that pair are only ``μ_k·m·g``. No source for hooves was
found, so the numbers are OpenStax's for shoes, on wood and on ice, as :mod:`rope_pull` has them, and a ground with no grip at all.

**The walk.** The horse pushes evenly until both go 7 km/h, a horse's walk (English Wikipedia, "Horse gait"), and from then on only as hard
as the wheels hold back: nothing is left over on any of the bodies, and they go on.

**Left out:** the slope, the air, the traces' weight and stretch and their slant, which would lift the cart or load the horse, the jerks of the
steps, how long a horse can push so hard, and the cart's load on its axles. The ground's share goes to the whole Earth, which is
too heavy to show it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.rope_pull import FLOORS

#: Standard gravity, m/s².
G = 9.80665
#: What the hooves stand on: how firmly it holds (μ_s) and how much it still gives a hoof that slips (μ_k).
GROUNDS: dict[str, tuple[float, float]] = {
    "firm": FLOORS["wood"],
    "ice": FLOORS["shoes_ice"],
    "smooth": FLOORS["smooth"],
}
#: A horse's walk, m/s: 7 km/h.
WALK_M_S = 7 / 3.6
#: The sliders' ends.
PUSH_N = (50.0, 4000.0)
HORSE_KG = (50.0, 1000.0)
CART_KG = (10.0, 3000.0)
ROLLING = (0.0, 0.15)


@dataclass(frozen=True)
class Setup:
    """How hard the horse tries to push, N; the ground; horse and cart, kg; the share of its weight the cart's wheels hold it back with."""

    push_n: float = 1000.0
    ground: str = "firm"
    horse_kg: float = 700.0
    cart_kg: float = 1000.0
    rolling: float = 0.04

    def __post_init__(self) -> None:
        if not (math.isfinite(self.push_n) and PUSH_N[0] <= self.push_n <= PUSH_N[1]):
            raise ValueError(f"the hooves push with {PUSH_N[0]:g} to {PUSH_N[1]:g} N")
        if self.ground not in GROUNDS:
            raise ValueError(f"the ground is one of {', '.join(GROUNDS)}")
        if not (math.isfinite(self.horse_kg) and HORSE_KG[0] <= self.horse_kg <= HORSE_KG[1]):
            raise ValueError(f"the horse weighs {HORSE_KG[0]:g} to {HORSE_KG[1]:g} kg")
        if not (math.isfinite(self.cart_kg) and CART_KG[0] <= self.cart_kg <= CART_KG[1]):
            raise ValueError(f"the cart weighs {CART_KG[0]:g} to {CART_KG[1]:g} kg")
        if not (math.isfinite(self.rolling) and ROLLING[0] <= self.rolling <= ROLLING[1]):
            raise ValueError(f"the wheels hold back {ROLLING[0]:g} to {ROLLING[1]:g} of the cart's weight")


@dataclass(frozen=True)
class Forces:
    """The three pairs, N: each force stands on two bodies, the other way round."""

    #: The ground on the horse, on; the horse on the ground, back.
    ground_n: float
    #: The traces on the cart, on; on the horse, back.
    trace_n: float
    #: The ground on the cart's wheels, back; the wheels on the ground, on.
    wheels_n: float


@dataclass(frozen=True)
class HorsecartFigures:
    #: The hardest push the hooves can make without slipping, N, and whether this one makes them slip.
    grip_n: float
    slips: bool
    #: What the wheels hold a rolling cart back with, N.
    rolling_n: float
    accel_m_s2: float
    #: When both go at a walk, s; none where they never set off.
    walk_s: float | None
    #: The forces as the horse pushes off, and at a steady walk; none where they never set off.
    first: Forces
    steady: Forces | None


def figures(setup: Setup) -> HorsecartFigures:
    holds, slides = GROUNDS[setup.ground]
    weight = setup.horse_kg * G
    grip = holds * weight
    slips = setup.push_n > grip
    ground = slides * weight if slips else setup.push_n
    rolling = setup.rolling * setup.cart_kg * G
    if ground <= rolling:
        # The wheels hold back just as hard as they are pulled: every force is the same, and nothing sets off.
        return HorsecartFigures(grip, slips, rolling, 0.0, None, Forces(ground, ground, ground), None)
    accel = (ground - rolling) / (setup.horse_kg + setup.cart_kg)
    first = Forces(ground, rolling + setup.cart_kg * accel, rolling)
    return HorsecartFigures(grip, slips, rolling, accel, WALK_M_S / accel, first, Forces(rolling, rolling, rolling))


def travel(accel_m_s2: float, t_s: float) -> tuple[float, float]:
    """How fast both go after ``t_s``, m/s, and how far they have come, m: evenly faster up to a walk, then at a walk."""
    if accel_m_s2 <= 0:
        return 0.0, 0.0
    gathering = min(t_s, WALK_M_S / accel_m_s2)
    speed = accel_m_s2 * gathering
    return speed, speed * gathering / 2 + speed * (t_s - gathering)
