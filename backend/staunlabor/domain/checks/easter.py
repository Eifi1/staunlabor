"""Easter's checks: the Navy's worked year, its full moon of 1962, the year the sky was four weeks ahead, the latest date, the
commonest one, and the moon that comes back after nineteen years.

The expected values are the sources' own or worked out here from their formula, not by the engine's functions."""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import computus as engine

_NAVY = "https://aa.usno.navy.mil/faq/easter"
_CITE_NAVY = "US Naval Observatory, Astronomical Applications, “The Date of Easter”"
_SKY = "https://webspace.science.uu.nl/~gent0113/easter/easter_text3a.htm"
_FREQUENCY = "https://webspace.science.uu.nl/~gent0113/easter/easter_text2c.htm"

_WORKED = Source(
    cite=_CITE_NAVY,
    url=_NAVY,
    quote="For example, using the year 2010, … resulting in Easter on April 4, 2010.",
)
_MOON_1962 = Source(
    cite=_CITE_NAVY,
    url=_NAVY,
    quote="For example, in 1962 the astronomical full moon occurred on March 21, UTC=7h 55m",
)
_APART = Source(
    cite="R. H. van Gent, Utrecht University, “Astronomical and Gregorian Easter Sunday” (after Meeus 1997 and 2009)",
    url=_SKY,
    quote="2019 24 March 21 April 6 +4",
)
_LATEST = Source(
    cite="R. H. van Gent, Utrecht University, “Astronomical and Gregorian Easter Sunday”",
    url=_SKY,
    quote="The latest possible date for Easter Sunday is 25 April, which can only occur when the Easter Full Moon falls on "
    "Sunday 18 April. … 2038 28 March 25 April 6 +4",
)
_COMMONEST = Source(
    cite="R. H. van Gent, Utrecht University, “Frequency of Occurrences of the Date of Easter over one Complete Gregorian "
    "Easter Cycle”",
    url=_FREQUENCY,
    quote="The last two columns give the number of occurrences during a Gregorian Paschal Cycle of 5 700 000 years, the "
    "period after which the dates of Easter Sunday repeat in exactly the same sequence. … 19 April 1609, 1615, … 2989 "
    "220 400 3.867",
)
_GAUSS = Source(
    cite="Wikipedia, “Date of Easter”, §Gauss's Easter algorithm",
    url="https://en.wikipedia.org/wiki/Date_of_Easter",
    quote="a = year % 19 … k = year // 100 … p = (13 + 8 * k) // 25 … q = k // 4 … M = (15 - p + k - q) % 30 … "
    "d = (19 * a + M) % 30",
)


def _page(year: int) -> engine.EasterFigures:
    return engine.figures(engine.Easter(year=year))


CASES: tuple[Case, ...] = (
    Case(
        key="worked",
        unit="d",
        # 4 April is the 14th day after 21 March.
        expected=lambda: 14.0,
        measured=lambda: float(_page(2010).easter_day),
        tolerance=1e-9,
        sources=(_WORKED,),
        setting={"year": 2010},
    ),
    Case(
        key="moon",
        unit="h",
        expected=lambda: 7 + 55 / 60,
        # The page 7.92 h, within a minute or two of the source.
        measured=lambda: 24 * _page(1962).sky_moon,
        # The series is good to a few minutes, the source to one.
        tolerance=0.01,
        sources=(_MOON_1962,),
        setting={"year": 1962},
    ),
    Case(
        key="apart",
        unit="",
        expected=lambda: 4.0,
        measured=lambda: float(_page(2019).weeks_apart),
        tolerance=1e-9,
        sources=(_APART,),
        setting={"year": 2019},
    ),
    Case(
        key="latest",
        unit="d",
        # 25 April is the 35th day after 21 March.
        expected=lambda: 35.0,
        measured=lambda: float(_page(2038).easter_day),
        tolerance=1e-9,
        sources=(_LATEST,),
        setting={"year": 2038},
    ),
    Case(
        key="commonest",
        unit="",
        expected=lambda: 220_400.0,
        # 19 April, as in 2071.
        measured=lambda: float(_page(2071).often),
        tolerance=1e-9,
        sources=(_COMMONEST,),
        setting={"year": 2071},
    ),
    Case(
        key="again",
        unit="d",
        # 2046 as 2027: a = 13, M = (15 − 6 + 20 − 5) mod 30 = 24, (247 + 24) mod 30 = 1, so 22 March.
        expected=lambda: float((19 * 13 + 24) % 30),
        measured=lambda: float(_page(2046).moon_day),
        tolerance=1e-9,
        sources=(_GAUSS,),
        derived=True,
        setting={"year": 2046},
    ),
)
