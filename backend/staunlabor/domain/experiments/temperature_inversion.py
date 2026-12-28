"""Grey below, sun above (the page ``valleyfog``): three autumn nights and days in a valley. The night takes heat out of the air, the cold air
collects at the bottom under a lid of warmer air, fog fills it up to where it is as cold as its dew point, and the sun has to give the heat back.

**The evening.** The air cools upwards by the standard atmosphere's 6.5 K a kilometre from 10 °C at the valley's floor; its dew point lies
``gap_k`` below at the floor and falls by 1.8 K a kilometre (English Wikipedia, "Lapse rate").

**The cold pool** (:func:`temperature_c`). Up to its top, ``h``, the potential temperature rises by 0.025 K/m, inside the 0.020 to 0.035 K/m
Whiteman and others found in valleys and basins of the western United States (as their "Inversion breakup in small Rocky Mountain and Alpine
basins" gives it, J. Appl. Meteor. 43, 2004); so the temperature itself *rises* by 1.5 K every 100 m. Above ``h`` the evening's air stays as it was.

**The heat it lacks** (:func:`heat_j_m2`). Whiteman, Bian and Zhong (J. Appl. Meteor. 38, 1103, 1999, equation 1) add up ``ρ·c_p`` times what
each layer lacks in temperature, times the layer's area, and divide by the area at the top. So does the engine, against the evening's air and by
the area of the whole valley between its rims, since the cold air of the slopes runs down into the pool; and it adds the heat of the vapour that
has condensed, without which the pool would be too cold. The valley is a trough 1000 m deep that widens evenly from its floor. :func:`depth_m`
turns the sum round by halving.

**Its balance** (:func:`course`). Stull's equation 6.12 (Practical Meteorology, v1.02b, chapter 6): the ground loses the same heat all the time,
0.02 K·m/s times ``ρ·c_p``, his examples' number, by day too; the sun gives a half sine wave over the day, of which fog throws ``albedo``
back. Without fog the ground throws back 0.23 (FAO, Irrigation and Drainage Paper 56). The sun is FAO-56's for a cloudless day in the
month's middle at 47° north, 400 m up (equations 21, 34 and 37).

**What it leaves out.** Wind, above all the bise, and the air above warming as it sinks in a high: both set the fog's top in earnest. The cooling
moving up from the ground to the fog's top, which stirs the fog and lifts it to a high fog; the drops, their size and how many fall out; the sun
warming the pool from below rather than lowering its top; the share of the sun's heat that goes into the ground and into drying it, the mountains'
shadow; snow. The last three keep the fog longer than the model does.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.lapse_rate import (
    C_PD,
    HALVINGS,
    KELVIN,
    L_V,
    R_SW,
    STANDARD_LAPSE_K_M,
    dry_lapse_k_m,
    saturation_pa,
)

#: The evening's air at the valley's floor, °C; how fast its dew point falls upwards, K/m.
EVENING_C = 10.0
DEW_LAPSE_K_M = 0.0018
#: The pool: how fast its potential temperature rises, K/m; the air's density, kg/m³.
POTENTIAL_K_M = 0.025
AIR_KG_M3 = 1.2
#: The valley from its floor to its rims, and the hut on its slope, m above the floor.
RIM_M = 1000.0
HUT_M = 600.0
#: The heat the ground loses, as the air's cooling times height, K·m/s; and in W/m².
LOSS_K_M_S = 0.02
LOSS_W_M2 = LOSS_K_M_S * AIR_KG_M3 * C_PD
#: The sun: the solar constant, MJ/(m²·min); what of it comes through a clear sky 400 m up; what clear ground throws back; the latitude, °.
SOLAR_MJ_M2_MIN = 0.0820
CLEAR_SKY = 0.75 + 2e-5 * 400
GROUND_ALBEDO = 0.23
LATITUDE = 47.0
#: The clock: three nights and days from sunset, h, and its steps.
HOURS = (0.0, 72.0)
STEPS_PER_H = 10
#: Simpson's intervals through the fog.
SLICES = 20

MONTHS = (9, 10, 11, 12, 1, 2)
GAP_K = (1.0, 10.0)
ALBEDO = (0.4, 0.9)
FLOOR_SHARE = (0.2, 1.0)

#: How fast the temperature rises in the pool, and how much more the air lacks for every metre below the pool's top, K/m.
RISES_K_M = POTENTIAL_K_M - dry_lapse_k_m()
LACKS_K_M = RISES_K_M + STANDARD_LAPSE_K_M


@dataclass(frozen=True)
class Setup:
    """The month; how far the evening's air is above its dew point, K; the share of the sunlight the fog throws back; the floor's width as a
    share of the width between the rims; the time since the first sunset, h."""

    month: int = 10
    gap_k: float = 4.0
    albedo: float = 0.75
    floor_share: float = 0.3
    hours: float = 0.0

    def __post_init__(self) -> None:
        if self.month not in MONTHS:
            raise ValueError("the month must be September to February")
        for name, value, (least, most) in (
            ("the air's distance from its dew point, K,", self.gap_k, GAP_K),
            ("the share the fog throws back", self.albedo, ALBEDO),
            ("the floor's share of the width", self.floor_share, FLOOR_SHARE),
            ("the time, h,", self.hours, HOURS),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class Air:
    """The valley's air at one moment."""

    #: The heat taken out of it and not yet given back, MJ for every square metre between the rims.
    heat_mj_m2: float
    #: The top of the cold pool and of the fog, m above the floor; naught if there is none.
    depth_m: float
    fog_m: float
    #: The temperature at the floor, at the pool's top and at the hut, °C.
    floor_c: float
    lid_c: float
    hut_c: float


