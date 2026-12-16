"""The fire whirl (the page ``tornado``): a small flame in a ring of slanted
slats; the air turns, and the flame becomes a slender whirling column, far
taller than the flame alone.

At the exhibit, a burner 4 cm across stands in the middle of a ring of
upright slats, 30 cm across and 90 cm tall, as tall and wide as the
laboratory whirl the height law below was measured on (Hartl, Blackburn &
Smits 2014: a burner 40 mm across between two offset half cylinders 300 mm
across and 900 mm long). The fire draws air in through the slats; turned by
them, the air comes in at a slant, with a swirl.

**The circulation.** Air that passes the slats at the angle ``α`` from the
radius has a swirl ``v_θ = u·tan α`` beside its inward speed ``u``; round the
ring of radius ``R`` that is the circulation ``Γ = 2πR·u·tan α``. How fast the
fire draws the air in is not computed: the page takes ``u`` = 0.25 m/s, which
puts the circulations of the measurements (``Γ*`` 6.6 to 20.3, figure 5 of
the paper) between 35° and 65° of the slats. Moving inwards, the air keeps its
angular momentum ``r·v_θ = Γ/2π`` and its inward flux ``r·u``, so both speeds
grow as ``1/r``: it spirals in along a logarithmic spiral at the slats'
angle, ``φ = tan α·ln(R/r)``, faster and faster.

**The vortex.** A Rankine vortex (Wikipedia, "Rankine vortex"): outside a core
of radius ``a`` a free vortex, ``v = Γ/(2πr)``; inside it a solid body's
turning, ``v = Γr/(2πa²)``; the swirl is fastest at the core's edge. The core
is taken as wide as the burner: Hartl et al. assume the whirl's diameter a
constant of order one times the burner's, and the page takes one.

**Why it grows.** Rayleigh's criterion (Wikipedia, "Taylor–Couette flow"): a
swirl is stable against overturning where the angular momentum per mass,
``r·v``, does not fall outwards, ``Φ = r⁻³·d(r·v)²/dr ≥ 0``. In the core it
rises outwards (``Φ = 4Ω²``), outside it stays the same (``Φ = 0``): nothing
drives an overturning eddy, and the hot, light gas lies inside the cold,
heavy air under a centrifugal pull many times gravity, layered as oil on
water. The mixing that brings air to the fuel's vapour is damped (Emmons &
Ying's mixing coefficient falls as the circulation grows, as Tohidi, Gollner &
Xiao's review puts it), so the fuel must rise further before it has burnt:
the flame grows taller and thinner. A whirl from first principles is not
attempted.

**The heights.** The flame without swirl by Heskestad's correlation, as the
U.S. NRC's fire dynamics tools print it: ``L = 0.235·Q^(2/5) − 1.02·D``, in
metres with ``Q`` in kW and ``D`` in metres. The whirl by the power law Hartl,
Blackburn & Smits fit to their laboratory whirl: ``H/D = 3.4·√Γ*``, with
``Γ* = Γ/(D·√(gD))``, independent of the heat release ("only a weak function
… at best"), measured up to 1.9 kW at ``Γ*`` from about 6.6 to 20.3. Where
the law gives less than the plain flame, the swirl is too weak to make a
whirl and the page shows the plain flame (they left out their weakest swirls,
"too small to affect whirl height").

**What it leaves out.** How fast the fire draws air in (taken, not computed)
and that a stronger fire draws faster; the boundary layer on the floor, where
the real inflow runs (the spiral is the air above it); that a dish of liquid
fuel burns faster in a whirl, which is how pool fires' whirls grow ten to
thirty times as tall (Tohidi et al.), where a burner's fuel is fixed; the
flame's flicker, drawn, not computed; vortex breakdown; the same group's
later paper, which fits a somewhat different law; and the museum's
five-metre whirl, larger than the range the law was measured over. Closed
forms; no steps in time.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: Heskestad's mean flame height as NUREG-1805 prints it, ``L = 0.235·Q^(2/5)
#: − 1.02·D``: L in m, Q in kW, D in m.
HESKESTAD_Q = 0.235
HESKESTAD_D = 1.02

#: Hartl, Blackburn & Smits (2014), eq. (7): ``H* = 3.4·√Γ*``.
WHIRL_K = 3.4
#: The dimensionless circulations of their measurements (figure 5), and their
#: largest heat release, kW.
FIT_LOW = 6.6
FIT_HIGH = 20.3
FIT_MOST_KW = 1.9
#: Pool fires' whirls grow this many times as tall as the plain flame: "a 10-
#: (Emmons and Ying 1967) to 30- (Battaglia et al. 2000b) fold increase"
#: (Tohidi, Gollner & Xiao 2018). Left out (a burner), and said so.
POOL_GROWTH = (10, 30)

#: The exhibit: the burner's diameter, the ring of slats' radius and height,
#: m, as the laboratory whirl's; the core as wide as the burner.
BURNER_M = 0.04
RING_M = 0.15
TOWER_M = 0.9
CORE_M = BURNER_M / 2
#: How fast the air passes the slats, m/s: taken, not computed.
INFLOW_M_S = 0.25
#: The slats drawn round the ring (the model has none: only their angle).
SLATS = 16

#: The page's start: the slats at 55°, the fire at 1.5 kW.
ANGLE_DEG = 55.0
POWER_KW = 1.5
#: The engine's bounds: the slats from radial to 70°, the fire from 0.4 kW
#: to the measurements' 1.9 kW.
ANGLE_MAX_DEG = 70.0
POWER_MIN_KW = 0.4
POWER_MAX_KW = FIT_MOST_KW


@dataclass(frozen=True)
class Whirl:
    """The exhibit: the slats' angle from the radius, degrees, and the fire's
    heat release, kW."""

    angle_deg: float = ANGLE_DEG
    power_kw: float = POWER_KW

    def __post_init__(self) -> None:
        if not 0 <= self.angle_deg <= ANGLE_MAX_DEG:
            raise ValueError("slats turned 0 to 70° from the radius")
        if not POWER_MIN_KW <= self.power_kw <= POWER_MAX_KW:
            raise ValueError("a fire of 0.4 to 1.9 kW")


def circulation_m2_s(angle_deg: float) -> float:
    """``Γ = 2πR·u·tan α``, m²/s: the swirl the slats give the inflow, round
    the ring."""
    if not 0 <= angle_deg <= ANGLE_MAX_DEG:
        raise ValueError("slats turned 0 to 70° from the radius")
    return 2 * math.pi * RING_M * INFLOW_M_S * math.tan(math.radians(angle_deg))


def circulation_scale_m2_s(diameter_m: float = BURNER_M) -> float:
    """``D·√(gD)``, m²/s: the circulation Hartl et al. scale by."""
    if diameter_m <= 0:
        raise ValueError("a burner wider than naught")
    return diameter_m * math.sqrt(G * diameter_m)


def circulation_star(circulation: float) -> float:
    """``Γ* = Γ/(D·√(gD))``: the dimensionless circulation."""
    return circulation / circulation_scale_m2_s()


def angle_deg(star: float) -> float:
    """The slats' angle that gives the dimensionless circulation ``star``."""
    if star < 0:
        raise ValueError("a circulation of naught or more")
    tan = star * circulation_scale_m2_s() / (2 * math.pi * RING_M * INFLOW_M_S)
    return math.degrees(math.atan(tan))


