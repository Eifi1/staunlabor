"""The line in the sky (the page ``contrail``): two jets side by side at one height, one draws a line, the other none.

Behind an engine the hot, moist exhaust mixes with cold air. Heat and vapour thin out together, so in a diagram of vapour pressure against
temperature the mixture runs down a straight line to the air's own point. Its slope, after U. Schumann ("Formation, properties and climatic
effects of contrails", C. R. Physique 6, 2005, 549–565, https://doi.org/10.1016/j.crhy.2005.05.002), is::

    G = EI·p·c_p / (ε·Q·(1 − η))

``EI`` the water a kilogram of fuel gives, ``Q`` its heat, ``η`` the share of that heat that goes into the thrust's work and not into the
exhaust. A line appears if the mixture reaches saturation over *liquid* water on the way (the Schmidt–Appleman criterion). The warmest air in
which it does is where the line just touches the saturation curve: ``de_w/dT = G`` at the touching point, and down the line from there to the
air's humidity (:func:`threshold_k`).

**How long.** Schumann and others (1998, https://elib.dlr.de/8918/) measured how much air a kilogram of fuel's exhaust has mixed with:
``N = 7000·(t/1 s)^0.8`` kilograms, from 0.006 to 10⁴ s. So the mixture is ``Q·(1 − η)/(c_p·N)`` warmer than the air ``t`` seconds behind the
engine (derived). The trail is there from the moment the mixture is saturated over water until it is no longer saturated over *ice*; in air
that is itself saturated over ice it stays.

**The air** is the standard atmosphere up to 20 km, warmer or colder by a chosen amount at the same pressure. **Saturation** is Sonntag's (1994) over water and
over ice, as H. Vömel's page of formulas gives them; below −40 °C the one over water is an extrapolation.

**Left out:** how droplets form, freeze, grow and evaporate, which takes time; the sinking of the wake and the warming that goes with it; the
heat that condensing sets free; the plume's core, moister than the mean; vapour in the engine's intake. The trails' ends are therefore the
earliest and simplest the thermodynamics allows.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

KELVIN = 273.15

# The standard atmosphere: 6.5 K a kilometre up to 11 km, then as warm all the way.
SEA_PA = 101_325.0
SEA_K = 288.15
LAPSE_K_KM = 6.5
TROPOPAUSE_KM = 11.0
G_M_S2 = 9.80665
AIR_J_KG_K = 287.05287

# Kerosene, as Schumann's figure 2 has it, and air.
WATER_KG_KG = 1.223
HEAT_J_KG = 43.2e6
CP_J_KG_K = 1004.0
EPSILON = 0.622

# How the plume thins out: kilograms of air to a kilogram of fuel after one second, and the power of the time.
MIXED_KG_KG = 7000.0
MIXED_POWER = 0.8
#: As far as that rule was measured, s: a trail's end is not told beyond.
MIXED_UNTIL_S = 1e4

#: How fast both fly, m/s: the page's own choice, for the lengths alone.
SPEED_M_S = 240.0

#: The times the curves are drawn at, s, evenly on a logarithmic scale.
COURSE_S = (0.03, 100.0)
COURSE_POINTS = 71

#: Where the touching point is looked for, K, how far below it the air may be, and how hot the plume is at the search's other end.
TOUCH_K = (180.0, 320.0)
BELOW_K = 80.0
HOT_K = 100.0
HALVINGS = 60

HEIGHT_KM = (7.0, 14.0)
WARMER_K = (-15.0, 15.0)
HUMIDITY_PCT = (0.0, 100.0)
EFFICIENCY_PCT = (15.0, 50.0)
SECONDS = (0.0, 60.0)


def _within(name: str, value: float, bounds: tuple[float, float]) -> None:
    if not bounds[0] <= value <= bounds[1]:
        raise ValueError(f"{name} must be {bounds[0]:g} to {bounds[1]:g}")


@dataclass(frozen=True)
class Setup:
    """The height, km, how much warmer than the standard the air is, K, its humidity over liquid water, %, the two aircraft's overall
    efficiencies, %, and the clock, s, from when both come into the picture."""

    height_km: float = 9.95
    warmer_k: float = 0.0
    humidity_pct: float = 40.0
    a_pct: float = 23.0
    b_pct: float = 31.0
    seconds: float = 8.0

    def __post_init__(self) -> None:
        _within("the height, km,", self.height_km, HEIGHT_KM)
        _within("the air's warmth, K,", self.warmer_k, WARMER_K)
        _within("the humidity, %,", self.humidity_pct, HUMIDITY_PCT)
        _within("the first efficiency, %,", self.a_pct, EFFICIENCY_PCT)
        _within("the second efficiency, %,", self.b_pct, EFFICIENCY_PCT)
        _within("the time, s,", self.seconds, SECONDS)


@dataclass(frozen=True)
class Behind:
    """The mixture so many seconds behind the engine: its temperature, its vapour, that in percent of saturation over water, and at how
    many percent ice is saturated."""

    seconds: float
    air_c: float
    vapour_pa: float
    humidity_pct: float
    ice_at_pct: float


@dataclass(frozen=True)
class Plume:
    """One aircraft's: the mixing line's slope, the warmest air in which it draws a line, whether it does here, the most humidity the
    exhaust reaches, when and how far behind the trail begins, when it is gone (``None``: no trail, or one that stays), the lowest height at
    which it draws one in this weather (``None``: nowhere), and the way the mixture takes."""

    slope_pa_k: float
    threshold_c: float
    draws: bool
    peak_pct: float
    begins_s: float | None
    begins_m: float | None
    gone_s: float | None
    from_km: float | None
    course: tuple[Behind, ...]


@dataclass(frozen=True)
class ContrailFigures:
    """The air both fly in, its humidity over ice, whether a trail stays in it, and what each aircraft does."""

    air_c: float
    pressure_hpa: float
    over_ice_pct: float
    stays: bool
    a: Plume
    b: Plume


def water_pa(k: float) -> float:
    """Saturation over liquid water, supercooled too (Sonntag 1994)."""
    return 100 * math.exp(-6096.9385 / k + 16.635794 - 2.711193e-2 * k + 1.673952e-5 * k**2 + 2.433502 * math.log(k))


def ice_pa(k: float) -> float:
    """Saturation over ice (Sonntag 1994)."""
    return 100 * math.exp(
        -6024.5282 / k + 24.721994 + 1.0613868e-2 * k - 1.3198825e-5 * k**2 - 0.49382577 * math.log(k)
    )


def _water_steepness(k: float) -> float:
    """How steep saturation over water is, Pa/K."""
    return water_pa(k) * (6096.9385 / k**2 - 2.711193e-2 + 2 * 1.673952e-5 * k + 2.433502 / k)


def _crossing(rising: Callable[[float], float], low: float, high: float) -> float:
    """Where a function that is negative at ``low`` and positive at ``high`` passes naught."""
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if rising(middle) < 0:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def air_k(height_km: float, warmer_k: float) -> float:
    """The air's temperature at a height."""
    return SEA_K - LAPSE_K_KM * min(height_km, TROPOPAUSE_KM) + warmer_k


