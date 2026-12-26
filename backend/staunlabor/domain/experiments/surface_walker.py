"""The runner on the water (the page ``waterstrider``): what the surface of a pond can carry under the legs of a water strider,
against what the animal weighs; how that turns out for a larger animal of the same shape, and with soap in the water.

**The force.** A long thin leg lies on the water and dents it. On both sides the surface draws at the leg, along itself, with its
tension ``γ`` for every metre; where it rises at the angle ``ψ`` to the level, its upward part is ``γ·sin ψ``. So a metre of leg
is carried by ``2·γ·sin ψ`` (Bush and Hu, "Walking on Water", Annu. Rev. Fluid Mech. 38, 2006, figure 3: "weight is supported
principally by the curvature force per unit length 2σ sinθ"). It cannot be more than ``2·γ``: 144 mN/m by Koh and others
(Science 349, 2015), 145.6 with water's 72.8 mN/m at 20 °C (Wikipedia, "Surface tension").

**The dimple.** Beside a long leg the surface is Young and Laplace's with gravity, ``z = ℓ²·dφ/ds``. Its first integral gives the
depth ``2·ℓ·sin(ψ/2)`` with the capillary length ``ℓ = √(γ/(ρ·g))`` and, integrated once more, the profile of
:func:`surface` (both derived). The deepest dimple is ``√2·ℓ`` (Baek and others, Sci. Rep. 10, 18657, 2020: the critical depth
"just before meniscus breaking"). The water that is missing in it weighs what the leg carries (Keller 1998, as Bush and Hu tell
it; a thin leg's own volume is naught here).

**Wetting.** On a thin leg with the contact angle ``θ`` the surface can rise no steeper than ``θ`` before it closes over the leg
(derived: at the bottom of a round leg it leaves at ``θ − 180°``, at the top at ``θ``). So the most is ``2·γ·sin θ``, and ``2·γ``
from 90° on: beyond that the angle changes nothing (Vella, Lee and Kim 2006 as Gao and Feng, J. Fluid Mech. 668, 2011, tell it).
The strider's hairy legs have 168° (Gao and Jiang 2004, in Hu and Bush, J. Fluid Mech. 644, 2010). Soap not only weakens the
surface, it wets the hairs, and that is what sinks the animal (Hu and Bush 2010).

**The animals** (:data:`ANIMALS`). Mean mass, body length and "maximum wetted leg length" (tibia and tarsus) of the middle and
the hind legs, measured by Kim and others (the supplement to their preprint of PNAS 120, e2219972120, 2023, tables S1 and S3).

**Left out, or assumed**: the load is shared evenly along the middle and the hind legs, all of whose length lies flat; the short
front legs carry nothing. Real legs bend, so long ones do not use their whole length, and the most is an upper bound. No leg
ends, no buoyancy of the leg, no dimple that touches the next, nothing that moves: no stroke, no jump, no wave.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Animal = Literal["paludum", "tigrina", "gigas"]

DENSITY_KG_M3 = 1000.0
G_M_S2 = 9.80665


@dataclass(frozen=True)
class Build:
    """An animal as it was measured: its mass, its body's length, and what of one middle and one hind leg can lie on the water."""

    mass_mg: float
    body_mm: float
    middle_mm: float
    hind_mm: float


ANIMALS: dict[Animal, Build] = {
    "paludum": Build(48.0, 15.5, 13.4, 9.5),
    "tigrina": Build(115.0, 17.2, 23.9, 19.1),
    "gigas": Build(414.0, 35.2, 53.5, 73.5),
}

#: The sliders' ends.
TIMES = (0.5, 5.0)
RIDERS = (0, 20)
TENSION_MN_M = (20.0, 75.0)
CONTACT_DEG = (0.0, 180.0)


