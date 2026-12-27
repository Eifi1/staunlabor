"""The slope after the rain (the page ``landslide``): why soil that has lain on a hillside all summer slides in a wet week.

A layer of soil lies on rock that lets no water through. It is as thick everywhere, and the slope goes on for ever up and down: the
*infinite slope* of soil mechanics. On the rock gravity pulls the soil downhill; friction, and what roots add, hold it. Rain sinks
in, collects on the rock and runs off downhill inside the soil. The water in the pores presses against the soil from below and
carries part of its weight, and friction loses that part. The slope slides when what holds falls below the pull.

**The balance** (:func:`moment`), as Dietrich and Montgomery write it for their model SHALSTAB (equations 1 and 2 of its page
"Theory"), with the roots as cohesion ``c``: the pull is ``γ·z·sin β·cos β``, the hold ``c + (γ·z − γ_w·h)·cos²β·tan φ``, both on a square
metre of the rock's surface; ``z`` and ``h``, the soil and the water in it, are measured upright. The factor of safety is hold over pull,
the same as equation 18 of the US Geological Survey's TRIGRS (Baum, Savage and Godt 2008) with the pressure head ``h·cos²β`` of water
that runs parallel to the slope, and as equation 2.5.4a of Cruikshank and Johnson's course notes (Portland State University, 2002)
for a soil full of water. Water weighs 9.8 kN/m³, as there. The soil's weight is that of wet soil from the start, as in these
sources: the water adds none. Without cohesion the weight cancels from the factor anyway; with it, the dry slope holds a little
better than the page says.

**The water** (:func:`level_m`). In a steady rain the soil's water runs ``h = R·X/(K·sin β·cos β)`` high, ``X`` being the slope above:
SHALSTAB's equations 5 and 6, equation 12 of Lanni and others 2012. On the way there the soil fills (derived): ``n·dh/dt = R − K·h·sin
β·cos β/X``, a first-order equation solved in closed form. The rain falls for :data:`RAIN_DAYS` days, then it stops and the water
runs off. More than the soil holds runs off above ground. **This is a tank**: one level for the whole slope. On an even slope water
also arrives from above, so at the foot it rises evenly, ``h = R·t/n``, until the water from the top has come down (the growing
contributing area of Lanni and others, equations 10a and 12): the page's 0.47 m are then reached after 2.3 days, not 4.1. The page
says so.

**The slope's numbers.** 38° of friction, no cohesion, 1.8 times the density of water and a pore space of 0.25 to fill (0.3 less 0.05)
are Lanni and others' for three catchments in the Italian Alps. Their soil lets water through ten times faster than the page's; its
10⁻⁴ m/s lies in the range Crosta and Frattini 2003 give for slope debris (their table 3), as do the friction and the density. The
fifty metres of slope above, the metre of soil and the rain are the page's own choice.

**What it leaves out.** The suction of soil that is only moist, which holds it further; the time the rain takes to sink in and the water to run down the slope; the hold
at the slab's sides, water that wells up from the rock, hollows where water gathers, and how the slab moves once it slides. On the
slope at Coos Bay in Oregon that slid in November 1996 full of gauges, the infinite slope "provides a poor prediction of hydrologic
conditions at failure" (Montgomery and others 2009, abstract). It is no tool to judge a real slope with.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Water's weight, kN/m³.
WATER_KN_M3 = 9.8
#: How fast water seeps through the soil, m/s; the pore space the rain fills; the slope above, measured level, m.
SEEP_M_S = 1e-4
PORES = 0.25
ABOVE_M = 50.0
#: It rains from the start until this day; the page looks on until the last.
RAIN_DAYS = 7.0
END_DAYS = 14.0
DAY_S = 86_400.0
#: What two factors may differ by and still be equal.
ROUNDING = 1e-9

SLOPE_DEG = (10.0, 45.0)
SOIL_M = (0.3, 3.0)
FRICTION_DEG = (10.0, 45.0)
COHESION_KPA = (0.0, 10.0)
DENSITY = (1.5, 2.3)
RAIN_MM = (0.0, 200.0)


@dataclass(frozen=True)
class Setup:
    #: The slope, degrees, and the soil on it, measured upright, m.
    slope_deg: float = 30.0
    soil_m: float = 1.0
    #: The soil's angle of friction, degrees, and what roots add, kPa.
    friction_deg: float = 38.0
    cohesion_kpa: float = 0.0
    #: Wet soil's density over water's.
    density: float = 1.8
    #: Rain, mm a day.
    rain_mm: float = 50.0

    def __post_init__(self) -> None:
        for value, (low, high), message in (
            (self.slope_deg, SLOPE_DEG, "the slope is 10 to 45 degrees"),
            (self.soil_m, SOIL_M, "the soil is 0.3 to 3 m deep"),
            (self.friction_deg, FRICTION_DEG, "the angle of friction is 10 to 45 degrees"),
            (self.cohesion_kpa, COHESION_KPA, "the roots add 0 to 10 kPa"),
            (self.density, DENSITY, "the soil is 1.5 to 2.3 times as dense as water"),
            (self.rain_mm, RAIN_MM, "the rain is 0 to 200 mm a day"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


def _run(setup: Setup) -> float:
    """sin β·cos β: the pull of a layer measured upright, and the drop that drives the water through it."""
    beta = math.radians(setup.slope_deg)
    return math.sin(beta) * math.cos(beta)


def _steady_m(setup: Setup) -> float:
    """How high the water would stand in rain without end if the soil had no top, m."""
    return setup.rain_mm / 1000 / DAY_S * ABOVE_M / (SEEP_M_S * _run(setup))


def _fill_days(setup: Setup) -> float:
    """The time the water takes for 63 % of the way to where it will stand, days."""
    return PORES * ABOVE_M / (SEEP_M_S * _run(setup)) / DAY_S


def level_m(setup: Setup, day: float) -> float:
    """How high the water stands on the rock, measured upright, m."""
    if not (math.isfinite(day) and 0 <= day <= END_DAYS):
        raise ValueError("the page looks at 0 to 14 days")
    fill = _fill_days(setup)
    risen = min(setup.soil_m, -_steady_m(setup) * math.expm1(-min(day, RAIN_DAYS) / fill))
    return risen * math.exp(-max(0.0, day - RAIN_DAYS) / fill)


@dataclass(frozen=True)
class Moment:
    #: The water on the rock, m, and the share of the soil's weight it carries.
    level_m: float
    carried: float
    #: What pulls downhill and what holds, kPa, and hold over pull.
    pull_kpa: float
    hold_kpa: float
    factor: float


def moment(setup: Setup, level: float) -> Moment:
    """The slope with the water so high on the rock."""
    if not (math.isfinite(level) and 0 <= level <= setup.soil_m):
        raise ValueError("the water stands within the soil")
    weight = setup.density * WATER_KN_M3 * setup.soil_m
    water = WATER_KN_M3 * level
    pull = weight * _run(setup)
    friction = math.tan(math.radians(setup.friction_deg))
    hold = setup.cohesion_kpa + (weight - water) * math.cos(math.radians(setup.slope_deg)) ** 2 * friction
    return Moment(level_m=level, carried=water / weight, pull_kpa=pull, hold_kpa=hold, factor=hold / pull)


def _critical_m(setup: Setup) -> float | None:
    """The water at which hold and pull are equal, m; naught where the dry slope does not hold, none where the full one does."""
    dry, full = moment(setup, 0.0).factor, moment(setup, setup.soil_m).factor
    if full >= 1:
        return None
    # As steep as the friction allows, the two tangents differ by rounding alone: such a slope counts as one that does not hold.
    return setup.soil_m * (dry - 1) / (dry - full) if dry > 1 + ROUNDING else 0.0


def _steepest_deg(setup: Setup, water: float) -> float | None:
    """The steepest slope that holds with the soil this full, naught to one; none where the roots hold it on any."""
    weight = setup.density * WATER_KN_M3 * setup.soil_m
    friction = math.tan(math.radians(setup.friction_deg))
    # c·t² − weight·t + rest = 0 for t = tan β, the smaller root, written so that it stands without cohesion too.
    rest = setup.cohesion_kpa + (weight - WATER_KN_M3 * setup.soil_m * water) * friction
    under = weight * weight - 4 * setup.cohesion_kpa * rest
    return None if under < 0 else math.degrees(math.atan(2 * rest / (weight + math.sqrt(under))))


@dataclass(frozen=True)
class SlopeFigures:
    #: Hold over pull, dry and with the soil full of water.
    dry: float
    full: float
    #: The water at which it slides, m: naught where it does not hold dry, none where it holds full.
    critical_m: float | None
    #: Where the water would stand in this rain without end, m, and the time it takes to fill, days.
    steady_m: float
    fill_days: float
    #: How high the water stands when the rain ends, if the soil still lies there, m.
    peak_m: float
    #: The day it slides, none if it holds.
    slide_day: float | None
    #: The steepest slope this soil holds on, dry and full of water, degrees; none where it holds on any.
    steepest_dry_deg: float | None
    steepest_full_deg: float | None


def figures(setup: Setup) -> SlopeFigures:
    """The page's numbers for one slope and one rain."""
    critical, steady, fill = _critical_m(setup), _steady_m(setup), _fill_days(setup)
    slide = None
    if critical == 0:
        slide = 0.0
    elif critical is not None and critical < steady:
        day = -fill * math.log1p(-critical / steady)
        slide = day if day <= RAIN_DAYS else None
    return SlopeFigures(
        dry=moment(setup, 0.0).factor,
        full=moment(setup, setup.soil_m).factor,
        critical_m=critical,
        steady_m=min(setup.soil_m, steady),
        fill_days=fill,
        peak_m=level_m(setup, RAIN_DAYS),
        slide_day=slide,
        steepest_dry_deg=_steepest_deg(setup, 0.0),
        steepest_full_deg=_steepest_deg(setup, 1.0),
    )
