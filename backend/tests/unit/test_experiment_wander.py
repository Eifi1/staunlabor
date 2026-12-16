"""The random walk's engine against a second computation, and every figure its
page states.

Written again here: the walks home counted in whole numbers (the binomial on
the line, Durrett's sums in the town and in space), the first returns from them
in exact fractions, the line's first returns and its share home in closed form,
the walkers' steps and returns by hand, and the generator against galton's.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from fractions import Fraction
from functools import cache

import pytest

from staunlabor.domain import checks
from staunlabor.domain.checks import wander as wander_checks
from staunlabor.domain.experiments import galton, wander_expected_visits, wander_home_by
from staunlabor.domain.experiments import random_walk as rw

pytestmark = pytest.mark.unit

#: Watson's value of Pólya's constant for space, as MathWorld prints it.
POLYA_3 = 0.3405373295


def _ways_home(dimension: int, half: int) -> int:
    """The walks of ``2·half`` steps in ``dimension`` dimensions that end at home,
    by the multinomial: as many steps forth as back along every axis."""
    f = math.factorial
    if dimension == 1:
        return math.comb(2 * half, half)
    if dimension == 2:
        return sum(f(2 * half) // (f(m) ** 2 * f(half - m) ** 2) for m in range(half + 1))
    return sum(
        f(2 * half) // (f(j) * f(k) * f(half - j - k)) ** 2 for j in range(half + 1) for k in range(half - j + 1)
    )


@cache
def _exact_first_returns(dimension: int, half: int) -> tuple[Fraction, ...]:
    """The first returns at the even steps in exact fractions, from the ways
    home by the decomposition ``q(n) = Σ f(k)·q(n − k)``."""
    q = [Fraction(_ways_home(dimension, n), (2 * dimension) ** (2 * n)) for n in range(half + 1)]
    f = [Fraction(0)] * (half + 1)
    for m in range(1, half + 1):
        f[m] = q[m] - sum(f[k] * q[m - k] for k in range(1, m))
    return tuple(f)


def test_the_exhibit_is_a_thousand_steps_from_the_year_of_polya_s_paper():
    assert (rw.EXHIBIT_STEPS, rw.EXHIBIT_SEED, rw.EXHIBIT_WALKERS) == (1000, 1921, 1000)
    assert rw.DIMENSIONS == (1, 2, 3) and rw.MOST_STEPS == 4000 and rw.MOST_WALKERS == 10_000


def test_the_generator_is_mulberry32_as_the_galton_board_draws_it():
    # mulberry32(1)'s first draw, as every JavaScript copy of it gives it.
    assert rw.uniforms(1, 1) == (0.6270739405881613,)
    assert rw.uniforms(1921, 300) == galton.uniforms(1921, 300)
    assert rw.uniforms(2**32 - 1, 8) == galton.uniforms(2**32 - 1, 8)


@pytest.mark.parametrize("dimension", rw.DIMENSIONS)
def test_each_step_is_one_block_along_the_axis_its_draw_names(dimension):
    w = rw.walk(dimension, 200, 77)
    for u, a, b in zip(rw.uniforms(77, 200), w.path[:-1], w.path[1:], strict=True):
        k = math.floor(2 * dimension * u)
        moved = [y - x for x, y in zip(a, b, strict=True)]
        assert moved == [(1 if k % 2 == 0 else -1) if axis == k // 2 else 0 for axis in range(dimension)]


@pytest.mark.parametrize("dimension", rw.DIMENSIONS)
def test_every_direction_is_drawn_about_as_often_as_every_other(dimension):
    draws = rw.uniforms(5, rw.MOST_STEPS)
    counts = [0] * (2 * dimension)
    for u in draws:
        counts[math.floor(2 * dimension * u)] += 1
    expected = len(draws) / (2 * dimension)
    # Three standard errors of a count, √(n·p·(1 − p)).
    allowed = 3 * math.sqrt(len(draws) / (2 * dimension) * (1 - 1 / (2 * dimension)))
    assert all(abs(c - expected) < allowed for c in counts)


@pytest.mark.parametrize("dimension", rw.DIMENSIONS)
def test_a_longer_walk_from_the_same_seed_keeps_the_shorter_one_s_steps(dimension):
    short, long = rw.walk(dimension, 300, 1921), rw.walk(dimension, 1000, 1921)
    assert long.path[:301] == short.path


@pytest.mark.parametrize("dimension", rw.DIMENSIONS)
def test_a_walk_s_returns_and_distance_are_what_its_path_says(dimension):
    w = rw.walk(dimension, 1000, 4)
    homes = [n for n, p in enumerate(w.path) if n > 0 and not any(p)]
    assert w.returns == len(homes)
    assert w.first_return == (homes[0] if homes else -1)
    assert w.distance == math.sqrt(sum(x * x for x in w.path[-1]))
    assert w.path[0] == (0,) * dimension and len(w.path) == 1001


def test_the_exhibit_s_walkers_come_home_after_4_steps_on_the_street_never_in_the_town_after_6_in_space():
    line, grid, space = (rw.walk(d, 1000, 1921) for d in rw.DIMENSIONS)
    assert (line.first_return, grid.first_return, space.first_return) == (4, -1, 6)


def test_a_crowd_s_walker_j_is_the_walk_from_the_seed_plus_j_and_past_the_end_from_naught():
    c = rw.crowd(2, 60, 5, 2**32 - 3)
    seeds = [2**32 - 3, 2**32 - 2, 2**32 - 1, 0, 1]
    walks = [rw.walk(2, 60, s) for s in seeds]
    assert c.first_returns == tuple(w.first_return for w in walks)
    assert c.squares == tuple(sum(x * x for x in w.path[-1]) for w in walks)
    assert c.home == sum(w.first_return > 0 for w in walks) / 5
    assert c.rms == math.sqrt(sum(c.squares) / 5)


def test_the_share_home_by_a_step_counts_the_first_returns_up_to_it():
    assert wander_home_by((-1, 2, 4, 10), 1) == 0
    assert wander_home_by((-1, 2, 4, 10), 4) == 0.5
    assert wander_home_by((-1, 2, 4, 10), 10) == 0.75


@pytest.mark.parametrize("dimension", rw.DIMENSIONS)
def test_the_chance_to_be_home_is_the_ways_home_over_all_walks_and_naught_after_an_odd_count(dimension):
    q = rw.home_chances(dimension, 60)
    assert q[0] == 1.0
    assert all(q[n] == 0.0 for n in range(1, 61, 2))
    for half in range(1, 31):
        exact = Fraction(_ways_home(dimension, half), (2 * dimension) ** (2 * half))
        assert q[2 * half] == pytest.approx(float(exact), rel=1e-13)


def test_the_town_s_chance_is_the_square_of_the_street_s_and_space_s_sum_is_the_one_over_the_split():
    line, grid = rw.home_chances(1, 400), rw.home_chances(2, 400)
    assert all(g == q * q for g, q in zip(grid, line, strict=True))
    # a(n) = Σ C(n, j)²·C(2j, j) is the sum over the steps' split between the axes.
    for n in range(12):
        a = sum(math.comb(n, j) ** 2 * math.comb(2 * j, j) for j in range(n + 1))
        split = sum(
            (math.factorial(n) // (math.factorial(j) * math.factorial(k) * math.factorial(n - j - k))) ** 2
            for j in range(n + 1)
            for k in range(n - j + 1)
        )
        assert a == split
    assert [sum(math.comb(n, j) ** 2 * math.comb(2 * j, j) for j in range(n + 1)) for n in range(4)] == [1, 3, 15, 93]


@pytest.mark.parametrize("dimension", rw.DIMENSIONS)
def test_the_first_returns_are_the_exact_decomposition_s(dimension):
    exact = _exact_first_returns(dimension, 60)
    f = rw.first_returns(dimension, 120)
    assert all(f[n] == 0.0 for n in range(1, 121, 2))
    for half in range(1, 61):
        assert f[2 * half] == pytest.approx(float(exact[half]), rel=1e-12, abs=1e-300)


def test_on_the_street_the_first_return_and_the_share_home_have_closed_forms():
    q, f, by = rw.home_chances(1, rw.MOST_STEPS), rw.first_returns(1, rw.MOST_STEPS), rw.returned_by(1, rw.MOST_STEPS)
    for n in range(1, rw.MOST_STEPS // 2 + 1):
        # f(2n) = q(2n)/(2n − 1), and the share not yet home by 2n is q(2n).
        assert f[2 * n] == pytest.approx(q[2 * n] / (2 * n - 1), rel=1e-11)
        assert by[2 * n] == pytest.approx(1 - q[2 * n], rel=1e-12)


def test_after_two_steps_half_the_walkers_on_the_street_a_quarter_in_town_a_sixth_in_space_are_home():
    assert [rw.returned_by(d, 2)[2] for d in rw.DIMENSIONS] == pytest.approx([1 / 2, 1 / 4, 1 / 6], rel=1e-15)


def test_after_ten_steps_24_6_6_06_and_1_94_percent_stand_at_home():
    q10 = [rw.home_chances(d, 10)[10] for d in rw.DIMENSIONS]
    assert q10[0] == 252 / 1024 and round(100 * q10[0], 6) == 24.609375
    assert q10[1] * 4**10 == 63_504 and round(100 * q10[1], 2) == 6.06 and round(100 * q10[1], 4) == 6.0562
    assert round(100 * q10[2], 2) == 1.94


def test_by_step_1000_97_5_67_8_and_33_1_percent_have_been_home_by_4000_98_7_71_8_and_33_6():
    assert [round(100 * rw.returned_by(d, 1000)[1000], 1) for d in rw.DIMENSIONS] == [97.5, 67.8, 33.1]
    assert round(100 * rw.returned_by(2, 1000)[1000], 2) == 67.82
    assert round(100 * rw.returned_by(3, 1000)[1000], 2) == 33.15
    by = [rw.returned_by(d, 4000)[4000] for d in rw.DIMENSIONS]
    assert [round(100 * b, 1) for b in by] == [98.7, 71.8, 33.6]
    # In the town more than a quarter are not home again by then.
    assert 1 - by[1] > 0.25


@pytest.mark.parametrize("dimension", rw.DIMENSIONS)
def test_for_many_steps_the_chance_to_be_home_is_two_d_over_four_pi_n_to_the_half_d(dimension):
    q = rw.home_chances(dimension, rw.MOST_STEPS)
    n = rw.MOST_STEPS // 2
    # Agreed to a thousandth after 4000 steps, and closer the longer.
    lead = 2 * (dimension / (4 * math.pi * n)) ** (dimension / 2)
    assert q[2 * n] == pytest.approx(lead, rel=1e-3)
    assert abs(q[2 * n] / lead - 1) < abs(
        q[2 * n // 2] / (2 * (dimension / (4 * math.pi * n / 2)) ** (dimension / 2)) - 1
    )
    if dimension == 1:
        assert q[2 * n] == pytest.approx(1 / math.sqrt(math.pi * n), rel=1e-3)
    if dimension == 2:
        assert q[2 * n] == pytest.approx(1 / (math.pi * n), rel=1e-3)


def test_the_visits_home_grow_as_the_root_on_the_street_as_the_logarithm_in_town_and_stop_at_1_516_in_space():
    visits = [wander_expected_visits(d, rw.MOST_STEPS) for d in rw.DIMENSIONS]
    assert [round(v[1000]) for v in visits[:1]] == [25] and round(visits[0][4000]) == 50
    assert visits[0][4000] / math.sqrt(2 * 4000 / math.pi) == pytest.approx(1, rel=0.01)
    assert (round(visits[1][1000], 1), round(visits[1][4000], 1)) == (3.0, 3.5)
    assert visits[1][4000] - visits[1][1000] == pytest.approx(math.log(4) / math.pi, rel=0.01)
    assert visits[2][1000] < visits[2][4000] < rw.space_visits()
    assert round(rw.space_visits(), 3) == 1.516 and round(rw.space_visits() - 1, 3) == 0.516
    assert visits[0][0] == visits[1][0] == visits[2][0] == 1.0


def test_the_chance_ever_to_return_is_one_on_the_street_and_in_town_and_34_05_percent_in_space():
    assert rw.return_limit(1) == rw.return_limit(2) == 1.0
    p = rw.return_limit(3)
    assert p == pytest.approx(POLYA_3, abs=1e-8)
    assert p == 1 - 1 / rw.space_visits()
    assert round(100 * p, 2) == 34.05 and round(100 * (1 - p), 2) == 65.95
    assert round(1 / (1 - 0.3405), 3) == 1.516
    # Two birds in three never come home.
    assert round(3 * (1 - p)) == 2
    # The finite walks stay below it and close in.
    assert rw.returned_by(3, 1000)[1000] < rw.returned_by(3, 4000)[4000] < p


@pytest.mark.parametrize("dimension", rw.DIMENSIONS)
def test_the_mean_squared_distance_after_n_steps_is_n_and_scatters_by_the_root_of_2_over_d_n_n_minus_1(dimension):
    n, walkers = 400, 3000
    c = rw.crowd(dimension, n, walkers, 11)
    mean = sum(c.squares) / walkers
    scatter = math.sqrt(2 / dimension * n * (n - 1))
    assert abs(mean - n) < 3 * scatter / math.sqrt(walkers)
    spread = math.sqrt(sum((s - mean) ** 2 for s in c.squares) / walkers)
    assert spread == pytest.approx(scatter, rel=0.1)


def test_the_exhibit_s_crowds_end_31_9_blocks_out_in_town_and_370_of_1000_birds_come_home():
    grid, space = rw.crowd(2, 1000, 1000, 1921), rw.crowd(3, 1000, 1000, 1921)
    assert round(grid.rms, 2) == 31.94 and round(grid.rms / math.sqrt(1000) - 1, 4) == 0.0099
    assert round(math.sqrt(1000), 2) == 31.62 and round(math.sqrt(1000), 1) == 31.6
    assert space.home == 0.370


def test_every_wander_case_holds_and_the_figures_its_words_name_are_these(
    check_results: Callable[[str], tuple[checks.Result, ...]],
):
    results = {r.key: r for r in check_results("wander")}
    assert set(results) == {"line", "grid", "space", "town", "walkers", "distance"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert results["line"].expected == 252 / 1024 and results["line"].deviation == 0
    assert results["grid"].expected * 4**10 == 63_504 and results["grid"].deviation == 0
    assert round(results["space"].expected, 10) == 0.3405373296
    assert round(results["space"].measured, 8) == 0.34053733
    assert round(1e9 * results["space"].deviation) == 7
    assert wander_checks._polya() == pytest.approx(POLYA_3, abs=1e-10)
    assert round(100 * results["town"].expected, 2) == 67.82 and results["town"].deviation < 1e-9
    assert round(100 * results["walkers"].expected, 2) == 33.15 and results["walkers"].measured == 0.37
    assert round(100 * results["walkers"].deviation, 1) == 11.6
    assert round(100 * results["walkers"].tolerance, 1) == 13.5
    assert round(100 * math.sqrt(results["walkers"].expected * (1 - results["walkers"].expected) / 1000), 1) == 1.5
    assert round(results["distance"].measured, 2) == 31.94 and round(100 * results["distance"].deviation, 2) == 0.99
    assert round(100 * results["distance"].tolerance, 1) == 4.7
    assert round(100 * 0.5 * math.sqrt(999 / 1000 / 1000), 1) == 1.6
    # The count by hand: ten steps on the street, 252 ways of 1024.
    assert math.comb(10, 5) == 252 and 2**10 == 1024 and 4**10 == 1_048_576


@pytest.mark.parametrize(
    "call",
    [
        lambda: rw.walk(0, 10, 1),
        lambda: rw.walk(4, 10, 1),
        lambda: rw.walk(2, 0, 1),
        lambda: rw.walk(2, rw.MOST_STEPS + 1, 1),
        lambda: rw.walk(2, 10, -1),
        lambda: rw.walk(2, 10, 2**32),
        lambda: rw.crowd(2, 10, 0, 1),
        lambda: rw.crowd(2, 10, rw.MOST_WALKERS + 1, 1),
        lambda: rw.home_chances(2, 0),
        lambda: rw.return_limit(4),
        lambda: wander_home_by((), 3),
        lambda: rw.uniforms(1, rw.MOST_STEPS + 1),
    ],
)
def test_the_walk_refuses_what_it_cannot_be(call):
    with pytest.raises(ValueError):
        call()
