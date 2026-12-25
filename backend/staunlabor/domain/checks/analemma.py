"""The figure eight of the noon sun, checked: the tilt alone, against the greatest value of Milne's equation for the right
ascension (derived); the ellipse alone, against the source's sine wave of 7.659 minutes; the earth's November, against the
source's five-term formula; the longest day from noon to noon, against Meeus's table; the even eight of the year 1246, against
Meeus's extremes; and Mars, against NASA's Mars24 notes.

All sources were read on 2026-12-25. NASA's own address of the Mars24 notes was answering no connection at the time of writing;
they were read in the copy that comes with the program, at the National Space Society's Oregon chapter. Meeus's books are quoted
as Wikipedia gives them; they were not read. What is measured is the engine's :func:`year_figures`, :func:`moment` and
:func:`noon_longer_s`, the numbers the page shows; the expected values are worked by hand from the sources.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sun_analemma as engine

_URL = "https://en.wikipedia.org/wiki/Equation_of_time"

_MILNE = Source(
    cite="Wikipedia, “Equation of time”, §Right ascension calculation (after R. M. Milne)",
    url=_URL,
    quote="it is more efficacious to use the equation α = λ − arcsin( y sin( α + λ ) ) where y = tan²(ε/2).",
)
_TILT = Source(
    cite="Wikipedia, “Equation of time”, §Obliquity of the ecliptic",
    url=_URL,
    quote="In terms of the equation of time, the inclination of the ecliptic results in the contribution of a sine wave "
    "variation with: amplitude: 9.87 minutes; period: 1/2 year; zero points: equinoxes and solstices",
)
_ELLIPSE = Source(
    cite="Wikipedia, “Equation of time”, §Eccentricity of the Earth's orbit",
    url=_URL,
    quote="the eccentricity of the Earth's orbit contributes a periodic variation which is (in the first-order "
    "approximation) a sine wave with: amplitude: 7.66 minutes; period: one year; zero points: perihelion (at the beginning "
    "of January) and aphelion (beginning of July)",
)
_TWO_WAVES = Source(
    cite="Wikipedia, “Equation of time”, §Final calculation, eq. 1",
    url=_URL,
    quote="Δt_ey = −2e sin M + y sin(2M + 2λp) = −7.659 sin M + 9.863 sin(2M + 3.5932) minutes … result from using the "
    "orbital parameter values, e = 0.016709, ε = 23.4393° = 0.409093 radians, and λp = 282.9381° = 4.938201 radians that "
    "correspond to the epoch 1 January 2000 at 12 noon UT1.",
)
_FIVE_TERMS = Source(
    cite="Wikipedia, “Equation of time”, §Final calculation, eqs. 2 and 4",
    url=_URL,
    quote="Δt_e²y² = Δt_ey − (5/4) e² sin 2M + 4ey sin M cos(2M + 2λp) − (1/2) y² sin(4M + 4λp) … "
    "M = 6.240 040 77 + 0.017 201 97 D",
)
_DAYS = Source(
    cite="Wikipedia, “Solar time”, table “Length of apparent solar day (1998)”, after J. Meeus, Mathematical Astronomy "
    "Morsels (1997) 346",
    url="https://en.wikipedia.org/wiki/Solar_time",
    quote="September 16: 24 hours − 21.3 seconds … December 22: 24 hours + 29.9 seconds",
)
_IN_1246 = Source(
    cite="Wikipedia, “Equation of time”, §Secular effects, after J. Meeus",
    url=_URL,
    quote="In 1246 the perihelion occurred on 22 December, the day of the solstice, so the two contributing waves had common "
    "zero points and the equation of time curve was symmetrical: in Astronomical Algorithms Meeus gives February and November "
    "extrema of 15 m 39 s and May and July ones of 4 m 58 s.",
)
_SECULAR = Source(
    cite="Wikipedia, “Equation of time”, §Secular change",
    url=_URL,
    quote="e = 1.6709×10⁻² − 4.193×10⁻⁵ (D/36 525) − 1.26×10⁻⁷ (D/36525)²; ε = 23.4393 − 0.013 (D/36 525) − … degrees",
)
_MARS = Source(
    cite="NASA GISS, “Technical Notes on Mars Solar Time as Adopted by the Mars24 Sunclock”, §Mean and True Solar Time",
    url="https://oregonl5.nss.org/mist/docs/Mars24J/help/notes.html",
    quote="For Earth, the EOT varies between -14.2min and +16.3min. Mars, with its more than five times larger orbital "
    "eccentricity, has an EOT varying between -51.1min and +39.9min.",
)
_MARS_NEAREST = Source(
    cite="NASA GISS, “Technical Notes on Mars Solar Time”, on the perihelion",
    url="https://oregonl5.nss.org/mist/docs/Mars24J/help/notes.html",
    quote="The areocentric longitude at perihelion, Ls,p = 251°.000 + 0°.00645×(yr - 2000)",
)
_MARS_AXIS = Source(
    cite="M. Allison, M. McEwen, Planetary and Space Science 48 (2000) 215, abstract",
    url="https://ntrs.nasa.gov/citations/20000097895",
    quote="the consistently derived Mars obliquity of date is ε = 25°.192 + 3.45 x 10⁻⁷(°/d)·Δt_J2000.",
)

#: The sources' numbers, written out again.
_E, _TILT_DEG, _NEAREST_DEG = 0.016709, 23.4393, 282.9381
_MIN_A_RAD = 720 / math.pi
#: Centuries from 2000 back to 1246, and the orbit and axis then.
_CENTURIES = -7.54
_E_1246 = 1.6709e-2 - 4.193e-5 * _CENTURIES - 1.26e-7 * _CENTURIES**2
_TILT_1246 = 23.4393 - 0.013 * _CENTURIES
#: Days from noon on 1 January 2000 to noon on 3 November and on 22 December.
_NOVEMBER, _DECEMBER = 307.0, 356.0


def _y(tilt_deg: float) -> float:
    return math.tan(math.radians(tilt_deg) / 2) ** 2


def _five_terms(day: float) -> float:
    """The source's second-order formula, minutes."""
    m, twice, y = 6.24004077 + 0.01720197 * day, 2 * math.radians(_NEAREST_DEG), _y(_TILT_DEG)
    first = -2 * _E * math.sin(m) + y * math.sin(2 * m + twice)
    second = -1.25 * _E**2 * math.sin(2 * m) + 4 * _E * y * math.sin(m) * math.cos(2 * m + twice)
    return _MIN_A_RAD * (first + second - 0.5 * y**2 * math.sin(4 * m + 2 * twice))


