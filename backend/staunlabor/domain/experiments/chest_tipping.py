"""One drawer too many (the page ``drawers``): why a chest of drawers falls forward.

A chest stands as long as its weight pulls it back over its front edge more strongly than anything pulls it forward. A closed drawer lies behind
that edge and holds; pulled out far enough the same drawer hangs in front of it and pulls. A child at the front of an open drawer pulls too.

**The balance** (:func:`figures`). Weights turn the chest about its front edge by weight times horizontal distance: the US Consumer
Product Safety Commission's account in its *Safety Standard for Clothing Storage Units* (87 FR 72598, 2022, section VI), which puts the
fulcrum at the front leg. Here the feet stand at the very edges, the cabinet's and every drawer's weight sits in its middle, and a drawer is as
long as the chest is deep. A chest of :data:`DRAWERS` equal drawers then keeps ``B·D/2 + n·m·D/2 − k·m·x``, in kg·m, with ``k`` of them
out by ``x`` (derived). Which drawers are out makes no difference, as the Commission found on chests of one column of equal drawers.

**Clothes.** In a closed drawer they hold the chest, in an open one they pull it. The two are even at ``k = n·D/(2x)`` open drawers
(derived): half of them where a drawer comes out by its whole length, which is the Commission's "half".

**The child.** Still at the front of a drawer it weighs with its mass at the distance ``x``. Climbing up it pulls harder, since it hangs outside the drawer
and holds on: the Commission's fit to children measured by the University of Michigan (87 FR 6246, equation 2), ``1.08·x`` and
0.52 feet more, times the child's weight.

**The strap.** Fastened to the wall :data:`STRAP_M` above the floor, level, it has to make up what is missing: the shortfall over that height (derived).

**The page's numbers.** Clothes of 6 kg fill about 44 litres at the Commission's 8.5 pounds a cubic foot; 0.30 m is close to the 12 inches of its 90th
percentile of drawer extensions; the empty chest's 35 kg lie within the 45 to 195 pounds of the chests it examined after accidents. The
cabinet's 20 kg, a drawer's 3 kg and the 0.40 m of depth are chosen.

**What it leaves out.** The jerk of a drawer that hits its stop, a child's jump, a soft floor (carpet lets a chest tip earlier), feet set back from the
edge, fronts heavier than backs, things on top, and whether a strap, its screws and the wall hold. It is no test of a real chest.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from typing import Literal

GRAVITY = 9.81
#: How many equal drawers the chest has, and what each weighs empty, kg.
DRAWERS = 5
DRAWER_KG = 3.0
#: Clothes that fill a drawer, kg a litre: 8.5 pounds a cubic foot.
CLOTHES_KG_L = 8.5 * 0.45359237 / 28.316846592
#: A climbing child's pull for each kilogram: this many times the drawer's reach, and so much more, m (0.52 feet).
CLIMB_SHARE = 1.08
CLIMB_MORE_M = 0.52 * 0.3048
#: Where the strap holds, m above the floor.
STRAP_M = 1.0

CLOTHES_KG = (0.0, 12.0)
REACH_M = (0.1, 0.35)
DEPTH_M = (0.35, 0.6)
BODY_KG = (10.0, 60.0)
CHILD_KG = (0.0, 30.0)

Child = Literal["still", "climbs"]


@dataclass(frozen=True)
class Setup:
    #: Drawers pulled out, and how far, m.
    open: int = 2
    reach_m: float = 0.3
    #: Clothes in every drawer, open or closed, kg.
    clothes_kg: float = 6.0
    #: The chest's depth, m, and the cabinet's mass without its drawers, kg.
    depth_m: float = 0.4
    body_kg: float = 20.0
    #: The child at the front of an open drawer, kg, and what it does. With every drawer closed it is not there.
    child_kg: float = 0.0
    child: Child = "still"

    def __post_init__(self) -> None:
        if self.open not in range(DRAWERS + 1):
            raise ValueError("the chest has five drawers")
        if self.child not in ("still", "climbs"):
            raise ValueError("the child keeps still or climbs")
        for value, (low, high), message in (
            (self.reach_m, REACH_M, "a drawer comes out 0.1 to 0.35 m"),
            (self.clothes_kg, CLOTHES_KG, "a drawer holds 0 to 12 kg"),
            (self.depth_m, DEPTH_M, "the chest is 0.35 to 0.6 m deep"),
            (self.body_kg, BODY_KG, "the cabinet weighs 10 to 60 kg"),
            (self.child_kg, CHILD_KG, "the child weighs 0 to 30 kg"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


@dataclass(frozen=True)
class ChestFigures:
    #: How far behind the front edge the chest's own centre of mass lies, m; below naught it is in front.
    centre_m: float
    #: What holds the chest over its front edge and what pulls it forward, N·m; of the latter the child's part.
    hold_nm: float
    pull_nm: float
    child_nm: float
    #: Hold less pull: below naught the chest tips.
    spare_nm: float
    #: The child that would just tip it from the front of an open drawer, keeping still and climbing, kg; none with every drawer closed.
    still_kg: float | None
    climbing_kg: float | None
    #: With so many drawers open and no child it tips; none if not even with all.
    tips_at: int | None
    #: With so many drawers open the clothes neither hold nor pull.
    even: float
    #: The clothes in a drawer, litres.
    clothes_l: float
    #: What a strap at the wall has to hold, N; naught while the chest stands by itself.
    strap_n: float


def _pull_m(reach: float, child: Child) -> float:
    """How far in front of the edge a child's weight counts, m."""
    return CLIMB_SHARE * reach + CLIMB_MORE_M if child == "climbs" else reach


