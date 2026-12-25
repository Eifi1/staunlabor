"""When Easter is (the page ``easter``): the first Sunday after the first full moon of spring, by the Gregorian calendar's
rule and, beside it, by the real sun and moon.

**The rule** (:func:`rule_moon`, :func:`rule_easter`). "The vernal equinox occurs on March 21", the full moon is a tabular
one, "and Easter falls on the first Sunday following the first ecclesiastical full moon that occurs on or after the day of
the vernal equinox" (US Naval Observatory, "The Date of Easter"). Days are counted from 21 March, which is 0; the
earliest Easter, 22 March, is 1 and the latest, 25 April, 35. The full moon is Gauss's ``d = (19·a + M) mod 30``, ``a`` the
year's place in the 19-year cycle: the moon comes 11 days earlier each year, or 19 later. ``M`` stands still through a
century: a leap day left out moves it on, and eight times in 2500 years the moon's own correction moves it back (Wikipedia,
"Date of Easter", Gauss's algorithm). A 29 becomes a 28, and a 28 a 27 in the cycle's later years (``a`` > 10), so that the
full moon falls on 18 April at the latest.

**The sky** (:func:`sky_moon`, :func:`sky_equinox`). The time of a true full moon is the mean one with fourteen periodic
corrections, after Meeus's older series as John Walker's Moontool has it (Fourmilab, public domain, ``truephase``). The
March equinox is taken every 365.24237 days (Meeus and Savoie 1992, as Wikipedia quotes them) from the one of 20 March 2000,
7:35 (US Naval Observatory). The day is the one of Greenwich. Easter by the sky is the Sunday after the day of the first full
moon after the equinox.

**Every date's share** (:func:`often`). The dates repeat after 5 700 000 years (Wikipedia). As 19 divides 300 000 without
sharing a factor with what a century's ``M`` and weekdays depend on, every place in the cycle meets every year of 300 000
once, so they are counted by the centuries' kinds, not year by year.

**Left out.** The clocks' drift against the Earth's turning (some minutes, twenty by 2500); the other planets' small pulls on
the equinox (up to half an hour). Other churches' reckoning (many Eastern churches keep the Julian calendar's
tables), local time, and every rule there was before 1583."""

from __future__ import annotations

import math
from collections import Counter
from dataclasses import dataclass
from datetime import date
from functools import cache

#: The years the page reckons: the first Easter by the Gregorian rule to 2500, where the sources' list ends.
YEARS = (1583, 2500)
#: The moon's and the calendar's common cycle, years.
CYCLE = 19
#: The dates come round after so many years; the centuries' kinds after so many centuries.
ROUND_YEARS = 5_700_000
ROUND_CENTURIES = 3000

#: The mean month, days, and the mean new moon it is counted from (1900), a Julian day (Moontool's ``truephase``).
MONTH_D = 29.53058868
FIRST_NEW_MOON = 2415020.75933
#: The March equinox of 2000, 20 March 7:35, a Julian day, and the mean time to the next, days.
EQUINOX_2000 = 2451623.5 + (7 + 35 / 60) / 24
SPRING_YEAR_D = 365.24237
#: The Julian day at 0 h less Python's day number.
JULIAN_DAY_0 = 1721424.5


@dataclass(frozen=True)
class Easter:
    #: The year whose Easter is asked for.
    year: int = 2027

    def __post_init__(self) -> None:
        if not (YEARS[0] <= self.year <= YEARS[1] and self.year == int(self.year)):
            raise ValueError(f"the year is a whole number, {YEARS[0]} to {YEARS[1]}")


def _start(year: int) -> int:
    """The day number of 21 March; a number that seven divides is a Sunday."""
    return date(year, 3, 21).toordinal()


def _sunday_after(year: int, day: int) -> int:
    """The first Sunday after the day so many days after 21 March, counted the same way."""
    return day + 7 - (_start(year) + day) % 7


