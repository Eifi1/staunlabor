"""The pole star will not stay (the page ``precession``): the Moon and the Sun pull on
the earth's bulge, and its axis, a slow top, goes round a circle on the sky.

The earth is some 43 km thicker across the equator than from pole to pole, and its
axis leans 23.4° from the upright on its path round the sun. The Moon and the Sun
pull harder on the near side of that bulge than on the far one, which would set the
axis upright; as the earth spins, the axis turns aside instead and circles the
upright at a steady lean.

**The rate** (:func:`rates`; Wikipedia, "Axial precession", §Derivation, after
Williams 1994 and Simon et al. 1994). Averaged over the pulling body's path,
``dψ/dt = (3/2)·GM/(a³(1 − e²)^(3/2))·H·cos ε/ω``, for the Moon times
``1 − (3/2)·sin² i`` for the tilt of its path; ``H = (C − A)/C`` is the bulge's share
in the earth's moment of inertia. With the article's constants 15.95″ a year from
the Sun and 34.72″ from the Moon, 50.67″ together: a round in some 25,600 years.
**``H`` is no independent number**: the article says it "is adjusted to the
observed precession". From the shape alone, were the earth alike all through, it
would be 0.003358 (:data:`EVEN_ELLIPTICITY`), a round in 24,900 years. The bulge is
a share of today's here, ``H`` in proportion to it.

**The sky** (:func:`pole`). The pole stands at the ecliptic longitude 90° in the
year 2000 and goes back by ``ψ``, always ``ε`` from the pole of the ecliptic. The
stars are the Yale Bright Star Catalogue's of 2000 and stand still. Years are
counted astronomically: 0 is 1 BC, so a negative year is off by one from the
calendar's BC, less than the page's steps of ten.

**How far it holds.** Against the long-term expressions of Vondrák, Capitaine and
Wallace (2011, read in ERFA's code), the circle is off by up to 0.6° from 4000 BC to
AD 8000, by under 2° up to 14,000 and by up to 3° at the ends.

**What it leaves out.** The planets, which turn the ecliptic itself (today's
measured rate along it is 50.29″), so that the real path is no circle: it runs 21° to
26° from the middle of this one;
the nodding of 9″ in 18.6 years; the sun's pull on the Moon's path, whose exact
reckoning gives 34.46″ for the Moon; the stars' own motions; the tides, which slow
all this over many millions of years.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The article's constants for 2000: GM in m³/s², distances in m, eccentricities.
GM_SUN = 1.3271244e20
GM_MOON = 4.902799e12
SUN_M = 1.4959802e11
MOON_M = 3.833978e8
SUN_E = 0.016708634
MOON_E = 0.05554553
#: The tilt of the Moon's path to the ecliptic, the earth's tilt, degrees.
MOON_TILT_DEG = 5.156690
TILT_DEG = 23.43928
#: ``(C − A)/C`` of the earth, and what it would be were the earth alike all through.
ELLIPTICITY = 0.003273763
EVEN_ELLIPTICITY = 0.003358481
#: The earth's turning, rad/s; the Julian year, s; the tropical year, days.
SPIN = 7.292115e-5
YEAR_S = 3.15576e7
TROPICAL_D = 365.24219
#: Arcseconds in a full circle.
CIRCLE_ARCSEC = 1_296_000.0
#: How much wider the earth is across the equator than from pole to pole, km.
BULGE_KM = 2 * (6_378.137 - 6_356.752)

START_YEAR = 2000.0
FIRST_YEAR = -12_000.0
LAST_YEAR = 28_000.0
MOST_BULGE = 2.0
PULLS = ("both", "sun", "moon")
#: A star this near the pole marks it, in the page's words, degrees; and the
#: distance of the chart of the stars' turns.
MARKS_DEG = 2.0
NEAR_DEG = 5.0

#: The nine stars named on the map: right ascension and declination for 2000, degrees.
STARS: dict[str, tuple[float, float]] = {
    "polaris": (37.953, 89.264),
    "errai": (354.837, 77.632),
    "alderamin": (319.645, 62.586),
    "deneb": (310.358, 45.280),
    "fawaris": (296.244, 45.131),
    "vega": (279.235, 38.784),
    "tau_herculis": (244.935, 46.313),
    "thuban": (211.097, 64.376),
    "kochab": (222.676, 74.156),
}


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: the year, the bulge as a share of today's, and who pulls."""

    year: float = START_YEAR
    bulge: float = 1.0
    pull: str = "both"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.year) and FIRST_YEAR <= self.year <= LAST_YEAR):
            raise ValueError(f"the year runs from {FIRST_YEAR:g} to {LAST_YEAR:g}")
        if not (math.isfinite(self.bulge) and 0 <= self.bulge <= MOST_BULGE):
            raise ValueError(f"the bulge is 0 to {MOST_BULGE:g} times today's")
        if self.pull not in PULLS:
            raise ValueError(f"the pull is one of {', '.join(PULLS)}")


