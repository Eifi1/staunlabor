"""The crane that leans back when empty: a tower crane's counterweight, its load curve and the two edges it may tip over.

A tower crane carries its load on a long jib and blocks of concrete on a short counter-jib behind. The blocks weigh more
than the jib asks for. German Wikipedia ("Turmdrehkran", §Obendrehender Turmkran) says how much more: "Der Gegenausleger wird mit
Ballast beschwert, so dass bei halber Belastung des Auslegers im Drehwerk kein Kippmoment auftritt." So the empty crane is
pulled backwards about as hard as the full one forwards.

**The numbers** are those of one crane, by its maker's data sheet (Liebherr, *85 EC-B 5 FR.tronic, Technical Data*, 120 P –
6061, 2022-10) with its longest jib: 50 m of reach, 5.00 t out to 15.8 m, 1.30 t at 50 m, 11.20 t of counterweight in nine
blocks, a cruciform base 3.0 or 3.8 m wide.

**The load curve** (:func:`allowed_t`). The sheet's table is followed by one sentence: load, trolley and hook together pull
on the jib with the same moment everywhere, ``(m + m_T)·r = C``, and never more than 5 t hang on the hook. ``m_T`` and
``C`` follow from the curve's two ends, 5.00 t at 15.8 m and 1.30 t at 50 m: 0.41 t and 85.5 t·m. The sheet does not say so;
the twelve other loads of its row come out within 15 kg, rounded to 10 kg there.

**The moment on the tower** (:func:`moment_tm`), positive to the front: ``M = M_0 + (m + m_T)·r − G·a``, ``G`` the
counterweight, ``a`` its arm, ``M_0`` what the jib's own weight pulls forward less what the counter-jib's pulls back.
Masses times metres (t·m); times ``g`` they are kN·m, and ``g`` cancels wherever the crane is asked whether it stands.

**The edges** (:func:`figures`). The whole weight ``W = m_K + B + G + m_T + m`` acts ``x = M/W`` before the tower's axis.
The crane stands as long as that is over the base, ``|x| ≤ b/2``: the moments about the front and the rear edge both keep
their sign. The jib is taken to point at right angles to a side of the base, where the edge is nearest.

**Assumed**, because the sheet does not give it: the arm ``a`` = 11 m (the sheet draws the blocks between about 9.5 and
12.5 m; the counter-jib ends at 12.6); ``m_K`` = 29 t, about the sum of the sheet's packing list for 43.5 m of tower;
``M_0`` = 80.5 t·m, set so that the source's half-load rule holds exactly for the sheet's counterweight.

**What it leaves out.** The wind, so what is missing to the edge here says nothing about a real crane's safety; a load that
swings, is jerked up or breaks off, the tower's bending, the ground's giving way, a crane bolted to a foundation, and what
happens after it has begun to tip.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The sheet's row for 50 m of jib: the reaches (m) and what may hang there (t).
TABLE: tuple[tuple[float, float], ...] = (
    (17.5, 4.46),
    (20.0, 3.85),
    (22.5, 3.38),
    (25.0, 3.00),
    (27.5, 2.69),
    (30.0, 2.43),
    (32.5, 2.21),
    (35.0, 2.03),
    (37.5, 1.87),
    (40.0, 1.72),
    (42.5, 1.60),
    (45.0, 1.49),
    (47.5, 1.39),
    (50.0, 1.30),
)
#: The most on the hook, how far out it may still hang, and the load at the jib's end.
MOST_T = 5.0
MOST_TO_M = 15.8
END_T = 1.3
#: The trolley's nearest and farthest place.
REACHES_M = (2.4, 50.0)

#: Trolley and hook, and the moment they and the load may pull with: from the curve's two ends.
HOOK_T = (MOST_T * MOST_TO_M - END_T * REACHES_M[1]) / (REACHES_M[1] - MOST_TO_M)
LIMIT_TM = (MOST_T + HOOK_T) * MOST_TO_M

#: The sheet's counterweight; its arm and the rest of the crane's weight, assumed (see above).
COUNTER_T = 11.2
ARM_M = 11.0
CRANE_T = 29.0
#: What the crane itself pulls forward: the sheet's counterweight then balances half the load moment.
OWN_TM = COUNTER_T * ARM_M - LIMIT_TM / 2
#: The counterweight that would balance the jib alone.
JIB_ONLY_T = OWN_TM / ARM_M

LOADS_T = (0.0, 8.0)
COUNTERS_T = (0.0, 20.0)
BALLASTS_T = (0.0, 60.0)
#: The sheet's two cruciform bases.
BASES_M = (3.0, 3.8)

#: A weight right over the edge still stands, whatever the last bit says.
EDGE_M = 1e-9


@dataclass(frozen=True)
class Crane:
    """What hangs on the hook and how far out, the counterweight, the ballast on the base, and the base's width."""

    load_t: float = 0.0
    reach_m: float = 30.0
    counter_t: float = COUNTER_T
    ballast_t: float = 0.0
    base_m: float = 3.8

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("load, t,", self.load_t, LOADS_T),
            ("reach, m,", self.reach_m, REACHES_M),
            ("counterweight, t,", self.counter_t, COUNTERS_T),
            ("ballast, t,", self.ballast_t, BALLASTS_T),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the {name} is {low:g} to {high:g}")
        if self.base_m not in BASES_M:
            raise ValueError(f"the base is {BASES_M[0]:g} or {BASES_M[1]:g} m wide")


