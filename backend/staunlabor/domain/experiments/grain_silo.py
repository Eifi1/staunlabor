"""The silo whose foot hardly feels the grain on top: a round silo of wheat beside one of water.

Water presses on the floor with everything that stands above it. Grain does not: it rubs on the wall, the friction
holds part of it up, and from some depth on the wall carries every further layer whole. The floor's pressure then
stops growing. The price: what the floor is spared hangs on the wall and squeezes it lengthwise.

**The model** is H. A. Janssen's of 1895, read in M. Sperl's translation (arXiv:cond-mat/0511618; Granular Matter 8,
59). A thin layer of depth ``dx`` weighs ``ρgA·dx``; the grain presses on the wall with ``k`` times the pressure ``p``
on the layer, and the wall holds back ``f·k·p`` on its rim. What is left is ``dp = ρg·dx − (4·f·k/D)·p·dx``, so
``p = ρgλ·(1 − e^(−x/λ))`` with ``λ = D/(4·f·k)`` (:func:`floor_pa`). Janssen writes ``K`` for ``f·k`` and works with
square cells ``s`` wide; a square's rim over its area is ``4/s``, a circle's ``4/D``, so his law is the round one's.

**The numbers.** Wheat of 0.8 t/m³ and a friction of 0.302 to 0.346 against a wooden board are his; so is
``K = 0.2``, rounded from his run 4. The largest cells of his time held "up to around 250 t" with corn "around 25 m"
high: a round silo 4 m wide holds that, so the page starts with it. Its ``f = 0.3`` and ``k = 0.67`` give 0.201.

**The wall in steel** (:func:`buckle_mm`, :func:`burst_mm`). A thin shell pressed lengthwise buckles, if it is
perfect, at ``σ = E·t/(√(3(1 − ν²))·R)`` (Gutiérrez and others, arXiv:1207.0861, eq. 1); the load a metre of rim is the
hanging grain's weight over ``πD``. Against bursting, ``σ = p·R/t`` must stay under the steel's yield. Both are solved for
the thickness ``t``. The friction stays the 0.3 of wood; on steel it may differ, and the two thicknesses with it: from
0.2 to 0.4 the one against buckling is 4.7 to 10 times the one against bursting. Real shells buckle at much less, so this compares two dangers and designs nothing.

**Left out**: the friction that need not be fully called on after filling (Janssen lifted his cells to call on all of
it), the higher pressure on the wall while grain runs out, a lopsided outlet, the heap on top, grain that packs
denser below, damp and heat, wind, the wall's own weight and the funnel at the foot.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665
#: Wheat, Janssen's "spec. weight γ = 0.8", and water, kg/m³.
WHEAT_KG_M3 = 800.0
WATER_KG_M3 = 1000.0

#: Steel: its stiffness, how much it narrows when stretched, and the common grade's yield.
STEEL_PA = 200e9
POISSON = 0.3
YIELD_PA = 235e6

LEAST_DIAMETER_M = 0.2
MOST_DIAMETER_M = 12.0
MOST_HEIGHT_M = 40.0
MOST_FRICTION = 0.6
LEAST_SIDE = 0.3
MOST_SIDE = 0.8

#: Janssen's run 4: a cell 40 cm square, wheat; the corn poured in and what pressed on the floor, kg; his constant
#: ``K = f·k`` for this run, taken from its last weighing.
BOX_M = 0.4
BOX_CONSTANT = 0.203
BOX_RUN = (
    (40.0, 30.0),
    (52.5, 35.0),
    (66.0, 40.0),
    (85.0, 45.0),
    (106.8, 50.0),
    (138.2, 55.0),
    (165.0, 58.0),
    (192.0, 60.0),
    (384.0, 63.0),
)


@dataclass(frozen=True)
class Silo:
    #: D and h: how wide the silo is, and how high the wheat stands.
    diameter_m: float = 4.0
    height_m: float = 25.0
    #: f: the friction of wheat on the wall; naught is a wall that holds nothing.
    friction: float = 0.3
    #: k: how much of the pressure on a layer goes sideways into the wall.
    side: float = 0.67

    def __post_init__(self) -> None:
        if not (math.isfinite(self.diameter_m) and LEAST_DIAMETER_M <= self.diameter_m <= MOST_DIAMETER_M):
            raise ValueError("a silo is 0.2 to 12 m wide")
        if not (math.isfinite(self.height_m) and 0 <= self.height_m <= MOST_HEIGHT_M):
            raise ValueError("the grain stands 0 to 40 m high")
        if not (math.isfinite(self.friction) and 0 <= self.friction <= MOST_FRICTION):
            raise ValueError("the friction on the wall is 0 to 0.6")
        if not (math.isfinite(self.side) and LEAST_SIDE <= self.side <= MOST_SIDE):
            raise ValueError("0.3 to 0.8 of the pressure goes sideways")


def reach_m(silo: Silo) -> float | None:
    """``λ = D/(4·f·k)``: the depth of the wheat the floor feels at most; ``None`` without friction."""
    held = 4 * silo.friction * silo.side
    return silo.diameter_m / held if held > 0 else None


def held_share(silo: Silo, depth_m: float) -> float:
    """``1 − e^(−x/λ)``: how much of its own weight a layer ``depth_m`` down leaves to the wall."""
    reach = reach_m(silo)
    return 0.0 if reach is None else -math.expm1(-depth_m / reach)


def floor_pa(silo: Silo, depth_m: float) -> float:
    """``p = ρgλ·(1 − e^(−x/λ))``: the pressure on a layer ``depth_m`` down; ``ρgx`` without friction."""
    reach = reach_m(silo)
    felt = depth_m if reach is None else reach * held_share(silo, depth_m)
    return WHEAT_KG_M3 * G0 * felt


def water_pa(depth_m: float) -> float:
    """``ρgx``: water's pressure, downwards and sideways alike."""
    return WATER_KG_M3 * G0 * depth_m


