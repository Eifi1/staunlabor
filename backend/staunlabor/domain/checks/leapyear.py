"""The leap year's checks: a century without leap days, the day the Julian calendar gains, the ten days of 1582, the Gregorian
calendar against the mean year and against the spring's, and when Christmas would reach the summer.

The expected values are the sources' own or worked out here from their numbers, not by the engine's functions."""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import leap_year as engine

_NAVY = "https://aa.usno.navy.mil/faq/leap_years"
_CITE_NAVY = "US Naval Observatory, Astronomical Applications, “Leap Years”"
_GREGORIAN = "https://en.wikipedia.org/wiki/Gregorian_calendar"

_CENTURY = Source(
    cite=_CITE_NAVY,
    url=_NAVY,
    quote="If the calendar year always consisted of 365 days, it would be short of the tropical year by about 0.2422 days "
    "every year. Over a century, the calendar and the seasons would depart by about 24 days",
)
_JULIAN = Source(
    cite="Wikipedia, “Julian calendar”",
    url="https://en.wikipedia.org/wiki/Julian_calendar",
    quote="That is more than the actual solar year value of approximately 365.2422 days (the current value, which varies), "
    "which means the Julian calendar gains one day every 128 years.",
)
_REFORM = Source(
    cite="Wikipedia, “Gregorian calendar”, §Gregorian reform",
    url=_GREGORIAN,
    quote="At the time of Gregory's reform, there had already been a drift of 10 days since the Council of Nicaea, resulting "
    "in the vernal equinox falling on 10 or 11 March instead of the ecclesiastically fixed date of 21 March",
)
_LONG = Source(
    cite=_CITE_NAVY,
    url=_NAVY,
    quote="Thus, the average Gregorian calendar year is 365.2425 days in length. … It will take about 3300 years before the "
    "Gregorian calendar is as much as one day out of step with the seasons.",
)
_MARCH = Source(
    cite="Wikipedia, “Gregorian calendar”, §Accuracy (after Meeus and Savoie 1992)",
    url=_GREGORIAN,
    quote="using the average interval between vernal equinoxes near 2000 of 365.24237 days implies an error closer to 1 day "
    "every 7,700 years",
)
_SEASONS = Source(
    cite="Wikipedia, “Season”, §Astronomical",
    url="https://en.wikipedia.org/wiki/Season",
    quote="From the March equinox it currently takes 92.75 days until the June solstice, then 93.65 days until the September "
    "equinox",
)


def _page(rule: str, from_year: int, years: int, year_days: float = 365.2422) -> engine.CalendarFigures:
    return engine.figures(engine.Calendar(rule=rule, from_year=from_year, years=years, year_days=year_days))


CASES: tuple[Case, ...] = (
    Case(
        key="century",
        unit="d",
        expected=lambda: 24.0,
        # The page 24.22.
        measured=lambda: _page("none", 2000, 100).drift_days,
        # The source gives whole days.
        tolerance=0.01,
        sources=(_CENTURY,),
        setting={"rule": "none", "from_year": 2000, "years": 100, "year_days": 365.2422},
    ),
    Case(
        key="julian",
        unit="a",
        expected=lambda: 128.0,
        # The page 128.2.
        measured=lambda: _page("julian", 2000, 128).years_a_day or math.nan,
        # The source gives whole years.
        tolerance=0.002,
        sources=(_JULIAN,),
        setting={"rule": "julian", "from_year": 2000, "years": 128, "year_days": 365.2422},
    ),
    Case(
        key="reform",
        unit="d",
        expected=lambda: 10.0,
        # The page 9.55: 1257 years with 314 leap days.
        measured=lambda: -_page("julian", 325, 1257).drift_days,
        # The source gives whole days, as the reform had to.
        tolerance=0.05,
        sources=(_REFORM,),
        setting={"rule": "julian", "from_year": 325, "years": 1257, "year_days": 365.2422},
    ),
    Case(
        key="gregorian",
        unit="a",
        expected=lambda: 3300.0,
        # The page 3333.
        measured=lambda: _page("gregorian", 2000, 3300).years_a_day or math.nan,
        # The source gives two digits.
        tolerance=0.011,
        sources=(_LONG,),
        setting={"rule": "gregorian", "from_year": 2000, "years": 3300, "year_days": 365.2422},
    ),
    Case(
        key="march",
        unit="a",
        expected=lambda: 7700.0,
        # The page 7692.
        measured=lambda: _page("gregorian", 2000, 400, 365.24237).years_a_day or math.nan,
        # The source gives two digits.
        tolerance=0.002,
        sources=(_MARCH,),
        setting={"rule": "gregorian", "from_year": 2000, "years": 400, "year_days": 365.24237},
    ),
    Case(
        key="christmas",
        unit="d",
        # 279 days from 21 March to 25 December, less 383 times 0.2422: 186.24, just before the autumn at 186.40.
        expected=lambda: 279 - 383 * 0.2422,
        measured=lambda: _page("none", 2000, 383).christmas_days,
        # The same sum in another order.
        tolerance=1e-9,
        sources=(_CENTURY, _SEASONS),
        derived=True,
        setting={"rule": "none", "from_year": 2000, "years": 383, "year_days": 365.2422},
    ),
)
