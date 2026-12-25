"""The leap year (``leapyear``): the engine's rules against Python's own calendar, and every figure the page's words state."""

from __future__ import annotations

import math
from calendar import isleap
from dataclasses import replace
from datetime import date

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.leap_year import (
    RULES,
    SEASON_DAYS,
    Calendar,
    date_of,
    drift_days,
    figures,
    leap_days,
    mean_year_days,
    season_of,
)

PAGE = Calendar()
JULIAN = Calendar(rule="julian")
GREGORIAN = Calendar(rule="gregorian")


def test_the_gregorian_rule_is_pythons_calendar() -> None:
    for first in (1582, 1899, 1900, 2000, 2096, 2399):
        start = replace(GREGORIAN, from_year=first)
        for years in (0, 1, 4, 100, 101, 400, 1000):
            days = (date(first + years, 3, 21) - date(first, 3, 21)).days
            assert 365 * years + leap_days(start, years) == days
            assert leap_days(start, years) == sum(isleap(y) for y in range(first + 1, first + years + 1))


def test_a_rule_keeps_its_average_over_its_whole_cycle() -> None:
    own = Calendar(rule="own")
    for calendar, cycle, leaps in ((PAGE, 1, 0), (JULIAN, 4, 1), (GREGORIAN, 400, 97), (own, 33, 8)):
        assert leap_days(calendar, cycle) == leaps
        assert mean_year_days(calendar) == pytest.approx(365 + leaps / cycle, abs=1e-12)
    # 146 097 days, as the text has them.
    assert 365 * 400 + leap_days(GREGORIAN, 400) == 146_097


def test_an_own_rule_spreads_its_leap_days_evenly() -> None:
    own = Calendar(rule="own")
    leap = [n for n in range(1, 34) if leap_days(own, n) > leap_days(own, n - 1)]
    assert leap == [5, 9, 13, 17, 21, 25, 29, 33]


def test_dates_are_counted_from_the_21st_of_march() -> None:
    assert date_of(0) == (3, 21)
    assert date_of(279) == (12, 25)
    assert date_of(-21) == (2, 28)
    for days in range(-400, 800):
        day = date.fromordinal(date(2001, 3, 21).toordinal() + days % 365)
        assert date_of(days) == (day.month, day.day)


def test_the_seasons_follow_one_another() -> None:
    names = [season_of(d) for d in (0.0, 92.74, 92.75, 186.39, 186.41, 276.24, 276.26, 365.2)]
    assert names == ["spring", "spring", "summer", "summer", "autumn", "autumn", "winter", "winter"]
    # Today's lengths: with winter's 88.99 days they make up the year.
    assert sum(SEASON_DAYS) + 88.99 == pytest.approx(365.24, abs=0.005)


def test_what_is_left_over_a_year() -> None:
    # "0.2422 days, 5 hours and 49 minutes"; "a century: 24 days"; "a day after four years and a little".
    assert pytest.approx(5 + 49 / 60, abs=0.01) == 0.2422 * 24
    a_year, a_century = figures(replace(PAGE, years=1)), figures(replace(PAGE, years=100))
    assert a_year.drift_days == pytest.approx(0.2422, abs=1e-9)
    assert round(a_century.drift_days) == round(a_century.century_days) == 24
    assert (a_century.month, a_century.day) == (4, 14)
    assert a_year.years_a_day == pytest.approx(4.13, abs=0.005)


def test_without_leap_days_christmas_wanders_backwards_through_the_seasons() -> None:
    seen = [figures(replace(PAGE, years=n)).christmas for n in range(1521)]
    changes = [(n, seen[n]) for n in range(1, len(seen)) if seen[n] != seen[n - 1]]
    assert changes == [(12, "autumn"), (383, "summer"), (769, "spring"), (1152, "winter"), (1520, "autumn")]
    # "Once round after 1508 years."
    assert pytest.approx(1508, abs=0.5) == 365.2422 / 0.2422
    # The preview starts after 340 years, Christmas in autumn.
    assert seen[340] == "autumn"