def air_pa(height_km: float) -> float:
    """The standard atmosphere's pressure at a height."""
    below = min(height_km, TROPOPAUSE_KM)
    coldest = SEA_K - LAPSE_K_KM * TROPOPAUSE_KM
    pressure = SEA_PA * (1 - LAPSE_K_KM * below / SEA_K) ** (1000 * G_M_S2 / (AIR_J_KG_K * LAPSE_K_KM))
    return pressure * math.exp(-1000 * G_M_S2 * (height_km - below) / (AIR_J_KG_K * coldest))


def slope_pa_k(pressure_pa: float, efficiency_pct: float) -> float:
    """How much vapour pressure the exhaust brings with every kelvin."""
    return WATER_KG_KG * pressure_pa * CP_J_KG_K / (EPSILON * HEAT_J_KG * (1 - efficiency_pct / 100))


def threshold_k(slope: float, humidity_pct: float) -> float:
    """The warmest air in which exhaust of this slope reaches saturation over water."""
    touch = _crossing(lambda k: _water_steepness(k) - slope, *TOUCH_K)
    if humidity_pct >= 100:
        return touch
    top = water_pa(touch)
    return _crossing(lambda k: top - slope * (touch - k) - humidity_pct / 100 * water_pa(k), touch - BELOW_K, touch)


