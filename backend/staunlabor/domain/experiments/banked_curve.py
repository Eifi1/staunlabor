"""The banked curve (the page ``bankedcurve``): why fast bends are tilted, and between which speeds a car stays on one.

A car drives a bend of radius ``r`` at a steady speed ``v`` on a road tilted by ``θ`` towards the bend's middle.

**The load.** Whoever sits in the car feels his weight and the pull outwards together. That load leans from the vertical by
``tan α = v²/(r·g)`` and is ``√(1 + (v²/(r·g))²)`` weights strong. The road is made for the bend when it stands square to the
load, ``θ = α``: OpenStax, College Physics 2e, §6.3 ("ideally banked curve"), and Wikipedia's "Banked turn" (``v = √(r·g·tan θ)``,
"rated speed", for railways the "balancing speed"). The tyres then need no grip sideways, and the mass drops out.

**The grip.** At any other speed a part of the load runs along the road, ``tan(α − θ)`` of what presses on it: outwards if the
car is faster, inwards if it is slower. Coulomb's friction holds it up to ``μ``, so the car stays from ``√(r·g·tan(θ − φ))`` to
``√(r·g·tan(θ + φ))`` with ``tan φ = μ`` (Wikipedia, "Banked turn"); where the tilt is less than ``φ``, a standing car stays too.

**The slip.** Beyond those speeds friction holds back only ``μ`` of the pressing load, and the rest pulls the car sideways. The
time to the road's edge is reckoned with that pull as it is at the start.

**Assumed**, no source's: the car in the middle of a road 7 m wide, 2.5 m of way before its wheels reach the edge; tyres that
grip as well slipping as holding; speed, direction and radius kept while it slips; a steady speed.

**Left out**: the car's height, so that it cannot tip over, different loads on the wheels, suspension, the give of the tyres, the
grip that motor and brakes use up, the air, the way into the bend.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G = 9.80665
#: What the car slips from the middle of the road until its wheels are at the edge, m.
WAY_M = 2.5


@dataclass(frozen=True)
class Setup:
    """The speed, km/h, the bend's radius, m, the road's tilt, degrees, and the tyres' grip."""

    speed_kmh: float = 60.0
    radius_m: float = 100.0
    bank_deg: float = 15.0
    grip: float = 0.1

    def __post_init__(self) -> None:
        if not 0 <= self.speed_kmh <= 250:
            raise ValueError("the speed is from 0 to 250 km/h")
        if not 15 <= self.radius_m <= 2000:
            raise ValueError("the bend's radius is from 15 to 2000 m")
        if not 0 <= self.bank_deg <= 45:
            raise ValueError("the road is tilted by 0 to 45 degrees")
        if not 0.01 <= self.grip <= 0.9:
            raise ValueError("the grip is from 0.01 to 0.9")


@dataclass(frozen=True)
class CurveFigures:
    """The speed that needs no grip and the two between which the car stays, km/h; the load's lean from the vertical, degrees,
    and its strength in weights; the grip needed, above naught where the tyres must pull inwards and below where they must hold
    the car up the slope; the seconds until a slipping car is at the edge, naught for one that stays."""

    neutral_kmh: float
    slowest_kmh: float
    fastest_kmh: float
    lean_deg: float
    felt_g: float
    grip_needed: float
    edge_s: float


def _balanced_kmh(radius_m: float, tilt: float) -> float:
    """The speed at which the load leans by ``tilt``, radians; naught if it would have to lean outwards."""
    return 3.6 * math.sqrt(radius_m * G * math.tan(tilt)) if tilt > 0 else 0.0


def figures(s: Setup) -> CurveFigures:
    """The bend at one setting."""
    bank = math.radians(s.bank_deg)
    holds = math.atan(s.grip)
    outwards = (s.speed_kmh / 3.6) ** 2 / (s.radius_m * G)
    along = outwards * math.cos(bank) - math.sin(bank)
    pressing = math.cos(bank) + outwards * math.sin(bank)
    pull = G * (abs(along) - s.grip * pressing)
    return CurveFigures(
        neutral_kmh=_balanced_kmh(s.radius_m, bank),
        slowest_kmh=_balanced_kmh(s.radius_m, bank - holds),
        fastest_kmh=_balanced_kmh(s.radius_m, bank + holds),
        lean_deg=math.degrees(math.atan(outwards)),
        felt_g=math.hypot(1, outwards),
        grip_needed=along / pressing,
        edge_s=math.sqrt(2 * WAY_M / pull) if pull > 0 else 0.0,
    )
