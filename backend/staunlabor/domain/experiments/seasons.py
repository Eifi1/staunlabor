"""Why winter is cold (the page ``seasons``): the sun over one place through
the year, how high it climbs, how long it shines and how much light a square
metre gets in a day, against how near the earth is to the sun.

In Winterthur the sun stands 65.9° high at noon on 21 June and shines from
sunrise to sunset for 15 h 58 min; on 21 December it climbs to 19.1° and
shines 8 h 26 min. Early in January the earth is nearest the sun, 0.98329
astronomical units away against 1.01671 in July, and its light is 3.4 % above
the mean distance's: winter in the north all the same. The tilt of the axis
makes the seasons, not the distance.

**The sun's place** (:func:`sun`). The *Astronomical Almanac*'s approximate
solar coordinates, as Wikipedia's "Position of the Sun" gives them (about
0.01° for 1950 to 2050): from ``n``, the days since 2000 January 1, 12:00,
the mean longitude ``L = 280.460° + 0.9856474°·n``, the mean anomaly
``g = 357.528° + 0.9856003°·n``, the ecliptic longitude
``λ = L + 1.915°·sin g + 0.020°·sin 2g`` and the distance
``R = 1.00014 − 0.01671·cos g − 0.00014·cos 2g`` astronomical units. Kepler's
second law is in the ``sin g`` terms: the earth runs faster near the sun, so
the northern winter half of the year is 7.6 days shorter than the summer half
(Wikipedia's "Season": "7.56 days longer"). The declination,
``sin δ = sin ε·sin λ``, takes the page's tilt ``ε``, 23.44° for the earth
(the article's "23.44° or 23°26′"; the almanac's own ``23.439° − 0.0000004°·n``
is 23.435° in 2026, 0.005° less, which no figure on the page shows). The year
is 2026, each day at 12:00 UT: ``n = 9497 + (day − 1)``.

**The noon sun and the day** (:func:`noon_altitude_deg`, :func:`rise_hour_angle_deg`).
At noon the sun stands ``90° − |φ − δ|`` high (German Wikipedia's
"Sonnenstand": "90° minus geogr. Breite ± Schiefe der Ekliptik" at the
solstices), at midnight ``|φ + δ| − 90°``. It rises and sets at the hour angle
``H₀`` of the sunrise equation, ``cos H₀ = (sin h₀ − sin φ·sin δ)/(cos φ·cos δ)``
(Wikipedia's "Sunrise equation", after Meeus), with ``h₀ = −0.833°``: the
sun's upper edge on the horizon, lifted by the air's refraction, as almanacs
print sunrise; the day is ``2H₀/15°`` hours. Where the right side passes ±1
the sun does not rise (polar night) or set (polar day). Over the day the sun
stands at ``sin a = sin φ·sin δ + cos φ·cos δ·cos H`` in the direction
``tan A = sin H/(cos H·sin φ − tan δ·cos φ)`` from the south, westward
(German Wikipedia's "Sonnenstand"), here turned to count from the north.

**The light** (:func:`daily_insolation_w_m2`). At the top of the air a level
square metre gets ``S·(1/R)²·cos Θ`` while the sun is up, ``cos Θ`` the sine
of its height; averaged over the day this is Wikipedia's "Solar irradiance"
``Q̄ = (S/π)·(R₀/R)²·[h₀·sin φ·sin δ + cos φ·cos δ·sin h₀]`` with
``cos h₀ = −tan φ·tan δ``, the sun's middle on the horizon (no refraction up
there), ``h₀ = π`` in a polar day and ``Q̄ = 0`` in a polar night. ``S`` is the
IAU's nominal 1361 W/m² (Wikipedia's "Solar constant"). A beam one square
metre across falls on ``1/sin a`` square metres of level ground (Wikipedia's
"Effect of Sun angle on climate": at 30° "twice as much area").

**The year's marks** (:func:`calendar`). The equinoxes and solstices are where
``λ`` passes 0°, 90°, 180° and 270°, found by bisection on the unwrapped
longitude, which rises with ``n``; the earth is nearest the sun where
``g = 0`` and farthest where ``g = 180°``. In 2026 the engine puts the June
solstice at 21 June 08:24 UT, as the U.S. Naval Observatory's table does, the
March equinox eight minutes early and the perihelion an hour late (the moon
pulls the earth's middle about; the almanac follows the earth and the moon's
common centre).

**What it leaves out.** The air below the top: its absorbing and scattering,
clouds, and how much more air a low sun's light crosses; the page's light is
what reaches the top of the air. The lag of the seasons: land and sea store
heat, so July and August are warmer than June, January and February colder
than December; the model says how much light comes, not how warm it gets. The
refraction everywhere but at sunrise and sunset (at 19° it lifts the sun by
0.06°). The clock: hours are solar time, noon is the true noon, not 12:00 on
the clock. Leap years and other years than 2026. The earth's flattening, a
mountain's horizon, the sun's own changes (a tenth of a percent).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The page's year and its first day's noon, 2026 January 1 12:00 UT, in days
#: after J2000.0 (Julian date 2461042.0 − 2451545.0); the days of that year.
YEAR = 2026
YEAR_START_N = 9497.0
YEAR_DAYS = 365
#: The almanac's mean longitude and mean anomaly: at J2000.0 and a day, degrees.
MEAN_LONGITUDE_DEG = 280.460
LONGITUDE_RATE_DEG = 0.9856474
MEAN_ANOMALY_DEG = 357.528
ANOMALY_RATE_DEG = 0.9856003
#: The equation of centre's two terms, degrees.
CENTRE_1_DEG = 1.915
CENTRE_2_DEG = 0.020
#: The distance's three terms, astronomical units.
DISTANCE_0_AU = 1.00014
DISTANCE_1_AU = 0.01671
DISTANCE_2_AU = 0.00014
#: The astronomical unit (IAU 2012), km.
AU_KM = 149_597_870.7
#: The earth's tilt, degrees, and the most the page's slider gives.
TILT_DEG = 23.44
MOST_TILT_DEG = 45.0
#: The sun's middle at sunrise and sunset as almanacs print them: its upper edge
#: on the horizon, the air's refraction lifting it, degrees.
RISE_DEG = -0.833
#: The nominal total solar irradiance (IAU 2015 B3), W/m².
SOLAR_W_M2 = 1361.0
#: Winterthur, 47°29′56″ N (Wikipedia), and the page's start: 3 January, the
#: earth near the sun.
WINTERTHUR_DEG = 47 + 29 / 60 + 56 / 3600
START_DAY = 3.0
#: Bisection's halvings: 372 days down to well below a second.
HALVINGS = 60


@dataclass(frozen=True)
class Place:
    #: φ: north positive, degrees.
    latitude_deg: float = WINTERTHUR_DEG
    #: The day of 2026, 1 for 1 January, at 12:00 UT.
    day: float = START_DAY
    #: ε: the axis's tilt against the orbit's axis, degrees.
    tilt_deg: float = TILT_DEG

    def __post_init__(self) -> None:
        if not (math.isfinite(self.latitude_deg) and -90 <= self.latitude_deg <= 90):
            raise ValueError("a latitude is −90° to 90°")
        _day(self.day)
        _tilt(self.tilt_deg)


def _day(day: float) -> None:
    if not (math.isfinite(day) and 1 <= day <= YEAR_DAYS):
        raise ValueError(f"a day of {YEAR} is 1 to {YEAR_DAYS}")


def _tilt(tilt_deg: float) -> None:
    if not (math.isfinite(tilt_deg) and 0 <= tilt_deg <= MOST_TILT_DEG):
        raise ValueError(f"the axis is tilted 0° to {MOST_TILT_DEG:g}°")


def _sin(deg: float) -> float:
    return math.sin(math.radians(deg))


def _cos(deg: float) -> float:
    return math.cos(math.radians(deg))


def _asin_deg(x: float) -> float:
    return math.degrees(math.asin(max(-1.0, min(1.0, x))))


@dataclass(frozen=True)
class Sun:
    #: λ: the ecliptic longitude, 0° at the March equinox, degrees.
    longitude_deg: float
    #: g: the mean anomaly, 0° at the perihelion, degrees.
    anomaly_deg: float
    #: R: the distance, astronomical units.
    distance_au: float


def n_of(day: float) -> float:
    """``n``: the days after J2000.0 of ``day`` of 2026 at 12:00 UT."""
    return YEAR_START_N + day - 1


def day_of(n: float) -> float:
    """The day of 2026 ``n`` days after J2000.0 is, a fraction past 12:00 UT:
    :func:`n_of` turned round."""
    return n - YEAR_START_N + 1


def unwrapped_longitude_deg(n: float) -> float:
    """``λ = L + 1.915°·sin g + 0.020°·sin 2g``, not taken modulo 360°, so it
    rises with ``n`` and a bisection can find where it passes a value."""
    g = MEAN_ANOMALY_DEG + ANOMALY_RATE_DEG * n
    return MEAN_LONGITUDE_DEG + LONGITUDE_RATE_DEG * n + CENTRE_1_DEG * _sin(g) + CENTRE_2_DEG * _sin(2 * g)


def sun(n: float) -> Sun:
    """The almanac's sun ``n`` days after J2000.0: ``λ``, ``g`` and ``R``."""
    if not math.isfinite(n):
        raise ValueError("a time is a finite number of days")
    g = (MEAN_ANOMALY_DEG + ANOMALY_RATE_DEG * n) % 360
    r = DISTANCE_0_AU - DISTANCE_1_AU * _cos(g) - DISTANCE_2_AU * _cos(2 * g)
    return Sun(longitude_deg=unwrapped_longitude_deg(n) % 360, anomaly_deg=g, distance_au=r)


