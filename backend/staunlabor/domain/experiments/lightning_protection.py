"""What a lightning rod protects (the page ``lightningrod``): the rolling sphere, a ball as large as lightning's last
jump, rolled over a house with rods; where it cannot touch, nothing is struck first.

Lightning comes down from the cloud as a leader. By the electro-geometric model (DEHN, *Lightning Protection Guide*,
3rd edition, section 5.1.1) its head comes on "unaffected by anything, until it reaches the final striking distance",
and the point of strike "is then determined by the object closest to the head". So the head is the middle of a ball
whose radius is the striking distance, and whatever the ball touches first is struck.

**The ball** (:func:`current_ka`). The radius grows with the flash's peak current, ``r = 10·I^0.65`` (metres, kA; the
same guide). The standard IEC 62305-1 has four levels of 20, 30, 45 and 60 m, for flashes from 3, 5, 10 and 16 kA on
(:data:`CLASSES`, the guide's table 5.1.1.1).

**The house.** A section: a flat roof 30 m wide, rods spread evenly on it, one in the middle, two or more from edge to
edge. The leader comes down upright at ``x``; its head stops at the highest place where the ball rests on anything
(:func:`rest`). The section runs through the rods, so the ball rolls "on rails", as the guide's own formula for the sag
has it.

**The shadow** (:func:`reach_m`). A ball that lies on a level and leans on a tip ``t`` above it touches the level
``√(2·r·t − t²)`` from the tip's foot. Between two rods ``d`` apart it sags by ``r − √(r² − d²/4)`` (:func:`sag_m`);
rods as high as that keep it off the roof. With one rod in the middle the roof's edges are what the ball finds, last of
all when it lies on the ground beside the house; the rod must then be ``r − √(r² − A²)`` over the ground with
``A`` from the rod to the ball's middle, the formula of the VDE's tables of 2024.

**The share** (:func:`figures`). Of all places a leader can come down at, evenly spread across the section, how many
lead to the roof rather than to a rod.

**What it leaves out.** The third dimension: beside a line of rods the ball sags deeper than between them. That leaders
branch, wander and come from the side, which finds the walls of high houses; that upward streamers from rods, edges and
people differ. Everything after the strike: the wire down, the earth, sparks inside the house, the current in the
ground. The real places of strike do not all follow the ball: the guide itself tells of marks about a metre beside.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

#: ``r = FACTOR·I^POWER``, metres and kA.
FACTOR = 10.0
POWER = 0.65
#: The four levels of IEC 62305-1: name, the ball's radius in m, the least peak current in kA, and the share of
#: flashes above that current in per cent.
CLASSES: tuple[tuple[str, float, float, float], ...] = (
    ("I", 20.0, 3.0, 99.0),
    ("II", 30.0, 5.0, 97.0),
    ("III", 45.0, 10.0, 91.0),
    ("IV", 60.0, 16.0, 84.0),
)
#: Half the roof's width, m.
HALF_M = 15.0
#: What can be set: the ball's radius, the rods, their height, the house's, and where the leader comes down, m.
RADIUS_M = (20.0, 60.0)
RODS = (0, 4)
ROD_M = (0.5, 15.0)
HOUSE_M = (4.0, 20.0)
LEADER_M = (-50.0, 50.0)


@dataclass(frozen=True)
class Setup:
    #: The striking distance, the ball's radius, m.
    radius_m: float = 45.0
    #: How many rods, and how high each stands over the roof, m.
    rods: int = 1
    rod_m: float = 3.0
    #: The flat roof's height over the ground, m.
    house_m: float = 10.0
    #: Where the leader comes down, from the middle of the house, m.
    leader_m: float = 25.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.radius_m) and RADIUS_M[0] <= self.radius_m <= RADIUS_M[1]):
            raise ValueError(f"the ball's radius is {RADIUS_M[0]:g} to {RADIUS_M[1]:g} m")
        if self.rods not in range(RODS[0], RODS[1] + 1):
            raise ValueError(f"the roof carries {RODS[0]} to {RODS[1]} rods")
        if not (math.isfinite(self.rod_m) and ROD_M[0] <= self.rod_m <= ROD_M[1]):
            raise ValueError(f"a rod is {ROD_M[0]:g} to {ROD_M[1]:g} m high")
        if not (math.isfinite(self.house_m) and HOUSE_M[0] <= self.house_m <= HOUSE_M[1]):
            raise ValueError(f"the house is {HOUSE_M[0]:g} to {HOUSE_M[1]:g} m high")
        if not (math.isfinite(self.leader_m) and LEADER_M[0] <= self.leader_m <= LEADER_M[1]):
            raise ValueError(f"the leader comes down at {LEADER_M[0]:g} to {LEADER_M[1]:g} m")


def current_ka(radius_m: float) -> float:
    """The peak current whose striking distance this is, kA."""
    return (radius_m / FACTOR) ** (1 / POWER)


def sag_m(radius_m: float, apart_m: float) -> float:
    """``p = r − √(r² − (d/2)²)``: how far the ball sinks between two tips, m."""
    return radius_m - math.sqrt(radius_m**2 - (apart_m / 2) ** 2)


def reach_m(radius_m: float, tip_m: float) -> float:
    """How far from the foot of a tip this high the ball touches the level, m; a higher tip than ``r`` gains nothing."""
    return math.sqrt(2 * radius_m * tip_m - tip_m**2) if tip_m < radius_m else radius_m


def rod_places(rods: int) -> list[float]:
    """Where the rods stand, from the middle of the roof, m."""
    if rods < 2:
        return [0.0] * rods
    return [-HALF_M + 2 * HALF_M * k / (rods - 1) for k in range(rods)]


@dataclass(frozen=True)
class Rest:
    #: What the ball touches: ``rod``, ``edge`` of the roof, ``roof`` or ``ground``.
    struck: str
    #: The ball's middle, the leader's head, over the ground, m.
    head_m: float
    #: The place touched, m from the middle of the house and over the ground.
    x_m: float
    y_m: float


def rest(s: Setup, x: float) -> Rest:
    """Where a leader that comes down at ``x`` stops, and what it takes."""
    r, top = s.radius_m, s.house_m + s.rod_m
    best = Rest("ground", r, x, 0.0)
    near = min(HALF_M, max(-HALF_M, x))
    if abs(x - near) < r:
        head = s.house_m + math.sqrt(r**2 - (x - near) ** 2)
        if head > best.head_m:
            best = Rest("roof" if near == x else "edge", head, near, s.house_m)
    for place in rod_places(s.rods):
        if abs(x - place) < r:
            head = top + math.sqrt(r**2 - (x - place) ** 2)
            if head > best.head_m:
                best = Rest("rod", head, place, top)
    return best


def _needed_m(s: Setup) -> float | None:
    """How high the rods must stand for the ball to miss the roof, m; None where no height does."""
    if s.rods == 0:
        return None
    if s.rods > 1:
        return sag_m(s.radius_m, 2 * HALF_M / (s.rods - 1))
    # The ball on the ground, against the roof's edge: the rod's tip must touch it too.
    middle = HALF_M + reach_m(s.radius_m, s.house_m)
    return sag_m(s.radius_m, 2 * middle) - s.house_m if middle < s.radius_m else None


def _open_roof(s: Setup) -> list[list[float]]:
    """The stretches of roof the ball touches, m from the middle; an edge alone is a stretch without length."""
    if s.rods == 0:
        return [[-HALF_M, HALF_M]]
    shade = reach_m(s.radius_m, s.rod_m)
    places = rod_places(s.rods)
    if s.rods > 1:
        gaps = pairwise(places)
        return [[a + shade, b - shade] for a, b in gaps if b - a > 2 * shade]
    needed = _needed_m(s)
    if needed is not None and s.rod_m >= needed:
        return []
    inner = min(shade, HALF_M)
    return [[-HALF_M, -inner], [inner, HALF_M]]


def _on_roof_m(s: Setup, open_roof: list[list[float]]) -> float:
    """How wide the strip is from which leaders come to the roof itself, m."""
    on_top = sum(b - a for a, b in open_roof)
    beside = reach_m(s.radius_m, s.house_m)
    if s.rods == 0:
        return on_top + 2 * beside
    if s.rods > 1 or not open_roof:
        return on_top
    # One rod: beside the house the edge wins from where the ball leans on the tip and the edge at once.
    apart = math.hypot(HALF_M, s.rod_m)
    both = HALF_M / 2 + s.rod_m / apart * math.sqrt(s.radius_m**2 - apart**2 / 4)
    return on_top + 2 * (HALF_M + beside - max(HALF_M, both))


@dataclass(frozen=True)
class LightningFigures:
    #: What the leader set strikes, and where it stops.
    rest: Rest
    #: The peak current with this striking distance, kA.
    current_ka: float
    #: How far the ball sinks between two rods, m; None with fewer than two.
    sag_m: float | None
    #: How high the rods must be at least, m; None where no height does.
    needed_m: float | None
    #: Whether the ball misses the roof altogether.
    safe: bool
    #: The stretches of roof the ball touches, m from the middle.
    open_roof: list[list[float]]
    #: The width of the strip from which leaders come to the house or its rods, m, and the roof's own share of it.
    catch_m: float
    roof_share: float


def figures(s: Setup) -> LightningFigures:
    """The page's numbers for this ball, this house and this leader."""
    needed = _needed_m(s)
    open_roof = _open_roof(s)
    beside = HALF_M + reach_m(s.radius_m, s.house_m)
    tips = [abs(x) + reach_m(s.radius_m, s.house_m + s.rod_m) for x in rod_places(s.rods)]
    catch = 2 * max(beside, *tips) if tips else 2 * beside
    return LightningFigures(
        rest=rest(s, s.leader_m),
        current_ka=current_ka(s.radius_m),
        sag_m=sag_m(s.radius_m, 2 * HALF_M / (s.rods - 1)) if s.rods > 1 else None,
        needed_m=needed,
        safe=not open_roof,
        open_roof=open_roof,
        catch_m=catch,
        roof_share=_on_roof_m(s, open_roof) / catch,
    )