@dataclass(frozen=True)
class ValleyFigures:
    """The three days as a whole."""

    #: How long the night and the day are, h, and what the sun of a cloudless day brings, MJ/m².
    night_h: float
    day_h: float
    sun_mj_m2: float
    #: What the ground loses in a night and a day, MJ/m².
    loss_mj_m2: float
    #: When the first fog forms and when it is gone, h after the first sunset; none if it does not happen.
    fog_from_h: float | None
    fog_until_h: float | None
    #: The air at the first sunrise, and the same heat taken out over a plain.
    dawn: Air
    plain: Air


def sky(day: int, latitude: float) -> tuple[float, float]:
    """FAO-56, equations 21 and 34: the sun's heat above the air on day ``day`` of the year, MJ/m², and the hours of daylight."""
    turn = 2 * math.pi * day / 365
    north, sun = math.radians(latitude), 0.409 * math.sin(turn - 1.39)
    sunset = math.acos(-math.tan(north) * math.tan(sun))
    high = sunset * math.sin(north) * math.sin(sun) + math.cos(north) * math.cos(sun) * math.sin(sunset)
    return 24 * 60 / math.pi * SOLAR_MJ_M2_MIN * (1 + 0.033 * math.cos(turn)) * high, 24 / math.pi * sunset


def risen(hours: float, day_h: float) -> float:
    """What share of the day's sun has come ``hours`` after sunset: naught in the night, then a half sine wave added up."""
    way = min(1.0, max(0.0, (hours - (24 - day_h)) / day_h))
    return (1 - math.cos(math.pi * way)) / 2


def temperature_c(depth_m: float, z: float) -> float:
    """The air's temperature ``z`` above the floor with a cold pool ``depth_m`` deep, °C."""
    return EVENING_C - STANDARD_LAPSE_K_M * z - LACKS_K_M * max(0.0, depth_m - z)


def dew_c(setup: Setup, z: float) -> float:
    """The evening air's dew point ``z`` above the floor, °C."""
    return EVENING_C - setup.gap_k - DEW_LAPSE_K_M * z


def fog_m(setup: Setup, depth_m: float) -> float:
    """How high the pool is colder than its dew point, m: up to its top at most, for the air above is taken as dry."""
    closing = LACKS_K_M - STANDARD_LAPSE_K_M + DEW_LAPSE_K_M
    return min(depth_m, max(0.0, (LACKS_K_M * depth_m - setup.gap_k) / closing))


