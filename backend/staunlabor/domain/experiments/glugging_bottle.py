"""The bottle that glugs, and the same bottle swirled (the page ``glugging``): a closed cylinder upside down, one opening.

**Taking turns** (C. Clanet, G. Searby, "On the glug-glug of ideal bottles", J. Fluid Mech. 510, 145, 2004; its abstract
only was read). Water and air share the opening in turns, the level falls evenly. How long that takes is the fit of
H. C. Mayer (Fluids 4, 183, 2019, eq. 9) to 454 bottles, ``T·√(g/d) = 3.7·V/d³``; by Clanet and Searby's 3.8, nearly the
same, a single bottle lies 34 % off on average. **The rhythm**: the air above the water is a spring, the water its mass. For small swings
``T = 2π·√(ρ·z·(h + (D/d)²·(l + πd/4))/(γ·p₀))``, ``z`` of air over ``h`` of water: derived here from what Clanet and
Searby name as the origin, with the air expanding too fast to warm up (Z. A. Kenton, J. A. Neufeld, H. E. Huppert,
"Emptying Bottles", 2012). ``πd/4`` is the water that moves along on both sides of a round hole.

**Side by side** (derived here). Swirling water goes round as a free vortex, ``v ∝ 1/r``, and leaves an air core of the
share ``x`` of the opening. Of all cores the one is taken that lets out most water, which gives ``√((1−x)³/(1+x))`` of
Torricelli's flow. The air coming in through the core loses pressure as in the vent hole of C. Schwefler, P. Nienaber,
H. C. Mayer (Fluids 8, 225, 2023, eqs. 6 and 7: one head for the way out, 1.2 for the way in), which the water lacks.

**Left out**: the shoulder, a soft wall, foam and viscosity, the neck's own depth of water, whether a thin core stays
open, and how a swirl fades: the core is taken as equally wide from the first drop to the last.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665
#: Water and air at 20 °C, kg/m³; the air outside, Pa; its ratio of specific heats.
WATER = 998.2
AIR = 1.204
OUTSIDE_PA = 101_325.0
GAMMA = 1.4
#: Mayer's coefficient, fitted to 454 bottles.
MAYER = 3.7
#: The heads the air loses going into and out of a hole.
AIR_LOSS = 2.2

#: The sliders' ends: the bottle's height and width, cm, its opening, mm, the neck's length, cm, the core, % of the width.
HEIGHT_CM = (8.0, 50.0)
WIDTH_CM = (5.0, 12.0)
OPENING_MM = (18.0, 30.0)
NECK_CM = (0.0, 8.0)
CORE_PERCENT = (10.0, 95.0)


@dataclass(frozen=True)
class Bottle:
    #: H and D of the body, a cylinder: half a litre.
    height_cm: float = 16.0
    width_cm: float = 6.25
    #: d and l of the neck.
    opening_mm: float = 21.6
    neck_cm: float = 2.5
    #: How wide the air core of the swirled bottle is, % of the opening's width.
    core_percent: float = 50.0

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.height_cm, HEIGHT_CM, "the bottle is 8 to 50 cm high"),
            (self.width_cm, WIDTH_CM, "the bottle is 5 to 12 cm wide"),
            (self.opening_mm, OPENING_MM, "the opening is 18 to 30 mm wide"),
            (self.neck_cm, NECK_CM, "the neck is 0 to 8 cm long"),
            (self.core_percent, CORE_PERCENT, "the core takes 10 to 95 % of the opening's width"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)

    @property
    def height_m(self) -> float:
        return self.height_cm / 100

    @property
    def width_m(self) -> float:
        return self.width_cm / 100

    @property
    def opening_m(self) -> float:
        return self.opening_mm / 1000

    @property
    def widening(self) -> float:
        """``(D/d)²``: the body's cross-section over the opening's."""
        return (self.width_m / self.opening_m) ** 2


@dataclass(frozen=True)
class Figures:
    litres: float
    #: How long the glugging and the swirled bottle take, and one with its bottom cut off, s.
    glug_s: float
    swirl_s: float
    open_s: float
    #: Half empty: from one glug to the next, s, and the water it lets out, mL; all the glugs together.
    period_s: float
    gulp_ml: float
    glugs: float
    #: How far the air in the full bottle must thin to hold the water, Pa.
    holds_pa: float
    #: How often the water goes round along the bottle's wall at the start for the core chosen, a second.
    turns_s: float


def _volume_m3(b: Bottle) -> float:
    return math.pi * b.width_m**2 / 4 * b.height_m


def glug_s(b: Bottle) -> float:
    """How long the bottle takes, air and water in turns (Mayer 2019)."""
    return MAYER * _volume_m3(b) / b.opening_m**3 * math.sqrt(b.opening_m / G0)


def open_s(b: Bottle) -> float:
    """Torricelli's time for the bottle with its bottom cut off."""
    return b.widening * math.sqrt(2 * b.height_m / G0)