def declination_deg(longitude_deg: float, tilt_deg: float) -> float:
    """``sin δ = sin ε·sin λ``."""
    _tilt(tilt_deg)
    return _asin_deg(_sin(tilt_deg) * _sin(longitude_deg))


def noon_altitude_deg(latitude_deg: float, declination: float) -> float:
    """``90° − |φ − δ|``: the sun's height at true noon, below naught where it
    does not rise."""
    return 90 - abs(latitude_deg - declination)


def midnight_altitude_deg(latitude_deg: float, declination: float) -> float:
    """``|φ + δ| − 90°``: the sun's height at true midnight, above naught where
    it does not set."""
    return abs(latitude_deg + declination) - 90


def rise_hour_angle_deg(latitude_deg: float, declination: float, horizon_deg: float = RISE_DEG) -> float:
    """``H₀`` of ``cos H₀ = (sin h₀ − sin φ·sin δ)/(cos φ·cos δ)``: how far
    from noon the sun's middle is ``horizon_deg`` high; 180° when it never sets,
    0° when it never rises. At a pole, where the sun's height is ``δ`` all day,
    from the height itself."""
    top = _sin(horizon_deg) - _sin(latitude_deg) * _sin(declination)
    bottom = _cos(latitude_deg) * _cos(declination)
    if bottom <= 1e-12:
        return 180.0 if top < 0 else 0.0
    ratio = top / bottom
    if ratio <= -1:
        return 180.0
    if ratio >= 1:
        return 0.0
    return math.degrees(math.acos(ratio))


