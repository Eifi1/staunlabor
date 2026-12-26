"""The hailstone and the dent (the page ``hailstone``): two balls of ice, one wider than the other, fall as fast as the air lets
them and strike a sheet of aluminium.

**The stone** (:func:`_stone`) is the one Switzerland's building insurers test with: a ball of ice of 870 kg/m³ in air of 1.2 kg/m³
with a drag coefficient of 0.50 ("Elementarschutzregister Hagel. Synthesebericht", Präventionsstiftung der kantonalen
Gebäudeversicherungen, Bern 2007, §7.1 and table 7.1). It falls at the speed at which the air carries its weight,
``v = √(4·ρi·d·g / (3·ρa·cw))``: over the square root of its width ``d``. Its mass goes over ``d³``, its momentum ``m·v`` over
``d^3.5`` and its energy ``m·v²/2`` over ``d⁴``. How far it falls from rest until it is within a hundredth of that speed follows
from ``v² = v_e²·(1 − exp(−2·g·h/v_e²))``.

**The dent** (:func:`dent_mm`) is S. Shi and others' calculation for a clamped sheet of the alloy 5083-H116, 3 mm thick
("Indentation modelling of aluminium cladding panels subjected to hailstone impact", International Journal of Impact Engineering,
the University of Melbourne's copy, equations (1), (2), (11a) and (12), table 5). They shot balls of ice, 50.8 mm wide, at it and
found 6.55 per cent of the energy in the dent, the rest elsewhere; bending and stretching the sheet takes up that share.
**The shots they list for this sheet brought 59 to 89 J**, faster than such a stone falls. At falling speed a stone of 6.1 to 6.7 cm
brings as much; everywhere else the page carries their rule beyond those shots.

**Left out**: that real hailstones are lumpy and mostly fall more slowly than such a ball, by the National Severe Storms
Laboratory (the page lets the reader raise ``cw``); wind and downdraughts; melting on the way; the smaller drag a large smooth
ball meets at high speed; stones that break; a slanting blow; every sheet but this one, a car's thin steel above all.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G = 9.81
#: The insurers' ice, air and drag coefficient.
ICE_KG_M3 = 870.0
AIR_KG_M3 = 1.2
#: What the page can ask: a stone's width, cm, and the drag coefficient.
STONE_CM = (1.0, 8.0)
DRAG = (0.4, 2.0)
#: "As good as at full speed": this share of it.
NEARLY = 0.99
#: Shi's sheet: its thickness, m, its yield strength, Pa, the share of the energy that goes into the dent, (11a), and table 5's Α and Β.
SHEET_M = 0.003
YIELD_PA = 215e6
SHARE = 0.0655
STRETCH = 0.3499
BEND = 0.9422
#: Their (1) and (2): how much harder the metal is when it is bent fast.
RATE = 2.09
RATE_POWER = 0.45
RATE_REF = 6700.0
RATE_ROOT = 4.0


@dataclass(frozen=True)
class Hail:
    """The reader's stone and the one beside it, cm across, and the drag coefficient both have."""

    stone_cm: float = 6.0
    other_cm: float = 3.0
    drag: float = 0.5

    def __post_init__(self) -> None:
        if not all(STONE_CM[0] <= d <= STONE_CM[1] for d in (self.stone_cm, self.other_cm)):
            raise ValueError("a stone is 1 to 8 cm wide")
        if not DRAG[0] <= self.drag <= DRAG[1]:
            raise ValueError("the drag coefficient is 0.4 to 2")


@dataclass(frozen=True)
class Stone:
    """One stone as it strikes; ``nearly_m`` is the fall from rest to 99 per cent of its speed."""

    mass_g: float
    speed_ms: float
    momentum_ns: float
    energy_j: float
    dent_mm: float
    nearly_m: float


@dataclass(frozen=True)
class HailFigures:
    """Both stones, and how many times the wider one has what the narrower has."""

    stone: Stone
    other: Stone
    times_wide: float
    times_mass: float
    times_speed: float
    times_energy: float


def dent_mm(energy_j: float, speed_ms: float) -> float:
    """How deep a dent a ball of ice leaves in the 3 mm sheet: Shi's (12), the positive root of
    ``π·σ·t·(Α·w² + Β·t·w) = W``."""
    if not (energy_j > 0 and speed_ms > 0):
        raise ValueError("the stone strikes with some energy and some speed")
    rate = RATE * (speed_ms / SHEET_M) ** RATE_POWER
    flow = YIELD_PA * (1 + (rate / RATE_REF) ** (1 / RATE_ROOT))
    bent = SHEET_M * BEND / STRETCH
    deep = 4 * SHARE * energy_j / (math.pi * flow * SHEET_M * STRETCH)
    # (−b + √(b² + c))/2, written so that a tiny dent loses no digits.
    return 1000 * deep / (2 * (bent + math.sqrt(bent * bent + deep)))


def _stone(width_cm: float, drag: float) -> Stone:
    d = width_cm / 100
    mass = ICE_KG_M3 * math.pi * d**3 / 6
    speed = math.sqrt(4 * ICE_KG_M3 * d * G / (3 * AIR_KG_M3 * drag))
    energy = mass * speed * speed / 2
    return Stone(
        mass_g=1000 * mass,
        speed_ms=speed,
        momentum_ns=mass * speed,
        energy_j=energy,
        dent_mm=dent_mm(energy, speed),
        nearly_m=-speed * speed / (2 * G) * math.log(1 - NEARLY**2),
    )


def figures(hail: Hail) -> HailFigures:
    """Everything the page shows of the two stones."""
    stone, other = _stone(hail.stone_cm, hail.drag), _stone(hail.other_cm, hail.drag)
    wide, narrow = (stone, other) if hail.stone_cm >= hail.other_cm else (other, stone)
    return HailFigures(
        stone=stone,
        other=other,
        times_wide=max(hail.stone_cm, hail.other_cm) / min(hail.stone_cm, hail.other_cm),
        times_mass=wide.mass_g / narrow.mass_g,
        times_speed=wide.speed_ms / narrow.speed_ms,
        times_energy=wide.energy_j / narrow.energy_j,
    )
