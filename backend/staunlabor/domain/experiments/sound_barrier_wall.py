"""Where noise comes round the corner (the page ``noisewall``): a wall beside a road, a lorry or a car in front of it, an
ear behind it, and how much of each octave of the noise still comes over the top.

**The bend.** Sound that has no straight way goes over the wall's edge. How much is lost hangs on one length, the detour
``δ``: the way over the edge less the straight way through the wall. Measured in half waves it is the Fresnel number
``N = 2δ/λ``. Maekawa measured the loss behind a screen in 1968 and drew it over ``N``; ``10·lg(3 + 20N)`` is Tatge's fit
to that chart (both in Maher et al. 2021), and the European method for noise maps, CNOSSOS-EU, uses the same line as
``10·lg(3 + 40δ/λ)`` (RIVM's letter report 2019-0023). It starts at 4.8 dB where the edge just touches the line of sight.
Where the ear sees over the wall the detour counts negative, and the loss runs out at ``δ = −λ/20``. The loss of one edge
is held at 20 dB, as ISO 9613-2 has it (Strutt's help).

**The noise.** What a lorry or a car gives off in each octave, its tyres and its engine apart, is CNOSSOS-EU's: a table
and two lines over the speed (the table from RIVM's report, the lines from Pallas et al. 2019), from one point 5 cm over
the road. The levels are what leaves the vehicle, not what arrives: the way through the air weakens every octave alike and
does not change what the wall takes.

**A whole road** (derived): from vehicles far along the road the way over the wall is hardly longer than the straight
one, so the wall takes less from them. Unfolded, the two ways are ``√(p² + x²)`` and ``√(q² + x²)``; the road's sound is the mean over
the angle, as every angle of an even line of sources sends the ear as much.

**What it leaves out.** The ground, which throws sound back in front of the wall and behind it and mostly swallows some
where no wall stands; the wall's ends, its thickness and what goes through it; wind and warm air over cold, which bend
the sound down behind the wall; houses that throw it back. Real walls do less: the U.S. road administration reckons 5 dB
at the line of sight and about 1.5 dB for each metre more.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Vehicle = Literal["lorry", "car"]

#: The octaves' middles, Hz, and what the A-weighting adds to each, dB (RIVM's table for CNOSSOS-EU).
BANDS_HZ = (63.0, 125.0, 250.0, 500.0, 1000.0, 2000.0, 4000.0, 8000.0)
A_WEIGHT_DB = (-26.2, -16.1, -8.6, -3.2, 0.0, 1.2, 1.0, -1.1)
#: Sound's speed in air of 20 °C (Wikipedia, "Speed of sound"), m/s.
SOUND_M_S = 343.0
#: Green light, the middle of what the eye sees, m.
LIGHT_M = 550e-9
#: The source over the road (CNOSSOS-EU), m, and the speed its table is written for, km/h.
SOURCE_M = 0.05
TABLE_KMH = 70.0
#: The most one edge takes (ISO 9613-2), dB.
MOST_DB = 20.0

#: CNOSSOS-EU's table F-1 as RIVM corrected it, sound power in dB: the tyres' ``A`` and ``B``, the engine's ``A`` and ``B``.
TABLE: dict[Vehicle, tuple[tuple[float, ...], tuple[float, ...], tuple[float, ...], tuple[float, ...]]] = {
    "lorry": (
        (90.4, 93.2, 94.4, 104.6, 105.3, 98.4, 89.3, 83.8),
        (30.3, 26.9, 22.1, 26.1, 33.7, 35.2, 35.6, 34.0),
        (107.8, 102.2, 102.2, 104.9, 104.6, 100.1, 93.5, 86.7),
        (0.8, 0.3, 0.3, 5.6, 6.2, 4.4, 3.9, 2.3),
    ),
    "car": (
        (83.4, 86.8, 86.1, 92.5, 99.8, 96.6, 85.8, 76.2),
        (39.2, 37.5, 32.2, 18.4, 24.9, 25.8, 32.1, 35.1),
        (98.0, 90.3, 89.7, 88.3, 86.8, 89.7, 85.1, 78.0),
        (2.8, 6.1, 5.6, 5.4, 5.1, 3.5, 5.3, 6.3),
    ),
}

#: The sliders' ends: the speed, km/h, the wall's height, the road before it, the ear behind it and the ear's height, m.
SPEED_KMH = (30.0, 80.0)
WALL_M = (1.0, 8.0)
ROAD_M = (3.0, 14.0)
BEHIND_M = (3.0, 24.0)
EAR_M = (1.0, 12.0)

#: Into how many equal angles the road is cut.
ANGLES = 90


@dataclass(frozen=True)
class Setup:
    #: What drives past, and how fast, km/h.
    vehicle: Vehicle = "lorry"
    speed_kmh: float = 80.0
    #: The wall's height, how far before it the vehicle is, how far behind it the ear, and the ear's height, m.
    wall_m: float = 3.0
    road_m: float = 8.0
    behind_m: float = 20.0
    ear_m: float = 1.6

    def __post_init__(self) -> None:
        if self.vehicle not in TABLE:
            raise ValueError("a lorry or a car drives past")
        for value, (low, high), what in (
            (self.speed_kmh, SPEED_KMH, "it drives at 30 to 80 km/h"),
            (self.wall_m, WALL_M, "the wall is 1 to 8 m high"),
            (self.road_m, ROAD_M, "the vehicle is 3 to 14 m before the wall"),
            (self.behind_m, BEHIND_M, "the ear is 3 to 24 m behind the wall"),
            (self.ear_m, EAR_M, "the ear is 1 to 12 m up"),
        ):
            if not low <= value <= high:
                raise ValueError(what)


def total_db(levels: list[float]) -> float:
    """Levels heard together: their powers added."""
    return 10 * math.log10(sum(10 ** (level / 10) for level in levels))


def ways_m(s: Setup) -> tuple[float, float]:
    """The way from the road over the wall's edge to the ear, and the straight one."""
    over = math.hypot(s.road_m, s.wall_m - SOURCE_M) + math.hypot(s.behind_m, s.wall_m - s.ear_m)
    return over, math.hypot(s.road_m + s.behind_m, s.ear_m - SOURCE_M)


