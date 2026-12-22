"""How far is a star? (the page ``parallax``): a near star seen against the far
ones from both ends of the earth's way round the sun, three photographs half a
year apart, and the distance that follows from its shift.

**The angle** (:func:`distance_au`). "The parallax itself is considered to be half
of this maximum", the angle "subtended at a star by the mean radius of Earth's
orbit around the Sun" (Wikipedia, "Stellar parallax"), so ``tan p = 1 au/d``. At
one second of arc the distance is a parsec, 206,265 au or 3.26 light-years; a star
twice as far shifts by half as much.

**The ellipse** (:func:`wobble_mas`). The star's path over a year is "the
projection of Earth's orbit around the Sun through S onto the distant background
of non-moving stars". Seen from the earth, the star stands where the sun's
direction ``ŝ`` pushes it: the shift is ``p·ŝ`` taken along the sky at the star. On
the sky's ecliptic axes, with ``L = λ_sun − λ``, that is ``p·sin L`` eastwards and
``−p·sin β·cos L`` northwards: an ellipse ``p`` by ``p·|sin β|``, a circle for a star
over the earth's path (``β = 90°``) and a line for one in its plane. Derived; that
the ellipse's shape hangs on that angle is stated (German Wikipedia, "Parallaxe").

**The star's own motion** (:func:`seen_mas`). Near stars also drift, 61 Cygni by 5.3″
a year, eighteen times its parallax. The drift never turns round; the wobble is
back after a year. So three photographs, today, in half a year and in a year: the
first and the last differ by the drift alone, and the middle one stands off their
midpoint by twice the wobble, ``2p·k`` with ``k = √(sin²L + sin²β·cos²L)``, ``L`` that
of the first day (:func:`share`). Derived. ``k`` is one where the first day has the
sun a quarter of a circle from the star (:func:`best_day`); a star in the earth's
plane, photographed on the wrong day, does not move at all.

**The error** (:func:`read_range_ly`). ``error_mas`` is how well the parallax is known
where the days are the best ones; on others it grows by ``1/k``. The distance lies
between those of ``p + e`` and ``p − e``, and has no upper end where ``e`` reaches ``p``:
"an error toward a smaller angle results in a greater error in distance than an
error toward a larger angle" (Wikipedia, "Stellar parallax", §Error). A tenth is
the most van Leeuwen recommends there; an error ``e`` holds it up to
:func:`reach_ly`, ``p = 10·e``.

**The instruments** (``INSTRUMENTS``). Tycho Brahe's eye and sextants, "an accuracy
approaching one arcminute", here an arcminute on the whole shift, 30″ on the
parallax; Bessel's heliometer of 1838, ±0.020″ (M. J. Reid and K. M. Menten, "The
First Stellar Parallaxes Revisited", 2020, whose standard error is 1.48 times
Bessel's own ±0.0136″, a probable error); Hipparcos, a median of 0.97
milliarcseconds; Gaia's third data release, 0.02 to 0.03 for the stars it measures
best, here 0.02.

**The stars** (``STARS``). Coordinates, motions and parallaxes as Wikipedia's
articles on each give them, turned to the ecliptic by the axis's 23.44°
(:func:`ecliptic`).

**What it leaves out.** The earth's orbit is taken as a circle (it is 1.7 % nearer
in January and further in July); the aberration of light, which swings every star
by 20.5″ and near and far ones alike; the far stars' own small parallaxes; a double
star's turning round itself (61 Cygni is one); the star's motion towards us; the
air, which smears a star over about a second of arc.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The astronomical unit and the light-year, m, both exact by definition.
AU_M = 149_597_870_700.0
LIGHT_YEAR_M = 9_460_730_472_580_800.0
#: A year, days, and in seconds.
YEAR_DAYS = 365.25
YEAR_S = YEAR_DAYS * 86_400
#: The day of the year on which the sun stands at the spring point (20 March).
EQUINOX_DAY = 79.0
#: The tilt of the earth's axis, degrees.
OBLIQUITY_DEG = 23.44
#: Milliarcseconds in a radian.
MAS = 180 * 3600 * 1000 / math.pi
#: The coin the angle is compared with, m across.
COIN_M = 0.02
#: The largest error, as a share of the parallax, up to which a distance is called good.
GOOD = 0.1

LEAST_PARALLAX_MAS = 0.01
MOST_PARALLAX_MAS = 5000.0
MOST_MOTION_MAS = 20_000.0
LEAST_ERROR_MAS = 0.005
MOST_ERROR_MAS = 60_000.0
#: Below this share of the full shift the days are called blind: nothing to measure.
BLIND = 1e-6

#: The parallax's error with each instrument, milliarcseconds.
INSTRUMENTS = {"eye": 30_000.0, "bessel": 20.0, "hipparcos": 0.97, "gaia": 0.02}


def _hours(h: float, m: float, s: float) -> float:
    return 15 * (h + m / 60 + s / 3600)


def _degrees(d: float, m: float, s: float) -> float:
    return math.copysign(abs(d) + m / 60 + s / 3600, d)


#: Right ascension and declination, degrees; the parallax, and the motion a year
#: east (the declination's cosine in it) and north, milliarcseconds.
STARS = {
    "proxima": (_hours(14, 29, 34.157), _degrees(-62, 40, 33.87), 768.064, -3781.9987, 769.4283),
    "barnard": (_hours(17, 57, 48.49847), _degrees(4, 41, 36.1139), 546.9759, -801.551, 10362.394),
    "cygni": (_hours(21, 6, 53.9396), _degrees(38, 44, 57.902), 285.9949, 4164.209, 3249.614),
    "vega": (_hours(18, 36, 56.33635), _degrees(38, 47, 1.2802), 130.23, 200.94, 286.23),
    "regulus": (_hours(10, 8, 22.311), _degrees(11, 58, 1.95), 41.13, -248.73, 5.59),
    "polaris": (_hours(2, 31, 49.09), _degrees(89, 15, 50.8), 7.54, 44.48, -11.85),
}


def ecliptic(ra_deg: float, dec_deg: float, east: float, north: float) -> tuple[float, float, float, float]:
    """A direction and a small motion there, turned from the equator's axes to the
    ecliptic's: longitude, latitude, degrees, and the motion east and north."""
    a, d, tilt = math.radians(ra_deg), math.radians(dec_deg), math.radians(OBLIQUITY_DEG)
    ce, se = math.cos(tilt), math.sin(tilt)

    def turned(x: float, y: float, z: float) -> tuple[float, float, float]:
        return x, ce * y + se * z, ce * z - se * y

    to = turned(math.cos(d) * math.cos(a), math.cos(d) * math.sin(a), math.sin(d))
    moves = turned(
        -east * math.sin(a) - north * math.sin(d) * math.cos(a),
        east * math.cos(a) - north * math.sin(d) * math.sin(a),
        north * math.cos(d),
    )
    lon, lat = math.atan2(to[1], to[0]), math.asin(to[2])
    along = -moves[0] * math.sin(lon) + moves[1] * math.cos(lon)
    up = (-moves[0] * math.cos(lon) - moves[1] * math.sin(lon)) * math.sin(lat) + moves[2] * math.cos(lat)
    return math.degrees(lon) % 360, math.degrees(lat), along, up


