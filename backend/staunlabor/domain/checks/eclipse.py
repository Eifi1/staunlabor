"""Not an eclipse every month, checked: how many of the century's new moons
bring one, the hour and the kind of the one of 2 August 2027 and how far that
of 12 August 2026 passed from the earth's middle, all against NASA's catalogue
(Espenak); the time from one eclipse season to the next, against its 173.3
days; the saros, against the catalogue's two eclipses 18 years apart; and a
path without a tilt, one eclipse for every new moon (derived).

NASA's catalogue was reckoned by other means (the VSOP87 and ELP2000 theories)
than the page's short series, so the two agree only if the series are right. The
series were read in Sonia Keys's open transcription of Meeus's chapters, not in
the book. There is no time loop; what is measured is the engine's
:func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

from datetime import datetime

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import eclipse_seasons as engine

_URL_CATALOGUE = "https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html"
_URL_PERIODS = "https://eclipse.gsfc.nasa.gov/SEsaros/SEperiodicity.html"

_CENTURY = Source(
    cite="F. Espenak, “Five Millennium Catalog of Solar Eclipses: 2001 to 2100”, NASA GSFC, §Statistics",
    url=_URL_CATALOGUE,
    quote="During the 21st century CE, Earth will experience 224 solar eclipses.",
)
_ROW_2027 = Source(
    cite="F. Espenak, “Five Millennium Catalog of Solar Eclipses: 2001 to 2100”, NASA GSFC, no. 09568 (date, "
    "terrestrial time of greatest eclipse, ΔT, lunation, saros, type, gamma, magnitude)",
    url=_URL_CATALOGUE,
    quote="09568 2027 Aug 02 10:07:50 76 341 136 T nn 0.1421 1.0790 26N 33E 82 258 06m23s",
)
_ROW_2026 = Source(
    cite="F. Espenak, “Five Millennium Catalog of Solar Eclipses: 2001 to 2100”, NASA GSFC (columns as above)",
    url=_URL_CATALOGUE,
    quote="09566 2026 Aug 12 17:47:06 75 329 126 T -p 0.8977 1.0386 65N 25W 26 294 02m18s",
)
_ROW_2045 = Source(
    cite="F. Espenak, “Five Millennium Catalog of Solar Eclipses: 2001 to 2100”, NASA GSFC (columns as above)",
    url=_URL_CATALOGUE,
    quote="09608 2045 Aug 12 17:42:39 89 564 136 T -n 0.2116 1.0774 26N 79W 78 256 06m06s",
)
_SEASONS = Source(
    cite="F. Espenak, “Periodicity of Solar Eclipses”, NASA GSFC, §1.1 Eclipse Seasons",
    url=_URL_PERIODS,
    quote="The mid-point of each eclipse season is separated by 173.3 days which is the mean time for the Sun to "
    "travel from one node to the next.",
)
_SAROS = Source(
    cite="F. Espenak, “Periodicity of Solar Eclipses”, NASA GSFC, §1.4 Saros",
    url=_URL_PERIODS,
    quote="With a period of approximately 6,585.32 days (~18 years 11 days 8 hours), the Saros is valuable tool in "
    "investigating the periodicity and recurrence of eclipses.",
)
_MONTH = Source(
    cite="F. Espenak, “Periodicity of Solar Eclipses”, NASA GSFC, §1.4 Saros",
    url=_URL_PERIODS,
    quote="Synodic Month (New Moon to New Moon) = 29.530589 days = 29d 12h 44m 03s",
)
_NO_TILT = Source(
    cite="Wikipedia, “Solar eclipse”, the introduction",
    url="https://en.wikipedia.org/wiki/Solar_eclipse",
    quote="If the Moon were in a perfectly circular orbit and in the same orbital plane as Earth, there would be total "
    "solar eclipses at every new moon. Instead, because the Moon's orbit is tilted at about 5 degrees to Earth's "
    "orbit, its shadow usually misses Earth.",
)
_KEYS = Source(
    cite="S. Keys, “meeus”, v3/eclipse/eclipse.go, after J. Meeus, Astronomical Algorithms, chapter 54",
    url="https://github.com/soniakeys/meeus/blob/master/v3/eclipse/eclipse.go",
    quote="γ is the distance from the eclipse shadow center to the Earth center at time jmax. … γ, u, and p are in "
    "units of equatorial Earth radii.",
)

#: The catalogue's two eclipses of saros 136, terrestrial time, and the first one's hour of the day.
_FIRST = datetime(2027, 8, 2, 10, 7, 50)  # noqa: DTZ001
_SECOND = datetime(2045, 8, 12, 17, 42, 39)  # noqa: DTZ001
#: The days from 1 January 2001 to 31 December 2100, and NASA's synodic month.
_CENTURY_D = 36524.0
_MONTH_D = 29.530589

_MOON_2026 = 329
_MOON_2027 = 341
_MOON_2045 = _MOON_2027 + 223


def _setting(moon: int = 334, tilt_deg: float = 5.145) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the new moon by Meeus's count (334: 7 January 2027) and the tilt."""
    return {"moon": moon, "tilt_deg": tilt_deg}


