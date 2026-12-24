"""The planet that turns back (the page ``retrograde``): why Mars wanders
eastwards among the stars for two years, stops, goes back for ten weeks and
wanders on.

**What is computed.** Both planets go round the sun on Kepler's ellipses; the
planet stands among the stars in the direction ``planet − earth``. The orbits are
JPL's "Approximate Positions of the Planets" (E. M. Standish and J. G. Williams,
1992, table 1, valid 1800 to 2050): six elements and their drift, Kepler's
equation solved by Newton's steps (:func:`place`). From that :func:`sight` gives
the ecliptic longitude and latitude, the distance, the day's motion and the angle
from the sun, and :func:`loop_near` the loop nearest to a day: the moment of
overtaking (both on one side of the sun at the same longitude: the opposition of
Mars and Jupiter, the lower conjunction of Venus), the two standstills, where the
longitude stops changing, and the nearest approach.

**On circles** (:func:`circles`). Two circles about the sun at Kepler's speeds
``n ∝ a^(−3/2)`` stand still in each other's sky where the line between them moves
parallel to itself, ``(P − E) × (P' − E') = 0``, which gives
``cos θ = √a/(a − √a + 1)`` for the angle at the sun and the same for a planet
inside. J. B. Tatum's ``tan ε = a/√(1 + a)`` for the angle at the earth is the
check, not the formula used.

**Left out**: that light needs minutes from planet to eye; the wobble of the
earth about its common centre with the moon; the other planets' pulls beyond the
elements' drift; the slow turn of the earth's axis (directions are those of the
year 2000, so dates of standstill differ from an almanac's by hours at most);
brightness; and where in the night the planet stands.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: JPL's table 1: a (au), e, I, L, long. of perihelion, long. of the node (degrees),
#: and under them their change in a century.
ELEMENTS: dict[str, tuple[tuple[float, ...], tuple[float, ...]]] = {
    "venus": (
        (0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255),
        (0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418),
    ),
    "earth": (
        (1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0),
        (0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0),
    ),
    "mars": (
        (1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891),
        (0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343),
    ),
    "jupiter": (
        (5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909),
        (-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106),
    ),
}
#: The planets the page offers.
PLANETS = ("venus", "mars", "jupiter")
CENTURY_D = 36525.0
#: Half the step over which a day's motion is measured, days.
STEP_D = 0.01
#: Steps of the search for the overtaking, and halvings of the search for a standstill.
SEARCH_STEPS = 40
HALVINGS = 50
KEPLER_STEPS = 8
#: What the page can ask, in days from noon of 1 January 2000: 1900 to July 2046. The elements
#: hold until 2050, and the loop nearest to a day and the one after it lie up to 3.4 years beyond.
LEAST_DAY = -36_525.0
MOST_DAY = 17_000.0
#: The day the page opens on: 12 October 2026, 90 days before Mars turns back.
EXHIBIT_DAY = 9781.0

#: Bright stars near the planets' road, right ascension and declination in degrees for 2000
#: (each star's page on Wikipedia, rounded to a hundredth).
STARS: dict[str, tuple[float, float]] = {
    "hamal": (31.79, 23.46),
    "aldebaran": (68.98, 16.51),
    "elnath": (81.57, 28.61),
    "alhena": (99.43, 16.40),
    "castor": (113.65, 31.89),
    "pollux": (116.33, 28.03),
    "regulus": (152.09, 11.97),
    "algieba": (154.99, 19.84),
    "denebola": (177.26, 14.57),
    "porrima": (190.42, -1.45),
    "spica": (201.30, -11.16),
    "zubenelgenubi": (222.67, -16.00),
    "antares": (247.35, -26.43),
    "nunki": (283.82, -26.30),
    "deneb_algedi": (326.76, -16.13),
    "skat": (343.66, -15.82),
}
#: The tilt between the equator and the ecliptic in 2000, degrees (JPL's page).
OBLIQUITY = 23.43928


@dataclass(frozen=True)
class Look:
    """What the visitor sets: whose loop, and the day, counted from noon of 1 January 2000."""

    planet: str = "mars"
    day: float = EXHIBIT_DAY

    def __post_init__(self) -> None:
        if self.planet not in PLANETS:
            raise ValueError(f"a planet is one of {', '.join(PLANETS)}")
        if not (math.isfinite(self.day) and LEAST_DAY <= self.day <= MOST_DAY):
            raise ValueError(f"a day lies between {LEAST_DAY:g} and {MOST_DAY:g}")


@dataclass(frozen=True)
class Sight:
    """The planet in the earth's sky: ecliptic longitude and latitude, degrees; its distance, au;
    a day's motion in longitude, degrees, east counted up; its angle from the sun, degrees."""

    lon: float
    lat: float
    au: float
    speed: float
    from_sun: float


@dataclass(frozen=True)
class Loop:
    """One loop, its times in days from noon of 1 January 2000: the planet turns back, is
    overtaken (or overtakes), turns on; the degrees gone back; when it is nearest and how near."""

    start: float
    middle: float
    end: float
    arc: float
    nearest: float
    nearest_au: float


@dataclass(frozen=True)
class Circles:
    """The same on two circles: from one overtaking to the next, days; at the standstill the
    angles at the sun and at the earth, degrees; how long the planet goes back, and how far."""

    synodic: float
    at_sun: float
    at_earth: float
    lasts: float
    arc: float