def day_hours(latitude_deg: float, declination: float, horizon_deg: float = RISE_DEG) -> float:
    """``2H₀/15°``: the hours the sun is above ``horizon_deg``."""
    return 2 * rise_hour_angle_deg(latitude_deg, declination, horizon_deg) / 15


@dataclass(frozen=True)
class SkyPoint:
    #: a: the sun's height over the horizon, degrees.
    altitude_deg: float
    #: A: its direction from the north, through the east, degrees.
    azimuth_deg: float
    #: The unit vector to it: east, north, up.
    east: float
    north: float
    up: float


def sky_point(latitude_deg: float, declination: float, hour_angle_deg: float) -> SkyPoint:
    """Where the sun stands ``hour_angle_deg`` after true noon (15° an hour,
    negative in the morning): ``sin a = sin φ·sin δ + cos φ·cos δ·cos H`` and the
    direction ``A = 180° + atan2(cos δ·sin H, cos δ·cos H·sin φ − sin δ·cos φ)``,
    the source's south-based angle turned to the north."""
    if not math.isfinite(hour_angle_deg):
        raise ValueError("an hour angle is a finite number of degrees")
    sp, cp = _sin(latitude_deg), _cos(latitude_deg)
    sd, cd = _sin(declination), _cos(declination)
    sh, ch = _sin(hour_angle_deg), _cos(hour_angle_deg)
    up = sp * sd + cp * cd * ch
    east = -cd * sh
    north = cp * sd - sp * cd * ch
    azimuth = (180 + math.degrees(math.atan2(cd * sh, cd * ch * sp - sd * cp))) % 360
    return SkyPoint(altitude_deg=_asin_deg(up), azimuth_deg=azimuth, east=east, north=north, up=up)


def light_share(distance_au: float) -> float:
    """``(1/R)²``: the sunlight against the mean distance's."""
    return 1 / distance_au**2


def noon_w_m2(latitude_deg: float, declination: float, distance_au: float) -> float:
    """``S·(1/R)²·sin a``: the light on a level square metre at noon, at the top
    of the air; naught when the sun stays down."""
    return SOLAR_W_M2 * light_share(distance_au) * max(0.0, _sin(noon_altitude_deg(latitude_deg, declination)))