def _page(moon: int = 334, tilt_deg: float = 5.145) -> engine.EclipseFigures:
    return engine.figures(engine.Setup(moon, tilt_deg))


def _saros_d() -> float:
    return _page(_MOON_2045).passing.jde - _page(_MOON_2027).passing.jde


def _hour_2027() -> float:
    """The hour of the day, counted from 2 August 2027, 0 h: another day would be off by 24."""
    midnight = 2461619.5
    return (_page(_MOON_2027).passing.jde - midnight) * 24


CASES: tuple[Case, ...] = (
    Case(
        key="century",
        unit="",
        expected=lambda: 224.0,
        measured=lambda: float(_page().century_count),
        # A count.
        tolerance=0.0,
        sources=(_CENTURY, _KEYS),
        setting=_setting(),
    ),
    Case(
        key="hour",
        unit="h",
        # 10:07:50 terrestrial time.
        expected=lambda: _FIRST.hour + _FIRST.minute / 60 + _FIRST.second / 3600,
        measured=_hour_2027,
        # 1.2 minutes, the most by which the page's series miss the catalogue in the century.
        tolerance=0.002,
        sources=(_ROW_2027, _KEYS),
        setting=_setting(_MOON_2027),
    ),
    Case(
        key="distance",
        unit="",
        expected=lambda: 0.8977,
        measured=lambda: _page(_MOON_2026).passing.gamma,
        # The short series are good to 0.0027 earth radii in the century: 0.3 % here.
        tolerance=0.003,
        sources=(_ROW_2026, _KEYS),
        setting=_setting(_MOON_2026),
    ),
    Case(
        key="season",
        unit="d",
        expected=lambda: 173.3,
        measured=engine.season_d,
        # One decimal: 0.05 days are 0.03 %.
        tolerance=3e-4,
        sources=(_SEASONS,),
        setting=_setting(),
    ),
    Case(
        key="saros",
        unit="d",
        # From 2 August 2027, 10:07:50, to 12 August 2045, 17:42:39.
        expected=lambda: (_SECOND - _FIRST).total_seconds() / 86400,
        measured=_saros_d,
        # Two times, each good to 1.2 minutes: 0.0016 days of 6585.
        tolerance=3e-7,
        sources=(_ROW_2027, _ROW_2045, _SAROS),
        setting=_setting(_MOON_2045),
    ),
    Case(
        key="flat",
        unit="",
        # The century's days over NASA's month: 1236.8 new moons, each with its eclipse.
        expected=lambda: _CENTURY_D / _MONTH_D,
        measured=lambda: float(_page(tilt_deg=0.0).century_count),
        # Up to one new moon more or fewer, by where the century begins in the month.
        tolerance=0.001,
        sources=(_NO_TILT, _MONTH),
        setting=_setting(tilt_deg=0.0),
        derived=True,
    ),
)
