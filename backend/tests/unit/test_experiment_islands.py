"""The island and its kinds: the balance against a hand's solution, the throws against the closed forms, every figure the
page's prose states, and the Galápagos' plants against the line through them."""

from __future__ import annotations

import math
from collections.abc import Callable

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import island_biogeography as engine

START = engine.Island()
#: MacArthur and Wilson's table 1: the land and freshwater birds of Krakatau that stay all year, at three visits …
KRAKATAU = {1908: 13, 1920: 27, 1933: 27}
#: … and how many of those of 1919–1921 were not found again in 1932–1934, and how many had come new.
LOST, NEW = 5, 5


def test_the_balance_is_where_as_many_arrive_as_vanish() -> None:
    for island in (START, engine.Island(0.1, 300), engine.Island(10_000, 0)):
        f = engine.figures(island)
        assert f.arrive * (engine.POOL - f.balance) == pytest.approx(f.vanish * f.balance)
        assert f.turnover == pytest.approx(f.vanish * f.balance)


def test_the_page_starts_with_the_figures_it_states() -> None:
    f = engine.figures(START)
    assert round(100 * f.arrive, 1) == 1.8
    assert round(100 * f.vanish, 1) == 5.7
    assert round(f.balance, 1) == 24.4
    assert round(f.turnover, 1) == 1.4
    assert round(f.scatter, 1) == 4.3
    assert round(f.ninety_years) == 31


def test_ten_times_the_area_holds_twice_the_kinds_at_the_start_and_less_than_that_later() -> None:
    assert round(engine.figures(START).tenfold, 1) == 2.1
    assert round(engine.figures(engine.Island(100, 50)).balance, 1) == 50.5
    assert round(engine.figures(engine.Island(100, 50)).tenfold, 1) == 1.5
    assert round(engine.figures(engine.Island(1000, 50)).tenfold, 1) == 1.2


def test_half_the_area_costs_a_quarter_of_the_kinds_not_half() -> None:
    whole, half = engine.figures(START).balance, engine.figures(engine.Island(5, 50)).balance
    assert round(half, 1) == 18.6
    assert round(100 * (1 - half / whole)) == 24


def test_on_far_islands_the_area_counts_for_more() -> None:
    def pair(distance: float) -> tuple[float, float, float]:
        small, large = engine.Island(10, distance), engine.Island(100, distance)
        f = engine.figures(small)
        return round(f.balance, 1), round(engine.figures(large).balance, 1), round(f.tenfold, 1)

    assert pair(10) == (41.8, 69.5, 1.7)
    assert pair(150) == (4.2, 12.1, 2.9)


def test_the_distance_lowers_the_arrivals_alone_and_the_area_the_losses_alone() -> None:
    f, far, large = (engine.figures(i) for i in (START, engine.Island(10, 100), engine.Island(40, 50)))
    assert far.arrive == pytest.approx(f.arrive / math.e)
    assert far.vanish == f.vanish
    assert large.vanish == pytest.approx(f.vanish / 2)
    assert large.arrive == f.arrive


def test_the_first_story_of_the_page_keeps_its_number_and_changes_its_kinds() -> None:
    sixty = engine.live(START, engine.begin(engine.EXHIBIT_SEED), 60)
    ninety = engine.live(START, sixty, 30)
    assert (sixty.counts[-1], ninety.counts[-1]) == (24, 29)
    assert len(set(sixty.living) & set(ninety.living)) == 8


def test_a_run_goes_on_as_if_it_had_not_been_stopped_and_keeps_its_books() -> None:
    whole = engine.live(START, engine.begin(7), 50)
    assert engine.live(START, engine.live(START, engine.begin(7), 20), 30) == whole
    assert whole.counts[-1] == len(whole.living)
    assert whole.counts[-1] - whole.counts[-2] == len(whole.arrived) - len(whole.vanished)
    assert set(whole.arrived) <= set(whole.living)
    assert not set(whole.vanished) & set(whole.living)


def test_the_throws_keep_to_the_mean_and_the_scatter_over_many_islands() -> None:
    f = engine.figures(START)
    runs = [engine.live(START, engine.begin(seed), 120) for seed in range(1, 401)]
    for year in (10, 31):
        mean = sum(r.counts[year] for r in runs) / len(runs)
        assert runs[0].means[year] == pytest.approx(f.balance * (1 - math.exp(-(f.arrive + f.vanish) * year)))
        assert mean == pytest.approx(runs[0].means[year], abs=4 * f.scatter / math.sqrt(len(runs)))
    last = [r.counts[-1] for r in runs]
    mean = sum(last) / len(last)
    scatter = math.sqrt(sum((v - mean) ** 2 for v in last) / (len(last) - 1))
    assert scatter == pytest.approx(f.scatter, rel=0.15)


def test_in_about_two_years_of_three_the_number_lies_within_its_scatter() -> None:
    f = engine.figures(START)
    share = f.balance / engine.POOL
    within = sum(
        math.comb(engine.POOL, k) * share**k * (1 - share) ** (engine.POOL - k)
        for k in range(engine.POOL + 1)
        if abs(k - f.balance) <= f.scatter
    )
    assert within == pytest.approx(2 / 3, abs=0.04)