def _alone(setup: Setup, count: int) -> tuple[float, float]:
    """What holds and what pulls with so many drawers open and no child, kg·m."""
    drawer = DRAWER_KG + setup.clothes_kg
    middle = setup.depth_m / 2
    out = middle - setup.reach_m
    hold = setup.body_kg * middle + (DRAWERS - count) * drawer * middle + count * drawer * max(0.0, out)
    return hold, count * drawer * max(0.0, -out)


def figures(setup: Setup) -> ChestFigures:
    """The page's numbers for one chest."""
    hold, drawn = _alone(setup, setup.open)
    child = setup.child_kg * _pull_m(setup.reach_m, setup.child) if setup.open else 0.0
    left = max(0.0, hold - drawn)
    spare = hold - drawn - child
    counts = [_alone(setup, count) for count in range(DRAWERS + 1)]
    return ChestFigures(
        centre_m=(hold - drawn) / (setup.body_kg + DRAWERS * (DRAWER_KG + setup.clothes_kg)),
        hold_nm=GRAVITY * hold,
        pull_nm=GRAVITY * (drawn + child),
        child_nm=GRAVITY * child,
        spare_nm=GRAVITY * spare,
        still_kg=left / _pull_m(setup.reach_m, "still") if setup.open else None,
        climbing_kg=left / _pull_m(setup.reach_m, "climbs") if setup.open else None,
        tips_at=next((count for count, (back, forward) in enumerate(counts) if back < forward), None),
        even=DRAWERS * setup.depth_m / (2 * setup.reach_m),
        clothes_l=setup.clothes_kg / CLOTHES_KG_L,
        strap_n=GRAVITY * max(0.0, -spare) / STRAP_M,
    )


def ladder(setup: Setup) -> list[tuple[float, float]]:
    """Hold less pull without a child for none to all drawers open, N·m: with the clothes, and with every drawer empty."""
    empty = replace(setup, clothes_kg=0.0)
    rows = [(_alone(setup, count), _alone(empty, count)) for count in range(DRAWERS + 1)]
    return [(GRAVITY * (full[0] - full[1]), GRAVITY * (bare[0] - bare[1])) for full, bare in rows]
