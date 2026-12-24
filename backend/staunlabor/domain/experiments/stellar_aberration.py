"""The stars that nod together (the page ``aberration``): the earth runs through the
starlight as a walker runs through rain, so every star is seen a little ahead of its
place, and in a year it draws a small ellipse, as wide for one star as for any other.

**The rain** (:func:`umbrella_deg`). "If rain is falling vertically in the frame of
reference of a person standing still, then to a person moving forwards the rain will
appear to arrive at an angle, requiring the moving observer to tilt their umbrella
forwards" (Wikipedia, "Aberration (astronomy)"): ``tan θ = u/w``.

**The light** (:func:`constant_arcsec`). Light is no rain, its speed is the same for
every observer, and relativity gives ``sin κ = v/c`` for a star at right angles to the
way (same article, §Relativistic explanation). At the earth's 29.789 km/s the tangent
and the sine differ by a ten-millionth of a second of arc.

**The ellipse** (:func:`place`). A star is displaced "towards the observer's direction
of motion": by ``κ`` times that part of the direction that lies across the line of
sight. The earth's direction has the ecliptic longitude ``λ_sun − 90°``; with
``L = λ_sun − λ`` that is ``−κ·cos L`` eastwards and ``−κ·sin β·sin L`` northwards on
the ecliptic's axes. Derived; its limits are stated there: a line for a star in the
plane of the earth's path, a circle at the ecliptic's pole.

**The parallax beside it** (:func:`parallax_place`). What Bradley looked for:
``p·sin L`` and ``−p·sin β·cos L`` (``stellar_parallax.py``), the same ellipse's shape,
a quarter of a year apart, and hundreds of times smaller for his star.

**What follows** (:func:`figures`). ``c/v = 1/sin κ``; and since the earth goes once
round in a year, light needs ``T/(2π)·v/c`` from the sun to her. With another speed the
year is kept, so the circle is wider or narrower, and with it the parallax.

**What it leaves out.** The earth's path is a circle here; in truth her speed changes
by 1.7 % either way. Second-order terms, a thousandth of a second of arc; the 0.32″ of
the earth's daily turning; the nutation Bradley found next; the stars' own motions; and
the sun's own way through the galaxy, which shifts every star for good and is not seen.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments import stellar_parallax

#: The speed of light, km/s, exact by definition; seconds of arc in a radian.
LIGHT_KM_S = 299_792.458
ARCSEC = 648_000 / math.pi
#: The earth's mean speed on her path, km/s.
EARTH_KM_S = 29.789
#: A year in minutes.
YEAR_MIN = stellar_parallax.YEAR_DAYS * 1440

MOST_SPEED_KM_S = 45.0
MOST_WALK_M_S = 10.0
LEAST_RAIN_M_S = 3.0
MOST_RAIN_M_S = 10.0
#: Below this ``|sin β|`` a star has no most southern day: it moves on a line.
FLAT = 1e-6

#: Right ascension and declination, degrees, and the parallax, milliarcseconds: Bradley's
#: γ Draconis (Eltanin) and 35 Camelopardalis (HD 40873), on opposite sides of the sky.
BRADLEY_STARS = {
    "eltanin": (15 * (17 + 56 / 60 + 36.36988 / 3600), 51 + 29 / 60 + 20.0242 / 3600, 21.14),
    "camel": (15 * (6 + 4 / 60 + 29.12056 / 3600), 51 + 34 / 60 + 24.2287 / 3600, 7.9421),
}
#: The page's stars; the last two are the parallax page's.
STAR_NAMES = ("eltanin", "camel", "polaris", "regulus")


@dataclass(frozen=True)
class Setup:
    """A star, the day, how fast the earth runs; and a walker in the rain."""

    #: λ, β: where the star stands, ecliptic longitude and latitude, degrees.
    lon_deg: float
    lat_deg: float
    #: p: its parallax from the earth's own path, milliarcseconds.
    parallax_mas: float
    #: The day of the year, counted as on the parallax page.
    day: float = stellar_parallax.EQUINOX_DAY
    #: v: the earth's speed, km/s.
    speed_km_s: float = EARTH_KM_S
    #: u, w: the walker's speed and the falling rain's, m/s.
    walk_m_s: float = 1.5
    rain_m_s: float = 6.5

    def __post_init__(self) -> None:
        bounds = (
            ("an ecliptic longitude", self.lon_deg, 0.0, 360.0, "°"),
            ("an ecliptic latitude", self.lat_deg, -90.0, 90.0, "°"),
            ("a parallax", self.parallax_mas, 1.0, 1000.0, " milliarcseconds"),
            ("a day of the year", self.day, 0.0, 366.0, ""),
            ("the earth's speed", self.speed_km_s, 0.0, MOST_SPEED_KM_S, " km/s"),
            ("the walker's speed", self.walk_m_s, 0.0, MOST_WALK_M_S, " m/s"),
            ("the rain's speed", self.rain_m_s, LEAST_RAIN_M_S, MOST_RAIN_M_S, " m/s"),
        )
        for name, value, low, high, unit in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}{unit}")


def star(name: str) -> Setup:
    """One of the page's stars, turned from the equator's axes to the ecliptic's."""
    if name not in STAR_NAMES:
        raise ValueError(f"the star is one of {', '.join(STAR_NAMES)}")
    ra, dec, parallax = BRADLEY_STARS[name] if name in BRADLEY_STARS else stellar_parallax.STARS[name][:3]
    lon, lat, _, _ = stellar_parallax.ecliptic(ra, dec, 0.0, 0.0)
    return Setup(lon, lat, parallax)


