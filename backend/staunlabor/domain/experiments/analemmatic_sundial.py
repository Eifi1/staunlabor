"""The analemmatic sundial in Winterthur (the page ``sundial``): a person
stands on today's date, and the shadow of the raised arm shows the true local
time, which is not the clock's.

The exhibit is a scale of dates on the ground and hour marks round it on an
ellipse. The visitor stands on the day's date and raises an arm; where the
shadow crosses the ellipse, it reads the hour, and that hour is the Sun's.

**The dial** (Budd & Sangwin, *Plus* 11, 2000; Wikipedia, "Analemmatic
sundial"). The hour marks are the hour points of an equatorial dial's circle
seen from straight above: on an ellipse of half-axes ``M`` east–west and
``M·sin φ`` north–south, the mark for the hour angle ``H`` at
``x = M·sin H``, ``y = M·sin φ·cos H`` (``x`` east, ``y`` north). The person,
the dial's upright pointer, stands on the north–south line at
``Y = M·tan δ·cos φ`` for the Sun's declination ``δ``; then the shadow's line
from the feet passes through the mark of the hour at every hour of every day.
The shadow's direction is the Sun's azimuth turned by 180°; the crossing is
found here as the root of a quadratic, never assumed.

**The Sun** (the U.S. Naval Observatory's "Approximate Solar Coordinates",
about 1′ within two centuries of 2000). From ``D``, the days since 2000
January 1.5 (UT): the mean anomaly ``g``, the mean longitude ``q``, the
ecliptic longitude ``L = q + 1.915° sin g + 0.020° sin 2g``, the obliquity
``ε``, then ``sin δ = sin ε·sin L`` and the right ascension ``α`` from
``tan α = cos ε·sin L/cos L``. The equation of time, apparent minus mean solar
time, is ``q − α`` at four minutes a degree. The altitude ``a`` and azimuth
``A`` from the hour angle (the USNO's "Computing Altitude and Azimuth"):
``sin a = cos H·cos δ·cos φ + sin δ·sin φ``,
``tan A = −sin H/(tan δ·cos φ − sin φ·cos H)``, ``A`` from north through east.

**The clock.** Winterthur's clock is the mean solar time of 15° east (Central
European Time, UTC + 1 h), and from the last Sunday in March to the last in
October an hour more (summer time; the day of a change counts whole as its new
time, since the change falls in the night). The true local time is the clock
less the zone, plus the longitude at four minutes a degree, plus the equation
of time: at 8.73° east the clock runs 25 minutes ahead of the mean sun, and
the equation of time adds or takes up to a quarter of an hour.

**What it leaves out.** The refraction of the air, which lifts the low Sun by
up to half a degree and shortens a shadow at sunrise; the Sun's breadth (a
shadow's edge is blurred by half a degree); the difference of UT1 and UTC (under
a second) and of TT and UT (69 s, a hundredth of a second of the equation of
time); a ground that is not level; that a person is no thin upright line. Years
1996 to 2100: the summer time's rule as it stands since 1996, the USNO's
formulas within their window.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Winterthur, 47°29′56″ N, 8°43′43″ E (the city's coordinates, Wikipedia).
WINTERTHUR_LATITUDE_DEG = 47 + 29 / 60 + 56 / 3600
WINTERTHUR_LONGITUDE_DEG = 8 + 43 / 60 + 43 / 3600
#: Central European Time keeps the mean solar time of the 15th meridian east.
ZONE_MERIDIAN_DEG = 15.0
#: The Earth turns 15° an hour against the mean Sun: four minutes a degree.
DEG_PER_HOUR = 15.0
#: The years the engine takes: summer time as ruled since 1996, and well
#: within the USNO's two centuries either side of 2000.
FIRST_YEAR = 1996
LAST_YEAR = 2100
#: The clock's months of the summer time's changes, each on its last Sunday.
MARCH, OCTOBER = 3, 10
#: Rounds of the fixed point that finds the clock for a true local time: each
#: shrinks the error by the equation of time's change in an hour against an
#: hour, some 3 · 10⁻⁴, so four leave less than 10⁻¹³ h.
CLOCK_ROUNDS = 4

#: The days before each month in a common year.
_MONTH_STARTS = (0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334)


@dataclass(frozen=True)
class Dial:
    """The dial on the ground and its pointer: ``M``, half the ellipse's
    width east–west; how high the raised hand is above the ground; where the
    dial lies."""

    half_width_m: float = 2.0
    hand_m: float = 2.1
    latitude_deg: float = WINTERTHUR_LATITUDE_DEG
    longitude_deg: float = WINTERTHUR_LONGITUDE_DEG

    def __post_init__(self) -> None:
        if not 0.5 <= self.half_width_m <= 10:
            raise ValueError("the ellipse is 0.5 to 10 m from its middle to its east end")
        if not 0.3 <= self.hand_m <= 5:
            raise ValueError("the hand is 0.3 to 5 m above the ground")
        # South of the tropic's 23.44° the noon Sun can stand north of the
        # middle in summer, and the person outside the ellipse: the shadow's
        # line would cross it twice. Every dial here lies well north of it.
        if not 25 <= self.latitude_deg <= 80:
            raise ValueError("the dial lies between 25° and 80° north")
        if not -180 <= self.longitude_deg <= 180:
            raise ValueError("a longitude lies between −180° and 180°")


@dataclass(frozen=True)
class Moment:
    """A day of a year and the time the clock shows in Winterthur: Central
    European Time, in summer time an hour more."""

    year: int = 2026
    #: The day of the year, 1 January the first.
    day: int = 172
    clock_h: float = 12.0

    def __post_init__(self) -> None:
        if not FIRST_YEAR <= self.year <= LAST_YEAR:
            raise ValueError(f"the year lies from {FIRST_YEAR} to {LAST_YEAR}")
        if not 1 <= self.day <= days_in_year(self.year):
            raise ValueError("the day is one of the year's")
        if not 0 <= self.clock_h <= 24:
            raise ValueError("the clock shows 0 to 24 h")


# ── the calendar and the clock ───────────────────────────────────────────────


def is_leap(year: int) -> bool:
    return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)


def days_in_year(year: int) -> int:
    return 366 if is_leap(year) else 365


def _leaps_before(year: int) -> int:
    """Leap years from year 1 up to, not including, ``year``."""
    y = year - 1
    return y // 4 - y // 100 + y // 400


def days_to_year(year: int) -> int:
    """Days from 1 January 2000 to 1 January ``year``."""
    return 365 * (year - 2000) + _leaps_before(year) - _leaps_before(2000)


def month_start(year: int, month: int) -> int:
    """The day of the year of the month's first day."""
    return _MONTH_STARTS[month - 1] + (1 if month > 2 and is_leap(year) else 0) + 1