def _mass_m(b: Bottle) -> float:
    """The column of water in the body that weighs on the spring as much as the neck's and the opening's."""
    return b.widening * (b.neck_cm / 100 + math.pi * b.opening_m / 4)


def period_s(b: Bottle, air_m: float) -> float:
    """From one glug to the next with ``air_m`` of air over the water."""
    if not 0 <= air_m <= b.height_m:
        raise ValueError("the air is as high as the bottle at most")
    column = b.height_m - air_m + _mass_m(b)
    return 2 * math.pi * math.sqrt(WATER * air_m * column / (GAMMA * OUTSIDE_PA))


def glugs(b: Bottle, air_m: float) -> float:
    """How many glugs until ``air_m`` of air stands over the water: the time over the period, summed."""
    if not 0 <= air_m <= b.height_m:
        raise ValueError("the air is as high as the bottle at most")
    speed = b.height_m / glug_s(b)
    whole = b.height_m + _mass_m(b)
    return math.sqrt(GAMMA * OUTSIDE_PA / WATER) / (math.pi * speed) * math.asin(math.sqrt(air_m / whole))


def swirl_s(b: Bottle) -> float:
    """How long the swirled bottle takes, the air going up through the core, the water down round it."""
    x = (b.core_percent / 100) ** 2
    ring = (1 + x) / (1 - x) ** 3
    return open_s(b) * math.sqrt(ring + AIR_LOSS * AIR / WATER / x**2)


def _turns_s(b: Bottle) -> float:
    """The swirl along the body's wall that goes with the core: ``v² = 2x²/(1+x)`` of the water's ``2gh``."""
    x = (b.core_percent / 100) ** 2
    ring = math.sqrt((1 + x) / (1 - x) ** 3)
    driving = math.sqrt(2 * G0 * b.height_m) * ring * open_s(b) / swirl_s(b)
    at_opening = math.sqrt(2 * x**2 / (1 + x)) * driving
    return at_opening * b.opening_m / b.width_m / (math.pi * b.width_m)


def figures(b: Bottle) -> Figures:
    whole_s = glug_s(b)
    period = period_s(b, b.height_m / 2)
    return Figures(
        litres=_volume_m3(b) * 1000,
        glug_s=whole_s,
        swirl_s=swirl_s(b),
        open_s=open_s(b),
        period_s=period,
        gulp_ml=_volume_m3(b) * 1e6 * period / whole_s,
        glugs=glugs(b, b.height_m),
        holds_pa=WATER * G0 * b.height_m,
        turns_s=_turns_s(b),
    )


def level_m(b: Bottle, t: float, swirled: bool) -> float:
    """The water's height in the bottle ``t`` seconds after it was opened: evenly down, or ever more slowly."""
    left = max(0.0, 1 - t / (swirl_s(b) if swirled else glug_s(b)))
    return b.height_m * (left**2 if swirled else left)