def spread_m2(altitude_deg: float) -> float | None:
    """``1/sin a``: the level ground a beam one square metre across falls on;
    ``None`` when the sun is not up."""
    if altitude_deg <= 0:
        return None
    return 1 / _sin(altitude_deg)


def daily_insolation_w_m2(latitude_deg: float, declination: float, distance_au: float) -> float:
    """``Q̄ = (S/π)·(1/R)²·[h₀·sin φ·sin δ + cos φ·cos δ·sin h₀]``, ``h₀`` the
    hour angle of the sun's middle on the horizon: the day's mean light on a
    level square metre at the top of the air."""
    h0 = math.radians(rise_hour_angle_deg(latitude_deg, declination, 0.0))
    sp, cp = _sin(latitude_deg), _cos(latitude_deg)
    sd, cd = _sin(declination), _cos(declination)
    q = SOLAR_W_M2 / math.pi * light_share(distance_au) * (h0 * sp * sd + cp * cd * math.sin(h0))
    # In a polar night the bracket is 0 up to the last bits; never below.
    return max(0.0, q)


def crossing_n(target_deg: float, after_n: float) -> float:
    """The first ``n`` from ``after_n`` on at which ``λ`` passes
    ``target_deg``: the unwrapped longitude rises 360° in a little over 365
    days, so the target lies within 372 days; bisected ``HALVINGS`` times."""
    if not (math.isfinite(target_deg) and math.isfinite(after_n)):
        raise ValueError("a longitude and a time are finite")
    start = unwrapped_longitude_deg(after_n)
    goal = target_deg + 360 * math.ceil((start - target_deg) / 360)
    lo, hi = after_n, after_n + 372.0
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if unwrapped_longitude_deg(mid) < goal:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def apsis_n(anomaly_deg: float, after_n: float) -> float:
    """The first ``n`` from ``after_n`` on at which ``g`` is ``anomaly_deg``:
    0° the perihelion, 180° the aphelion. ``g`` grows evenly, so in closed form."""
    if not (math.isfinite(anomaly_deg) and math.isfinite(after_n)):
        raise ValueError("an anomaly and a time are finite")
    g = MEAN_ANOMALY_DEG + ANOMALY_RATE_DEG * after_n
    ahead = (anomaly_deg - g) % 360
    return after_n + ahead / ANOMALY_RATE_DEG


@dataclass(frozen=True)
class Calendar:
    """The year's marks as days of 2026, a fraction past 12:00 UT, and the
    lengths of the seasons between them, days."""

    march: float
    june: float
    september: float
    december: float
    #: The March equinox of 2027, past the year's end.
    next_march: float
    perihelion: float
    aphelion: float
    spring_d: float
    summer_d: float
    autumn_d: float
    winter_d: float
    #: March to September against September to March.
    summer_half_d: float
    winter_half_d: float


def calendar() -> Calendar:
    """The equinoxes, the solstices and the apsides of 2026."""
    start = n_of(0.5)
    march = crossing_n(0.0, start)
    june = crossing_n(90.0, march)
    september = crossing_n(180.0, june)
    december = crossing_n(270.0, september)
    next_march = crossing_n(0.0, december)
    return Calendar(
        march=day_of(march),
        june=day_of(june),
        september=day_of(september),
        december=day_of(december),
        next_march=day_of(next_march),
        perihelion=day_of(apsis_n(0.0, start)),
        aphelion=day_of(apsis_n(180.0, start)),
        spring_d=june - march,
        summer_d=september - june,
        autumn_d=december - september,
        winter_d=next_march - december,
        summer_half_d=september - march,
        winter_half_d=next_march - september,
    )


@dataclass(frozen=True)
class YearDay:
    day: int
    declination_deg: float
    noon_altitude_deg: float
    day_h: float
    insolation_w_m2: float


def year(latitude_deg: float, tilt_deg: float) -> tuple[YearDay, ...]:
    """Every day of 2026 at ``latitude_deg``: its sun at noon, its day and its
    light."""
    Place(latitude_deg=latitude_deg, tilt_deg=tilt_deg)
    out = []
    for d in range(1, YEAR_DAYS + 1):
        s = sun(n_of(d))
        dec = declination_deg(s.longitude_deg, tilt_deg)
        out.append(
            YearDay(
                day=d,
                declination_deg=dec,
                noon_altitude_deg=noon_altitude_deg(latitude_deg, dec),
                day_h=day_hours(latitude_deg, dec),
                insolation_w_m2=daily_insolation_w_m2(latitude_deg, dec, s.distance_au),
            )
        )
    return tuple(out)