def plain_height_m(power_kw: float, diameter_m: float = BURNER_M) -> float:
    """Heskestad's mean flame height without swirl, ``L = 0.235·Q^(2/5) −
    1.02·D``, m."""
    if power_kw <= 0 or diameter_m <= 0:
        raise ValueError("a fire of more than naught, on a burner wider than naught")
    height = HESKESTAD_Q * power_kw**0.4 - HESKESTAD_D * diameter_m
    if height <= 0:
        raise ValueError("a fire too wide for its power: no flame height")
    return height


def whirl_law_m(circulation: float) -> float:
    """Hartl et al.'s whirl, ``H = 3.4·D·√Γ*``, m: the law alone, at any
    circulation."""
    if circulation < 0:
        raise ValueError("a circulation of naught or more")
    return WHIRL_K * BURNER_M * math.sqrt(circulation_star(circulation))


def in_fit(circulation: float) -> bool:
    """Whether the circulation lies among the measurements the law was fit to."""
    return FIT_LOW <= circulation_star(circulation) <= FIT_HIGH


def flame_height_m(whirl: Whirl) -> float:
    """The flame's height, m: the whirl's law, or the plain flame where the
    swirl is too weak to make it taller."""
    return max(plain_height_m(whirl.power_kw), whirl_law_m(circulation_m2_s(whirl.angle_deg)))