@dataclass(frozen=True)
class CraneFigures:
    #: M: what bends the tower, to the front if positive; W, the whole weight; x = M/W, before the axis.
    moment_tm: float
    weight_t: float
    offset_m: float
    #: Whether x is over the base, and how much more moment it takes to the nearer edge (negative beyond it).
    stands: bool
    reserve_tm: float
    #: At this reach: what the load curve allows, the load that leaves the tower no moment, the load that tips the crane;
    #: the last two None where the crane pulls, or falls, forwards without a load.
    allowed_t: float
    even_t: float | None
    tips_t: float | None
    #: The moment with nothing on the hook and the trolley at the tower, and with the most the load curve allows.
    empty_tm: float
    full_tm: float
    #: The counterweights between which this base carries both the empty and the full crane.
    least_t: float
    most_t: float


def allowed_t(reach_m: float) -> float:
    """``min(5, C/r − m_T)``: what may hang ``reach_m`` out."""
    return min(MOST_T, LIMIT_TM / reach_m - HOOK_T)


def moment_tm(crane: Crane) -> float:
    """``M = M_0 + (m + m_T)·r − G·a``: what bends the tower, to the front if positive."""
    return OWN_TM + (crane.load_t + HOOK_T) * crane.reach_m - crane.counter_t * ARM_M


def even_t(crane: Crane) -> float | None:
    """The load that leaves the tower no moment at the crane's reach; None where the empty crane already pulls forwards."""
    load = (crane.counter_t * ARM_M - OWN_TM) / crane.reach_m - HOOK_T
    return load if load >= 0 else None


def tips_t(crane: Crane) -> float | None:
    """The load that brings the whole weight over the front edge at the crane's reach: the moments about that edge, solved
    for ``m``. None where the crane falls forwards without a load."""
    half = crane.base_m / 2
    resting = CRANE_T + crane.ballast_t + crane.counter_t + HOOK_T
    back = crane.counter_t * ARM_M - OWN_TM - HOOK_T * crane.reach_m
    load = (back + half * resting) / (crane.reach_m - half)
    return load if load >= 0 else None


def figures(crane: Crane) -> CraneFigures:
    """The page's numbers for ``crane``."""
    half = crane.base_m / 2
    moment = moment_tm(crane)
    standing = CRANE_T + crane.ballast_t
    weight = standing + crane.counter_t + HOOK_T + crane.load_t
    offset = moment / weight
    empty = OWN_TM + HOOK_T * REACHES_M[0]
    full = OWN_TM + LIMIT_TM
    # Full at the jib's end, where the same moment comes with the least weight to hold the crane down.
    least = (full - half * (standing + LIMIT_TM / REACHES_M[1])) / (ARM_M + half)
    return CraneFigures(
        moment_tm=moment,
        weight_t=weight,
        offset_m=offset,
        stands=abs(offset) <= half + EDGE_M,
        reserve_tm=half * weight - abs(moment),
        allowed_t=allowed_t(crane.reach_m),
        even_t=even_t(crane),
        tips_t=tips_t(crane),
        empty_tm=empty - crane.counter_t * ARM_M,
        full_tm=full - crane.counter_t * ARM_M,
        least_t=max(0.0, least),
        most_t=(empty + half * (standing + HOOK_T)) / (ARM_M - half),
    )