def _check(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


@dataclass(frozen=True)
class Setup:
    """The page's start: a common pond skater as it is, nobody on its back, on clean water."""

    animal: Animal = "paludum"
    #: How many times as long as in nature, in every direction.
    times: float = 1.0
    #: How many more of its kind and size it carries.
    riders: int = 0
    tension_mn_m: float = 72.8
    contact_deg: float = 168.0

    def __post_init__(self) -> None:
        if self.animal not in ANIMALS:
            raise ValueError("the animal is one of the three measured")
        _check(self.times, TIMES, "the animal is 0.5 to 5 times as large as in nature")
        if isinstance(self.riders, bool) or not isinstance(self.riders, int):
            raise ValueError("it carries whole animals")
        _check(self.riders, RIDERS, "it carries 0 to 20 more of its kind")
        _check(self.tension_mn_m, TENSION_MN_M, "the surface tension is 20 to 75 mN/m")
        _check(self.contact_deg, CONTACT_DEG, "the contact angle is 0 to 180 degrees")


@dataclass(frozen=True)
class WaterstriderFigures:
    mass_mg: float
    body_mm: float
    #: The four legs' length on the water.
    legs_mm: float
    #: What a metre of leg can carry at most, and all four; the animal's weight; its weight with what sits on it.
    break_mn_m: float
    most_mn: float
    weight_mn: float
    load_mn: float
    #: How many times its own weight the surface could carry, and at how many times nature's size that is once.
    margin: float
    limit_times: float
    #: How much leg would do for this load; none does where the water wets the legs.
    needed_mm: float | None
    floats: bool
    #: How steeply the surface rises from the leg and how deep the dimple is; none where the animal sinks.
    slope_deg: float | None
    depth_mm: float | None
    deepest_mm: float
    #: The water missing in the four dimples.
    hollow_mm3: float | None


def _capillary_mm(setup: Setup) -> float:
    return 1000 * math.sqrt(setup.tension_mn_m / 1000 / (DENSITY_KG_M3 * G_M_S2))


def _steepest(setup: Setup) -> float:
    """The steepest the surface can rise from the leg, in radians: the contact angle, and no more than upright."""
    return math.radians(min(90.0, setup.contact_deg))


def _depth_mm(setup: Setup, slope: float) -> float:
    return 2 * _capillary_mm(setup) * math.sin(slope / 2)


def figures(setup: Setup) -> WaterstriderFigures:
    build = ANIMALS[setup.animal]
    mass = build.mass_mg * setup.times**3
    legs = 2 * (build.middle_mm + build.hind_mm) * setup.times
    per_metre = 2 * setup.tension_mn_m * math.sin(_steepest(setup))
    most = per_metre * legs / 1000
    weight = mass * G_M_S2 / 1000
    load = weight * (1 + setup.riders)
    floats = load <= most
    slope = math.asin(min(1.0, load / (2 * setup.tension_mn_m * legs / 1000))) if floats else None
    return WaterstriderFigures(
        mass_mg=mass,
        body_mm=build.body_mm * setup.times,
        legs_mm=legs,
        break_mn_m=per_metre,
        most_mn=most,
        weight_mn=weight,
        load_mn=load,
        margin=most / weight,
        limit_times=setup.times * math.sqrt(most / weight),
        needed_mm=1000 * load / per_metre if per_metre > 0 else None,
        floats=floats,
        slope_deg=None if slope is None else math.degrees(slope),
        depth_mm=None if slope is None else _depth_mm(setup, slope),
        deepest_mm=_depth_mm(setup, _steepest(setup)),
        hollow_mm3=None if slope is None else 2 * legs * _capillary_mm(setup) ** 2 * math.sin(slope),
    )


def surface(setup: Setup, slope_deg: float, points: int) -> list[tuple[float, float]]:
    """The surface beside a leg where it rises at ``slope_deg``: how far from the leg and how far under the level, mm, from the
    leg outwards, each point's slope a fixed share of the last one's until the surface is as good as level."""
    _check(slope_deg, (0.0, 90.0), "the surface rises at 0 to 90 degrees")
    if points < 2:
        raise ValueError("a line has two points or more")
    length, start = _capillary_mm(setup), math.radians(slope_deg)
    if start == 0:
        return [(0.0, 0.0), (6 * length, 0.0)]

    def out(slope: float) -> float:
        return math.log(math.tan(slope / 4)) + 2 * math.cos(slope / 2)

    line = []
    for k in range(points):
        slope = start * math.exp(-6 * k / (points - 1))
        line.append((length * (out(start) - out(slope)), _depth_mm(setup, slope)))
    return line
