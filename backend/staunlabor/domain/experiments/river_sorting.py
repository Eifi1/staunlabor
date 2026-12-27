"""The river sorts its stones: one stone from the source, how far a flood takes it, and what the way makes of it.

The page `riverstones`. A river falls steeply at first and hardly at all near the sea; one flood of the same depth fills it from end to
end. A block, a pebble or a grain is put in at the source and followed downstream.

**What the river can roll** (:func:`carried_mm`). The water pulls at its bed with ``τ = ρ·g·h·S``, depth times slope; a grain starts to
move once that is a fixed share of its weight under water, Shields's number: ``h·S = R·D·τ*c`` (Wikipedia, "Sediment transport"), with
``τ*c`` = 0.047, Meyer-Peter and Müller's. The slope falls by the same share with every kilometre, so the largest stone that still rolls
does too, and a stone lies where it has become the largest.

**What floats** (:func:`settles_km`). A grain stays in the water while it sinks more slowly than the eddies lift it: Rouse's number
``w/(κ·u*)`` under 2.5, with ``u* = √(g·h·S)``; ``w`` is Ferguson and Church's fall speed for natural grains.
In nature the change is gradual (the same article calls a grain "50% Suspended" from 1.2 to 2.5); one sharp line is ours.

**What the knocks make of it** (:func:`at`). Its volume falls by the same share with every kilometre rolled, ``V = V₀·e^(−3αx)``
(Sternberg's law, for the volume): Domokos, Jerolmack, Sipos and Török, "How River Rocks Round", PLoS ONE 9 (2014), e88657, whose blocks lost
their corners first, with no change across, and only then grew smaller. So a cube of edge ``D`` keeps its width until it is the ball that
fits into it, ``π/6`` of its volume, and shrinks as a ball from there. Between, it is drawn as a superellipsoid of the same width and of the
volume it has left (:func:`exponent`); they fitted such bodies to their stones.

**Ours:** the river itself (a slope of 3 %, falling by ``1/e`` every 35 km, 200 km long, as deep everywhere), that blocks start as cubes, that
rolled blocks end as balls and not as the ellipsoids they become in real rivers, that a stone once rolling rolls on, and that grains
under 2 mm do not wear. **Left out:** time (a stone
moves in floods and lies between them for years), stones that break, faster wear in the steep, stones the slopes and side streams add, small
stones that hide behind large ones, and the clay that sticks together.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The river: its slope at the source, the way in which that falls to ``1/e``, km, and its length, km.
SLOPE = 0.03
FALL_KM = 35.0
LENGTH_KM = 200.0
#: Shields's number at which a bed begins to move (Meyer-Peter and Müller), and quartz under water against water's own weight.
SHIELDS = 0.047
HEAVIER = 1.65
DENSITY = 2650.0
GRAVITY = 9.81
#: Water at 20 °C, m²/s, and Ferguson and Church's two numbers for natural grains, sieved.
VISCOSITY = 1.0e-6
C1 = 18.0
C2 = 1.0
#: Kármán's constant and the Rouse number under which a grain is carried in the water.
KARMAN = 0.4
ROUSE = 2.5
#: Grains smaller than this, mm, are taken not to wear.
SAND_MM = 2.0
#: The ball in the cube: the share of the volume that is left when the last corner is gone.
BALL = math.pi / 6
#: The bounds: the stone, mm; the wear of its width for each km, the depth of the flood, m.
STONE_MM = (0.01, 1000.0)
WEAR_PER_KM = (0.0003, 0.03)
DEPTH_M = (0.5, 5.0)
#: The exponent of a stone still as good as a cube, and the halvings that find one.
SHARPEST = 100.0
HALVINGS = 50


@dataclass(frozen=True)
class Setup:
    """The stone's width at the source, mm; the share of its width it loses for each km once round, 1/km; the flood's depth, m."""

    stone_mm: float = 200.0
    wear_per_km: float = 0.01
    depth_m: float = 2.0

    def __post_init__(self) -> None:
        for value, (low, high) in (
            (self.stone_mm, STONE_MM),
            (self.wear_per_km, WEAR_PER_KM),
            (self.depth_m, DEPTH_M),
        ):
            if not low <= value <= high:
                raise ValueError("a stone of 0.01 to 1000 mm, a wear of 0.0003 to 0.03 per km, a flood 0.5 to 5 m deep")


@dataclass(frozen=True)
class Journey:
    """Where along the river, km: from where the stone rolls, where its last corner is gone (``None`` for sand and for a stone that does
    not get so far), and where it ends; and whether that is the sea."""

    rolls_km: float
    round_km: float | None
    end_km: float
    sea: bool


@dataclass(frozen=True)
class Stone:
    """The stone at one place: its width, mm, the share of its volume left, the exponent of its shape, and whether it floats."""

    width_mm: float
    left: float
    exponent: float
    floats: bool


def height_m(km: float) -> float:
    """How high the river's bed lies above the sea, m: the slope added up from here to the mouth."""
    return 1000 * SLOPE * FALL_KM * (math.exp(-km / FALL_KM) - math.exp(-LENGTH_KM / FALL_KM))


