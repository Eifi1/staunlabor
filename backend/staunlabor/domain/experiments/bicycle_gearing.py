"""The right gear (the page ``bicyclegears``): one turn of the pedals carries a bicycle two metres or nearly ten, and on
a given slope one of twenty gears lets the legs turn near the cadence at which they give most.

**The gears** (:func:`development_m`). "Metres of development = Circumference of drive wheel in metres × (number of teeth
in front chainring / number of teeth in rear sprocket)" (Wikipedia, "Bicycle gearing"). A road bicycle's 50-34 × 11-32,
the article's own "2×10" with its range of 428 %; the ten sprockets are those its table's source names. The wheel is
622 mm and twice a tyre of 25 mm. The gain ratio, the bicycle's way over the pedal's, is that development over the
pedal's circle, a crank of 170 mm.

**The legs** (:func:`legs`). Dunst, Hesse and Ueberschär (2024, *Front. Physiol.* 15:1343601) had fourteen professional
track cyclists pedal at 60, 90 and 120 rpm and fitted their oxygen uptake to the power, a straight line for each cadence
(their Table 2). Turned round, as they do it (their equation 5.2), the three lines say what power one oxygen uptake
gives at each cadence, and through the three forces they lay a straight line, ``F = a·PR + b`` (equation 6): the force
falls with the cadence, the power is a parabola over it, with its top at half the cadence at which the force is naught.
The same is done here with the mean lines. "Force" here is watts per rpm, the force on the pedal up to a constant.

**The road** (:func:`road_n`). ``m·g·(sin α + C_rr·cos α) + ½·ρ·C_dA·v²``, the climb, the tyres and the still air
(Wikipedia, "Bicycle performance"), the slope as rise over run. The rolling coefficient lies within the article's 0.003
to 0.006; ``C_dA`` = 0.30 m² is what its worked example amounts to (175 W for 90 kg at 9 m/s, 76 % of it the air). The
chain passes on 94 %, the middle of Kyle and Berto's 93 to 95 % for derailleurs at 150 W, in every gear alike.

**The ride** (:func:`ride`). Steady: what the legs give, less the chain's share, is what the road takes,
``η·P(n) = R(v)·v`` with ``v = D·n/60``. Divided by the cadence it is a quadratic with one root that turns the pedals,
or none, where even at rest the road asks more than the legs hold: then the bicycle stands. The right gear is the one
in which the same effort is fastest.

**What it leaves out.** The line of force is measured from 60 to 120 rpm; below and above it is drawn on. Standing up,
the force's rise and fall within a turn, tiring, balance at a walking pace, the chain's losses gear by gear and its
slant, the effort of speeding up, wind, and going downhill.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s²; the air at the sea at 15 °C, kg/m³.
G = 9.80665
AIR_KG_M3 = 1.225
#: The wheel with its tyre, m: 622 mm and twice 25 mm. The crank, m.
WHEEL_M = 0.672
CRANK_M = 0.17
#: The teeth in front and behind: 50-34 × 11-32, ten sprockets.
RINGS = (34, 50)
SPROCKETS = (32, 28, 25, 22, 19, 17, 15, 13, 12, 11)
#: The tyres' rolling coefficient, the rider's drag area, m², the chain's share.
ROLLING = 0.005
DRAG_M2 = 0.30
CHAIN = 0.94
#: Dunst et al. (2024), Table 2: the cadence, rpm, the oxygen a watt takes, ml/min, and the uptake at no load, ml/min.
OXYGEN = ((60.0, 12.43, 274.11), (90.0, 11.66, 624.82), (120.0, 11.27, 1155.98))


@dataclass(frozen=True)
class Setup:
    """The slope, %, the effort as oxygen uptake, l/min, the bicycle with its rider, kg, and the gear's teeth."""

    slope_pct: float = 5.0
    oxygen_l: float = 2.5
    mass_kg: float = 80.0
    ring: int = 50
    sprocket: int = 22

    def __post_init__(self) -> None:
        if not (math.isfinite(self.slope_pct) and 0 <= self.slope_pct <= 20):
            raise ValueError("the road climbs by 0 to 20 %")
        if not (math.isfinite(self.oxygen_l) and 1.5 <= self.oxygen_l <= 4):
            raise ValueError("the legs take 1.5 to 4 litres of oxygen a minute")
        if not (math.isfinite(self.mass_kg) and 50 <= self.mass_kg <= 130):
            raise ValueError("the bicycle and its rider weigh 50 to 130 kg")
        if self.ring not in RINGS or self.sprocket not in SPROCKETS:
            raise ValueError("there is no such gear on this bicycle")


