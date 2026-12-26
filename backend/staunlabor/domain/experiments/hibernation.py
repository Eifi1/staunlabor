"""The winter on a low flame (the page ``hibernate``): what an alpine marmot's winter costs in fat, asleep, waking and awake.

**The heat it loses.** A warm body loses heat in proportion to how much warmer it is than what surrounds it. For hibernating
alpine marmots Ortmann and Heldmaier (*Am. J. Physiol.* 278, R698, 2000; read as its abstract) measured 7.65 ml of oxygen per
kilogram, hour and degree. In torpor the marmot throttles its metabolism to a constant least of 13.6 ml/(kg·h) in 5 to 15 °C; its
body cools until that little heat is enough, a good degree and a half above the burrow. Below 5 °C the metabolism rises in
proportion: here the body is then held at the temperature it has at 5 °C.

**The wakings.** Every couple of weeks the marmot warms up by itself, stays warm for a day (27.8 h on average in 53 wild ones, Arnold
and others, *PLoS ONE* 6, e18641, 2011) and cools again. Warming costs the heat the body stores and what it loses meanwhile; cooling
is Newton's, with a time constant of about a day. Awake it burns what keeps it at 34 °C, but no less than a winter marmot's basal rate.

**The fat.** One gram for two litres of oxygen (Schmidt-Nielsen, as quoted by Armitage and others, *Comp. Biochem. Physiol. A* 134,
101, 2003), 37 kJ a gram. Every rate is per kilogram, and the marmot grows lighter as it burns: so its mass falls exponentially.

**What it leaves out.** That wild marmots lose about three times as much weight in a winter as the page's quiet one: they are awake
more, above all early and late in the winter, their burrow cools below 5 °C, they warm their young, and lost weight is not all fat.
The warming is taken at the fastest pace measured, all the way; ten hours instead would cost a twentieth more a cycle. Huddling, and
why the marmot wakes at all: nobody knows for certain.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: A hibernating marmot's loss of heat, its least metabolism in torpor and its basal one in winter, ml O2 per kg and hour (and degree).
CONDUCTANCE = 7.65
TORPID = 13.6
BASAL = 190.0
#: Below this burrow temperature the metabolism in torpor rises, °C; the body is held at what it has there.
COLD_C = 5.0
HOLD_C = COLD_C + TORPID / CONDUCTANCE
#: The body's temperature awake in winter, °C, and how fast it warms up, °C an hour.
AWAKE_C = 34.0
WARMING_C_H = 8.1
#: Oxygen for a gram of fat, ml; its energy, kJ; and the specific heat of animal tissue, kJ/(kg·K).
OXYGEN_ML_G = 2000.0
FAT_KJ_G = 37.0
HEAT_KJ_KG = 3.5
#: How long it takes the gap to the burrow to shrink to 37 %, h.
TAU_H = HEAT_KJ_KG * OXYGEN_ML_G / (CONDUCTANCE * FAT_KJ_G)
#: A grown marmot in autumn, g, and the winter's length on the page, days.
MASS_G = 4466.0
WINTER_D = 200.0

#: The sliders' ends.
BURROW_C = (0.0, 15.0)
TORPOR_D = (3.0, 30.0)
AWAKE_H = (1.0, 120.0)
FAT_G = (300.0, 2000.0)


@dataclass(frozen=True)
class Den:
    """A marmot's winter: the burrow's temperature, the days in torpor between two wakings, the hours awake each time, its fat, g;
    and whether it hibernates at all."""

    burrow_c: float = 5.0
    torpor_d: float = 11.0
    awake_h: float = 27.8
    fat_g: float = 1551.0
    hibernates: bool = True

    def __post_init__(self) -> None:
        for value, (low, high), message in (
            (self.burrow_c, BURROW_C, "the burrow is 0 to 15 °C"),
            (self.torpor_d, TORPOR_D, "the torpor lasts 3 to 30 days"),
            (self.awake_h, AWAKE_H, "the marmot is awake 1 to 120 hours"),
            (self.fat_g, FAT_G, "the fat is 300 to 2000 g"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


#: The page's winters: the start; a burrow at the freezing point; as much awake as alpine marmots in the laboratory; never asleep.
WINTERS: dict[str, Den] = {
    "quiet": Den(),
    "cold": Den(burrow_c=0.0),
    "restless": Den(torpor_d=8.0, awake_h=110.0),
    "awake": Den(hibernates=False),
}


def _awake_ml(burrow_c: float) -> float:
    """What a warm marmot burns, ml O2 per kg and hour."""
    return max(BASAL, CONDUCTANCE * (AWAKE_C - burrow_c))


def _hold_h(burrow_c: float) -> float:
    """The hours after which a cooling body reaches the temperature it is held at; never in a burrow of 5 °C or more."""
    if burrow_c >= COLD_C:
        return math.inf
    rest = burrow_c + TORPID / CONDUCTANCE
    return TAU_H * math.log((AWAKE_C - rest) / (HOLD_C - rest))


def _torpid(burrow_c: float, hours: float) -> tuple[float, float]:
    """The body's temperature, °C, so many hours into the torpor, and the fat burnt since its beginning, g per kg."""
    held = _hold_h(burrow_c)
    if hours >= held:
        burnt = TORPID * held + CONDUCTANCE * (HOLD_C - burrow_c) * (hours - held)
        return HOLD_C, burnt / OXYGEN_ML_G
    rest = burrow_c + TORPID / CONDUCTANCE
    return rest + (AWAKE_C - rest) * math.exp(-hours / TAU_H), TORPID * hours / OXYGEN_ML_G


