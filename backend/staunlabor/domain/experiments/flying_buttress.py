"""The flying buttress (the page ``buttress``): a vault pushes the walls of a cathedral apart, and a stone arm hands the push on to a
heavy pier outside.

One bay is modelled, a slice from pillar to pillar. The vault pushes the wall outwards with ``H``. Either the wall takes it alone,
or an arm of stone leads it over the side aisle to a pier. What takes the push is a block of stone (:class:`Block`) that stands on
the ground and is not held there: ``H`` arrives at its inner edge, at the height ``h``.

**The line of thrust.** At each level ``H`` is still the whole push, but the weight ``N`` of the stone above grows downwards, so the
force steepens. The line through the points where it crosses each level is ``N·u = (moments about the outer edge)``, ``u`` measured
from the outer edge. Stone laid on stone can only press. Heyman's three assumptions (no pull, stone strong enough, no sliding; as
Wikipedia, "Line of thrust", has them) make the block stand as long as the line stays in the stone; sliding is checked beside it.

**The crack.** Where the line comes nearer to the outer edge than a third of the depth, the stone at the inner side is no longer
pressed. Ochsendorf's lectures (MIT OpenCourseWare 4.448, lectures 3 and 4) let it crack there: only a part ``x`` of the depth still
bears, ``u = x/3``, and what lies behind the crack stays on the ground and does not help. Moments and weight give
``N·x' = w·x²/2 − 3H`` and ``N' = w·x`` for the stone's weight ``w`` per square metre seen from the side; divided, they integrate to
``N = (3H − w·x²/2)/K`` and ``x' = −K``: **the crack is a straight line** (derived here). The block topples when ``x`` reaches naught
above the ground. For the church in Goa of lecture 4 this gives his 69 kN and 8.7 m (``domain/checks/buttress.py``).

**The loads** are those Fuentes gives for the cathedral of Mallorca (Journal of Mechanics of Materials and Structures 13, 2018, 617):
the vault's thrust 340 kN, the lower arm 408 kN over about 9 m, stone of 18 kN/m³, friction 0.75. The vault's weight on the wall is
taken in the ratio of the arch at Goa, 64 to 39. **Ours**: the arm falls 5 m on its way and its weight sits in its middle, the pier
is 1.5 m wide, the bay 8 m, 2 m of stone stand above the push, and the page's heights and depths.

**Left out**: wind, the upper arms, the vault's own shape, the arm's least push of its own, a leaning or yielding ground, crushing,
the windows and pillars of the wall, and how anything falls. Just under the push the line often lies outside the middle third on the
*inner* side: there the outer side could open, which is not followed. "Whole" means no crack on the inner side.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Way = Literal["arm", "wall"]
WAYS: tuple[Way, ...] = ("arm", "wall")

#: Fuentes 2018: stone, kN/m³; the lower arm's weight, kN, and span, m; the friction of stone on stone.
STONE_KN_M3 = 18.0
ARM_KN = 408.0
ARM_SPAN_M = 9.0
FRICTION = 0.75
#: Ours, m: how far the arm falls, the stone above the push, the pier's width along the wall, the bay's length.
ARM_FALL_M = 5.0
TOP_M = 2.0
PIER_WIDE_M = 1.5
BAY_M = 8.0
#: The vault's weight on the wall to its thrust: the arch at Goa, 64 kN to 39.
VAULT_RATIO = 64 / 39

#: Steps of a bisection, and the thrust it starts from, kN: far above all a block here bears.
_HALVINGS = 60
_MOST_KN = 1e5
#: Levels at which the line of thrust is given.
_LEVELS = 40
#: The depths, m, over which one and the same stone is spread.
TURNED_M = tuple(k / 2 for k in range(2, 15))

_BOUNDS = {
    "thrust_kn": (250.0, 800.0),
    "foot_m": (8.0, 25.0),
    "depth_m": (2.0, 8.0),
    "pinnacle_kn": (0.0, 600.0),
    "wall_m": (0.5, 6.0),
}


@dataclass(frozen=True)
class Setup:
    """The page's setting: the vault's push on a bay, the height of the arm's foot, the pier's depth, the pinnacle on it, the
    wall's thickness, and what takes the push."""

    thrust_kn: float = 340.0
    foot_m: float = 15.0
    depth_m: float = 5.0
    pinnacle_kn: float = 100.0
    wall_m: float = 1.0
    way: Way = "arm"

    def __post_init__(self) -> None:
        for name, (least, most) in _BOUNDS.items():
            if not least <= getattr(self, name) <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")
        if self.way not in WAYS:
            raise ValueError("the push is taken by one of these: arm, wall")