@dataclass(frozen=True)
class Legs:
    """One effort's line of force, ``b − a·n`` in watts per rpm, and the top of its power."""

    b: float
    a: float
    best_rpm: float
    best_w: float


@dataclass(frozen=True)
class Ride:
    """One gear, ridden steadily: metres a turn, the cadence, the speed, km/h, the power and the force at the pedals."""

    development_m: float
    cadence_rpm: float
    speed_kmh: float
    crank_w: float
    pedal_n: float


@dataclass(frozen=True)
class GearFigures:
    #: Every gear's ride, the small ring first, from the largest sprocket to the smallest.
    rides: tuple[Ride, ...]
    #: Where in that list the chosen gear and the fastest stand.
    chosen: int
    best: int
    legs: Legs
    #: The bicycle's way over the pedal's, in the chosen gear.
    gain: float


def development_m(ring: int, sprocket: int) -> float:
    """``D = π·d·z₁/z₂``: how far one turn of the pedals carries."""
    return math.pi * WHEEL_M * ring / sprocket


def legs(oxygen_l: float) -> Legs:
    """The line of force at one oxygen uptake: the least-squares line through the three cadences' ``P/n``."""
    f60, f90, f120 = ((1000 * oxygen_l - base) / per_w / rpm for rpm, per_w, base in OXYGEN)
    a = (f60 - f120) / 60
    b = (f60 + f90 + f120) / 3 + 90 * a
    return Legs(b=b, a=a, best_rpm=b / (2 * a), best_w=b * b / (4 * a))


def road_n(setup: Setup, speed_ms: float) -> float:
    """``R = m·g·(sin α + C_rr·cos α) + ½·ρ·C_dA·v²``."""
    angle = math.atan(setup.slope_pct / 100)
    weight = setup.mass_kg * G
    return weight * (math.sin(angle) + ROLLING * math.cos(angle)) + 0.5 * AIR_KG_M3 * DRAG_M2 * speed_ms**2


def ride(setup: Setup, development: float) -> Ride:
    """The steady ride with ``development`` metres a turn: the root of ``A·n² + a·n − (b − c) = 0``; at rest where the road's
    share ``c`` at no speed is all the legs hold."""
    if not (math.isfinite(development) and development > 0):
        raise ValueError("a turn of the pedals carries the bicycle forward")
    line = legs(setup.oxygen_l)
    spare = line.b - road_n(setup, 0.0) * development / (60 * CHAIN)
    n = 0.0
    if spare > 0:
        drag = 0.5 * AIR_KG_M3 * DRAG_M2 * development**3 / (60**3 * CHAIN)
        n = 2 * spare / (line.a + math.sqrt(line.a**2 + 4 * drag * spare))
    per_rpm = line.b - line.a * n
    return Ride(
        development_m=development,
        cadence_rpm=n,
        speed_kmh=0.06 * development * n,
        crank_w=per_rpm * n,
        pedal_n=per_rpm * 60 / (2 * math.pi * CRANK_M),
    )


def figures(setup: Setup) -> GearFigures:
    """The page's numbers: all twenty rides, and which of them is the fastest (the first of two equal ones)."""
    rides = tuple(ride(setup, development_m(ring, sprocket)) for ring in RINGS for sprocket in SPROCKETS)
    chosen = RINGS.index(setup.ring) * len(SPROCKETS) + SPROCKETS.index(setup.sprocket)
    best = max(range(len(rides)), key=lambda i: rides[i].speed_kmh)
    return GearFigures(
        rides=rides,
        chosen=chosen,
        best=best,
        legs=legs(setup.oxygen_l),
        gain=rides[chosen].development_m / (2 * math.pi * CRANK_M),
    )
