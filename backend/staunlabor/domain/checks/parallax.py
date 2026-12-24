"""How far is a star? checked: Bessel's 61 Cygni of 1838, his parallax and his
10.4 light-years; Proxima, the nearest, 4.24647 light-years from Gaia's angle;
Barnard's Star, 90 km a second across the sky from its motion and its distance;
the short axis of 61 Cygni's ellipse (derived); how far Hipparcos held a distance
within a tenth (derived); and Tycho Brahe's argument, the stars at least 700
times as far as Saturn if their shift escapes an eye good to an arcminute
(derived).

The task's references were written from memory. Its Bessel (0.314″), 61 Cygni
today (0.286″), Proxima (0.768″), parsec and Hipparcos hold as the sources below
have them; Gaia's "about 0.02 mas" is the third data release's for stars brighter
than the 15th magnitude, 0.02 to 0.03. That Gaia keeps a tenth "as far as the
Galactic Centre, about 8000 pc away" (Wikipedia, "Parsec") does not follow from
the 20 microarcseconds beside it, which give 5000 pc; it is not used.

There is no time loop: the page draws the browser port
(``simulate/parallax.ts``), held to this engine by ``engine-cases.json``; what is
measured here is the engine's :func:`figures`. The expected values are the
sources' numbers worked by hand, never the engine's functions.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stellar_parallax as engine

_WIKI = "https://en.wikipedia.org/wiki/"

_BESSEL = Source(
    cite="Wikipedia, “61 Cygni”, §Parallax measurement",
    url=_WIKI + "61_Cygni",
    quote="He published his findings in 1838 with a value of 369.0 ±19.1 mas to A and 260.5 ±18.8 to B, and estimated "
    "the center point to be at 313.6 ±13.6. This corresponds to a distance of about 600,000 astronomical units, or "
    "about 10.4 light-years. This was the first direct and reliable measurement of the distance to a star other than "
    "the Sun.",
)
_REID = Source(
    cite="M. J. Reid, K. M. Menten, “The First Stellar Parallaxes Revisited” (2020), §2",
    url="https://arxiv.org/abs/2009.11913",
    quote="His parallax, obtained by combining the results for both reference stars, was 0.″314 ± 0.″020, where the "
    "uncertainty assumes that individual measurements have errors near ±0.″14",
)
_ANGLE = Source(
    cite="Wikipedia, “Stellar parallax”, §Derivation",
    url=_WIKI + "Stellar_parallax",
    quote="For a right triangle, tan p = 1 au/d, where p is the parallax, 1 au (149,600,000 km) is approximately the "
    "average distance from the Sun to Earth, and d is the distance to the star.",
)
_PROXIMA = Source(
    cite="Wikipedia, “Proxima Centauri”, §Motion and location",
    url=_WIKI + "Proxima_Centauri",
    quote="Based on a parallax of 768.064±0.012 mas, published in 2026 in Gaia Data Release 4, Proxima Centauri is "
    "4.24647 light-years (1.30197 pc; 268,551 AU) from the Sun.",
)
_BARNARD = Source(
    cite="Wikipedia, “Barnard's Star”, §Description",
    url=_WIKI + "Barnard%27s_Star",
    quote="The proper motion of Barnard's Star corresponds to a relative lateral speed of 90 km/s. The 10.3 arcseconds "
    "it travels in a year amount to a quarter of a degree in a human lifetime, roughly half the angular diameter of "
    "the full Moon.",
)
_CYGNI = Source(
    cite="Wikipedia, “61 Cygni”, the data of 61 Cygni A",
    url=_WIKI + "61_Cygni",
    quote="Right ascension 21h 06m 53.9396s Declination +38° 44′ 57.902″ … Parallax (π) 285.9949±0.0599 mas",
)
_ELLIPSE = Source(
    cite="Wikipedia, “Stellar parallax”, §Principle",
    url=_WIKI + "Stellar_parallax",
    quote="The observed path is an ellipse: the projection of Earth's orbit around the Sun through S onto the distant "
    "background of non-moving stars.",
)
_SHAPE = Source(
    cite="Wikipedia (deutsch), „Parallaxe“, §Jährliche Parallaxe, Sternparallaxe",
    url="https://de.wikipedia.org/wiki/Parallaxe",
    quote="Der Umlauf der Erde ändert die scheinbaren Sternpositionen in Form einer kleinen Ellipse, deren Form vom "
    "Winkel abhängt, um den der Stern von der Ekliptik (Ebene der Erdbahn) absteht.",
)
_TURNED = Source(
    cite="Wikipedia, “Ecliptic coordinate system”, §Converting Cartesian vectors",
    url=_WIKI + "Ecliptic_coordinate_system",
    quote="[x y z]ecliptic = [1 0 0; 0 cos ε sin ε; 0 −sin ε cos ε][x y z]equatorial where ε is the obliquity of the "
    "ecliptic.",
)
_HIPPARCOS = Source(
    cite="ESA, “Summary of the Hipparcos and Tycho Catalogues”",
    url="https://www.cosmos.esa.int/web/hipparcos/catalogue-summary",
    quote="Median Precision of parallaxes (Hp < 9 mag) 0.97 mas",
)
_TENTH = Source(
    cite="Wikipedia, “Stellar parallax”, §Error",
    url=_WIKI + "Stellar_parallax",
    quote="For meaningful results in stellar astronomy, Dutch astronomer Floor van Leeuwen recommends that the parallax "
    "error be no more than 10% of the total parallax when computing this error estimate.",
)
_PARSEC = Source(
    cite="Wikipedia, “Parsec”, §History and derivation",
    url=_WIKI + "Parsec",
    quote="the distance in parsecs can be computed simply as the reciprocal of the parallax angle in arcseconds",
)
_TYCHO = Source(
    cite="Wikipedia, “Tycho Brahe”, §Tychonic cosmological model",
    url=_WIKI + "Tycho_Brahe",
    quote="He used geometry to show that the distance to the stars in the Copernican system would have to be 700 times "
    "greater than the distance from the Sun to Saturn",
)
_ARCMINUTE = Source(
    cite="Wikipedia, “Tycho Brahe”, §Observational astronomy",
    url=_WIKI + "Tycho_Brahe",
    quote="With an accuracy approaching one arcminute, his celestial positions were much more accurate than those of "
    "any predecessor or contemporary",
)
_SATURN = Source(
    cite="Wikipedia, “Saturn”, the orbit",
    url=_WIKI + "Saturn",
    quote="Semi-major axis 1,433.53 million km (9.5826 AU)",
)

_AU_M = 149_597_870_700.0
_LY_M = 9_460_730_472_580_800.0

#: The page's 61 Cygni; Bessel's angle in its place; the same star begun a quarter of a year too late.
_NOW = engine.star("cygni")
_THEN = replace(_NOW, parallax_mas=313.6)
_LATE = replace(_NOW, first_day=238.0)


def _short_axis() -> float:
    """``2p·sin β``, sin β the third row of the source's matrix at 61 Cygni's coordinates."""
    ra = math.radians(15 * (21 + 6 / 60 + 53.9396 / 3600))
    dec = math.radians(38 + 44 / 60 + 57.902 / 3600)
    tilt = math.radians(23.44)
    return 2 * 0.2859949 * (math.cos(tilt) * math.sin(dec) - math.sin(tilt) * math.cos(dec) * math.sin(ra))


def _setting(star: str, trial: engine.Trial) -> dict[str, float | str]:
    """What the page's "Set it up" sets: one of its stars, with the case's angle, first day and error."""
    return {
        "star": star,
        "parallax_mas": trial.parallax_mas,
        "first_day": trial.first_day,
        "error_mas": trial.error_mas,
    }


def _case_trial(star: str, instrument: str) -> engine.Trial:
    return engine.star(star, engine.INSTRUMENTS[instrument])


CASES: tuple[Case, ...] = (
    Case(
        key="bessel",
        unit="ly",
        # 1/0.3136 = 3.189 parsecs, the source's 10.4 light-years.
        expected=lambda: 10.4,
        measured=lambda: engine.figures(_THEN).distance_ly,
        # The source is rounded to a tenth of a light-year.
        tolerance=0.005,
        sources=(_BESSEL, _REID, _ANGLE),
        setting=_setting("cygni", _THEN),
    ),
    Case(
        key="proxima",
        unit="ly",
        # The source's 4.24647.
        expected=lambda: 4.24647,
        measured=lambda: engine.figures(_case_trial("proxima", "gaia")).distance_ly,
        # The source is rounded to its sixth figure.
        tolerance=2e-6,
        sources=(_PROXIMA, _ANGLE),
        setting=_setting("proxima", _case_trial("proxima", "gaia")),
    ),
    Case(
        key="barnard",
        unit="km/s",
        # The source's 90.
        expected=lambda: 90.0,
        measured=lambda: engine.figures(_case_trial("barnard", "gaia")).across_km_s,
        # The source is rounded to whole kilometres a second.
        tolerance=0.005,
        sources=(_BARNARD, _ANGLE),
        setting=_setting("barnard", _case_trial("barnard", "gaia")),
    ),
    Case(
        key="ellipse",
        unit="″",
        # 2 · 0.2859949″ · 0.78693.
        expected=_short_axis,
        measured=lambda: engine.figures(_LATE).swing_mas / 1000,
        # The page's first day is a whole one, a quarter of a day beside the exact one.
        tolerance=1e-4,
        sources=(_ELLIPSE, _SHAPE, _TURNED, _CYGNI),
        derived=True,
        setting=_setting("cygni", _LATE),
    ),
    Case(
        key="reach",
        unit="ly",
        # 1/0.0097 = 103.1 parsecs, a parsec 648,000/π au.
        expected=lambda: 1 / 0.0097 * 648_000 / math.pi * _AU_M / _LY_M,
        measured=lambda: engine.figures(_case_trial("vega", "hipparcos")).reach_ly,
        # The reciprocal is the tangent's limit; at a hundredth of a second they agree to rounding.
        tolerance=1e-9,
        sources=(_HIPPARCOS, _TENTH, _PARSEC),
        derived=True,
        setting=_setting("vega", _case_trial("vega", "hipparcos")),
    ),
    Case(
        key="tycho",
        unit="ly",
        # 700 · 9.5826 au.
        expected=lambda: 700 * 9.5826 * _AU_M / _LY_M,
        measured=lambda: engine.figures(_case_trial("cygni", "eye")).low_ly or 0.0,
        # The source's 700 is a round number, and his Saturn was not today's.
        tolerance=0.05,
        sources=(_TYCHO, _ARCMINUTE, _SATURN),
        derived=True,
        setting=_setting("cygni", _case_trial("cygni", "eye")),
    ),
)
