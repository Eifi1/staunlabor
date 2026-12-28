"""Jumping onto a playground roundabout (the page ``roundabout``): how it turns once a child is on it, and once the child has walked
inwards.

The exhibit is a roundabout that turns freely, and a child that runs up and jumps on at the rim: along the rim with the turn, straight
towards the axle, or along the rim against the turn. Afterwards the child may walk to the middle and back.

**The model.** Everything pushes on the axle only, and a push through the axle has no lever arm, so the angular momentum about the
axle is the same before and after (OpenStax, *College Physics 2e*, 10.6; *University Physics 1*, 11.3, a bullet that stays in the rim of
a disc). The roundabout is a uniform disc, ``I = M·R²/2``; the child is a point, ``m·r²`` at ``r`` from the axle. Before the jump the
child brings ``m·R·u``, ``u`` being the part of its speed along the rim, counted with the turn; the part towards the axle brings nothing:

    ω = (I·ω₀ + m·R·u) / (I + m·r²),   r = R on landing.

So on landing ``ω`` lies between ``ω₀`` and ``u/R``: the roundabout keeps its rate if the child runs along with the rim, gains if the
child is faster and loses if it is slower, stands, comes straight in or runs against it.

**What the landing costs** (:func:`figures`, ``lost_j``): the energy before less the energy after. Written out, that is
``½·I·m·R²/(I + m·R²)·(ω₀ − u/R)² + ½·m·w²`` with ``w`` the speed towards the axle, so never negative; the unit test holds the two to
one another. **What the axle takes** (``axle_n_s``): the child's momentum changes, the disc's middle stays where it is, so the axle and the
ground give the difference. **Walking inwards** (``walked_j``): the angular momentum stays, the inertia falls, the energy rises; the
child does that work.

**The page's start** (:class:`Ride`): 120 kg, 1.80 m and a child of 22.0 kg are OpenStax's roundabout (*University Physics 1*, chapter
11, problem 62), which turns 0.5 times a second there; the page's 0.3 turns a second and the 2 m/s of the run are ours.

**What it leaves out.** The bearing's friction and the air, which stop a real roundabout in time. The child's own size: standing in the
middle a real child still has some inertia. The bars, which make a real roundabout's inertia another than a uniform disc's. How long the
landing takes, slipping, and whether a child could hold on.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The ways to jump on: along the rim with the turn, straight towards the axle, along the rim against the turn; each with its share
#: of the speed along the rim, counted with the turn.
WAYS: dict[str, float] = {"with": 1.0, "in": 0.0, "against": -1.0}
#: The bounds: the roundabout's mass, its radius, its turns a second before; the child's mass and its run.
DISC_KG = (20.0, 1000.0)
RADIUS_M = (0.5, 5.0)
TURNS_S = (0.0, 2.0)
CHILD_KG = (1.0, 200.0)
RUN_M_S = (0.0, 12.0)


@dataclass(frozen=True)
class Ride:
    #: M and R: the roundabout's mass and radius.
    disc_kg: float = 120.0
    radius_m: float = 1.8
    #: Its turns a second before the jump.
    turns_s: float = 0.3
    #: m and v: the child's mass and how fast it runs.
    child_kg: float = 22.0
    run_m_s: float = 2.0
    #: How the child jumps on, one of :data:`WAYS`.
    way: str = "with"

    def __post_init__(self) -> None:
        for name, (least, most) in (
            ("disc_kg", DISC_KG),
            ("radius_m", RADIUS_M),
            ("turns_s", TURNS_S),
            ("child_kg", CHILD_KG),
            ("run_m_s", RUN_M_S),
        ):
            if not least <= getattr(self, name) <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")
        if self.way not in WAYS:
            raise ValueError(f"the child jumps on one of these ways: {', '.join(WAYS)}")


@dataclass(frozen=True)
class RideFigures:
    #: I and m·R²: the roundabout's inertia and the child's at the rim, kg·m².
    disc_kg_m2: float
    rim_kg_m2: float
    #: The angular momentum the roundabout has before, what the child brings, and both, kg·m²/s.
    disc_kg_m2_s: float
    child_kg_m2_s: float
    total_kg_m2_s: float
    #: How fast the rim runs before the jump, and the part of the child's speed along it.
    rim_m_s: float
    along_m_s: float
    #: Turns a second as the child lands, and with the child at its place; negative the other way round.
    landed_turns_s: float
    now_turns_s: float
    #: The child's share of the angular momentum at its place.
    carried_kg_m2_s: float
    #: The energy the landing costs, and what the child's walk from the rim to its place puts in.
    lost_j: float
    walked_j: float
    #: The momentum the axle and the ground take up in the landing.
    axle_n_s: float


def figures(ride: Ride, place: float = 1.0) -> RideFigures:
    """The page's numbers for ``ride``, the child standing at ``place`` afterwards: naught in the middle, one at the rim."""
    if not 0 <= place <= 1:
        raise ValueError("the child stands from 0, the middle, to 1, the rim")
    r, m = ride.radius_m, ride.child_kg
    disc, rim = ride.disc_kg * r**2 / 2, m * r**2
    before = 2 * math.pi * ride.turns_s
    along = ride.run_m_s * WAYS[ride.way]
    total = disc * before + m * r * along
    landed = total / (disc + rim)
    here = rim * place**2
    now = total / (disc + here)
    # What of the run goes towards the axle: all of it straight in, none along the rim.
    inward = ride.run_m_s if ride.way == "in" else 0.0
    landed_j = (disc + rim) * landed**2 / 2
    return RideFigures(
        disc_kg_m2=disc,
        rim_kg_m2=rim,
        disc_kg_m2_s=disc * before,
        child_kg_m2_s=m * r * along,
        total_kg_m2_s=total,
        rim_m_s=before * r,
        along_m_s=along,
        landed_turns_s=landed / (2 * math.pi),
        now_turns_s=now / (2 * math.pi),
        carried_kg_m2_s=here * now,
        # The difference of the energies, written so that rounding never makes it negative.
        lost_j=disc * rim / (disc + rim) * (before - along / r) ** 2 / 2 + m * inward**2 / 2,
        walked_j=(disc + here) * now**2 / 2 - landed_j,
        axle_n_s=m * math.sqrt((landed * r - along) ** 2 + inward**2),
    )