def weekday(year: int, day: int) -> int:
    """0 for a Sunday to 6 for a Saturday: 1 January 2000 was a Saturday."""
    return (days_to_year(year) + day - 1 + 6) % 7


def last_sunday(year: int, month: int) -> int:
    """The day of the year of the month's last Sunday."""
    last = month_start(year, month + 1) - 1 if month < 12 else days_in_year(year)
    return last - weekday(year, last)


def summer_time(year: int, day: int) -> bool:
    """Whether the clock keeps summer time on the day: from the last Sunday in
    March to the Saturday before the last Sunday in October."""
    return last_sunday(year, MARCH) <= day < last_sunday(year, OCTOBER)


def zone_h(year: int, day: int) -> float:
    """The clock's lead over Universal Time on the day: one hour, two in summer."""
    return 2.0 if summer_time(year, day) else 1.0


def days_since_j2000(year: int, day: int, ut_h: float) -> float:
    """``D``: days since 2000 January 1.5 (UT) at ``ut_h`` hours of the day;
    an hour before midnight or past it counts into the day before or after."""
    return days_to_year(year) + (day - 1) + ut_h / 24 - 0.5


# ── the Sun ──────────────────────────────────────────────────────────────────


def _turn(deg: float) -> float:
    """An angle in degrees brought to 0–360°; ``fmod`` is exact, so the
    browser's ``%`` gives the same bits."""
    r = math.fmod(deg, 360.0)
    return r + 360.0 if r < 0 else r


def _half_turn(deg: float) -> float:
    """An angle in degrees brought to −180°–180°."""
    r = _turn(deg)
    return r - 360.0 if r >= 180.0 else r


@dataclass(frozen=True)
class Sun:
    mean_anomaly_deg: float
    mean_longitude_deg: float
    ecliptic_longitude_deg: float
    obliquity_deg: float
    right_ascension_deg: float
    declination_deg: float
    #: Apparent minus mean solar time: positive while the sundial is ahead.
    equation_of_time_min: float