def sun_deg(day: float) -> float:
    """The sun's ecliptic longitude on a day of the year, the orbit a circle."""
    return 360 * (day - EQUINOX_DAY) / YEAR_DAYS


def best_day(lon_deg: float) -> float:
    """The first day of the year on which the sun stands a quarter of a circle from
    the star, where the shift to half a year later is the whole ``2p``."""
    return (EQUINOX_DAY + (lon_deg + 90) * YEAR_DAYS / 360) % (YEAR_DAYS / 2)


@dataclass(frozen=True)
class Trial:
    """A star, how well its parallax is measured, and the day of the first photograph."""

    #: p: the star's true parallax, milliarcseconds.
    parallax_mas: float
    #: λ, β: where it stands, ecliptic longitude and latitude, degrees.
    lon_deg: float
    lat_deg: float
    #: μ: its own motion a year, east and north on the ecliptic's axes, milliarcseconds.
    east_mas: float
    north_mas: float
    #: The day of the year of the first photograph; the others half a year and a year later.
    first_day: float
    #: e: the parallax's error on the best days, milliarcseconds.
    error_mas: float = INSTRUMENTS["bessel"]

    def __post_init__(self) -> None:
        if not (math.isfinite(self.parallax_mas) and LEAST_PARALLAX_MAS <= self.parallax_mas <= MOST_PARALLAX_MAS):
            raise ValueError(f"a parallax is {LEAST_PARALLAX_MAS:g} to {MOST_PARALLAX_MAS:g} milliarcseconds")
        if not (math.isfinite(self.lon_deg) and 0 <= self.lon_deg <= 360):
            raise ValueError("an ecliptic longitude is 0 to 360°")
        if not (math.isfinite(self.lat_deg) and abs(self.lat_deg) <= 90):
            raise ValueError("an ecliptic latitude is −90 to 90°")
        for moves in (self.east_mas, self.north_mas):
            if not (math.isfinite(moves) and abs(moves) <= MOST_MOTION_MAS):
                raise ValueError(f"a star moves up to {MOST_MOTION_MAS:g} milliarcseconds a year")
        if not (math.isfinite(self.first_day) and 0 <= self.first_day <= 366):
            raise ValueError("the first photograph is taken on a day of the year, 0 to 366")
        if not (math.isfinite(self.error_mas) and LEAST_ERROR_MAS <= self.error_mas <= MOST_ERROR_MAS):
            raise ValueError(f"an error is {LEAST_ERROR_MAS:g} to {MOST_ERROR_MAS:g} milliarcseconds")


