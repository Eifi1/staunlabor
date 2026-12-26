"""Leaning out of the bend (the page ``leanoff``): how far a motorbike leans in a steady bend, what the width of its
tyres adds to that, and what a rider who hangs off to the inside takes back.

Seen along the road, the bike and its rider are held up by the tyres alone. Weight and inertia together pull along a
line that slants by ``φ``; nobody falls over as long as that line, drawn from the common centre of mass, meets the road
where the tyres touch it.

**The line** (:func:`figures`, ``ideal_deg``). ``tan φ = v²/(g·r)``: Wikipedia, "Bicycle and motorcycle dynamics",
§Leaning; Carter, Rose and Pentecost (SAE 2015-01-1422), their equation (1). Neither the mass nor anything the rider
does stands in it, and it is also the grip the tyres must have: sideways force over load.

**The tyre.** Its cross-section is a circle of radius ``t``, half its width. Leaned over, it touches the road beside
the bike's middle plane, on the inside of the bend, so the plane has to lean further than ``φ``:
``arcsin(t·sin φ/(h − t))`` (Wikipedia, after Cossalter).

**The rider.** A third of the mass, he moves ``s`` sideways to the bike, so the common centre leaves the plane by
``d = s/3``. The centre then stands ``ρ = √((h − t)² + d²)`` from the middle of the tyre's circle, in a direction
turned ``arctan(d/(h − t))`` out of the plane, and the plane leans ``φ + arcsin(t·sin φ/ρ) − arctan(d/(h − t))``. No
source read states this; it is the same triangle with its corner moved, and for ``d = 0`` it is Wikipedia's formula.

**The faster bend** (``faster_kmh``). The same triangle read backwards: the lean of a rider who sits in line with the
bike is kept, he hangs off, and the line's slant and with it the speed follow.

**The grip.** Lambourn and Wesley's highest friction coefficient between motorcycle tyres and dry asphalt, 1.2, as
Carter and his colleagues quote it. A bend that asks for more is shown at the speed 1.2 allows (``ridden_kmh``).

**The numbers.** Bike with rider 240 kg and a tyre radius of 0.1 m are the parameters of Fork and Borrelli
(arXiv 2406.01726), who let the common centre move 5 cm sideways at most: at a third of the mass, a rider moved by
15 cm. The rider's 80 kg, the centre 0.6 m up and the 16 cm of tyre, the mean of front and rear, are assumed.

**What it leaves out.** The wheels' spin, which asks for a little more lean; that the rider's centre also comes down as
he hangs off; the tyre's give and its true outline; front and rear tyre apart; the springs; the air; a banked road; that
the bike's parts touch the road; everything before and after the steady bend.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: The rider's share of the whole mass: 80 of 240 kg.
RIDER_SHARE = 1 / 3
#: The most grip of motorcycle tyres on dry asphalt (Lambourn and Wesley, 2010).
GRIP = 1.2


@dataclass(frozen=True)
class Setup:
    """The speed, km/h, the bend's radius, m, the rider's way to the inside, cm (negative to the outside), the tyre's
    width, cm, and the height of the common centre of mass, m."""

    speed_kmh: float = 90.0
    radius_m: float = 70.0
    shift_cm: float = 15.0
    tyre_cm: float = 16.0
    height_m: float = 0.6

    def __post_init__(self) -> None:
        if not 0 <= self.speed_kmh <= 200:
            raise ValueError("the speed is from 0 to 200 km/h")
        if not 10 <= self.radius_m <= 200:
            raise ValueError("the bend's radius is from 10 to 200 m")
        if not -10 <= self.shift_cm <= 30:
            raise ValueError("the rider moves from 10 cm outwards to 30 cm inwards")
        if not 0 <= self.tyre_cm <= 31:
            raise ValueError("the tyre is from 0 to 31 cm wide")
        if not 0.5 <= self.height_m <= 0.8:
            raise ValueError("the centre of mass is from 0.5 to 0.8 m up")


@dataclass(frozen=True)
class LeanFigures:
    """The grip asked for; the speed the tyres hold and the one shown, km/h; at that speed the slant of the line, the
    bike's lean with the rider in line and with him where he is, degrees; the speed, km/h, at which he, where he is,
    leans the bike as one in line does here, the grip's limit at most."""

    grip_needed: float
    hold_kmh: float
    ridden_kmh: float
    ideal_deg: float
    inline_deg: float
    lean_deg: float
    faster_kmh: float


def _lean_rad(slant: float, tyre_m: float, along_m: float, aside_m: float) -> float:
    """The lean of the bike's plane whose line slants by ``slant``."""
    turned = math.atan2(aside_m, along_m)
    return slant + math.asin(tyre_m * math.sin(slant) / math.hypot(along_m, aside_m)) - turned


def figures(setup: Setup) -> LeanFigures:
    """What the bend asks of the bike and its rider, at the setup's speed or the fastest the tyres hold."""
    half = setup.tyre_cm / 200
    along = setup.height_m - half
    aside = RIDER_SHARE * setup.shift_cm / 100
    pull = G * setup.radius_m
    hold = 3.6 * math.sqrt(GRIP * pull)
    ridden = min(setup.speed_kmh, hold)
    slant = math.atan((ridden / 3.6) ** 2 / pull)
    inline = _lean_rad(slant, half, along, 0.0)
    # The centre of mass as seen from where the tyre touches the road, the bike leaned as with a rider in line.
    inwards = along * math.sin(inline) + aside * math.cos(inline)
    upwards = half + along * math.cos(inline) - aside * math.sin(inline)
    faster = 3.6 * math.sqrt(max(0.0, pull * inwards / upwards))
    return LeanFigures(
        grip_needed=(setup.speed_kmh / 3.6) ** 2 / pull,
        hold_kmh=hold,
        ridden_kmh=ridden,
        ideal_deg=math.degrees(slant),
        inline_deg=math.degrees(inline),
        lean_deg=math.degrees(_lean_rad(slant, half, along, aside)),
        faster_kmh=min(faster, hold),
    )
