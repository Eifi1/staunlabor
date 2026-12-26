"""One circle for two (the page ``deathspiral``): what holds a pair of skaters who turn hand in hand, and what the ice adds.

In the death spiral of pair skating the man plants the toe of one skate and swings his partner round him, low above the
ice, at arm's length. The engine takes the two as points on one line through an upright axis, turning steadily.

**The common centre.** The two centres of mass stand ``d`` apart; the common one divides ``d`` against the masses,
``r₁ = d·m₂/(m₁ + m₂)`` (Wikipedia, "Barycenter (astronomy)"). ``R`` is how far it is from the axis, on her side.

**The forces.** Each is kept on the circle by an inward force ``m·ω²·r``. For her the arms supply it; the same arms pull
him towards her. What he needs himself (``m₁·ω²·(r₁ − R)``) and what the arms pull differ by ``(m₁ + m₂)·ω²·R``, which only
the ice can supply, so none at all when they turn about their common centre. The page "Physics of Figure Skating" of
real-world-physics-problems.com reckons that force for 50 and 80 kg, 3.8 rad/s and 0.40 m, and has 750 N; the page's start
is this pair. How far apart the two are it does not say: 1.2 m is assumed.

**Pulling in.** All distances shrink to the share ``s``. The arms' pull and the ice's both point at the axis or away from
it, so the angular momentum stays: ``ω`` grows as ``1/s²``, every force as ``1/s³``, the energy as ``1/s²``; the muscles
do that work (derived).

**The lean.** Her weight and the pull outwards make one load, tilted by ``atan(ω²·r/g)`` from the upright, as Wikipedia's
"Bicycle and motorcycle dynamics" has the lean in a bend.

**Left out:** the bodies' sizes and their own turning, the braking by ice and air, the share of the inward force that her
own edge takes (the arms then hold less; what the ice supplies in all stays the same), and any upward pull of the arms.
No measurement of a death spiral's forces was found.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665

HE_KG = (50.0, 100.0)
SHE_KG = (40.0, 80.0)
APART_M = (1.1, 1.8)
OFFSET_M = (0.0, 0.8)
TURN_RAD_S = (1.0, 5.0)
CLOSER = (0.7, 1.0)


@dataclass(frozen=True)
class Setup:
    #: m₁ and m₂: the one who stands, and the one who is swung round.
    he_kg: float = 80.0
    she_kg: float = 50.0
    #: d: between their centres of mass before they pull in (assumed).
    apart_m: float = 1.2
    #: R: from the axis to the common centre of mass, on her side, before they pull in.
    offset_m: float = 0.4
    #: ω before they pull in.
    turn_rad_s: float = 3.8
    #: s: the share of every distance that is left once they have pulled in.
    closer: float = 1.0

    def __post_init__(self) -> None:
        _between(self.he_kg, HE_KG, "he has 50 to 100 kg")
        _between(self.she_kg, SHE_KG, "she has 40 to 80 kg")
        _between(self.apart_m, APART_M, "the two are 1.1 to 1.8 m apart")
        _between(self.offset_m, OFFSET_M, "the common centre is 0 to 0.8 m from the axis")
        _between(self.turn_rad_s, TURN_RAD_S, "they turn at 1 to 5 rad/s")
        _between(self.closer, CLOSER, "0.7 to 1 of the distance is left")


@dataclass(frozen=True)
class SpiralFigures:
    #: ω once they have pulled in, and the seconds a turn takes.
    turn_rad_s: float
    turn_s: float
    #: Her distance from the axis, and his on the other side of it; less than naught: he is on her side.
    she_m: float
    he_m: float
    #: From the axis to the common centre, now.
    centre_m: float
    #: What the arms hold, N, and the mass that weighs as much, kg.
    arm_n: float
    arm_kg: float
    #: What he needs himself to stay on his circle, N; less than naught: away from her.
    he_n: float
    #: What the ice supplies along the ice, N, and as a share of his weight.
    ice_n: float
    ice_share: float
    #: Her speed, m/s.
    speed_m_s: float
    #: The load on her in weights, and its tilt from the upright, degrees.
    load: float
    lean_deg: float
    #: What pulling in cost their muscles, J.
    work_j: float


def _between(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(says)


def figures(setup: Setup) -> SpiralFigures:
    """The pair turning steadily, after pulling in to ``closer`` of every distance."""
    he, she, share = setup.he_kg, setup.she_kg, setup.closer
    both = he + she
    centre = setup.offset_m * share
    apart = setup.apart_m * share
    she_m = apart * he / both + centre
    he_m = apart * she / both - centre
    turn = setup.turn_rad_s / share**2
    pull = turn**2 * she_m
    inertia = both * setup.offset_m**2 + he * she / both * setup.apart_m**2
    ice = both * turn**2 * centre
    return SpiralFigures(
        turn_rad_s=turn,
        turn_s=2 * math.pi / turn,
        she_m=she_m,
        he_m=he_m,
        centre_m=centre,
        arm_n=she * pull,
        arm_kg=she * pull / G0,
        he_n=he * turn**2 * he_m,
        ice_n=ice,
        ice_share=ice / (he * G0),
        speed_m_s=turn * she_m,
        load=math.hypot(1.0, pull / G0),
        lean_deg=math.degrees(math.atan2(pull, G0)),
        work_j=inertia * setup.turn_rad_s**2 / 2 * (1 / share**2 - 1),
    )