@dataclass(frozen=True)
class Block:
    """Stone standing on the ground: its depth in the push's direction, the height at which it is pushed and the stone above that,
    its weight per metre of height and depth, a load on its middle, and one on its inner edge, ``edge_kn + edge_share·H``."""

    depth_m: float
    height_m: float
    top_m: float
    stone_kn_m2: float
    middle_kn: float = 0.0
    edge_kn: float = 0.0
    edge_share: float = 0.0


@dataclass(frozen=True)
class Crack:
    """Where a block opens at its inner side: how far below its top, m, and how much bearing depth it loses a metre."""

    below_top_m: float
    rate: float


@dataclass(frozen=True)
class ButtressFigures:
    """What the page shows for a setting."""

    #: "whole", "cracked", "topples" or "slides".
    outcome: str
    #: The largest push it bears, and what would topple it if it did not crack; the push that slides it, none for the wall.
    bears_kn: float
    solid_kn: float
    slide_kn: float | None
    #: The least depth that bears the push, none if 8 m do not.
    least_m: float | None
    #: Where the crack begins and where the line of thrust leaves the stone, m above the ground; the depth that still bears at the foot.
    crack_m: float | None
    leaves_m: float | None
    bearing_m: float
    #: The force's slope against the vertical just below the push and at the ground, and the weight at the ground.
    top_deg: float
    ground_deg: float
    ground_kn: float
    #: The line of thrust: height above the ground and distance from the outer edge, m.
    line: tuple[tuple[float, float], ...]
    #: The largest push the page's pier bears with its stone spread over each depth of ``TURNED_M``, kN.
    turned_kn: tuple[float, ...]


def _weight(block: Block, thrust_kn: float, below_top_m: float) -> float:
    """The weight on the level ``below_top_m`` under the block's top, uncracked, kN."""
    return (
        block.stone_kn_m2 * block.depth_m * below_top_m + block.middle_kn + block.edge_kn + block.edge_share * thrust_kn
    )


def _crack(block: Block, thrust_kn: float) -> Crack | None:
    """Where the line of thrust comes within a third of the outer edge, if above the ground."""
    b = block.depth_m
    narrowing = thrust_kn - block.stone_kn_m2 * b**2 / 6
    if narrowing <= 0:
        return None
    edge = block.edge_kn + block.edge_share * thrust_kn
    below = (block.middle_kn * b / 6 + 2 * edge * b / 3 + thrust_kn * block.top_m) / narrowing
    if below >= block.top_m + block.height_m:
        return None
    rate = (3 * thrust_kn - block.stone_kn_m2 * b**2 / 2) / _weight(block, thrust_kn, below)
    return Crack(below, rate)


def _bearing(block: Block, crack: Crack | None, below_top_m: float) -> float:
    """The depth that still bears at a level, m; naught or less where the line of thrust has left the stone."""
    if crack is None or below_top_m <= crack.below_top_m:
        return block.depth_m
    return block.depth_m - crack.rate * (below_top_m - crack.below_top_m)


def _stands(block: Block, thrust_kn: float) -> bool:
    return _bearing(block, _crack(block, thrust_kn), block.top_m + block.height_m) > 0


def crack_height(block: Block, thrust_kn: float) -> float | None:
    """How high above the ground the crack begins, m; none if the block stays whole."""
    crack = _crack(block, thrust_kn)
    return None if crack is None else block.top_m + block.height_m - crack.below_top_m


def topples_at(block: Block) -> float:
    """The push at which the cracking block topples, kN, by halving."""
    low, high = 0.0, _MOST_KN
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        low, high = (middle, high) if _stands(block, middle) else (low, middle)
    return low


def solid_topples_at(block: Block) -> float:
    """The push that would topple the block if it held together: the moments about its outer edge, kN."""
    b = block.depth_m
    stone = block.stone_kn_m2 * b * (block.top_m + block.height_m)
    holding = (stone + block.middle_kn) * b / 2 + block.edge_kn * b
    return holding / (block.height_m - block.edge_share * b)


