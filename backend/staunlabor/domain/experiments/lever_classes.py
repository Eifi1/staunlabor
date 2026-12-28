"""Three kinds of lever (the page ``levers``): scissors, nutcracker, tweezers. What one gains in force one pays in way.

The exhibit is a tool of two equal arms on one joint. A hand squeezes the arms at one place, and they squeeze a thing between them at
another. Each arm is a lever: the joint is its pivot, the hand's place its effort, the thing its load. The two arms are mirror images, so
what holds for one holds for both; the thing is pressed from both sides with the same force, not with twice of it (Den Hartog's
problem 18 as leancrew.com solves it).

**The force.** The moments about the joint balance, ``F·a = N·b``, with the hand at ``a`` and the load at ``b``: the load is pressed with
``N = F·a/b`` (OpenStax, *College Physics 2e*, 9.5: "true for levers in general").

**The way.** Both places turn through the same angle, so the ways are as the distances, ``s_b = s_a·b/a``, and force times way is the same
at both: ``F·s_a = N·s_b``.

**The kinds** (Wikipedia, "Lever") say which of the three points lies in the middle: the pivot (1), the load (2) or the hand (3). With the
load on the hand's side the order alone decides whether the tool strengthens the force or the way; with the pivot in the middle both can
happen. Where hand and load are at the same place nobody is in the middle, and the kind is 0.

**The joint** holds what is left of the two forces: their sum with the pivot in the middle, else their difference.

**A walnut** of a hard-shelled sort broke at 273.96 N, compressed freely (Kermani et al. 2023, the abstract); that is the page's
measure of what "cracks" means. Other sorts and other sides take other forces.

**The tools' lengths** (:data:`TOOLS`) and the hand's 70 N and 8 mm are ours.

**What it leaves out.** Friction in the joint, arms that bend, the spring that opens a pair of tweezers, the weight of the tool; forces that
are not at right angles to the arm. The hand's force is the same all along its way, which no nut would ask for: it resists, then breaks.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The bounds: hand and load from the joint, cm; the hand's force on one arm, N; its way, mm.
HAND_CM = (3.0, 20.0)
LOAD_CM = (1.0, 20.0)
HAND_N = (1.0, 300.0)
WAY_MM = (1.0, 10.0)
#: What a hard-shelled walnut took, N (Kermani et al. 2023, loaded freely).
WALNUT_N = 273.96


@dataclass(frozen=True)
class Lever:
    #: Whether the load is across the joint from the hand, as in scissors.
    across: bool = False
    #: a: the hand from the joint.
    hand_cm: float = 14.0
    #: b: the load from the joint.
    load_cm: float = 3.5
    #: F: the hand's force on each arm.
    hand_n: float = 70.0
    #: s_a: the hand's way on each arm, along its arc.
    way_mm: float = 8.0

    def __post_init__(self) -> None:
        for name, (least, most) in (
            ("hand_cm", HAND_CM),
            ("load_cm", LOAD_CM),
            ("hand_n", HAND_N),
            ("way_mm", WAY_MM),
        ):
            if not least <= getattr(self, name) <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


#: The page's three tools: across, hand and load, cm.
TOOLS: dict[str, tuple[bool, float, float]] = {
    "scissors": (True, 8.0, 4.0),
    "nutcracker": (False, 14.0, 3.5),
    "tweezers": (False, 4.0, 10.0),
}


@dataclass(frozen=True)
class LeverFigures:
    #: 1, 2 or 3: the pivot, the load or the hand in the middle; 0 with hand and load at one place.
    kind: int
    #: a/b: how many times the hand's force the load gets.
    gain: float
    load_n: float
    #: s_b: the load's way on each arm.
    load_mm: float
    #: The angle each arm turns through.
    turn_deg: float
    #: Force times way, the same at both places.
    work_j: float
    #: What the joint holds.
    joint_n: float
    #: The hand's force that would break the walnut, and whether the hand's own does.
    need_n: float
    cracks: bool


def _kind(lever: Lever) -> int:
    if lever.across:
        return 1
    if lever.hand_cm == lever.load_cm:
        return 0
    return 2 if lever.load_cm < lever.hand_cm else 3


def figures(lever: Lever) -> LeverFigures:
    """The page's numbers for ``lever``."""
    gain = lever.hand_cm / lever.load_cm
    load = lever.hand_n * gain
    return LeverFigures(
        kind=_kind(lever),
        gain=gain,
        load_n=load,
        load_mm=lever.way_mm / gain,
        turn_deg=math.degrees(lever.way_mm / (10 * lever.hand_cm)),
        work_j=lever.hand_n * lever.way_mm / 1000,
        joint_n=load + lever.hand_n if lever.across else abs(load - lever.hand_n),
        need_n=WALNUT_N / gain,
        cracks=load >= WALNUT_N,
    )