def constant_arcsec(speed_km_s: float) -> float:
    """``κ = asin(v/c)``, seconds of arc: the furthest a star is seen from its place."""
    return ARCSEC * math.asin(speed_km_s / LIGHT_KM_S)


def umbrella_deg(walk_m_s: float, rain_m_s: float) -> float:
    """``θ = atan(u/w)``: how far forwards the walker tilts the umbrella."""
    return math.degrees(math.atan(walk_m_s / rain_m_s))


def _turn(s: Setup, day: float) -> float:
    """``L``: the sun's ecliptic longitude less the star's, radians."""
    return math.radians(stellar_parallax.sun_deg(day) - s.lon_deg)


def place(s: Setup, day: float) -> tuple[float, float]:
    """Where the star is seen on a day beside its place, seconds of arc east and north
    on the ecliptic's axes."""
    kappa, turn = constant_arcsec(s.speed_km_s), _turn(s, day)
    return -kappa * math.cos(turn), -kappa * math.sin(math.radians(s.lat_deg)) * math.sin(turn)


def parallax_place(s: Setup, day: float) -> tuple[float, float]:
    """The same for the parallax alone, seconds of arc; a faster earth on the same year
    runs on a wider circle."""
    p, turn = s.parallax_mas / 1000 * s.speed_km_s / EARTH_KM_S, _turn(s, day)
    return p * math.sin(turn), -p * math.sin(math.radians(s.lat_deg)) * math.cos(turn)


def south_day(s: Setup) -> float | None:
    """The day of the year on which the star is seen furthest south, ``L = 90°`` north of
    the ecliptic and ``270°`` south of it; none for a star that moves on a line."""
    height = math.sin(math.radians(s.lat_deg))
    if s.speed_km_s == 0 or abs(height) < FLAT:
        return None
    year = stellar_parallax.YEAR_DAYS
    return (stellar_parallax.EQUINOX_DAY + (s.lon_deg + math.copysign(90, height)) * year / 360) % year


@dataclass(frozen=True)
class AberrationFigures:
    #: κ, and the ellipse's whole width and height, seconds of arc.
    kappa_arcsec: float
    width_arcsec: float
    height_arcsec: float
    #: How far from its place the star is seen on the day.
    shift_arcsec: float
    #: The day it is seen furthest south.
    south_day: float | None
    #: c/v, and how long light travels from the sun to the earth, minutes.
    ratio: float | None
    light_min: float | None
    #: The parallax's whole width, seconds of arc, and how many times wider the aberration's is.
    parallax_arcsec: float
    factor: float | None
    #: The umbrella's tilt, and how fast rain would fall for which it is as small as κ, km/s.
    tilt_deg: float
    like_rain_km_s: float | None


def figures(s: Setup) -> AberrationFigures:
    """The page's numbers for one star, one day and one walker."""
    kappa = constant_arcsec(s.speed_km_s)
    parallax = 2 * s.parallax_mas / 1000 * s.speed_km_s / EARTH_KM_S
    ratio = LIGHT_KM_S / s.speed_km_s if s.speed_km_s > 0 else None
    return AberrationFigures(
        kappa_arcsec=kappa,
        width_arcsec=2 * kappa,
        height_arcsec=2 * kappa * abs(math.sin(math.radians(s.lat_deg))),
        shift_arcsec=math.hypot(*place(s, s.day)),
        south_day=south_day(s),
        ratio=ratio,
        light_min=YEAR_MIN / (2 * math.pi * ratio) if ratio else None,
        parallax_arcsec=parallax,
        factor=2 * kappa / parallax if ratio else None,
        tilt_deg=umbrella_deg(s.walk_m_s, s.rain_m_s),
        like_rain_km_s=s.walk_m_s * ratio / 1000 if ratio and s.walk_m_s > 0 else None,
    )