def sun(d: float) -> Sun:
    """The Sun ``d`` days after 2000 January 1.5, by the USNO's approximate
    solar coordinates; the equation of time ``q − α`` at 4 min a degree."""
    g = _turn(357.529 + 0.98560028 * d)
    q = _turn(280.459 + 0.98564736 * d)
    g_rad = math.radians(g)
    ecliptic = _turn(q + 1.915 * math.sin(g_rad) + 0.020 * math.sin(2 * g_rad))
    tilt = 23.439 - 0.00000036 * d
    lam, eps = math.radians(ecliptic), math.radians(tilt)
    alpha = _turn(math.degrees(math.atan2(math.cos(eps) * math.sin(lam), math.cos(lam))))
    delta = math.degrees(math.asin(math.sin(eps) * math.sin(lam)))
    minutes = _half_turn(q - alpha) * 60 / DEG_PER_HOUR
    return Sun(g, q, ecliptic, tilt, alpha, delta, minutes)


def sky_position(dial: Dial, hour_angle_deg: float, declination_deg: float) -> tuple[float, float]:
    """The Sun's altitude and azimuth, degrees, the azimuth from north through
    east: the USNO's formulas, ``atan2`` for the azimuth's quadrant."""
    h = math.radians(hour_angle_deg)
    dec = math.radians(declination_deg)
    phi = math.radians(dial.latitude_deg)
    altitude = math.degrees(math.asin(math.cos(h) * math.cos(dec) * math.cos(phi) + math.sin(dec) * math.sin(phi)))
    azimuth = math.degrees(math.atan2(-math.sin(h), math.tan(dec) * math.cos(phi) - math.sin(phi) * math.cos(h)))
    return altitude, _turn(azimuth)


# ── the dial ─────────────────────────────────────────────────────────────────


def hour_point(dial: Dial, hour_angle_deg: float) -> tuple[float, float]:
    """The hour's mark: ``(M·sin H, M·sin φ·cos H)``, metres east and north of
    the ellipse's middle."""
    h = math.radians(hour_angle_deg)
    m = dial.half_width_m
    return m * math.sin(h), m * math.sin(math.radians(dial.latitude_deg)) * math.cos(h)


def date_offset_m(dial: Dial, declination_deg: float) -> float:
    """Where the person stands, metres north of the middle: ``M·tan δ·cos φ``."""
    return dial.half_width_m * math.tan(math.radians(declination_deg)) * math.cos(math.radians(dial.latitude_deg))


def shadow_crossing(dial: Dial, foot_m: float, azimuth_deg: float) -> tuple[float, float]:
    """Where the shadow's line from the feet at ``(0, foot_m)`` crosses the
    ellipse, the shadow pointing away from the Sun's azimuth: the positive root
    of ``(s·u_x/M)² + ((Y + s·u_y)/(M sin φ))² = 1`` (the feet stand inside, so
    there is one)."""
    a = math.radians(azimuth_deg)
    ux, uy = -math.sin(a), -math.cos(a)
    m = dial.half_width_m
    b = m * math.sin(math.radians(dial.latitude_deg))
    quad = (ux / m) ** 2 + (uy / b) ** 2
    half = foot_m * uy / (b * b)
    rest = (foot_m / b) ** 2 - 1
    s = (-half + math.sqrt(half * half - quad * rest)) / quad
    return s * ux, foot_m + s * uy


def time_read_h(dial: Dial, x_m: float, y_m: float) -> float:
    """The true local time a point of the ellipse reads: its hour angle
    ``atan2(x/M, y/(M sin φ))`` at 15° an hour from noon, 0–24 h."""
    m = dial.half_width_m
    h = math.degrees(math.atan2(x_m / m, y_m / (m * math.sin(math.radians(dial.latitude_deg)))))
    return _turn(180.0 + h) / DEG_PER_HOUR


def least_hand_m(dial: Dial, declination_deg: float) -> float:
    """How high the hand must be for its shadow to reach the ellipse at the
    day's true noon, where it is shortest: ``M·cos(φ − δ)/cos δ``. From the
    feet to the mark is ``M·cos a/cos δ``, the shadow ``h·cos a/sin a``."""
    phi, dec = math.radians(dial.latitude_deg), math.radians(declination_deg)
    return dial.half_width_m * math.cos(phi - dec) / math.cos(dec)


# ── a moment on the dial ─────────────────────────────────────────────────────


