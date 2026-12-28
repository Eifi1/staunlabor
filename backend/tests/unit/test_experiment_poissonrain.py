"""Chance comes in clumps: Poisson's law and the counting of whole years against sums and factorials worked out here, the draws
against the law, Clarke's squares against the printed table, and every figure the page's texts state."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.poissonrain import CASES
from staunlabor.domain.experiments import poisson_process as rain

PAGE = rain.Setup()


def _law(mean: float, k: int) -> float:
    return mean**k * math.exp(-mean) / math.factorial(k)


def _year(setup: rain.Setup) -> rain.YearFigures:
    return rain.figures(setup, rain.year(setup), rain.WEEKS)


def test_the_law_is_poissons_and_its_last_class_holds_the_rest() -> None:
    for mean in (5 / 52, 1.0, 3.0):
        chances = rain.poisson(mean, rain.CLASSES)
        assert len(chances) == 10
        assert chances[:9] == pytest.approx([_law(mean, k) for k in range(9)], rel=1e-12)
        assert sum(chances) == pytest.approx(1, abs=1e-12)


def test_the_draws_are_mulberry32s_and_every_accident_lands_in_a_week() -> None:
    # Mulberry32's published first draw from seed 1.
    assert rain._draw(1, 0) == pytest.approx(0.6270739405881613, rel=1e-15)
    for way in rain.WAYS:
        for n in (5, 52, 80, 156):
            weeks = rain.year(rain.Setup(accidents=n, way=way, seed=3))
            assert len(weeks) == 52 and sum(weeks) == n


def test_many_drawn_years_hold_what_is_expected() -> None:
    years = [_year(replace(PAGE, seed=k)) for k in range(3000)]
    # Weeks without an accident: 52·(51/52)^52, as the year's total is given.
    assert sum(y.empty for y in years) / 3000 == pytest.approx(52 * (51 / 52) ** 52, rel=0.01)
    # A year with a week of four or more: as counted, within four standard errors.
    share = 1 - rain.no_more_than(52, 3)
    assert sum(y.busiest >= 4 for y in years) / 3000 == pytest.approx(share, abs=0.035)


def test_the_whole_years_are_counted_exactly() -> None:
    # At most one a week: 52·51·…/52^n. At most n: every year. More accidents than places: none.
    assert rain.no_more_than(12, 1) == pytest.approx(math.perm(52, 12) / 52**12, rel=1e-12)
    assert rain.no_more_than(20, 20) == pytest.approx(1, rel=1e-12)
    assert rain.no_more_than(53, 1) == 0 and rain.no_more_than(156, 2) == 0
    # At most two a week, by the number of weeks that have two.
    by_pairs = sum(math.comb(52, d) * math.comb(52 - d, 52 - 2 * d) * math.factorial(52) / 2**d for d in range(27))
    assert rain.no_more_than(52, 2) == pytest.approx(by_pairs / 52**52, rel=1e-9)


def test_the_start_is_an_ordinary_year() -> None:
    f = _year(PAGE)
    assert PAGE.accidents == 52 and PAGE.seed == 1946
    assert (f.accidents, f.empty, f.busiest, f.triples) == (52, 23, 4, 4)
    assert f.seen[:5] == (23, 11, 14, 3, 1)
    assert round(100 * f.share, 1) == 64.5


def test_what_the_texts_say_of_one_accident_a_week() -> None:
    f = _year(PAGE)
    # Some 19 weeks empty, just under 10 with two, a little over 3 with three, one with four or more, 4 with three or more.
    assert round(f.expected[0], 1) == 19.1 and round(f.expected[1], 1) == 19.1
    assert round(f.expected[2], 1) == 9.6
    assert round(f.expected[3], 1) == 3.2
    assert round(sum(f.expected[4:]), 2) == 0.99
    assert round(f.expected_triples, 1) == 4.2
    # Exactly, with the year's total given, 18.9 stay empty.
    assert round(52 * (51 / 52) ** 52, 1) == 18.9
    # One given week: 36.8, 36.8, 18.4 and 8.0 %.
    shares = [round(100 * e / 52, 1) for e in f.expected[:3]]
    assert shares == [36.8, 36.8, 18.4] and round(100 * f.expected_triples / 52, 1) == 8.0
    assert round(100 * (1 - rain.no_more_than(52, 2)), 1) == 99.7


def test_one_in_every_week_by_chance_takes_longer_than_anything() -> None:
    years = 1 / rain.no_more_than(52, 1)
    assert round(years / 1e21) == 2
    assert _year(replace(PAGE, way="spread")).seen[:2] == (0, 52)


def test_spread_out_the_weeks_differ_little() -> None:
    for n in range(rain.ACCIDENTS[0], rain.ACCIDENTS[1] + 1):
        for seed in range(5):
            weeks = rain.year(rain.Setup(accidents=n, way="spread", seed=seed))
            # A week is at most n/52 stretches long and cuts one at either end.
            assert abs(max(weeks) - n / 52) < 2 and abs(min(weeks) - n / 52) < 2


def test_twelve_accidents_share_a_week_in_three_years_of_four() -> None:
    f = _year(rain.Setup(accidents=12))
    assert f.busiest == 2
    assert round(100 * f.share) == 75


def test_londons_squares_are_the_printed_ones() -> None:
    assert sum(rain.LONDON_SQUARES) == 576 and 576 * 0.25 == 144
    test = rain.london()
    assert [round(e, 2) for e in test.expected] == [226.74, 211.39, 98.54, 30.62, 7.14, 1.57]
    assert round(test.misfit, 2) == 1.17
    assert round(test.share, 2) == 0.88


def test_the_two_fields_have_as_many_dots() -> None:
    empty = {}
    for way in rain.WAYS:
        dots = rain.field(way)
        assert len(dots) == 225
        assert all(0 <= x < 15 and 0 <= y < 15 for x, y in dots)
        empty[way] = 225 - len({(int(x), int(y)) for x, y in dots})
    assert empty == {"chance": 87, "spread": 0}


def test_a_year_under_way_counts_the_weeks_gone_by() -> None:
    weeks = rain.year(PAGE)
    assert rain.figures(PAGE, weeks, 0) == rain.YearFigures(0, 0, 0, 0, (0,) * 10, (0.0,) * 10, 0.0, 1.0)
    f = rain.figures(PAGE, weeks, 9)
    assert f.accidents == sum(weeks[:9]) and sum(f.seen) == 9
    assert sum(f.expected) == pytest.approx(9)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


@pytest.mark.parametrize(
    "change", [{"accidents": 4}, {"accidents": 157}, {"accidents": 60.5}, {"way": "even"}, {"seed": -1}, {"seed": 1.5}]
)
def test_it_refuses_what_is_no_year(change: dict[str, float | str]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)


def test_it_refuses_weeks_a_year_does_not_have() -> None:
    for passed in (-1, 53, 2.5):
        with pytest.raises(ValueError):
            rain.figures(PAGE, rain.year(PAGE), passed)
