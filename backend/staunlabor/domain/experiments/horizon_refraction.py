"""The Sun that has already set (the page ``sunsetlate``): how far the air lifts it, how flat that makes it, and how much longer
it is seen.

**The lift** (:func:`lift_arcmin`). Air is denser lower down, so light from the Sun comes to the eye along a line bent round the
earth, and the Sun is seen higher than it stands. How much higher is Bennett's formula, ``cot(a + 7.31/(a + 4.4))`` minutes of arc
at the height ``a`` as seen, in degrees, for 10 °C and 101 kPa; at another temperature it is multiplied by ``283/(273 + T)``
(Wikipedia, "Atmospheric refraction", after Bennett and Meeus). At the horizon that is 34.5′, more than the Sun is wide.

**The shape** (:func:`seen_arcmin`). The lower edge is lifted more than the upper one, so the Sun is seen as wide as it is, 32′, but
less tall. Where a point of known true height is seen is Bennett's formula turned round by halving.

**The time** (:func:`since_min`). The Sun's middle stands ``h`` high when the earth has turned by ``H`` since noon,
``cos H = (sin h − sin φ·sin δ)/(cos φ·cos δ)`` (:mod:`seasons`), four minutes of time for a degree. Without air the last of the Sun
goes at ``h = −16′``, with it at ``h = −16′ − R``; the time between is what the air adds to the evening, and as much to the morning.
Near the polar circles one of the two or both never come.

**What it leaves out.** The eye is at the level of the sea: from higher up one looks down on the horizon, and the Sun is seen
longer still (the pages ``sextant`` and ``greenflash`` have that dip). The air's pressure is 101 kPa. Its layers near the ground,
which matter most at the horizon and which the temperature at the eye does not tell: real sunsets come minutes earlier or later
from day to day, and over cold ground the lift has been measured at over two degrees. The declination stands still through the day;
the Sun's half width is 16′ all year (really 15.7′ to 16.3′); the colours are bent alike (``greenflash``).
"""

from __future__ import annotations

from dataclasses import dataclass

from staunlabor.domain.experiments.seasons import (
    TILT_DEG,
    midnight_altitude_deg,
    noon_altitude_deg,
    rise_hour_angle_deg,
)
from staunlabor.domain.experiments.sextant_sight import HALF_SUN_MIN, refraction_min

#: The sliders' ends. Up to 30 °C the lift at the horizon stays above the Sun's width.
LATITUDE_DEG = (0.0, 70.0)
AIR_C = (-40.0, 30.0)
#: The Sun's declination on the days the page offers, in the north.
SEASONS = {"equinox": 0.0, "summer": TILT_DEG, "winter": -TILT_DEG}
#: The temperature Bennett's formula is for, as its correction writes it: 283 K over 273 K.
BENNETT_K = 283.0
ZERO_C_K = 273.0
#: A degree of the earth's turning, minutes of time.
MIN_PER_DEG = 4.0
#: The page's run: the true height of the Sun's middle, from and to, minutes of arc.
FROM_ARCMIN = 24.0
TO_ARCMIN = -60.0
#: How often the bracket round the height as seen is halved.
HALVINGS = 50


@dataclass(frozen=True)
class Setup:
    latitude_deg: float = 47.0
    #: "equinox", "summer" (its solstice) or "winter".
    season: str = "equinox"
    #: The air at the eye.
    air_c: float = 10.0

    def __post_init__(self) -> None:
        if not LATITUDE_DEG[0] <= self.latitude_deg <= LATITUDE_DEG[1]:
            raise ValueError("the latitude is 0 to 70 degrees")
        if self.season not in SEASONS:
            raise ValueError("the season is equinox, summer or winter")
        if not AIR_C[0] <= self.air_c <= AIR_C[1]:
            raise ValueError("the air is -40 to 30 degrees Celsius")


@dataclass(frozen=True)
class SunsetFigures:
    #: How high the Sun's middle truly stands at noon and at midnight, minutes of arc.
    noon_arcmin: float
    midnight_arcmin: float
    #: What the air lifts at the horizon.
    lift_arcmin: float
    #: The true height of the Sun's middle as it is seen to touch the sea, and as the last of it is seen.
    touch_arcmin: float
    gone_arcmin: float
    #: How tall the Sun is seen as it touches the sea.
    tall_arcmin: float
    #: How much later than without air the last of the Sun goes, minutes; None on a day without both sunsets.
    late_min: float | None
    #: The minutes from the touch to the last of it, as seen; None on a day without both.
    sinking_min: float | None
    #: How much longer the Sun is seen that day than without air, minutes.
    longer_min: float
    #: From which latitude on some of the Sun is seen all night at the summer solstice, with this air and without any, degrees.
    all_night_deg: float
    all_night_airless_deg: float


def lift_arcmin(seen: float, air_c: float) -> float:
    """What the air adds at the height ``seen``, both minutes of arc."""
    return refraction_min(seen / 60) * BENNETT_K / (ZERO_C_K + air_c)


def seen_arcmin(true: float, air_c: float) -> float:
    """The height at which something that truly stands ``true`` high is seen, minutes of arc: the lift is under a degree and a
    half down to one degree below the horizon."""
    low, high = true, true + 90
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if middle - lift_arcmin(middle, air_c) < true:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _turned_deg(s: Setup, height_arcmin: float) -> float:
    return rise_hour_angle_deg(s.latitude_deg, SEASONS[s.season], height_arcmin / 60)


def since_min(s: Setup, height_arcmin: float) -> float | None:
    """The minutes since the Sun's upper edge truly went below the horizon, as its middle truly stands ``height_arcmin`` high;
    negative before. None if one of the two does not come that day."""
    declination = SEASONS[s.season]
    lowest = 60 * midnight_altitude_deg(s.latitude_deg, declination)
    highest = 60 * noon_altitude_deg(s.latitude_deg, declination)
    if not (lowest <= height_arcmin <= highest and lowest <= -HALF_SUN_MIN <= highest):
        return None
    return MIN_PER_DEG * (_turned_deg(s, height_arcmin) - _turned_deg(s, -HALF_SUN_MIN))


def figures(s: Setup) -> SunsetFigures:
    """The page's numbers for ``s``."""
    declination = SEASONS[s.season]
    lift = lift_arcmin(0.0, s.air_c)
    touch, gone = HALF_SUN_MIN - lift, -HALF_SUN_MIN - lift
    late, touched = since_min(s, gone), since_min(s, touch)
    return SunsetFigures(
        noon_arcmin=60 * noon_altitude_deg(s.latitude_deg, declination),
        midnight_arcmin=60 * midnight_altitude_deg(s.latitude_deg, declination),
        lift_arcmin=lift,
        touch_arcmin=touch,
        gone_arcmin=gone,
        tall_arcmin=seen_arcmin(touch + HALF_SUN_MIN, s.air_c),
        late_min=late,
        sinking_min=None if late is None or touched is None else late - touched,
        longer_min=2 * MIN_PER_DEG * (_turned_deg(s, gone) - _turned_deg(s, -HALF_SUN_MIN)),
        all_night_deg=90 - TILT_DEG + gone / 60,
        all_night_airless_deg=90 - TILT_DEG - HALF_SUN_MIN / 60,
    )