def _warmer_k(seconds: float, efficiency_pct: float) -> float:
    """How much warmer than the air the mixture still is after a time."""
    return HEAT_J_KG * (1 - efficiency_pct / 100) / (CP_J_KG_K * MIXED_KG_KG * seconds**MIXED_POWER)


def _seconds(warmer_k: float, efficiency_pct: float) -> float:
    """After what time it is so much warmer only."""
    return (HEAT_J_KG * (1 - efficiency_pct / 100) / (CP_J_KG_K * MIXED_KG_KG * warmer_k)) ** (1 / MIXED_POWER)


def _from_km(s: Setup, efficiency_pct: float) -> float | None:
    """The lowest height at which this aircraft draws a line in this weather. Above the tropopause the air cools no further while the threshold
    still falls: what draws no line there draws none higher up."""

    def colder(height_km: float) -> float:
        warmest = threshold_k(slope_pa_k(air_pa(height_km), efficiency_pct), s.humidity_pct)
        return warmest - air_k(height_km, s.warmer_k)

    return _crossing(colder, 0.0, TROPOPAUSE_KM) if colder(TROPOPAUSE_KM) > 0 else None


def _plume(s: Setup, efficiency_pct: float) -> Plume:
    air = air_k(s.height_km, s.warmer_k)
    vapour = s.humidity_pct / 100 * water_pa(air)
    slope = slope_pa_k(air_pa(s.height_km), efficiency_pct)
    threshold = threshold_k(slope, s.humidity_pct)

    def after(seconds: float) -> Behind:
        warmer = _warmer_k(seconds, efficiency_pct)
        mixed = vapour + slope * warmer
        full = water_pa(air + warmer)
        return Behind(seconds, air + warmer - KELVIN, mixed, 100 * mixed / full, 100 * ice_pa(air + warmer) / full)

    # The humidity climbs as long as vapour is gained faster, by its share, than saturation; where that turns it is at its most.
    def turning(warmer: float) -> float:
        return (vapour + slope * warmer) * _water_steepness(air + warmer) - slope * water_pa(air + warmer)

    best = _crossing(turning, 0.0, HOT_K)
    draws = air < threshold
    begins = gone = None
    if draws:
        begins = _seconds(_crossing(lambda x: water_pa(air + x) - vapour - slope * x, best, HOT_K), efficiency_pct)
        if vapour < ice_pa(air):
            last = _crossing(lambda x: vapour + slope * x - ice_pa(air + x), 0.0, best)
            gone = min(MIXED_UNTIL_S, _seconds(last, efficiency_pct))
    first, end = COURSE_S
    times = [first * (end / first) ** (i / (COURSE_POINTS - 1)) for i in range(COURSE_POINTS)]
    return Plume(
        slope_pa_k=slope,
        threshold_c=threshold - KELVIN,
        draws=draws,
        peak_pct=100 * (vapour + slope * best) / water_pa(air + best),
        begins_s=begins,
        begins_m=None if begins is None else SPEED_M_S * begins,
        gone_s=gone,
        from_km=_from_km(s, efficiency_pct),
        course=tuple(after(t) for t in times),
    )


def figures(s: Setup) -> ContrailFigures:
    """The page's numbers; the clock changes none of them, only what of the trails is in the picture."""
    air = air_k(s.height_km, s.warmer_k)
    vapour = s.humidity_pct / 100 * water_pa(air)
    return ContrailFigures(
        air_c=air - KELVIN,
        pressure_hpa=air_pa(s.height_km) / 100,
        over_ice_pct=100 * vapour / ice_pa(air),
        stays=vapour >= ice_pa(air),
        a=_plume(s, s.a_pct),
        b=_plume(s, s.b_pct),
    )
