"""Which way up a block floats (the page ``turnedice``): a tall block of ice tips over by itself, one only a little narrower than it
is tall stays upright.

**The block** is a long box seen from its end: its section is ``W`` wide and ``H`` tall and turns about the long side, as T. J. W.
Wagner and others (2017) and J. C. Burton and others (2012) take an iceberg. It is of one density all through, and the share of it
under water is that density over the water's, at every tilt (Archimedes).

**The hill** (:func:`lift_m`). The water pushes up through the middle ``B`` of the part under water, the weight pulls down through
the block's middle ``G``. The energy of block and water is ``m·g`` times the height of ``G`` over ``B`` (Burton's eq. 17), so the
block comes to rest where that height is smallest nearby. The waterline cuts off a triangle or a four-sided piece with two parallel
sides, both in closed form; the part above the water and the part below have their middles on one line through ``G``, at
distances in the inverse ratio of their sizes, so the smaller part is enough. The slope of the height over the tilt is the
horizontal distance from ``G`` to ``B``, the arm that turns the block back (:func:`arm_m`).

**When it stands** (:func:`critical_ratio`). Upright is a hollow of that hill where ``W/H > √(6α(1 − α))``, ``α`` the share under
water (Wagner's eq. 3, Burton's eq. 27). Just below, the block leans a little and rests there; further below it lies down.

**The turn** (:func:`step`). ``θ'' = −m·g·arm/I − c·√(g/H)·θ'``. The drag's one number is **fitted**: a plastic block half as wide as
tall is to have at most 15 % of the energy it sets free as motion, what Burton and others measured.

**Left out**: the water that turns along with the block, sideways drift, bobbing (the block floats at its depth at every moment),
waves; the melting, which is what makes a real iceberg narrower; rounded edges; an iceberg's snow, lighter at the top; and a block
turning about its short side.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The block's height as it is put in, m.
HEIGHT_M = 0.10
#: What can be asked: lowest and highest. The width in m, the share under water of 1.
WIDTH_M = (0.02, 0.15)
UNDER = (0.05, 0.95)
#: The drag of the water, per √(g/H): fitted, see above.
DRAG = 0.8
#: The time step, s.
STEP_S = 0.005
#: Let go so far from upright, degrees: a block exactly upright would stand there for ever.
NUDGE_DEG = 1.0
#: A turn is followed for so long, s.
WATCHED_S = 10.0
#: The hill is walked in steps of a quarter of a degree, and a slope's change of sign halved so often.
WALK = 360
HALVINGS = 50


@dataclass(frozen=True)
class Block:
    #: How wide its end is as the block is put in, m.
    width_m: float = 0.05
    #: The share under water: the block's density over the water's.
    under: float = 0.917

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.width_m, WIDTH_M, "the block is 2 to 15 cm wide"),
            (self.under, UNDER, "5 to 95 % of the block are under water"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


@dataclass(frozen=True)
class TurnediceFigures:
    #: The width over the height from which on the block stands upright.
    critical_ratio: float
    #: The metacentre's height over ``G`` with the block upright, m: above zero it stands.
    gm_m: float
    #: Every tilt from 0 to 90° at which it can rest, degrees; the first is where it comes to when let go upright.
    hollows_deg: tuple[float, ...]
    rest_deg: float
    #: How far it must be pushed to go over, degrees; ``None`` where it does not stand, or comes back from every tilt.
    tip_deg: float | None
    #: How high ``G`` lies over ``B``, upright and at rest, m.
    upright_m: float
    rest_m: float
    #: How deep ``G`` lies under the water's surface at rest, m; below zero it is above.
    sunk_m: float
    #: From one degree to 45°, s; ``None`` where it does not get there.
    turn_s: float | None


def critical_ratio(under: float) -> float:
    """The width over the height above which a block stands upright."""
    return math.sqrt(6 * under * (1 - under))


def _smaller_part(block: Block, tilt: float) -> tuple[float, float, float]:
    """The smaller of the two parts the waterline cuts the section into, for a tilt of 0 to 90°: how far its middle lies from the
    block's, across and along the block, m, and how far the waterline runs from the block's middle, m."""
    a, b = block.width_m / 2, HEIGHT_M / 2
    share = min(block.under, 1 - block.under)
    sin, cos = math.sin(tilt), math.cos(tilt)
    deep = 2 * b * share
    if a * sin <= deep * cos:
        # The line runs from one long side to the other.
        t = sin / cos
        return a * a * t / (3 * deep), b - deep / 2 - a * a * t * t / (6 * deep), (b - deep) * cos
    deep = 2 * a * share
    if b * cos <= deep * sin:
        # From the top to the bottom.
        t = cos / sin
        return a - deep / 2 - b * b * t * t / (6 * deep), b * b * t / (3 * deep), (a - deep) * sin
    # It cuts off a corner.
    across = math.sqrt(8 * a * b * share * cos / sin)
    along = across * sin / cos
    return a - across / 3, b - along / 3, a * sin + b * cos - across * sin


def _folded(tilt: float) -> tuple[float, float]:
    """The same picture with a tilt of 0 to 90°, and 1, or −1 where it is the mirror's."""
    turn = tilt - math.pi * math.floor(tilt / math.pi)
    return (turn, 1.0) if turn <= math.pi / 2 else (math.pi - turn, -1.0)