Vector = tuple[float, float, float]


def _turned(degrees: float) -> float:
    """The same angle between −180° and 180°."""
    return (degrees + 180) % 360 - 180


def place(name: str, day: float) -> Vector:
    """Where a planet stands, au from the sun, x towards the spring equinox, z to the north."""
    start, drift = ELEMENTS[name]
    a, e, tilt, mean, peri, node = (s + d * day / CENTURY_D for s, d in zip(start, drift, strict=True))
    anomaly = math.radians(_turned(mean - peri))
    ecc = anomaly + e * math.sin(anomaly)
    for _ in range(KEPLER_STEPS):
        ecc += (anomaly - ecc + e * math.sin(ecc)) / (1 - e * math.cos(ecc))
    u = a * (math.cos(ecc) - e)
    v = a * math.sqrt(1 - e * e) * math.sin(ecc)
    w, o, i = math.radians(peri - node), math.radians(node), math.radians(tilt)
    along = u * math.cos(w) - v * math.sin(w)
    across = u * math.sin(w) + v * math.cos(w)
    return (
        along * math.cos(o) - across * math.sin(o) * math.cos(i),
        along * math.sin(o) + across * math.cos(o) * math.cos(i),
        across * math.sin(i),
    )


def _from_earth(planet: str, day: float) -> Vector:
    p, e = place(planet, day), place("earth", day)
    return (p[0] - e[0], p[1] - e[1], p[2] - e[2])


def _length(v: Vector) -> float:
    return math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2])


def _lon(v: Vector) -> float:
    return math.degrees(math.atan2(v[1], v[0])) % 360


def _speed(planet: str, day: float) -> float:
    after, before = _lon(_from_earth(planet, day + STEP_D)), _lon(_from_earth(planet, day - STEP_D))
    return _turned(after - before) / (2 * STEP_D)


def _receding(planet: str, day: float) -> float:
    return _length(_from_earth(planet, day + STEP_D)) - _length(_from_earth(planet, day - STEP_D))


def sight(planet: str, day: float) -> Sight:
    v, e = _from_earth(planet, day), place("earth", day)
    au = _length(v)
    towards_sun = -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]) / (au * _length(e))
    from_sun = math.degrees(math.acos(max(-1.0, min(1.0, towards_sun))))
    return Sight(
        lon=_lon(v),
        lat=math.degrees(math.asin(v[2] / au)),
        au=au,
        speed=_speed(planet, day),
        from_sun=from_sun,
    )


def _a_day(name: str) -> float:
    """A planet's mean motion round the sun, degrees a day."""
    return ELEMENTS[name][1][3] / CENTURY_D


def _zero(f: Callable[[float], float], low: float, high: float) -> float:
    """Where ``f`` changes its sign between two days, by halving."""
    first = f(low) > 0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if (f(middle) > 0) == first:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _standstill(planet: str, middle: float, way: int) -> float:
    """From the overtaking a day at a time until the planet goes east, then between the last two days."""
    day = middle
    while _speed(planet, day) <= 0:
        day += way
    return _zero(lambda d: _speed(planet, d), *sorted((day - way, day)))


def loop_near(planet: str, day: float) -> Loop:
    """The loop whose overtaking is nearest to ``day``, by the planets' angle at the sun."""
    rate = _a_day(planet) - _a_day("earth")
    middle = day
    for _ in range(SEARCH_STEPS):
        middle -= _turned(_lon(place(planet, middle)) - _lon(place("earth", middle))) / rate
    start, end = _standstill(planet, middle, -1), _standstill(planet, middle, 1)
    nearest = _zero(lambda d: _receding(planet, d), start, end)
    return Loop(
        start=start,
        middle=middle,
        end=end,
        arc=_turned(_lon(_from_earth(planet, start)) - _lon(_from_earth(planet, end))),
        nearest=nearest,
        nearest_au=_length(_from_earth(planet, nearest)),
    )


def loop_for(look: Look) -> Loop:
    """The loop the visitor looks at: the one nearest to their day."""
    return loop_near(look.planet, look.day)


def circles(planet: str) -> Circles:
    """The loop if both planets went round on circles, evenly."""
    synodic = 360 / abs(_a_day("earth") - _a_day(planet))
    a = ELEMENTS[planet][0][0]
    root = math.sqrt(a)
    at_sun = math.acos(root / (a - root + 1))
    at_earth = math.degrees(math.atan2(a * math.sin(at_sun), abs(a * math.cos(at_sun) - 1)))
    lasts = math.degrees(at_sun) / 180 * synodic
    return Circles(
        synodic=synodic,
        at_sun=math.degrees(at_sun),
        at_earth=at_earth,
        lasts=lasts,
        arc=2 * at_earth - _a_day("earth") * lasts,
    )


def star(name: str) -> tuple[float, float]:
    """A star's ecliptic longitude and latitude, degrees."""
    ra, dec = (math.radians(x) for x in STARS[name])
    tilt = math.radians(OBLIQUITY)
    x, y, z = math.cos(dec) * math.cos(ra), math.cos(dec) * math.sin(ra), math.sin(dec)
    lat = math.asin(z * math.cos(tilt) - y * math.sin(tilt))
    return math.degrees(math.atan2(y * math.cos(tilt) + z * math.sin(tilt), x)) % 360, math.degrees(lat)
