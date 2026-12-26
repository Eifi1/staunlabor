"""The wall against the slope (the page ``retainingwall``): why a wall that has held a garden's soil for years gives way after rain.

A wall of concrete stands upright against level soil and holds it by its weight alone; the front leans, so that the foot is wider than
the top. Dry, or drained, the soil pushes sideways with only a part of its weight, since friction between the grains holds the rest. When the
pores behind the wall fill, the water stands against it too, and water has no friction: it pushes sideways with all of its weight.

**The push** (:func:`moment`), for one metre of wall. On a smooth, upright wall that yields a little, soil without cohesion pushes with
``K = (1 − sin φ)/(1 + sin φ)`` of the weight above it: Rankine's active earth pressure, equation 10-4 of the US Federal Highway
Administration's *Soils and Foundations Reference Manual*, volume II (FHWA NHI-06-089, 2006). Below the water the soil counts only with
the weight the water does not carry, and the water's own pressure is added in full (its equation 10-6 and section 10.3). Summed from the top down
(derived), a wall ``H`` high with water ``h`` high behind it is pushed by ``F = ½KγH² + ½Γh²`` with ``Γ = γ_w·(1 − K·(1 − s))``: the soil
as if it were dry, and the water as a second fluid a little lighter than water. ``s`` is what the filling water adds to the
soil's density. Both parts act a third of their height up.

**The wall.** It slides when the push is greater than ``μ·(W − U)``, the friction at its foot, and it tips over its front edge when the push and the
water under it turn it further than its weight holds it (the manual's figure 10-17 without the soil's friction on the wall and without the
soil in front of it). Water that stands behind the wall seeps under it too: ``U`` is its lift, taken as the full pressure at the back
edge, falling evenly to none at the front (the page's assumption; the manual's figure leaves the lift out).

**The holes.** Weep holes near the foot let the water out. The page takes them as wide enough for all that comes: the water
behind the wall then stands no higher than they do, :data:`HOLES_M` (assumed).

**The page's numbers.** φ = 30° is the lower end for loose sand in Penn State's
"Some Useful Numbers", 1.8 t/m³ a sandy soil's density in a list of the Technical University of
Freiberg, 2.4 t/m³ the manual's 150 pounds a cubic foot for concrete, 0.55 the friction the manual gives concrete on coarse sand and gravel. The
0.2 t/m³ of water that the pores still take, the top of 0.4 m and the wall's height and foot are chosen.

**What it leaves out.** Cohesion, which lets damp or clayey soil stand better, and the suction of moist sand; friction of the soil on the back of
the wall, soil in front of the foot, a sloping ground or a load behind it, frost, roots, the strength of the wall and of the ground below the front edge, and
how fast the water comes. It is no tool to judge a real wall with.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Water's weight, kN/m³.
WATER_KN_M3 = 9.81
#: The wall's density, t/m³, and how thick it is at the top, m.
WALL_DENSITY = 2.4
CREST_M = 0.4
#: What the water adds to a cubic metre of soil when it fills the pores, t.
SOAK = 0.2
#: How high above the foot the holes sit, m.
HOLES_M = 0.1
#: The widest foot the page looks for, m, and how often it halves the way to an answer.
WIDEST_M = 20.0
HALVINGS = 60

HEIGHT_M = (1.0, 4.0)
FOOT_M = (0.4, 3.0)
FRICTION_DEG = (25.0, 40.0)
DENSITY = (1.5, 2.1)
GRIP = (0.3, 0.7)


@dataclass(frozen=True)
class Setup:
    #: The wall's height and how wide its foot is, m.
    height_m: float = 2.0
    foot_m: float = 1.0
    #: The soil's angle of friction, degrees, and its drained density, t/m³.
    friction_deg: float = 30.0
    density: float = 1.8
    #: Friction at the foot, push over weight.
    grip: float = 0.55

    def __post_init__(self) -> None:
        for value, (low, high), message in (
            (self.height_m, HEIGHT_M, "the wall is 1 to 4 m high"),
            (self.foot_m, FOOT_M, "the foot is 0.4 to 3 m wide"),
            (self.friction_deg, FRICTION_DEG, "the angle of friction is 25 to 40 degrees"),
            (self.density, DENSITY, "the soil has 1.5 to 2.1 t/m³"),
            (self.grip, GRIP, "the friction at the foot is 0.3 to 0.7"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


def _share(setup: Setup) -> float:
    """How much of its weight the soil pushes sideways with."""
    s = math.sin(math.radians(setup.friction_deg))
    return (1 - s) / (1 + s)


@dataclass(frozen=True)
class Moment:
    #: The water behind the wall, m.
    level_m: float
    #: The grains' push and the water's on a metre of wall, kN.
    soil_kn: float
    water_kn: float
    #: The water's lift under the foot, kN.
    lift_kn: float
    #: What friction at the foot can hold over the push, and what holds the wall upright over what tips it.
    slide: float
    tip: float


def _balance(setup: Setup, level: float, foot: float) -> Moment:
    height, share = setup.height_m, _share(setup)
    water = WATER_KN_M3 * level**2 / 2
    dry = share * setup.density * WATER_KN_M3 * height**2 / 2
    # Under water the soil lost what the water carries of it, 1, and gained what fills its pores.
    soil = dry - share * (1 - SOAK) * water
    lift = WATER_KN_M3 * level * foot / 2
    slab = WALL_DENSITY * WATER_KN_M3 * CREST_M * height
    wedge = WALL_DENSITY * WATER_KN_M3 * (foot - CREST_M) * height / 2
    upright = slab * (foot - CREST_M / 2) + wedge * (foot - CREST_M) * 2 / 3
    turning = dry * height / 3 + (water + soil - dry) * level / 3 + lift * foot * 2 / 3
    return Moment(
        level_m=level,
        soil_kn=soil,
        water_kn=water,
        lift_kn=lift,
        slide=setup.grip * (slab + wedge - lift) / (soil + water),
        tip=upright / turning,
    )


def moment(setup: Setup, level: float) -> Moment:
    """The wall with the water so high behind it."""
    if not (math.isfinite(level) and 0 <= level <= setup.height_m):
        raise ValueError("the water stands between the foot and the top of the wall")
    return _balance(setup, level, setup.foot_m)


def _holds(now: Moment) -> bool:
    return now.slide >= 1 and now.tip >= 1


def _critical_m(setup: Setup) -> float | None:
    """The water at which the wall gives way, m: naught where it does not hold dry, none where it holds full. Halved out."""
    if _holds(moment(setup, setup.height_m)):
        return None
    if not _holds(moment(setup, 0.0)):
        return 0.0
    low, high = 0.0, setup.height_m
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        low, high = (middle, high) if _holds(moment(setup, middle)) else (low, middle)
    return high


def _foot_m(setup: Setup, level: float) -> float | None:
    """The narrowest foot that holds against so much water, m; none where 20 m do not. Halved out."""
    if _holds(_balance(setup, level, CREST_M)):
        return CREST_M
    if not _holds(_balance(setup, level, WIDEST_M)):
        return None
    low, high = CREST_M, WIDEST_M
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        low, high = (low, middle) if _holds(_balance(setup, level, middle)) else (middle, high)
    return high


@dataclass(frozen=True)
class WallFigures:
    #: How much of its weight the soil pushes sideways with.
    share: float
    #: The push on a metre of wall with no water behind it and with the water at the top, kN, and the one over the other.
    dry_kn: float
    full_kn: float
    ratio: float
    #: The push if the soil only grew heavier and the water did not press, over the dry one.
    heavier: float
    #: The water's pressure at the foot when it stands at the top, kPa.
    bottom_kpa: float
    #: The water at which the wall gives way, m: naught where it does not hold dry, none where it holds full.
    critical_m: float | None
    #: The narrowest foot that holds with the water up to the holes and up to the top, m; none beyond 20 m.
    foot_holes_m: float | None
    foot_full_m: float | None


def figures(setup: Setup) -> WallFigures:
    """The page's numbers for one wall and one soil."""
    dry, full = moment(setup, 0.0), moment(setup, setup.height_m)
    pushed = full.soil_kn + full.water_kn
    return WallFigures(
        share=_share(setup),
        dry_kn=dry.soil_kn,
        full_kn=pushed,
        ratio=pushed / dry.soil_kn,
        heavier=(setup.density + SOAK) / setup.density,
        bottom_kpa=WATER_KN_M3 * setup.height_m,
        critical_m=_critical_m(setup),
        foot_holes_m=_foot_m(setup, HOLES_M),
        foot_full_m=_foot_m(setup, setup.height_m),
    )
