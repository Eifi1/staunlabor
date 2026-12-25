"""The figure eight of the noon sun (the page ``analemma``): one photo a week, always at the same time by an even clock,
and over a year the sun draws an eight.

The clock keeps mean solar time: it follows a mean sun that goes round the sky's equator at an even pace. The real sun is
now ahead of it, now behind, and it is higher in summer than in winter. Sideways the photos show the first, up and down the
second.

**The sun's place** (Wikipedia, "Equation of time", §Mathematical description, whose steps are taken as they stand). The mean
longitude ``Λ`` grows evenly from its value at noon on 1 January 2000; the mean anomaly is ``M = Λ − λ_p``, ``λ_p`` the
longitude of the perihelion; Kepler's equation ``M = E − e·sin E`` and ``ν`` give the true longitude ``λ = ν + λ_p`` (the
solution is the shaking moon's, ``moon_libration.true_anomaly``); then ``tan α = cos ε·tan λ`` and ``sin δ = sin ε·sin λ``.
The equation of time is ``Δt = Λ − α`` at four minutes a degree, positive while the sundial is ahead.

**The photo** (:func:`moment`). At noon by the clock the real sun stands the angle ``h = Δt`` west of the meridian. Looking
south at the equator's highest point, its place is ``x = asin(cos δ·sin h)`` to the right and ``y = atan2(sin δ, cos δ·cos h)``
up: angles on the sky, derived by one turn of the axes.

**Two causes.** The tilt alone (``e = 0``) gives an eight with two equal halves, the ellipse alone (``ε = 0``) a line to and
fro on the equator (Wikipedia, "Analemma", after A. Jenkins, Eur. J. Phys. 34 (2013) 633, arXiv:1208.1043, who corrects the
textbooks that name the ellipse as the main cause). Whether the path crosses itself (:func:`_crossing`) is found from the
longitudes ``λ`` and ``180° − λ``, where the sun is equally high: it crosses where ``Δt`` is the same at both.

**Worlds.** The earth of 1 January 2000: ``e = 0.016709``, ``ε = 23.4393°``, ``λ_p = 282.9381°`` (Wikipedia). Mars:
``e = 0.0934``, ``ε = 25.192°`` (M. Allison & M. McEwen, Planet. Space Sci. 48 (2000) 215), ``λ_p = 251.000°`` (NASA's Mars24
notes). Minutes are 1440ths of the world's own mean day, and the year of every world is laid over the earth's calendar, so
that spring begins at the same date for the mean sun.

**What it leaves out.** The moon, the planets and the axis's nodding move the sun by seconds of time; the elements stay those
of 2000 (in 1246 the eight was even left and right, which the reader can set). The air's refraction, clouds, and that a real
clock keeps the time of its zone and summer time (the page ``sundial`` has those). Dates shift by up to a day with the leap
years. Only the noon photo is drawn; at other hours the eight stands aslant.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.moon_libration import true_anomaly

#: The earth's orbit and axis on 1 January 2000 at noon: e, ε and λ_p, degrees.
ECCENTRICITY = 0.016709
TILT_DEG = 23.4393
PERIHELION_DEG = 282.9381
#: Mars's.
MARS_ECCENTRICITY = 0.0934
MARS_TILT_DEG = 25.192
MARS_PERIHELION_DEG = 251.0
#: The earth's mean anomaly at that noon, rad, and its growth, rad a day.
START_ANOMALY = 6.24004077
RAD_A_DAY = 0.01720197
#: The mean day turns the sky 360° in 1440 minutes.
MIN_A_DEG = 4.0
#: The bounds of what the reader sets.
ECCENTRICITIES = (0.0, 0.1)
TILTS_DEG = (0.0, 40.0)
#: The last day the clock reaches: 31 December of the leap year 2000 at noon.
LAST_DAY = 365.0
#: Where the year is looked through for its extremes and the crossing, and how often a bracket is narrowed.
DAYS = 366
LONGITUDES = 360
NARROWINGS = 60


@dataclass(frozen=True)
class Setup:
    #: e: how far the orbit is from a circle.
    eccentricity: float = ECCENTRICITY
    #: ε: the tilt of the axis.
    tilt_deg: float = TILT_DEG
    #: λ_p: the sun's longitude when the world is nearest to it; 0 at spring's beginning, 270 at winter's.
    perihelion_deg: float = PERIHELION_DEG
    #: Days since noon on 1 January.
    day: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.eccentricity) and ECCENTRICITIES[0] <= self.eccentricity <= ECCENTRICITIES[1]):
            raise ValueError("the orbit's eccentricity is 0 to 0.1")
        if not (math.isfinite(self.tilt_deg) and TILTS_DEG[0] <= self.tilt_deg <= TILTS_DEG[1]):
            raise ValueError("the axis is tilted 0 to 40 degrees")
        if not (math.isfinite(self.perihelion_deg) and 0 <= self.perihelion_deg <= 360):
            raise ValueError("the perihelion's longitude is 0 to 360 degrees")
        if not (math.isfinite(self.day) and 0 <= self.day <= LAST_DAY):
            raise ValueError("the day is one of the year's")


@dataclass(frozen=True)
class Moment:
    """The photo of one day, taken at noon by the clock."""

    #: Δt: the sundial less the clock, minutes.
    ahead_min: float
    #: δ: the sun's height over the sky's equator, degrees.
    declination_deg: float
    #: Where it stands in the photo, degrees right of due south and above the equator's highest point.
    right_deg: float
    up_deg: float


@dataclass(frozen=True)
class YearFigures:
    #: The most the sundial is ahead and behind (negative), minutes, and the days.
    ahead_min: float
    ahead_day: float
    behind_min: float
    behind_day: float
    #: How wide the figure is on the sky, degrees.
    width_deg: float
    #: "point", "line", "even" (an eight of two equal halves), "eight" or "loop" (nothing crosses).
    shape: str
    #: How far over the sky's equator the path crosses itself, degrees; None where it does not.
    crossing_deg: float | None


def _wrap(angle: float) -> float:
    return math.atan2(math.sin(angle), math.cos(angle))


def _sun(setup: Setup, day: float) -> tuple[float, float]:
    """``Δt`` and ``δ``, rad, on any day, also past the year's end."""
    mean = START_ANOMALY + math.radians(PERIHELION_DEG) + RAD_A_DAY * day
    nearest = math.radians(setup.perihelion_deg)
    longitude = true_anomaly(_wrap(mean - nearest), setup.eccentricity) + nearest
    tilt = math.radians(setup.tilt_deg)
    ascension = math.atan2(math.cos(tilt) * math.sin(longitude), math.cos(longitude))
    return _wrap(mean - ascension), math.asin(math.sin(tilt) * math.sin(longitude))