@dataclass(frozen=True)
class Reading:
    clock_h: float
    zone_h: float
    summer: bool
    #: Days since 2000 January 1.5 (UT).
    d: float
    equation_of_time_min: float
    declination_deg: float
    #: The clock less the zone plus the longitude, 0–24 h.
    mean_local_h: float
    #: The mean local time plus the equation of time, 0–24 h: the Sun's time.
    true_local_h: float
    #: How far the clock is ahead of the Sun, minutes.
    lead_min: float
    hour_angle_deg: float
    altitude_deg: float
    azimuth_deg: float
    #: Where the person stands, metres north of the ellipse's middle.
    foot_m: float
    #: The hand's shadow and its far end; ``None`` with the Sun down.
    shadow_m: float | None
    tip: tuple[float, float] | None
    #: Where the shadow's line crosses the ellipse, and the time it reads there.
    crossing: tuple[float, float] | None
    time_read_h: float | None
    #: Whether the shadow reaches the ellipse.
    reaches: bool


def _local_h(dial: Dial, moment: Moment, zone: float) -> float:
    return _turn((moment.clock_h - zone + dial.longitude_deg / DEG_PER_HOUR) * DEG_PER_HOUR) / DEG_PER_HOUR


def reading(dial: Dial, moment: Moment) -> Reading:
    """Everything the page shows at the moment: the times, the Sun, where the
    person stands and where the shadow falls."""
    zone = zone_h(moment.year, moment.day)
    d = days_since_j2000(moment.year, moment.day, moment.clock_h - zone)
    s = sun(d)
    mean = _local_h(dial, moment, zone)
    true = _turn((mean + s.equation_of_time_min / 60) * DEG_PER_HOUR) / DEG_PER_HOUR
    hour_angle = _half_turn((true - 12) * DEG_PER_HOUR)
    altitude, azimuth = sky_position(dial, hour_angle, s.declination_deg)
    foot = date_offset_m(dial, s.declination_deg)
    lead = _half_turn((moment.clock_h - true) * DEG_PER_HOUR) * 60 / DEG_PER_HOUR
    shadow = tip = crossing = read = None
    reaches = False
    if altitude > 0:
        shadow = dial.hand_m / math.tan(math.radians(altitude))
        a = math.radians(azimuth)
        tip = (-shadow * math.sin(a), foot - shadow * math.cos(a))
        crossing = shadow_crossing(dial, foot, azimuth)
        read = time_read_h(dial, *crossing)
        reaches = shadow >= math.hypot(crossing[0], crossing[1] - foot)
    return Reading(
        clock_h=moment.clock_h,
        zone_h=zone,
        summer=zone == 2.0,
        d=d,
        equation_of_time_min=s.equation_of_time_min,
        declination_deg=s.declination_deg,
        mean_local_h=mean,
        true_local_h=true,
        lead_min=lead,
        hour_angle_deg=hour_angle,
        altitude_deg=altitude,
        azimuth_deg=azimuth,
        foot_m=foot,
        shadow_m=shadow,
        tip=tip,
        crossing=crossing,
        time_read_h=read,
        reaches=reaches,
    )


def clock_for_h(dial: Dial, year: int, day: int, true_h: float) -> float:
    """The clock's time on the day when the true local time is ``true_h``: the
    clock less the equation of time, which itself moves a little with the hour,
    so found by ``CLOCK_ROUNDS`` rounds of a fixed point. Not brought to 0–24 h."""
    zone = zone_h(year, day)
    base = true_h + zone - dial.longitude_deg / DEG_PER_HOUR
    clock = base
    for _ in range(CLOCK_ROUNDS):
        clock = base - sun(days_since_j2000(year, day, clock - zone)).equation_of_time_min / 60
    return clock


@dataclass(frozen=True)
class DayPoint:
    """A day of the year at its true noon: the clock then, the equation of time
    and the declination."""

    day: int
    noon_clock_h: float
    equation_of_time_min: float
    declination_deg: float


def year_curve(dial: Dial, year: int) -> tuple[DayPoint, ...]:
    """Every day of the year at its true noon, for the page's charts and the
    date scale's marks."""
    points = []
    for day in range(1, days_in_year(year) + 1):
        noon = clock_for_h(dial, year, day, 12.0)
        s = sun(days_since_j2000(year, day, noon - zone_h(year, day)))
        points.append(DayPoint(day, noon, s.equation_of_time_min, s.declination_deg))
    return tuple(points)