def rates(bulge: float = 1.0) -> tuple[float, float]:
    """The Sun's and the Moon's share of the axis's turning, arcseconds a year."""
    earth = ELLIPTICITY * bulge * math.cos(math.radians(TILT_DEG)) / SPIN
    to_arcsec = YEAR_S * CIRCLE_ARCSEC / (2 * math.pi)
    sun = GM_SUN / (SUN_M**3 * (1 - SUN_E**2) ** 1.5)
    lean = 1 - 1.5 * math.sin(math.radians(MOON_TILT_DEG)) ** 2
    moon = GM_MOON * lean / (MOON_M**3 * (1 - MOON_E**2) ** 1.5)
    return 1.5 * sun * earth * to_arcsec, 1.5 * moon * earth * to_arcsec


def rate_arcsec(bulge: float = 1.0, pull: str = "both") -> float:
    """How far the axis turns a year under the pull chosen, arcseconds."""
    sun, moon = rates(bulge)
    return {"both": sun + moon, "sun": sun, "moon": moon}[pull]


def ecliptic(ra_deg: float, dec_deg: float) -> tuple[float, float]:
    """A star's ecliptic longitude, and its distance from the pole of the ecliptic, degrees."""
    a, d, tilt = math.radians(ra_deg), math.radians(dec_deg), math.radians(TILT_DEG)
    x = math.cos(d) * math.cos(a)
    y = math.cos(tilt) * math.cos(d) * math.sin(a) + math.sin(tilt) * math.sin(d)
    z = math.cos(tilt) * math.sin(d) - math.sin(tilt) * math.cos(d) * math.sin(a)
    return math.degrees(math.atan2(y, x)) % 360, math.degrees(math.acos(z))


def turned_deg(s: Setup) -> float:
    """How far the axis has turned since 2000, degrees; before 2000 negative."""
    return rate_arcsec(s.bulge, s.pull) * (s.year - START_YEAR) / 3600


def pole_deg(s: Setup) -> float:
    """The celestial pole's ecliptic longitude, degrees; its distance from the
    ecliptic's pole is always the tilt."""
    return (90 - turned_deg(s)) % 360


def from_pole_deg(star: str, pole_lon: float) -> float:
    """How far ``star`` stands from the celestial pole at the longitude ``pole_lon``, degrees."""
    lon, off = ecliptic(*STARS[star])
    tilt, off_rad = math.radians(TILT_DEG), math.radians(off)
    # By the half angles: the arc cosine loses its digits where star and pole nearly meet.
    half = (
        math.sin((off_rad - tilt) / 2) ** 2
        + math.sin(tilt) * math.sin(off_rad) * math.sin(math.radians(lon - pole_lon) / 2) ** 2
    )
    return math.degrees(2 * math.asin(math.sqrt(min(1.0, half))))


@dataclass(frozen=True)
class Passage:
    """One star's turns as pole star, at today's bulge and both pulls."""

    star: str
    #: The nearest it comes to the pole, degrees, and in which years.
    least_deg: float
    years: tuple[float, ...]
    #: For how many years before and after it stands within :data:`NEAR_DEG`; None if never.
    half_span: float | None


def passage(star: str) -> Passage:
    """When and how near the pole passes ``star`` in the years the page shows."""
    if star not in STARS:
        raise ValueError(f"a star is one of {', '.join(STARS)}")
    lon, off = ecliptic(*STARS[star])
    a_year = rate_arcsec() / 3600
    turn = 360 / a_year
    first = START_YEAR + ((90 - lon) % 360) / a_year
    years = tuple(y for y in (first + k * turn for k in (-2, -1, 0, 1)) if FIRST_YEAR <= y <= LAST_YEAR)
    tilt, off_rad = math.radians(TILT_DEG), math.radians(off)
    cosine = (math.cos(math.radians(NEAR_DEG)) - math.cos(tilt) * math.cos(off_rad)) / (
        math.sin(tilt) * math.sin(off_rad)
    )
    half = None if cosine > 1 else math.degrees(math.acos(cosine)) / a_year
    return Passage(star, abs(off - TILT_DEG), years, half)


@dataclass(frozen=True)
class Figures:
    #: How far the axis turns a year, arcseconds; the years of one round, None if it stands.
    rate_arcsec: float
    period_years: float | None
    #: How far it has turned since 2000, and the pole's ecliptic longitude, degrees.
    turned_deg: float
    pole_deg: float
    #: How far today's pole star is from the pole, degrees.
    polaris_deg: float
    #: The nearest of the nine named stars, its distance, and whether it marks the pole.
    nearest: str
    nearest_deg: float
    marks: bool
    #: By how much the year of the seasons is shorter than the round of the stars, minutes.
    shorter_min: float


def figures(s: Setup) -> Figures:
    """The page's numbers for ``s``."""
    rate = rate_arcsec(s.bulge, s.pull)
    pole = pole_deg(s)
    away = {star: from_pole_deg(star, pole) for star in STARS}
    nearest = min(away, key=away.__getitem__)
    return Figures(
        rate_arcsec=rate,
        period_years=CIRCLE_ARCSEC / rate if rate > 0 else None,
        turned_deg=turned_deg(s),
        pole_deg=pole,
        polaris_deg=away["polaris"],
        nearest=nearest,
        nearest_deg=away[nearest],
        marks=away[nearest] < MARKS_DEG,
        shorter_min=TROPICAL_D * 1440 * rate / CIRCLE_ARCSEC,
    )
