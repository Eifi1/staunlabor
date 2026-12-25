"""When Easter is (``easter``): the engine's rule against the Navy's algorithm and van Gent's tables, its sky against Espenak's
full moons and the Navy's equinoxes, and every figure the page's words state."""

from __future__ import annotations

import math
from collections import Counter
from datetime import date, timedelta

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.computus import (
    MONTH_D,
    ROUND_YEARS,
    YEARS,
    Easter,
    century_shift,
    cycle,
    figures,
    next_apart,
    often,
    rule_easter,
    rule_moon,
    sky_easter,
    sky_equinox,
    sky_moon,
)

ALL = range(YEARS[0], YEARS[1] + 1)
SOLAR_YEAR_D = 365.2422

#: The years between 1583 and 2500 in which Easter by the true sun and moon, at Greenwich, is so many weeks before (+) the
#: rule's: R. H. van Gent, "Astronomical and Gregorian Easter Sunday", after Meeus.
VAN_GENT = {
    4: "1590 1685 1924 1943 1962 2019 2038 2057 2076 2095 2114 2133 2171 2190 2277 2296 2410 2429 2448 2467 2486",
    5: "1666",
    1: "1629 1700 1724 1744 1778 1798 1876 1974 2045 2069 2089 2096 2221 2316 2336 2390 2468 2488",
    -1: "1598 1609 1622 1693 1802 1818 1825 1829 1845 1900 1903 1923 1927 1954 1967 1981 2049 2106 2119 2147 2150 2170 "
    "2174 2201 2245 2299 2339 2394 2417 2421 2437 2451 2471 2491 2492 2495",
    -4: "2372",
    -5: "2353",
}
#: Three more the engine finds; Espenak's full moons (below) say the same, and Lange's list for Rome has 2152 as well.
NOT_LISTED = {1680: 1, 2152: 4, 2292: 1}

#: Full moons, universal time, from Fred Espenak's "Phases of the Moon" (astropixels.com): day of March (April: + 31), hour,
#: minute; the ones worst met before 2101, and those of the years above.
ESPENAK = {
    1674: (22, 1, 30),
    1978: (24, 16, 20),
    2019: (21, 1, 43),
    2058: (31 + 8, 22, 55),
    1680: (31 + 13, 23, 36),
    2152: (20, 22, 27),
    2292: (31 + 2, 15, 53),
}


def day(d: int) -> date:
    """The date so many days after 21 March, in a year like any other."""
    return date(2001, 3, 21) + timedelta(days=d)


def on(d: int) -> tuple[int, int]:
    return day(d).month, day(d).day