def burst_mm(silo: Silo, side_pa: float) -> float:
    """``t = p·R/σ``: the steel wall that ``side_pa`` from inside only just does not stretch for good."""
    return 1000 * side_pa * silo.diameter_m / 2 / YIELD_PA


def buckle_mm(silo: Silo, rim_n_m: float) -> float:
    """``t = √(N·√(3(1 − ν²))·R/E)``: the perfect steel wall that ``rim_n_m`` on each metre of rim just buckles."""
    return 1000 * math.sqrt(rim_n_m * math.sqrt(3 * (1 - POISSON**2)) * silo.diameter_m / 2 / STEEL_PA)


def box_floor_kg(corn_kg: float) -> float:
    """What presses on the floor of Janssen's 40 cm cell with ``corn_kg`` in it, by his law and his constant."""
    if not (math.isfinite(corn_kg) and corn_kg >= 0):
        raise ValueError("a cell holds no less than no corn")
    most = WHEAT_KG_M3 * BOX_M**3 / (4 * BOX_CONSTANT)
    return -most * math.expm1(-corn_kg / most)


@dataclass(frozen=True)
class SiloFigures:
    #: λ, and the depth at which the floor's pressure is at nine tenths of its limit; None without friction.
    reach_m: float | None
    ninety_m: float | None
    #: The pressure on the floor, on the wall beside it, and water's there.
    floor_pa: float
    side_pa: float
    water_pa: float
    #: The wheat, what of it the floor carries and what the wall, tonnes; the floor's share.
    grain_t: float
    floor_t: float
    wall_t: float
    floor_share: float
    #: As much water as would fill the silo as high, tonnes: all of it on the floor.
    water_t: float
    #: The hanging wheat's weight on each metre of the wall's rim, at the foot.
    rim_n_m: float
    #: The steel wall that bursts, that buckles, and that bursts with water in it, mm.
    burst_mm: float
    buckle_mm: float
    water_burst_mm: float


def figures(silo: Silo) -> SiloFigures:
    """The page's numbers for a silo at rest."""
    height, area = silo.height_m, math.pi * silo.diameter_m**2 / 4
    reach = reach_m(silo)
    floor, water = floor_pa(silo, height), water_pa(height)
    grain_t = WHEAT_KG_M3 * area * height / 1000
    floor_t = floor * area / G0 / 1000
    # Rounding may leave a hair less than nothing on a wall without friction.
    wall_t = max(0.0, grain_t - floor_t)
    rim = 1000 * wall_t * G0 / (math.pi * silo.diameter_m)
    return SiloFigures(
        reach_m=reach,
        ninety_m=None if reach is None else reach * math.log(10),
        floor_pa=floor,
        side_pa=silo.side * floor,
        water_pa=water,
        grain_t=grain_t,
        floor_t=floor_t,
        wall_t=wall_t,
        floor_share=floor_t / grain_t if height > 0 else 1.0,
        water_t=WATER_KG_M3 * area * height / 1000,
        rim_n_m=rim,
        burst_mm=burst_mm(silo, silo.side * floor),
        buckle_mm=buckle_mm(silo, rim),
        water_burst_mm=burst_mm(silo, water),
    )