def _warming(burrow_c: float, start_c: float, hours: float) -> float:
    """The fat burnt in so many hours of warming up from ``start_c``, g per kg: the heat stored and the heat lost meanwhile."""
    gained = WARMING_C_H * hours
    return HEAT_KJ_KG * gained / FAT_KJ_G + CONDUCTANCE * (start_c - burrow_c + gained / 2) * hours / OXYGEN_ML_G


@dataclass(frozen=True)
class Moment:
    #: The body's temperature, °C; the fat burnt since autumn, g; what it does: ``torpid``, ``warming`` or ``awake``.
    body_c: float
    burnt_g: float
    phase: str


def _reached(den: Den, hours: float) -> tuple[float, float, str]:
    """The body's temperature, the fat burnt, g per kg of the marmot at each time, and the phase, so many hours into the winter."""
    awake = _awake_ml(den.burrow_c) / OXYGEN_ML_G
    if not den.hibernates:
        return AWAKE_C, awake * hours, "awake"
    asleep_h = 24 * den.torpor_d
    coldest, asleep = _torpid(den.burrow_c, asleep_h)
    warm_h = (AWAKE_C - coldest) / WARMING_C_H
    warm = _warming(den.burrow_c, coldest, warm_h)
    cycle_h = asleep_h + warm_h + den.awake_h
    cycles = math.floor(hours / cycle_h)
    before = cycles * (asleep + warm + awake * den.awake_h)
    rest = hours - cycles * cycle_h
    if rest <= asleep_h:
        body, burnt = _torpid(den.burrow_c, rest)
        return body, before + burnt, "torpid"
    rest -= asleep_h
    if rest <= warm_h:
        return coldest + WARMING_C_H * rest, before + asleep + _warming(den.burrow_c, coldest, rest), "warming"
    return AWAKE_C, before + asleep + warm + awake * (rest - warm_h), "awake"


def moment(den: Den, day: float) -> Moment:
    """The marmot on a day of its winter, as long as it has fat: nobody asks afterwards."""
    if not (math.isfinite(day) and day >= 0):
        raise ValueError("the day is naught or more")
    body, burnt, phase = _reached(den, 24 * day)
    return Moment(body_c=body, burnt_g=MASS_G * -math.expm1(-burnt / 1000), phase=phase)


def _lasts_d(den: Den) -> float:
    """The day on which the fat is gone: halved in on, for what is burnt never falls."""
    need = -1000 * math.log1p(-den.fat_g / MASS_G)
    low, high = 0.0, 1.0
    while _reached(den, 24 * high)[1] < need:
        high *= 2
    for _ in range(50):
        middle = (low + high) / 2
        if _reached(den, 24 * middle)[1] < need:
            low = middle
        else:
            high = middle
    return high


@dataclass(frozen=True)
class WinterFigures:
    #: The body at its coldest, °C, and the days from one waking to the next.
    coldest_c: float
    cycle_d: float
    #: What a day costs the marmot of autumn, g of fat: awake, and deep in torpor.
    awake_g_d: float
    torpid_g_d: float
    #: What one waking costs it, g: warming up and staying awake. How many days deep in torpor cost as much.
    waking_g: float
    waking_days: float
    #: The wakings' share of all the fat a cycle burns.
    waking_share: float
    #: The share saved over a winter awake, for each kilogram.
    saving: float
    #: What a whole winter deep in torpor would burn, without a single waking, g.
    unbroken_g: float
    #: The fat burnt by the winter's end if there were enough, g; the day it is gone; ``spring`` or ``short``.
    burnt_g: float
    lasts_d: float
    verdict: str


def figures(den: Den) -> WinterFigures:
    """The page's numbers for one winter. For a marmot that stays awake, those of the torpor are what it forgoes."""
    asleep_h = 24 * den.torpor_d
    coldest, asleep = _torpid(den.burrow_c, asleep_h)
    warm_h = (AWAKE_C - coldest) / WARMING_C_H
    awake = _awake_ml(den.burrow_c) / OXYGEN_ML_G
    waking = _warming(den.burrow_c, coldest, warm_h) + awake * den.awake_h
    cycle_h = asleep_h + warm_h + den.awake_h
    deep = max(TORPID, CONDUCTANCE * (HOLD_C - den.burrow_c)) / OXYGEN_ML_G
    lasts = _lasts_d(den)
    kg = MASS_G / 1000
    return WinterFigures(
        coldest_c=coldest,
        cycle_d=cycle_h / 24,
        awake_g_d=24 * kg * awake,
        torpid_g_d=24 * kg * deep,
        waking_g=kg * waking,
        waking_days=waking / (24 * deep),
        waking_share=waking / (waking + asleep),
        saving=1 - (waking + asleep) / (awake * cycle_h),
        unbroken_g=MASS_G * -math.expm1(-24 * WINTER_D * deep / 1000),
        burnt_g=moment(den, WINTER_D).burnt_g,
        lasts_d=lasts,
        verdict="spring" if lasts >= WINTER_D else "short",
    )