def oudin(y: int) -> tuple[int, int]:
    """The algorithm of the US Naval Observatory's page (Oudin 1940), its integer divisions as printed."""
    c = y // 100
    n = y - 19 * (y // 19)
    k = (c - 17) // 25
    i = c - c // 4 - (c - k) // 3 + 19 * n + 15
    i = i - 30 * (i // 30)
    i = i - (i // 28) * (1 - (i // 28) * (29 // (i + 1)) * ((21 - n) // 11))
    j = y + y // 4 + i + 2 - c + c // 4
    j = j - 7 * (j // 7)
    month = 3 + (i - j + 40) // 44
    return month, i - j + 28 - 31 * (month // 4)


def weeks(year: int) -> int:
    return figures(Easter(year)).weeks_apart


def test_the_rule_is_the_navys_algorithm() -> None:
    # The Navy's divisions drop the remainder towards naught, so before 1700 its k is written otherwise.
    for year in range(1700, 2501):
        assert on(rule_easter(year)) == oudin(year), year
    assert on(rule_easter(2010)) == (4, 4)


def test_easter_is_a_sunday_one_to_seven_days_after_a_full_moon_no_later_than_18_april() -> None:
    for year in ALL:
        moon, sunday = rule_moon(year), rule_easter(year)
        assert 0 <= moon <= 28
        assert 1 <= sunday - moon <= 7
        assert (date(year, 3, 21) + timedelta(days=sunday)).weekday() == 6
    assert (on(0), on(28), on(1), on(35)) == ((3, 21), (4, 18), (3, 22), (4, 25))


def test_the_full_moon_goes_back_eleven_days_or_on_nineteen() -> None:
    steps = Counter(rule_moon(y + 1) - rule_moon(y) for y in range(1900, 2199))
    assert set(steps) == {-11, 19, 18, -10}
    assert steps[-11] > 150
    # A day less at the passage from one cycle to the next, or at the edge, where 29 and 28 are moved.
    for year in range(1900, 2199):
        if rule_moon(year + 1) - rule_moon(year) in (18, -10):
            assert (year + 1) % 19 == 0 or 27 <= max(rule_moon(year), rule_moon(year + 1)) <= 28


def test_the_centurys_number_is_24_from_1900_to_2199() -> None:
    assert {century_shift(y) for y in range(1900, 2200)} == {24}
    assert century_shift(1899) != 24 != century_shift(2200)
    # Adjusted every few centuries, not in each.
    numbers = [century_shift(100 * c) for c in range(15, 26)]
    assert numbers == [22, 22, 23, 23, 24, 24, 24, 25, 26, 25, 26]
    # Eight corrections for the moon in 2500 years.
    assert (8 * 50 + 13) // 25 - (8 * 25 + 13) // 25 == 8


def test_nineteen_years_later_the_moon_is_back_and_the_sunday_is_not() -> None:
    assert rule_moon(2027) == rule_moon(2046) == 1
    assert (on(rule_easter(2027)), on(rule_easter(2046))) == ((3, 28), (3, 25))
    # 235 months are some two hours longer than 19 years: a day in about 220 years.
    longer = 235 * MONTH_D - 19 * SOLAR_YEAR_D
    assert 24 * longer == pytest.approx(2.08, abs=0.01)
    assert 19 / longer == pytest.approx(220, abs=1)
    assert (round(235 * MONTH_D, 2), round(19 * SOLAR_YEAR_D, 2)) == (6939.69, 6939.6)
    # "Twelve months 354 days, some 11 fewer than the year."
    assert math.floor(12 * MONTH_D) == 354
    assert abs(SOLAR_YEAR_D - 12 * MONTH_D - 11) < 0.2


def test_the_dates_are_counted_as_van_gent_has_them() -> None:
    counts = often()
    assert len(counts) == 35
    assert sum(counts) == ROUND_YEARS
    assert (counts[0], counts[1], counts[27], counts[28], counts[34]) == (27_550, 54_150, 197_400, 220_400, 42_000)
    assert min(counts) == counts[0]
    assert max(counts) == counts[28]
    assert round(100 * counts[0] / ROUND_YEARS, 2) == 0.48
    assert round(100 * counts[28] / ROUND_YEARS, 2) == 3.87


def test_19_april_is_so_common_because_of_the_exception_for_29() -> None:
    moved = [y for y in ALL if (19 * (y % 19) + century_shift(y)) % 30 == 29]
    assert all(rule_moon(y) == 28 for y in moved)
    # Without it the full moon of 19 April, a Sunday, would have put Easter on 26 April.
    sundays = [y for y in moved if (date(y, 4, 19)).weekday() == 6]
    assert sundays
    assert all(on(rule_easter(y)) == (4, 19) for y in sundays)


def test_when_the_earliest_and_the_latest_come() -> None:
    first = [y for y in ALL if rule_easter(y) == 1]
    last = [y for y in ALL if rule_easter(y) == 35]
    assert max(y for y in first if y < 2027) == 1818
    assert min(y for y in first if y > 2027) == 2285
    assert max(y for y in last if y < 2027) == 1943
    assert min(y for y in last if y > 2027) == 2038


def test_rule_and_sky_disagree_where_van_gents_table_says() -> None:
    listed = {int(y): w for w, years in VAN_GENT.items() for y in years.split()}
    assert len(listed) == 78
    found = {y: weeks(y) for y in ALL if weeks(y)}
    assert found == {**listed, **NOT_LISTED}
    assert (len(found), len(ALL)) == (81, 918)
    assert sum(abs(w) == 1 for w in found.values()) == 56
    assert sum(abs(w) in (4, 5) for w in found.values()) == 25


def test_the_last_year_apart_was_2019_and_the_next_is_2038() -> None:
    assert (on(rule_easter(2019)), on(sky_easter(2019))) == ((4, 21), (3, 24))
    assert [y for y in range(2019, 2039) if weeks(y)] == [2019, 2038]
    assert next_apart(2027) == 2038
    # After the last the first; and never the same year.
    assert next_apart(2495) == next_apart(2500) == next_apart(1583) == 1590
    # "Just under four hours after spring began."
    assert 3.5 < 24 * (sky_moon(2019) - sky_equinox(2019)) < 4


def test_the_protestants_easter_of_1724() -> None:
    assert (on(sky_easter(1724)), on(rule_easter(1724))) == ((4, 9), (4, 16))


def test_what_the_status_says_of_a_disagreement_holds_in_every_year() -> None:
    for year in ALL:
        shown = figures(Easter(year))
        moon, sky = shown.moon_day, math.floor(shown.sky_moon)
        apart = shown.weeks_apart
        assert shown.easter_day - shown.sky_easter == 7 * apart
        if abs(apart) == 1:
            # Between the two full moons a Sunday begins.
            between = range(min(moon, sky) + 1, max(moon, sky) + 1)
            assert any((date(year, 3, 21) + timedelta(days=d)).weekday() == 6 for d in between), year
        elif apart > 1:
            # The rule's moon before this one, a month of 29 or 30 days, was before 21 March; the sky's came after spring began.
            assert moon == 28
            assert shown.sky_moon > shown.sky_equinox
            assert shown.sky_moon < 1
        elif apart < -1:
            assert moon == 0
            # The true full moon a month before came before spring began.
            assert shown.sky_moon - 29.9 < shown.sky_equinox


def test_how_far_the_rules_moon_is_from_the_real_one() -> None:
    near = [y for y in ALL if abs(weeks(y)) <= 1]
    days = Counter(math.floor(sky_moon(y)) - rule_moon(y) for y in near)
    assert set(days) == {-1, 0, 1, 2}
    # On the same day in more than half the years, "sometimes a day, rarely two".
    assert days[0] > len(near) / 2
    assert days[2] < len(near) / 50


def test_the_full_moon_is_espenaks_to_five_minutes() -> None:
    for year, (march, hour, minute) in ESPENAK.items():
        theirs = march - 21 + (hour + minute / 60) / 24
        allowed = 5 if year <= 2100 else 8
        assert abs(sky_moon(year) - theirs) * 1440 < allowed, year
    # "Around 2500 some 20 minutes": 15 April 2500, 16:04.
    assert (sky_moon(2500) - (25 + (16 + 4 / 60) / 24)) * 1440 == pytest.approx(20, abs=1)


def test_spring_begins_as_the_navy_has_it_to_half_an_hour() -> None:
    # The Navy's data service, "Earth's Seasons": day of March, hour, minute; 2067 as Espenak has it, the worst of his table.
    navy = {
        1700: (20, 14, 26),
        1800: (20, 20, 12),
        1900: (21, 1, 39),
        1962: (21, 2, 29),
        2000: (20, 7, 35),
        2067: (20, 12, 55),
        2100: (20, 13, 5),
    }
    for year, (march, hour, minute) in navy.items():
        assert abs(sky_equinox(year) - (march - 21 + (hour + minute / 60) / 24)) * 60 * 24 < 30, year
    # "On 19, 20 or 21 March."
    assert {math.floor(sky_equinox(y)) for y in ALL} == {-2, -1, 0}


def test_the_sheet_has_room_for_every_easter() -> None:
    # The sheet begins with the week of 19 March and has seven weeks; the sky's marks stay on it too.
    for year in ALL:
        monday = -2 - (date(year, 3, 19)).weekday()
        shown = figures(Easter(year))
        assert monday <= math.floor(shown.sky_moon)
        assert max(shown.easter_day, shown.sky_easter, math.floor(shown.sky_moon)) < monday + 49


def test_a_cycle_has_nineteen_years_but_none_before_the_rule() -> None:
    years = cycle(2027)
    assert [one.year for one in years] == list(range(2014, 2033))
    assert all((one.moon_day, one.easter_day) == (rule_moon(one.year), rule_easter(one.year)) for one in years)
    assert cycle(1583)[0].year == 1583


def test_the_page_starts_with_2027() -> None:
    shown = figures(Easter())
    assert (shown.place, shown.moon_day, shown.wait_days, shown.easter_day) == (13, 1, 6, 7)
    assert shown.weeks_apart == 0
    assert round(shown.share_percent, 2) == 3.27


@pytest.mark.parametrize("year", [1582, 2501, 2027.5, math.nan])
def test_a_year_outside_or_no_whole_one_is_refused(year: float) -> None:
    with pytest.raises(ValueError, match="whole number, 1583 to 2500"):
        Easter(year)  # type: ignore[arg-type]


def test_the_checks_hold(monkeypatch: pytest.MonkeyPatch) -> None:
    from staunlabor.domain.checks import easter

    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"easter": easter.CASES})
    found = results("easter")
    assert [r.key for r in found] == ["worked", "moon", "apart", "latest", "commonest", "again"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found if r.derived] == ["again"]