def lift_m(block: Block, tilt: float) -> float:
    """How high the block's middle lies over the middle of its part under water, m."""
    turn, _ = _folded(tilt)
    x, y, _ = _smaller_part(block, turn)
    return min(1.0, (1 - block.under) / block.under) * (x * math.sin(turn) + y * math.cos(turn))


def arm_m(block: Block, tilt: float) -> float:
    """How far ``B`` lies to the low side of ``G``, m: above zero the block turns back, below zero further over."""
    turn, side = _folded(tilt)
    x, y, _ = _smaller_part(block, turn)
    return side * min(1.0, (1 - block.under) / block.under) * (x * math.cos(turn) - y * math.sin(turn))


def sunk_m(block: Block, tilt: float) -> float:
    """How deep the block's middle lies under the water's surface, m; below zero it is above."""
    line = _smaller_part(block, _folded(tilt)[0])[2]
    return line if block.under >= 0.5 else -line


def step(block: Block, tilt: float, rate: float) -> tuple[float, float]:
    """One step of ``STEP_S``: the tilt and how fast it grows, radians."""
    inertia = (block.width_m**2 + HEIGHT_M**2) / 12
    drag = DRAG * math.sqrt(G / HEIGHT_M)

    def f(_t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        return y[1], -G * arm_m(block, y[0]) / inertia - drag * y[1]

    tilt, rate = rk4(f, 0.0, (tilt, rate), STEP_S)
    return tilt, rate


def _level_deg(block: Block, low: float, high: float) -> float:
    """Where the arm is zero between two tilts, degrees, by halving."""
    back = arm_m(block, math.radians(low)) > 0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if (arm_m(block, math.radians(middle)) > 0) == back:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _turn_s(block: Block) -> float | None:
    tilt, rate = math.radians(NUDGE_DEG), 0.0
    for k in range(1, round(WATCHED_S / STEP_S) + 1):
        tilt, rate = step(block, tilt, rate)
        if tilt >= math.pi / 4:
            return k * STEP_S
    return None


def figures(block: Block) -> TurnediceFigures:
    """What the page shows of a block."""
    ratio, critical = block.width_m / HEIGHT_M, critical_ratio(block.under)
    stands = ratio >= critical
    hollows = [0.0] if stands else []
    tip = None
    # Half a step off the round angles: at 45° a square's arm is zero, and its sign rounding.
    tilts = [90 * (k + 0.5) / WALK for k in range(WALK)]
    back = [arm_m(block, math.radians(each)) > 0 for each in tilts]
    for k in range(1, WALK):
        if back[k] and not back[k - 1]:
            hollows.append(_level_deg(block, tilts[k - 1], tilts[k]))
        elif back[k - 1] and not back[k] and stands and tip is None:
            tip = _level_deg(block, tilts[k - 1], tilts[k])
    if 1 / ratio >= critical:
        hollows.append(90.0)
    # A block that leans by less than the walk's first step finds no hollow: it stands but for a hair.
    rest = hollows[0] if hollows else 0.0
    return TurnediceFigures(
        critical_ratio=critical,
        gm_m=block.width_m**2 / (12 * block.under * HEIGHT_M) - (1 - block.under) * HEIGHT_M / 2,
        hollows_deg=tuple(hollows),
        rest_deg=rest,
        tip_deg=tip,
        upright_m=lift_m(block, 0.0),
        rest_m=lift_m(block, math.radians(rest)),
        sunk_m=sunk_m(block, math.radians(rest)),
        turn_s=None if stands else _turn_s(block),
    )