def slides_at(block: Block) -> float | None:
    """The push at which the stone above slides off the level of the push, kN; none if the push brings enough weight of its own."""
    grip = 1 - FRICTION * block.edge_share
    if grip <= 0:
        return None
    return FRICTION * _weight(block, 0.0, block.top_m) / grip


def _pier(setup: Setup, depth_m: float, wide_m: float) -> Block:
    """The pier, ``wide_m`` along the wall: the arm brings half its weight and what its slope makes of the push."""
    return Block(
        depth_m=depth_m,
        height_m=setup.foot_m,
        top_m=TOP_M,
        stone_kn_m2=STONE_KN_M3 * wide_m,
        middle_kn=setup.pinnacle_kn,
        edge_kn=ARM_KN / 2,
        edge_share=ARM_FALL_M / ARM_SPAN_M,
    )


def _wall(setup: Setup, depth_m: float) -> Block:
    """The bay's wall without an arm, pushed where the arm's head would be; the vault's weight sits on its inner edge."""
    return Block(
        depth_m=depth_m,
        height_m=setup.foot_m + ARM_FALL_M,
        top_m=TOP_M,
        stone_kn_m2=STONE_KN_M3 * BAY_M,
        edge_share=VAULT_RATIO,
    )


def _bears(block: Block) -> float:
    """The largest push, whichever comes first: toppling or sliding."""
    slide = slides_at(block)
    topple = topples_at(block)
    return topple if slide is None else min(topple, slide)


def _taker(setup: Setup, depth_m: float) -> Block:
    return _pier(setup, depth_m, PIER_WIDE_M) if setup.way == "arm" else _wall(setup, depth_m)


def _least_depth(setup: Setup) -> float | None:
    """The least depth, m, up to 8 m, at which the push is borne, by halving."""
    low, high = 0.0, _BOUNDS["depth_m"][1]

    def holds(depth_m: float) -> bool:
        block = _taker(setup, depth_m)
        slide = slides_at(block)
        return _stands(block, setup.thrust_kn) and (slide is None or setup.thrust_kn < slide)

    if not holds(high):
        return None
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        low, high = (low, middle) if holds(middle) else (middle, high)
    return high


def _line(block: Block, thrust_kn: float, crack: Crack | None, end_m: float) -> tuple[tuple[float, float], ...]:
    """The line of thrust from the push down to ``end_m`` below the top: height above the ground, distance from the outer edge."""
    b, edge = block.depth_m, block.edge_kn + block.edge_share * thrust_kn
    points = []
    for k in range(_LEVELS + 1):
        below = block.top_m + (end_m - block.top_m) * k / _LEVELS
        if crack is not None and below > crack.below_top_m:
            place = max(0.0, _bearing(block, crack, below)) / 3
        else:
            middle = (block.stone_kn_m2 * b * below + block.middle_kn) * b / 2
            moment = middle + edge * b - thrust_kn * (below - block.top_m)
            place = moment / _weight(block, thrust_kn, below)
        points.append((block.top_m + block.height_m - below, place))
    return tuple(points)


def figures(setup: Setup) -> ButtressFigures:
    """The page's numbers for ``setup``."""
    push = setup.thrust_kn
    block = _taker(setup, setup.depth_m if setup.way == "arm" else setup.wall_m)
    whole = block.top_m + block.height_m
    crack = _crack(block, push)
    bearing = _bearing(block, crack, whole)
    slide = slides_at(block)
    outcome = "whole" if crack is None else "cracked"
    leaves = None
    if slide is not None and push >= slide:
        outcome = "slides"
    if crack is not None and bearing <= 0:
        outcome = "topples"
        leaves = whole - crack.below_top_m - block.depth_m / crack.rate
    ground = _weight(block, push, whole)
    area = PIER_WIDE_M * setup.depth_m
    return ButtressFigures(
        outcome=outcome,
        bears_kn=_bears(block),
        solid_kn=solid_topples_at(block),
        slide_kn=slide,
        least_m=_least_depth(setup),
        crack_m=crack_height(block, push),
        leaves_m=leaves,
        bearing_m=max(0.0, bearing),
        top_deg=math.degrees(math.atan2(push, _weight(block, push, block.top_m))),
        ground_deg=math.degrees(math.atan2(push, ground)),
        ground_kn=ground,
        line=_line(block, push, crack, whole if leaves is None else whole - leaves),
        turned_kn=tuple(_bears(_pier(setup, depth, area / depth)) for depth in TURNED_M),
    )