def test_the_julian_calendar_gains_a_day_in_128_years_and_ten_by_1582() -> None:
    f = figures(replace(JULIAN, from_year=325, years=1257))
    assert f.leap_days == 314
    # "The model comes to 9.6"; "spring began on 11 March".
    assert f.drift_days == pytest.approx(-9.55, abs=0.01)
    assert f"{-f.drift_days:.1f}" == "9.6"
    assert (f.month, f.day) == (3, 11)
    assert f.years_a_day == pytest.approx(128.2, abs=0.05)
    # "11 minutes and 14 seconds too long", "three days in 400 years".
    assert pytest.approx(11 + 14 / 60, abs=0.01) == (365.25 - 365.2422) * 1440
    assert -4 * f.century_days == pytest.approx(3.12, abs=0.001)
    # Thursday 4 October, Julian, was followed by Friday 15 October 1582: ten dates left out.
    assert (date(1582, 10, 15).weekday(), 15 - 4 - 1) == (4, 10)


def test_the_gregorian_calendar_wavers_but_keeps_its_place() -> None:
    f = figures(replace(GREGORIAN, years=400))
    assert f.drift_days == pytest.approx(-0.12, abs=1e-6)
    assert f.years_a_day == pytest.approx(3333, abs=0.5)
    # "26 seconds too long."
    assert pytest.approx(26, abs=0.1) == (365.2425 - 365.2422) * 86_400
    # "Within 400 years spring wavers by a good two days": from 0.75 earlier to 1.39 later.
    course = [drift_days(GREGORIAN, n) for n in range(401)]
    assert (min(course), max(course)) == pytest.approx((-0.75, 1.39), abs=0.005)
    assert 2 < max(course) - min(course) < 2.2
    # The spring's own year, 365.24237 days: a day in 7700 years, rounded as the source has it.
    march = figures(replace(GREGORIAN, year_days=365.24237)).years_a_day
    assert march is not None and round(march, -2) == 7700


def test_other_rules_come_closer_still() -> None:
    eight = figures(Calendar(rule="own", leap=8, cycle=33))
    best = figures(Calendar(rule="own", leap=31, cycle=128))
    assert eight.mean_days == pytest.approx(365.24242, abs=5e-6)
    assert eight.years_a_day == pytest.approx(4459, abs=1)
    assert best.years_a_day == pytest.approx(80_000, abs=1)
    # "No cycle of up to 128 years comes closer than 31 in 128", and 8 in 33 none up to 33.
    for cycle, leap in ((128, 31), (33, 8)):
        miss = abs(leap / cycle - 0.2422)
        assert all(abs(round(n * 0.2422) / n - 0.2422) >= miss for n in range(1, cycle + 1))


def test_a_calendar_that_fits_exactly_has_no_day_apart() -> None:
    f = figures(Calendar(rule="own", leap=1, cycle=4, year_days=365.25))
    assert f.years_a_day is None
    assert f.century_days == pytest.approx(0, abs=1e-9)


def test_every_setting_gives_finite_figures() -> None:
    for rule in RULES:
        for year_days in (365.2, 365.3):
            for years in (0, 1, 4000):
                f = figures(Calendar(rule=rule, from_year=3000, years=years, year_days=year_days))
                assert math.isfinite(f.drift_days)
                assert 0 <= f.christmas_days < year_days


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"rule": "maya"}, "the rule is one of"),
        ({"from_year": 0}, "start year"),
        ({"years": 4001}, "number of years"),
        ({"years": 1.5}, "whole number"),
        ({"years": math.nan}, "whole number"),
        ({"cycle": 0, "leap": 0}, "cycle"),
        ({"leap": 34}, "leap days"),
        ({"year_days": 366.0}, "seasons' year"),
        ({"year_days": math.nan}, "seasons' year"),
    ],
)
def test_it_refuses_what_is_no_calendar(change: dict[str, object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_checks_hold(monkeypatch: pytest.MonkeyPatch) -> None:
    from staunlabor.domain.checks import leapyear

    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"leapyear": leapyear.CASES})
    found = results("leapyear")
    assert [r.key for r in found] == ["century", "julian", "reform", "gregorian", "march", "christmas"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found if r.derived] == ["christmas"]