def _setting(**changed: float) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "eccentricity": _E,
        "tilt_deg": _TILT_DEG,
        "perihelion_deg": _NEAREST_DEG,
        "day": engine.LAST_DAY,
    }
    out.update(changed)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="tilt",
        unit="min",
        # λ − α = arcsin(y·sin(α + λ)) is greatest at arcsin y: 0.043036 → 2.46646° → 9.866 min.
        expected=lambda: _MIN_A_RAD * math.asin(_y(_TILT_DEG)),
        measured=lambda: engine.year_figures(engine.Setup(eccentricity=0.0)).ahead_min,
        # The same number by a search through the year.
        tolerance=1e-9,
        sources=(_MILNE, _TILT),
        derived=True,
        setting=_setting(eccentricity=0.0),
    ),
    Case(
        key="ellipse",
        unit="min",
        # 2e = 0.033418 rad: 7.659 min.
        expected=lambda: _MIN_A_RAD * 2 * _E,
        measured=lambda: engine.year_figures(engine.Setup(tilt_deg=0.0)).ahead_min,
        # The source's first order leaves out a share of about e²: 3·10⁻⁴.
        tolerance=3e-4,
        sources=(_ELLIPSE, _TWO_WAVES),
        setting=_setting(tilt_deg=0.0),
    ),
    Case(
        key="november",
        unit="min",
        # The five terms at D = 307: 16.467 min, 16 min 28 s.
        expected=lambda: _five_terms(_NOVEMBER),
        measured=lambda: engine.moment(engine.Setup(day=_NOVEMBER)).ahead_min,
        # What the source leaves out are terms of third order, up to some three seconds.
        tolerance=3.5e-3,
        sources=(_FIVE_TERMS, _TWO_WAVES),
        setting=_setting(day=_NOVEMBER),
    ),
    Case(
        key="december",
        unit="s",
        expected=lambda: 29.9,
        measured=lambda: engine.noon_longer_s(engine.Setup(day=_DECEMBER)),
        # The table is rounded to a tenth of a second and is for 1998.
        tolerance=3e-3,
        sources=(_DAYS,),
        setting=_setting(day=_DECEMBER),
    ),
    Case(
        key="year1246",
        unit="min",
        # 15 m 39 s.
        expected=lambda: 15 + 39 / 60,
        measured=lambda: (
            engine.year_figures(engine.Setup(eccentricity=_E_1246, tilt_deg=_TILT_1246, perihelion_deg=270.0)).ahead_min
        ),
        # The source gives whole seconds: half a second in 939.
        tolerance=6e-4,
        sources=(_IN_1246, _SECULAR),
        setting=_setting(eccentricity=_E_1246, tilt_deg=_TILT_1246, perihelion_deg=270.0),
    ),
    Case(
        key="mars",
        unit="min",
        expected=lambda: -51.1,
        measured=lambda: engine.year_figures(engine.Setup(0.0934, 25.192, 251.0)).behind_min,
        # Rounded to a tenth of a minute: 0.05 in 51.1.
        tolerance=1e-3,
        sources=(_MARS, _MARS_NEAREST, _MARS_AXIS),
        setting=_setting(eccentricity=0.0934, tilt_deg=25.192, perihelion_deg=251.0),
    ),
)