def sight_m(s: Setup) -> float:
    """How high the straight way from the road to the ear passes the wall."""
    return SOURCE_M + (s.ear_m - SOURCE_M) * s.road_m / (s.road_m + s.behind_m)


def loss_db(detour_m: float, wave_m: float) -> float:
    """``10·lg(3 + 40δ/λ)``, from nothing to 20 dB: what the edge takes from a wave."""
    return min(MOST_DB, 10 * math.log10(max(1.0, 3 + 40 * detour_m / wave_m)))


def tyres_db(s: Setup) -> list[float]:
    """``A + B·lg(v/70)``: the tyres' sound power in each octave."""
    a, b, _, _ = TABLE[s.vehicle]
    return [x + y * math.log10(s.speed_kmh / TABLE_KMH) for x, y in zip(a, b, strict=True)]


def engine_db(s: Setup) -> list[float]:
    """``A + B·(v − 70)/70``: the engine's sound power in each octave."""
    _, _, a, b = TABLE[s.vehicle]
    return [x + y * (s.speed_kmh - TABLE_KMH) / TABLE_KMH for x, y in zip(a, b, strict=True)]


def road_losses_db(over_m: float, straight_m: float, sign: float) -> list[float]:
    """What the wall takes in each octave from a whole road of even traffic: the mean of what is left over the angle."""
    left = [0.0] * len(BANDS_HZ)
    for k in range(ANGLES):
        along = straight_m * math.tan((k + 0.5) / ANGLES * math.pi / 2)
        detour = sign * abs(math.hypot(over_m, along) - math.hypot(straight_m, along))
        for i, hz in enumerate(BANDS_HZ):
            left[i] += 10 ** (-loss_db(detour, SOUND_M_S / hz) / 10) / ANGLES
    return [-10 * math.log10(share) for share in left]


def taken_db(levels: list[float], losses: list[float]) -> float:
    """How many dB(A) the wall takes from a noise."""
    before = [x + w for x, w in zip(levels, A_WEIGHT_DB, strict=True)]
    return total_db(before) - total_db([x - loss for x, loss in zip(before, losses, strict=True)])


@dataclass(frozen=True)
class NoisewallFigures:
    #: The detour over the edge, m, negative where the ear sees over it; and how high the line of sight passes the wall, m.
    detour_m: float
    sight_m: float
    #: In each octave: what the vehicle gives off, dB, and what the wall takes, dB.
    source_db: list[float]
    losses_db: list[float]
    #: What the wall takes in dB(A): from the whole noise, from the engine's part and from the tyres'.
    taken_db: float
    engine_taken_db: float
    tyres_taken_db: float
    #: The same from a whole road.
    road_taken_db: float
    #: Beyond the shadow's border at the ear's distance: as deep as light falls to a hundredth by the same formula, mm.
    light_mm: float


def figures(s: Setup) -> NoisewallFigures:
    """The page's numbers for one vehicle, one wall and one ear."""
    over, straight = ways_m(s)
    sight = sight_m(s)
    sign = 1.0 if s.wall_m >= sight else -1.0
    detour = sign * abs(over - straight)
    losses = [loss_db(detour, SOUND_M_S / hz) for hz in BANDS_HZ]
    tyres, engine = tyres_db(s), engine_db(s)
    source = [total_db([t, e]) for t, e in zip(tyres, engine, strict=True)]
    # Near its border the shadow is y deep where the detour is y²/2 · a/(b(a + b)).
    detour_light = (10 ** (MOST_DB / 10) - 3) * LIGHT_M / 40
    depth = math.sqrt(2 * detour_light * s.behind_m * (s.road_m + s.behind_m) / s.road_m)
    return NoisewallFigures(
        detour_m=detour,
        sight_m=sight,
        source_db=source,
        losses_db=losses,
        taken_db=taken_db(source, losses),
        engine_taken_db=taken_db(engine, losses),
        tyres_taken_db=taken_db(tyres, losses),
        road_taken_db=taken_db(source, road_losses_db(over, straight, sign)),
        light_mm=1000 * depth,
    )