def century_shift(year: int) -> int:
    """M: where the cycle's full moons stand in this century, days."""
    century = year // 100
    return (15 + century - century // 4 - (8 * century + 13) // 25) % 30


def rule_moon(year: int) -> int:
    """d: the rule's first full moon of spring, days after 21 March, 0 to 28."""
    place = year % CYCLE
    day = (CYCLE * place + century_shift(year)) % 30
    late = day == 29 or (day == 28 and place > 10)
    return day - 1 if late else day


def rule_easter(year: int) -> int:
    """Easter by the rule, days after 21 March, 1 to 35."""
    return _sunday_after(year, rule_moon(year))


def _sin(degrees: float) -> float:
    return math.sin(math.radians(degrees))


def _full_moon(count: int) -> float:
    """The true full moon after the mean new moon number ``count``, a Julian day."""
    k = count + 0.5
    t = k / 1236.85
    sun = 359.2242 + 29.10535608 * k - 0.0000333 * t**2 - 0.00000347 * t**3
    moon = 306.0253 + 385.81691806 * k + 0.0107306 * t**2 + 0.00001236 * t**3
    node = 21.2964 + 390.67050646 * k - 0.0016528 * t**2 - 0.00000239 * t**3
    mean = FIRST_NEW_MOON + MONTH_D * k + 0.0001178 * t**2 - 0.000000155 * t**3
    return (
        mean
        + 0.00033 * _sin(166.56 + 132.87 * t - 0.009173 * t**2)
        + (0.1734 - 0.000393 * t) * _sin(sun)
        + 0.0021 * _sin(2 * sun)
        - 0.4068 * _sin(moon)
        + 0.0161 * _sin(2 * moon)
        - 0.0004 * _sin(3 * moon)
        + 0.0104 * _sin(2 * node)
        - 0.0051 * _sin(sun + moon)
        - 0.0074 * _sin(sun - moon)
        + 0.0004 * _sin(2 * node + sun)
        - 0.0004 * _sin(2 * node - sun)
        - 0.0006 * _sin(2 * node + moon)
        + 0.0010 * _sin(2 * node - moon)
        + 0.0005 * _sin(sun + 2 * moon)
    )


def sky_equinox(year: int) -> float:
    """The March equinox, days after the beginning of 21 March at Greenwich; before it is negative."""
    return EQUINOX_2000 + SPRING_YEAR_D * (year - 2000) - _start(year) - JULIAN_DAY_0


def sky_moon(year: int) -> float:
    """The first true full moon after the equinox, days after the beginning of 21 March at Greenwich."""
    zero = _start(year) + JULIAN_DAY_0
    spring = zero + sky_equinox(year)
    count = math.floor((spring - FIRST_NEW_MOON) / MONTH_D) - 2
    while _full_moon(count) <= spring:
        count += 1
    return _full_moon(count) - zero


def sky_easter(year: int) -> int:
    """Easter by the sky, days after 21 March."""
    return _sunday_after(year, math.floor(sky_moon(year)))


def next_apart(year: int) -> int:
    """The next year in which rule and sky have Easter on two dates; after the last such year the first."""
    found = year
    while True:
        found = found + 1 if found < YEARS[1] else YEARS[0]
        if rule_easter(found) != sky_easter(found):
            return found


@dataclass(frozen=True)
class CycleYear:
    #: A year of the 19-year cycle, the rule's full moon and its Easter, days after 21 March.
    year: int
    moon_day: int
    easter_day: int


def cycle(year: int) -> tuple[CycleYear, ...]:
    """The 19-year cycle ``year`` stands in, without the years before the rule."""
    first = year - year % CYCLE
    years = range(max(first, YEARS[0]), first + CYCLE)
    return tuple(CycleYear(y, rule_moon(y), rule_easter(y)) for y in years)


@cache
def often() -> tuple[int, ...]:
    """In how many of the 5 700 000 years Easter falls on each of the 35 dates, 22 March first."""
    kinds = Counter((century_shift(100 * c), c % 4) for c in range(ROUND_CENTURIES))
    counts = [0] * 35
    for (shift, leap), centuries in kinds.items():
        for year in range(100):
            # A year of this kind of century: the weekdays come round after 400 years.
            start = _start(2000 + 100 * leap + year)
            for place in range(CYCLE):
                day = (CYCLE * place + shift) % 30
                day -= day == 29 or (day == 28 and place > 10)
                counts[day + 6 - (start + day) % 7] += centuries
    return tuple(counts)


@dataclass(frozen=True)
class EasterFigures:
    #: The year's place in the cycle, 0 to 18, and the century's shift, days.
    place: int
    shift: int
    #: The rule's full moon and Easter, days after 21 March, and the days between them.
    moon_day: int
    easter_day: int
    wait_days: int
    #: The equinox and the true full moon, days after the beginning of 21 March at Greenwich, and Easter by them.
    sky_equinox: float
    sky_moon: float
    sky_easter: int
    #: By how many weeks the rule's Easter is later than the sky's.
    weeks_apart: int
    #: In how many years of the full round Easter falls on this date, and the share, %.
    often: int
    share_percent: float


def figures(easter: Easter) -> EasterFigures:
    """The page's numbers for the year."""
    year = easter.year
    moon, sunday, sky = rule_moon(year), rule_easter(year), sky_easter(year)
    count = often()[sunday - 1]
    return EasterFigures(
        place=year % CYCLE,
        shift=century_shift(year),
        moon_day=moon,
        easter_day=sunday,
        wait_days=sunday - moon,
        sky_equinox=sky_equinox(year),
        sky_moon=sky_moon(year),
        sky_easter=sky,
        weeks_apart=(sunday - sky) // 7,
        often=count,
        share_percent=100 * count / ROUND_YEARS,
    )