def swirl_m_s(circulation: float, r: float) -> float:
    """The Rankine vortex's swirl at the radius ``r``, m/s: ``Γr/(2πa²)`` in
    the core, ``Γ/(2πr)`` outside it."""
    if r < 0:
        raise ValueError("a radius of naught or more")
    if r <= CORE_M:
        return circulation * r / (2 * math.pi * CORE_M**2)
    return circulation / (2 * math.pi * r)


def core_pull_g(circulation: float) -> float:
    """The centrifugal pull at the core's edge, ``v²/a``, in multiples of
    gravity: what layers the light hot gas inside the heavy cold air."""
    return swirl_m_s(circulation, CORE_M) ** 2 / CORE_M / G


def rayleigh_s2(circulation: float, r: float) -> float:
    """Rayleigh's discriminant ``Φ = r⁻³·d(r·v)²/dr``, 1/s², of the Rankine
    vortex: ``(Γ/πa²)² = 4Ω²`` in the core, naught outside."""
    if r <= 0:
        raise ValueError("a radius of more than naught")
    if r <= CORE_M:
        return (circulation / (math.pi * CORE_M**2)) ** 2
    return 0.0


def inflow_turn_rad(angle_deg: float, r: float) -> float:
    """How far the air has turned round the axis from the slats to the radius
    ``r``, rad: ``φ = tan α·ln(R/r)``, a logarithmic spiral."""
    if not 0 < r <= RING_M:
        raise ValueError("a radius inside the ring")
    if not 0 <= angle_deg <= ANGLE_MAX_DEG:
        raise ValueError("slats turned 0 to 70° from the radius")
    return math.tan(math.radians(angle_deg)) * math.log(RING_M / r)


@dataclass(frozen=True)
class WhirlFigures:
    """What the page states of a whirl: the circulation and its dimensionless
    measure, whether that lies among the measurements, the plain flame, the
    whirl's law, the flame shown and its ratio to the plain one, the swirl at
    the core's edge and its centrifugal pull."""

    circulation_m2_s: float
    circulation_star: float
    in_fit: bool
    plain_m: float
    law_m: float
    flame_m: float
    ratio: float
    core_swirl_m_s: float
    core_pull_g: float


def figures(whirl: Whirl) -> WhirlFigures:
    circulation = circulation_m2_s(whirl.angle_deg)
    plain = plain_height_m(whirl.power_kw)
    flame = flame_height_m(whirl)
    return WhirlFigures(
        circulation_m2_s=circulation,
        circulation_star=circulation_star(circulation),
        in_fit=in_fit(circulation),
        plain_m=plain,
        law_m=whirl_law_m(circulation),
        flame_m=flame,
        ratio=flame / plain,
        core_swirl_m_s=swirl_m_s(circulation, CORE_M),
        core_pull_g=core_pull_g(circulation),
    )