def star(name: str, error_mas: float = INSTRUMENTS["bessel"], ly: float | None = None) -> Trial:
    """One of the page's stars, its first photograph on its best day; with ``ly``
    moved to that distance: flying as fast across, it drifts and wobbles in the
    same proportion."""
    if name not in STARS:
        raise ValueError(f"the star is one of {', '.join(STARS)}")
    ra, dec, parallax, east, north = STARS[name]
    lon, lat, along, up = ecliptic(ra, dec, east, north)
    seen = parallax if ly is None else parallax_at(ly)
    scale = seen / parallax
    return Trial(seen, lon, lat, along * scale, up * scale, float(round(best_day(lon))), error_mas)


def distance_au(parallax_mas: float) -> float:
    """``d = 1 au/tan p``, in astronomical units."""
    if not parallax_mas > 0:
        raise ValueError("a parallax is above naught")
    return 1 / math.tan(parallax_mas / MAS)


def distance_ly(parallax_mas: float) -> float:
    """The same in light-years."""
    return distance_au(parallax_mas) * AU_M / LIGHT_YEAR_M


def parallax_at(ly: float) -> float:
    """``p = atan(1 au/d)``, milliarcseconds: the parallax of a star ``ly`` light-years away."""
    if not (math.isfinite(ly) and ly > 0):
        raise ValueError("a distance is above naught")
    return MAS * math.atan(AU_M / (ly * LIGHT_YEAR_M))


def wobble_mas(t: Trial, years: float) -> tuple[float, float]:
    """The parallax's shift, east and north on the ecliptic's axes, ``years`` after
    the first photograph: ``p·sin L`` and ``−p·sin β·cos L``."""
    turn = math.radians(sun_deg(t.first_day) + 360 * years - t.lon_deg)
    return t.parallax_mas * math.sin(turn), -t.parallax_mas * math.sin(math.radians(t.lat_deg)) * math.cos(turn)


def seen_mas(t: Trial, years: float) -> tuple[float, float]:
    """Where the star is seen against the far ones, the wobble on its own motion."""
    x, y = wobble_mas(t, years)
    return x + t.east_mas * years, y + t.north_mas * years


def share(t: Trial) -> float:
    """``k``: which share of the full shift ``2p`` the chosen days show."""
    turn = math.radians(sun_deg(t.first_day) - t.lon_deg)
    return math.hypot(math.sin(turn), math.sin(math.radians(t.lat_deg)) * math.cos(turn))


def reach_ly(error_mas: float) -> float:
    """How far an error stays within a tenth of the parallax: the distance of ``p = 10·e``."""
    return distance_ly(error_mas / GOOD)


def read_range_ly(parallax_mas: float, error_mas: float) -> tuple[float, float | None]:
    """The nearest and the furthest the star may be; no furthest where the parallax
    could be naught."""
    low = distance_ly(parallax_mas + error_mas)
    return low, distance_ly(parallax_mas - error_mas) if error_mas < parallax_mas else None


@dataclass(frozen=True)
class ParallaxFigures:
    #: The true distance.
    distance_au: float
    distance_ly: float
    #: From the first photograph to the second, half a year later, as they are seen.
    jump_mas: float
    #: From the first to the third, a year later: the star's own motion alone.
    drift_mas: float
    #: The second photograph's distance from the midpoint of the others: 2p·k.
    swing_mas: float
    #: k, and the parallax read back from the photographs, its error there; none on blind days.
    share: float
    read_mas: float | None
    error_mas: float | None
    #: The distance's range by the error, and how far the error keeps within a tenth.
    low_ly: float | None
    high_ly: float | None
    reach_ly: float
    #: How fast the star moves across, km/s.
    across_km_s: float
    #: How far off a coin of 2 cm looks as small as the parallax, m.
    coin_m: float
    #: The day of the year on which to begin.
    best_day: float


def figures(t: Trial) -> ParallaxFigures:
    """The page's numbers for one star and its three photographs."""
    first, second, third = (seen_mas(t, years) for years in (0.0, 0.5, 1.0))
    swing = math.hypot(second[0] - (first[0] + third[0]) / 2, second[1] - (first[1] + third[1]) / 2)
    k = share(t)
    seen = k > BLIND
    read = swing / (2 * k) if seen else None
    error = t.error_mas / k if seen else None
    low, high = read_range_ly(read, error) if read is not None and error is not None else (None, None)
    far = distance_au(t.parallax_mas)
    return ParallaxFigures(
        distance_au=far,
        distance_ly=distance_ly(t.parallax_mas),
        jump_mas=math.hypot(second[0] - first[0], second[1] - first[1]),
        drift_mas=math.hypot(third[0] - first[0], third[1] - first[1]),
        swing_mas=swing,
        share=k,
        read_mas=read,
        error_mas=error,
        low_ly=low,
        high_ly=high,
        reach_ly=reach_ly(t.error_mas),
        across_km_s=math.hypot(t.east_mas, t.north_mas) / MAS * far * AU_M / YEAR_S / 1000,
        coin_m=COIN_M / math.tan(t.parallax_mas / MAS),
        best_day=best_day(t.lon_deg),
    )
