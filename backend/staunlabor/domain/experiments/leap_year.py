"""The day that comes every four years (the page ``leapyear``): the seasons need 365.2422 days for their round, a calendar
can only count whole ones, and a leap day now and then makes up for the rest.

**The model.** The seasons come round every ``T`` days (:attr:`Calendar.year_days`), the mean tropical year, "approximately
365.2422 days" (US Naval Observatory, "Leap Years"). A calendar's year has 365 days, and 366 when its rule says so. From
21 March of one year to 21 March ``n`` years later the calendar counts ``365·n + L`` days, ``L`` the leap days between; the
seasons need ``n·T``. The difference, :func:`drift_days`, is how much later by the calendar spring begins; the start is
taken as noon on 21 March. Without leap days it is 0.2422 days more every year, 24 in a century, as the Observatory reckons.

**The rules** (:data:`RULES`). None; every fourth year (Julian, mean year 365.25); every fourth but of the full centuries
only every fourth (Gregorian, 97 leap days in 400 years, mean year 365.2425); and one's own, ``leap`` leap days in ``cycle``
years, spread as evenly as whole years allow, counted from the start.

**The seasons** (:data:`SEASON_DAYS`) have today's lengths (Wikipedia, "Season"), northern names, and tell in which of them
25 December falls.

**Left out.** The year is not constant: from March equinox to March equinox it is 365.24237 days at present, between other
seasons a little different (Meeus and Savoie 1992, as Wikipedia's "Tropical year" quotes them), the tropical year shortens
and the days grow longer. Over thousands of years the model's drift is an estimate. The other planets' small pulls, by which
a single equinox comes minutes early or late, are left out too, as is every other thing a calendar keeps (the Moon, Easter,
the week)."""

from __future__ import annotations

import math
from dataclasses import dataclass

#: How a calendar decides on its leap years.
RULES = ("none", "julian", "gregorian", "own")

#: Spring, summer, autumn, winter, days, from the March equinox (Wikipedia, "Season"); winter lasts till the round is over.
SEASONS = ("spring", "summer", "autumn", "winter")
SEASON_DAYS = (92.75, 93.65, 89.85)

#: The months' lengths in a plain year, from March on.
MONTH_DAYS = (31, 30, 31, 30, 31, 31, 30, 31, 30, 31, 31, 28)
#: The day of March on which spring begins at the start, and the days from then to 25 December.
START_DAY = 21
CHRISTMAS_DAYS = 279

#: What may be set: the start year, the years gone by, the seasons' round, days, and the own rule.
FROM_YEAR = (1, 3000)
YEARS = (0, 4000)
YEAR_DAYS = (365.2, 365.3)
CYCLE = (1, 400)

#: A mean year this close to the seasons' counts as the same, days.
SAME = 1e-9


@dataclass(frozen=True)
class Calendar:
    #: Which rule, one of :data:`RULES`.
    rule: str = "none"
    #: The year in which spring begins on 21 March, and the whole years gone by since.
    from_year: int = 2000
    years: int = 0
    #: T: the time the seasons need for one round, days.
    year_days: float = 365.2422
    #: The own rule: so many leap days in so many years.
    leap: int = 8
    cycle: int = 33

    def __post_init__(self) -> None:
        if self.rule not in RULES:
            raise ValueError(f"the rule is one of {', '.join(RULES)}")
        for name, value, (low, high) in (
            ("start year", self.from_year, FROM_YEAR),
            ("number of years", self.years, YEARS),
            ("cycle", self.cycle, CYCLE),
            ("number of leap days", self.leap, (0, self.cycle)),
        ):
            if not (low <= value <= high and value == int(value)):
                raise ValueError(f"the {name} is a whole number, {low} to {high}")
        if not (YEAR_DAYS[0] <= self.year_days <= YEAR_DAYS[1]):
            raise ValueError(f"the seasons' year is {YEAR_DAYS[0]} to {YEAR_DAYS[1]} days")


def leap_days(calendar: Calendar, years: int) -> int:
    """L: the leap days between 21 March of the start year and the same date so many years later."""
    first, last = calendar.from_year, calendar.from_year + years
    if calendar.rule == "none":
        return 0
    if calendar.rule == "own":
        return years * calendar.leap // calendar.cycle
    fourth = last // 4 - first // 4
    if calendar.rule == "julian":
        return fourth
    return fourth - (last // 100 - first // 100) + (last // 400 - first // 400)


def mean_year_days(calendar: Calendar) -> float:
    """The calendar year's average length over its rule's whole cycle, days."""
    shares = {"none": 0.0, "julian": 1 / 4, "gregorian": 97 / 400, "own": calendar.leap / calendar.cycle}
    return 365 + shares[calendar.rule]


def drift_days(calendar: Calendar, years: int) -> float:
    """How many days later by the calendar spring begins after so many years; earlier is negative."""
    return years * (calendar.year_days - 365) - leap_days(calendar, years)


def date_of(days: int) -> tuple[int, int]:
    """Month and day of the date so many days after 21 March, in a year without a leap day."""
    left = (days + START_DAY - 1) % 365
    month = 0
    while left >= MONTH_DAYS[month]:
        left -= MONTH_DAYS[month]
        month += 1
    return (month + 2) % 12 + 1, left + 1


def season_of(days: float) -> str:
    """The northern season so many days after the March equinox, from 0 up to a whole round."""
    end = 0.0
    for name, length in zip(SEASONS, SEASON_DAYS, strict=False):
        end += length
        if days < end:
            return name
    return SEASONS[-1]


@dataclass(frozen=True)
class CalendarFigures:
    #: The leap days so far.
    leap_days: int
    #: The calendar's average year, days.
    mean_days: float
    #: How much later spring begins by the calendar than at the start, days; and what a century adds on average.
    drift_days: float
    century_days: float
    #: After how many years, on average, calendar and seasons are a day apart; none where they never are.
    years_a_day: float | None
    #: The date on which spring begins.
    month: int
    day: int
    #: 25 December: so many days after the March equinox before it, and the season it falls in.
    christmas_days: float
    christmas: str


def figures(calendar: Calendar) -> CalendarFigures:
    """The page's numbers for ``calendar`` after its years."""
    mean = mean_year_days(calendar)
    drift = drift_days(calendar, calendar.years)
    miss = calendar.year_days - mean
    month, day = date_of(math.floor(0.5 + drift))
    christmas = (CHRISTMAS_DAYS - drift) % calendar.year_days
    return CalendarFigures(
        leap_days=leap_days(calendar, calendar.years),
        mean_days=mean,
        drift_days=drift,
        century_days=100 * miss,
        years_a_day=1 / abs(miss) if abs(miss) > SAME else None,
        month=month,
        day=day,
        christmas_days=christmas,
        christmas=season_of(christmas),
    )