@dataclass(frozen=True)
class YearFigures:
    longest_day_h: float
    shortest_day_h: float
    #: The most and the least light a day, and on which days.
    most_w_m2: float
    least_w_m2: float
    most_day: int
    least_day: int
    #: The least over the most: a fifth means the darkest day gets a fifth of
    #: the brightest's light; None where no day has any (a pole, the axis upright).
    least_share: float | None
    #: The days the sun does not set, and the days it does not rise.
    polar_days: int
    polar_nights: int


def year_figures(latitude_deg: float, tilt_deg: float) -> YearFigures:
    """What the year brings at ``latitude_deg``: the longest and the shortest
    day, the most and the least light, the polar days and nights."""
    days = year(latitude_deg, tilt_deg)
    most = max(days, key=lambda d: d.insolation_w_m2)
    least = min(days, key=lambda d: d.insolation_w_m2)
    return YearFigures(
        longest_day_h=max(d.day_h for d in days),
        shortest_day_h=min(d.day_h for d in days),
        most_w_m2=most.insolation_w_m2,
        least_w_m2=least.insolation_w_m2,
        most_day=most.day,
        least_day=least.day,
        least_share=least.insolation_w_m2 / most.insolation_w_m2 if most.insolation_w_m2 > 0 else None,
        polar_days=sum(1 for d in days if midnight_altitude_deg(latitude_deg, d.declination_deg) > RISE_DEG),
        polar_nights=sum(1 for d in days if d.noon_altitude_deg < RISE_DEG),
    )


@dataclass(frozen=True)
class SeasonsFigures:
    #: λ, δ and R; R in km; the light against the mean distance's.
    longitude_deg: float
    declination_deg: float
    distance_au: float
    distance_km: float
    light_share: float
    #: The sun at noon and at midnight.
    noon_altitude_deg: float
    midnight_altitude_deg: float
    #: Sunrise to sunset as almanacs print them, and the sun's middle above the
    #: horizon without the air.
    day_h: float
    centre_day_h: float
    #: "day" where the sun does not set, "night" where it does not rise, else "none".
    polar: str
    #: Where the sun rises and sets, degrees from the north; None in a polar day or night.
    rise_azimuth_deg: float | None
    set_azimuth_deg: float | None
    #: At the top of the air: on a level square metre at noon, a beam's spread,
    #: the day's mean and the day's sum.
    noon_w_m2: float
    spread_m2: float | None
    insolation_w_m2: float
    insolation_kwh_m2: float
    #: The year at this latitude and tilt.
    year: YearFigures


def _polar(latitude_deg: float, dec: float) -> str:
    if midnight_altitude_deg(latitude_deg, dec) > RISE_DEG:
        return "day"
    if noon_altitude_deg(latitude_deg, dec) < RISE_DEG:
        return "night"
    return "none"


def figures(place: Place) -> SeasonsFigures:
    """The page's numbers for ``place``."""
    s = sun(n_of(place.day))
    phi = place.latitude_deg
    dec = declination_deg(s.longitude_deg, place.tilt_deg)
    noon = noon_altitude_deg(phi, dec)
    polar = _polar(phi, dec)
    rise = rise_hour_angle_deg(phi, dec)
    q = daily_insolation_w_m2(phi, dec, s.distance_au)
    return SeasonsFigures(
        longitude_deg=s.longitude_deg,
        declination_deg=dec,
        distance_au=s.distance_au,
        distance_km=s.distance_au * AU_KM,
        light_share=light_share(s.distance_au),
        noon_altitude_deg=noon,
        midnight_altitude_deg=midnight_altitude_deg(phi, dec),
        day_h=day_hours(phi, dec),
        centre_day_h=day_hours(phi, dec, 0.0),
        polar=polar,
        rise_azimuth_deg=sky_point(phi, dec, -rise).azimuth_deg if polar == "none" else None,
        set_azimuth_deg=sky_point(phi, dec, rise).azimuth_deg if polar == "none" else None,
        noon_w_m2=noon_w_m2(phi, dec, s.distance_au),
        spread_m2=spread_m2(noon),
        insolation_w_m2=q,
        insolation_kwh_m2=q * 24 / 1000,
        year=year_figures(phi, place.tilt_deg),
    )