def test_the_chosen_numbers_are_the_ones_the_page_names() -> None:
    assert (engine.POOL, engine.ARRIVE_PER_YEAR, engine.VANISH_PER_YEAR, engine.REACH_KM) == (100, 0.05, 0.18, 50)
    off_the_coast, a_reach_out = engine.figures(engine.Island(1, 0)), engine.figures(engine.Island(1, 50))
    assert (off_the_coast.arrive, off_the_coast.vanish) == (0.05, 0.18)
    assert round(100 * a_reach_out.arrive / off_the_coast.arrive) == 37


def test_the_preview_shows_what_its_comment_says() -> None:
    assert engine.live(START, engine.begin(engine.EXHIBIT_SEED), 90).counts[-1] == 29


def test_nine_tenths_of_the_way_take_the_time_stated() -> None:
    f = engine.figures(START)
    assert 1 - math.exp(-(f.arrive + f.vanish) * f.ninety_years) == pytest.approx(0.9)


def test_a_halved_island_loses_its_kinds_only_by_and_by() -> None:
    full = engine.live(START, engine.begin(1), 400)
    half = engine.live(engine.Island(5, 50), full, 23)
    assert round(half.means[401], 1) == 23.9
    assert round(half.means[-1], 1) == 19.2
    # 23 years are nine tenths of the way there too.
    assert round(engine.figures(engine.Island(5, 50)).ninety_years) == 23


def test_krakatau_kept_its_number_and_changed_its_birds() -> None:
    # The page's text: 27 at both later visits, five gone and five new.
    assert KRAKATAU[1920] - LOST + NEW == KRAKATAU[1933] == 27
    assert KRAKATAU[1908] == 13


def test_the_galapagos_line_is_the_one_the_page_states() -> None:
    line = engine.fit(engine.GALAPAGOS)
    assert len(engine.GALAPAGOS) == 30
    assert round(line.z, 2) == 0.39
    assert round(10**line.z, 1) == 2.4
    # The slope's standard error, and what it makes of the factor: 2.2 to 2.7.
    x = [math.log(area) for area, _ in engine.GALAPAGOS]
    off = [math.log(kinds / (line.c * area**line.z)) for area, kinds in engine.GALAPAGOS]
    mean = sum(x) / len(x)
    error = math.sqrt(sum(d * d for d in off) / (len(x) - 2) / sum((a - mean) ** 2 for a in x))
    assert round(error, 2) == 0.04
    assert [round(10 ** (line.z + s * error), 1) for s in (-1, 1)] == [2.2, 2.7]


def test_a_smaller_island_may_have_more_kinds() -> None:
    isabela, santa_cruz = engine.GALAPAGOS[15], engine.GALAPAGOS[24]
    assert isabela == (4669.32, 347)
    assert santa_cruz == (903.82, 444)
    assert round(isabela[0] / santa_cruz[0], 1) == 5.2
    assert santa_cruz[1] == max(kinds for _, kinds in engine.GALAPAGOS)


def test_the_fit_finds_a_line_it_was_given() -> None:
    line = engine.fit(tuple((float(a), 8 * a**2) for a in (1, 2, 4, 8)))
    assert (line.c, line.z) == pytest.approx((8, 2))


def test_the_rule_of_ten_and_two_is_a_power_of_three_tenths() -> None:
    assert round(math.log10(2), 2) == 0.30
    assert round(10**0.30, 1) == 2.0


def test_the_story_stops_at_its_last_year() -> None:
    end = engine.live(START, engine.begin(1), 3000)
    assert len(end.counts) == len(end.means) == engine.MOST_YEARS + 1


@pytest.mark.parametrize(
    "refused",
    [
        lambda: engine.Island(0.05, 50),
        lambda: engine.Island(10_001, 50),
        lambda: engine.Island(10, -1),
        lambda: engine.Island(10, math.nan),
        lambda: engine.begin(-1),
        lambda: engine.begin(2**32),
        lambda: engine.live(START, engine.begin(1), -1),
        lambda: engine.fit(engine.GALAPAGOS[:1]),
    ],
)
def test_what_the_model_does_not_cover_is_refused(refused: Callable[[], object]) -> None:
    with pytest.raises(ValueError):
        refused()


def test_every_check_holds() -> None:
    shown = {r.key: r for r in results("islands")}
    assert list(shown) == ["tenfold", "balance", "ninety", "scatter", "farther", "galapagos"]
    for r in shown.values():
        assert r.deviation <= r.tolerance, r.key
    assert (round(shown["ninety"].expected, 1), round(shown["farther"].expected, 2)) == (30.6, 2.90)
    assert round(shown["balance"].expected, 2) == 1.39


def test_the_checks_words_state_the_steps_right() -> None:
    near, far = engine.figures(engine.Island(10, 150)), engine.figures(engine.Island(100, 150))
    assert round(near.arrive, 5) == 0.00249
    assert (round(near.vanish, 4), round(far.vanish, 3)) == (0.0569, 0.018)
    assert (round(near.balance, 2), round(far.balance, 2)) == (4.19, 12.15)
    # May's steepest exponent, 0.39: 2.45 times, 23 % over twice.
    assert (round(10**0.39, 2), round(100 * (10**0.39 / 2 - 1))) == (2.45, 23)