def _ahead_min(setup: Setup, day: float) -> float:
    return MIN_A_DEG * math.degrees(_sun(setup, day)[0])


def moment(setup: Setup) -> Moment:
    """The photo of ``setup.day``."""
    ahead, height = _sun(setup, setup.day)
    return Moment(
        ahead_min=MIN_A_DEG * math.degrees(ahead),
        declination_deg=math.degrees(height),
        right_deg=math.degrees(math.asin(math.cos(height) * math.sin(ahead))),
        up_deg=math.degrees(math.atan2(math.sin(height), math.cos(height) * math.cos(ahead))),
    )


def noon_longer_s(setup: Setup) -> float:
    """How much longer than the mean day it is from this day's true noon to the next, seconds, in a year of 365¼ days."""
    return 60 * (_ahead_min(setup, setup.day) - _ahead_min(setup, setup.day + 1))


def _ahead_at(setup: Setup, longitude: float) -> float:
    """``Δt``, rad, where the real sun's longitude is ``longitude``: Kepler's way back, in closed form."""
    nearest, e = math.radians(setup.perihelion_deg), setup.eccentricity
    half = (longitude - nearest) / 2
    anomaly = 2 * math.atan2(math.sqrt(1 - e) * math.sin(half), math.sqrt(1 + e) * math.cos(half))
    mean = anomaly - e * math.sin(anomaly) + nearest
    ascension = math.atan2(math.cos(math.radians(setup.tilt_deg)) * math.sin(longitude), math.cos(longitude))
    return _wrap(mean - ascension)


def _crossing(setup: Setup) -> float | None:
    """The declination, degrees, at which the path crosses itself: the sun is equally high at ``λ`` and ``180° − λ``, and
    there the clock's error is the same too. The two solstices, where both are one, are left out."""
    if setup.tilt_deg == 0:
        return None
    if setup.eccentricity == 0:
        return 0.0

    def apart(longitude: float) -> float:
        return _ahead_at(setup, longitude) - _ahead_at(setup, math.pi - longitude)

    places = [math.pi * ((k + 0.5) / LONGITUDES - 0.5) for k in range(LONGITUDES)]
    for k in range(1, LONGITUDES):
        low, high = places[k - 1], places[k]
        if (apart(low) < 0) == (apart(high) < 0):
            continue
        below = apart(low) < 0
        for _ in range(NARROWINGS):
            middle = (low + high) / 2
            if (apart(middle) < 0) == below:
                low = middle
            else:
                high = middle
        return math.degrees(math.asin(math.sin(math.radians(setup.tilt_deg)) * math.sin((low + high) / 2)))
    return None


def _most(setup: Setup, sign: float) -> tuple[float, float]:
    """The year's greatest ``sign·Δt`` and its day: the best noon, then its bracket narrowed by thirds."""
    best = max(range(DAYS), key=lambda day: sign * _ahead_min(setup, day))
    low, high = best - 1.0, best + 1.0
    for _ in range(NARROWINGS):
        third = (high - low) / 3
        if sign * _ahead_min(setup, low + third) < sign * _ahead_min(setup, high - third):
            low += third
        else:
            high -= third
    day = (low + high) / 2
    return _ahead_min(setup, day), day


def _shape(setup: Setup, crossing: float | None) -> str:
    if setup.tilt_deg == 0:
        return "point" if setup.eccentricity == 0 else "line"
    if crossing is None:
        return "loop"
    return "even" if setup.eccentricity == 0 else "eight"


def year_figures(setup: Setup) -> YearFigures:
    """The whole figure's numbers; the day set does not matter."""
    ahead, ahead_day = _most(setup, 1.0)
    behind, behind_day = _most(setup, -1.0)
    sideways = [moment(replace(setup, day=float(day))).right_deg for day in range(DAYS)]
    crossing = _crossing(setup)
    return YearFigures(
        ahead_min=ahead,
        ahead_day=ahead_day,
        behind_min=behind,
        behind_day=behind_day,
        width_deg=max(sideways) - min(sideways),
        shape=_shape(setup, crossing),
        crossing_deg=crossing,
    )