def heat_j_m2(setup: Setup, depth_m: float) -> float:
    """The heat a pool ``depth_m`` deep lacks, J for every square metre between the rims: the cooling's and, less, the condensed vapour's."""
    f = setup.floor_share
    cooling = AIR_KG_M3 * C_PD * LACKS_K_M * (f * depth_m**2 / 2 + (1 - f) * depth_m**3 / (6 * RIM_M))
    top = fog_m(setup, depth_m)
    water = 0.0
    for i in range(SLICES + 1):
        z = top * i / SLICES
        t = temperature_c(depth_m, z)
        condensed = max(0.0, saturation_pa(dew_c(setup, z)) - saturation_pa(t)) / (R_SW * (t + KELVIN))
        weight = 1 if i in (0, SLICES) else 4 if i % 2 else 2
        water += weight * condensed * (f + (1 - f) * z / RIM_M)
    return cooling + L_V * water * top / (3 * SLICES)


def depth_m(setup: Setup, heat: float) -> float:
    """How deep the pool is that lacks ``heat``, J/m²: by halving between the floor and the rims."""
    if heat <= 0:
        return 0.0
    low, high = 0.0, RIM_M
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if heat_j_m2(setup, middle) < heat:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _month(setup: Setup) -> tuple[float, float]:
    """The sun of a cloudless day in the month's middle, MJ/m², and the hours of daylight. FAO-56 numbers the day ``30.4·M − 15``."""
    above, day_h = sky(int(30.4 * setup.month - 15), LATITUDE)
    return CLEAR_SKY * above, day_h


def _threshold(setup: Setup) -> float:
    """The heat that must be gone before the floor is as cold as its dew point, J/m²."""
    return heat_j_m2(setup, setup.gap_k / LACKS_K_M)


def course(setup: Setup) -> list[float]:
    """The heat the air lacks at every tenth of an hour from the first sunset on, J/m². With all of it given back, the count begins anew."""
    sun, day_h = _month(setup)
    foggy = _threshold(setup)
    heat, lacks = 0.0, [0.0]
    for i in range(int(HOURS[1]) * STEPS_PER_H):
        before = i % (24 * STEPS_PER_H) / STEPS_PER_H
        share = risen(before + 1 / STEPS_PER_H, day_h) - risen(before, day_h)
        kept = 1 - (setup.albedo if heat > foggy else GROUND_ALBEDO)
        heat = max(0.0, heat + LOSS_W_M2 * 3600 / STEPS_PER_H - kept * share * sun * 1e6)
        lacks.append(heat)
    return lacks


def air(setup: Setup, heat: float) -> Air:
    """The valley's air with ``heat`` taken out of it, J/m²."""
    depth = depth_m(setup, heat)
    return Air(
        heat_mj_m2=heat / 1e6,
        depth_m=depth,
        fog_m=fog_m(setup, depth),
        floor_c=temperature_c(depth, 0.0),
        lid_c=temperature_c(depth, depth),
        hut_c=temperature_c(depth, HUT_M),
    )


def heat_at(lacks: list[float], hours: float) -> float:
    """The heat lacking ``hours`` after the first sunset, J/m², between two steps of :func:`course` in proportion."""
    place = hours * STEPS_PER_H
    first = min(int(place), len(lacks) - 2)
    return lacks[first] + (place - first) * (lacks[first + 1] - lacks[first])


def figures(setup: Setup) -> ValleyFigures:
    """The sun and the ground, the first fog's time and the air at the first sunrise, for ``setup``."""
    sun, day_h = _month(setup)
    lacks = course(setup)
    foggy = _threshold(setup)
    begins = next((i for i, heat in enumerate(lacks) if heat > foggy), None)
    ends = None if begins is None else next((i for i in range(begins, len(lacks)) if lacks[i] <= foggy), None)
    dawn = heat_at(lacks, 24 - day_h)
    plain = Setup(setup.month, setup.gap_k, setup.albedo, 1.0, setup.hours)
    return ValleyFigures(
        night_h=24 - day_h,
        day_h=day_h,
        sun_mj_m2=sun,
        loss_mj_m2=LOSS_W_M2 * 24 * 3600 / 1e6,
        fog_from_h=None if begins is None else begins / STEPS_PER_H,
        fog_until_h=None if ends is None else ends / STEPS_PER_H,
        dawn=air(setup, dawn),
        plain=air(plain, dawn),
    )