def carried_mm(km: float, depth_m: float) -> float:
    """The largest stone the flood still rolls here, mm: ``h·S/(R·τ*c)``."""
    return 1000 * depth_m * SLOPE * math.exp(-km / FALL_KM) / (HEAVIER * SHIELDS)


def fall_ms(width_mm: float) -> float:
    """How fast a natural grain sinks in still water, m/s (Ferguson and Church)."""
    d = width_mm / 1000
    return HEAVIER * GRAVITY * d**2 / (C1 * VISCOSITY + math.sqrt(0.75 * C2 * HEAVIER * GRAVITY * d**3))


def settles_km(width_mm: float, depth_m: float) -> float:
    """From where a grain no longer floats, km; naught or less for one too heavy even for the source: where ``w = 2.5·κ·u*``."""
    pull = (fall_ms(width_mm) / (ROUSE * KARMAN)) ** 2
    return FALL_KM * math.log(GRAVITY * depth_m * SLOPE / pull)


def _lies_km(width_mm: float, depth_m: float) -> float:
    """Where a stone that keeps its width would come to lie, km."""
    return FALL_KM * math.log(carried_mm(0, depth_m) / width_mm)


def journey(setup: Setup) -> Journey:
    """Where the stone rolls, rounds and ends."""
    width, wear, depth = setup.stone_mm, setup.wear_per_km, setup.depth_m
    rolls = min(LENGTH_KM, max(0.0, settles_km(width, depth)))
    lies = _lies_km(width, depth)
    rounded = None
    if width >= SAND_MM:
        ball = rolls - math.log(BALL) / (3 * wear)
        if lies > ball:
            rounded = ball if ball < LENGTH_KM else None
            # From here the stone and what the river can roll both shrink: the river faster, or the stone wears down to sand first.
            sand = ball + math.log(width / SAND_MM) / wear
            gain = 1 / FALL_KM - wear
            meets = (lies / FALL_KM - wear * ball) / gain if gain > 0 else math.inf
            lies = meets if meets <= sand else _lies_km(SAND_MM, depth)
    end = min(LENGTH_KM, max(0.0, lies))
    return Journey(rolls, rounded, end, lies >= LENGTH_KM)


def at(setup: Setup, km: float) -> Stone:
    """The stone after so many km, or where it lies if it has not come so far."""
    if not 0 <= km <= LENGTH_KM:
        raise ValueError("a place from the source to the sea, 0 to 200 km")
    way = journey(setup)
    here = min(km, way.end_km)
    rolled = max(0.0, here - way.rolls_km) if setup.stone_mm >= SAND_MM else 0.0
    left = math.exp(-3 * setup.wear_per_km * rolled)
    smaller = min(1.0, (left / BALL) ** (1 / 3))
    if setup.stone_mm * smaller < SAND_MM <= setup.stone_mm:
        smaller = SAND_MM / setup.stone_mm
        left = BALL * smaller**3
    return Stone(setup.stone_mm * smaller, left, exponent(left), here < way.rolls_km)


def exponent(left: float) -> float:
    """The ``n`` of the body ``|x|ⁿ + |y|ⁿ + |z|ⁿ = 1`` that fills this share of its cube: 2 for the ball, more the sharper it is."""
    if left <= BALL:
        return 2.0
    low, high = 2.0, SHARPEST
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        fills = math.exp(3 * math.lgamma(1 + 1 / middle) - math.lgamma(1 + 3 / middle))
        low, high = (middle, high) if fills < left else (low, middle)
    return (low + high) / 2


def weight_kg(setup: Setup, stone: Stone) -> float:
    """What the stone weighs, kg: a cube of quartz at the source."""
    return DENSITY * (setup.stone_mm / 1000) ** 3 * stone.left
