"""How many in the jar: the crowd against Kao et al.'s line, the generator
against galton's and brownian's, the guesses against the log-normal
distribution they are drawn from, the median's scatter against Laplace's
standard error over many seeded crowds, Φ against the standard library's
``erf``, Galton's figures, and every figure the page states.

The second computation is written here: ``μ`` and ``σ`` from the fit's
numbers, the middles by the standard library's ``statistics``, and chances by
``math.erf``.
"""

from __future__ import annotations

import math
import statistics

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import brownian_normals, galton, guess_band, guess_beaten, guess_within
from staunlabor.domain.experiments import crowd_guess as jar

pytestmark = pytest.mark.unit

SEEDS = (0, 1, jar.EXHIBIT_SEED, 2**31, 2**32 - 1)


def _phi(x: float) -> float:
    return 0.5 * (1 + math.erf(x / math.sqrt(2)))


def _kao(count: int) -> tuple[float, float]:
    return 0.87 * math.log(count) + 0.68, 0.16 * math.log(count) - 0.30


def _spread(values: list[float]) -> float:
    return statistics.stdev(values)


def test_the_exhibit_is_the_jar_of_659_from_the_seed_1906_among_kao_s_first_four_jars():
    assert jar.EXHIBIT_JAR == 659 and jar.EXHIBIT_SEED == 1906
    assert jar.JARS == (54, 139, 659, 5897)
    assert (jar.FEWEST, jar.MOST) == (54, 27_852)


@pytest.mark.parametrize("count", [*jar.JARS, 1000, jar.MOST])
def test_the_crowd_is_kao_s_line_its_median_e_to_mu_and_its_mean_e_to_mu_plus_half_sigma_squared(count):
    mu, sigma = _kao(count)
    c = jar.crowd(count)
    assert c.mu == pytest.approx(mu, rel=1e-14) and c.sigma == pytest.approx(sigma, rel=1e-14)
    assert c.lean == pytest.approx(mu - math.log(count), abs=1e-14)
    assert c.median == pytest.approx(math.exp(mu), rel=1e-14)
    assert c.mean == pytest.approx(math.exp(mu + sigma**2 / 2), rel=1e-14)
    assert c.mean > c.median


def test_the_crowd_leans_high_for_the_two_small_jars_and_low_for_the_two_large_ever_lower_as_jars_grow():
    leans = [jar.crowd(j).lean for j in jar.JARS]
    assert leans[0] > leans[1] > 0 > leans[2] > leans[3]
    # The median leans high under about 190: 17.5 % at 54.
    assert 180 < math.exp(0.68 / 0.13) < 195
    assert round(100 * jar.error(jar.crowd(54).median, 54), 1) == 17.5


def test_the_jar_of_659_median_559_15_1_percent_low_mean_735_11_5_percent_high_and_139_only_3_9_percent_high():
    c = jar.crowd(659)
    assert round(c.median) == 559 and round(100 * jar.error(c.median, 659), 1) == -15.1
    assert round(c.mean) == 735 and round(100 * jar.error(c.mean, 659), 1) == 11.5
    assert round(c.sigma, 3) == 0.739
    assert round(100 * jar.error(jar.crowd(139).median, 139), 1) == 3.9
    assert round(jar.crowd(139).lean, 3) == 0.039


def test_the_generator_is_mulberry32_as_the_galton_board_draws_it():
    for seed in SEEDS:
        draws = jar._draws(seed)
        assert tuple(next(draws) for _ in range(64)) == galton.uniforms(seed, 64)


def test_the_normals_are_marsaglia_s_polar_pairs_as_brownian_motion_draws_them_both_in_turn():
    for seed in SEEDS:
        normals = jar._normals(seed)
        mine = [next(normals) for _ in range(40)]
        theirs = [z for pair in brownian_normals(seed, 20) for z in pair]
        assert mine == theirs


def test_a_guess_is_e_to_mu_plus_sigma_z_rounded_to_whole_sweets_halves_up():
    for count in jar.JARS:
        c = jar.crowd(count)
        normals = jar._normals(7)
        by_hand = [max(1, math.floor(math.exp(c.mu + c.sigma * next(normals)) + 0.5)) for _ in range(500)]
        assert list(jar.guesses(count, 500, 7)) == by_hand
        assert all(isinstance(g, int) and g >= 1 for g in by_hand)


def test_asking_more_people_keeps_the_first_guesses_a_crowd_of_ten_begins_with_the_one_person_s():
    for count in jar.JARS:
        many = jar.guesses(count, 1000, jar.EXHIBIT_SEED)
        for n in (1, 10, 100):
            assert jar.guesses(count, n, jar.EXHIBIT_SEED) == many[:n]


def test_many_crowds_are_one_stretch_of_the_stream_after_another():
    stream = jar.guesses(659, 5000, 3)
    medians = jar.crowds(659, 100, 50, 3)
    assert medians == tuple(statistics.median(stream[k * 100 : (k + 1) * 100]) for k in range(50))
    assert jar.crowds(659, 100, 1, 3)[0] == jar.middles(jar.guesses(659, 100, 3)).median


@pytest.mark.parametrize(
    "values", [(1.0,), (2.0, 1.0), (3.0, 1.0, 2.0), (4.0, 1.0, 3.0, 2.0), (83.0, 660.0, 297.0, 5.5)]
)
def test_the_middles_are_the_median_of_the_middle_two_the_mean_and_the_geometric_mean(values):
    m = jar.middles(values)
    assert m.median == statistics.median(values)
    assert m.mean == pytest.approx(statistics.fmean(values), rel=1e-15)
    assert m.geometric == pytest.approx(statistics.geometric_mean(values), rel=1e-14)


@pytest.mark.parametrize("count", jar.JARS)
def test_ten_thousand_guesses_hold_kao_s_median_spread_and_mean_within_three_standard_errors_from_five_seeds(count):
    mu, sigma = _kao(count)
    n = jar.MOST_GUESSES
    for seed in SEEDS:
        gs = jar.guesses(count, n, seed)
        logs = [math.log(g) for g in gs]
        m = jar.middles(gs)
        # The median's logarithm within three of σ·√(π/(2n)); the logarithms'
        # spread within three of σ/√(2(n − 1)); the mean within three of
        # SD/√n, SD = E·√(e^(σ²) − 1), plus the rounding to whole sweets.
        assert abs(math.log(m.median) - mu) < 3 * sigma * math.sqrt(math.pi / (2 * n))
        assert abs(_spread(logs) - sigma) < 3 * sigma / math.sqrt(2 * (n - 1)) + 0.5 / math.exp(mu)
        expected = math.exp(mu + sigma**2 / 2)
        assert abs(m.mean - expected) < 3 * expected * math.sqrt(math.exp(sigma**2) - 1) / math.sqrt(n)


@pytest.mark.parametrize(("size", "number"), [(100, 1000), (1000, 100)])
def test_the_median_s_logarithm_scatters_by_sigma_root_pi_over_2n_over_many_seeded_crowds(size, number):
    for count in (139, 659):
        logs = [math.log(m) for m in jar.crowds(count, size, number, jar.EXHIBIT_SEED)]
        expected = jar.scatter(count, size)
        assert expected == pytest.approx(_kao(count)[1] * math.sqrt(math.pi / (2 * size)), rel=1e-14)
        assert abs(_spread(logs) / expected - 1) < 3 / math.sqrt(2 * (number - 1))


def test_for_ten_guesses_the_formula_errs_on_the_side_of_caution_by_under_a_tenth():
    logs = [math.log(m) for m in jar.crowds(659, 10, 10_000, jar.EXHIBIT_SEED)]
    ratio = _spread(logs) / jar.scatter(659, 10)
    assert 0.9 < ratio < 1


def test_phi_is_marsaglia_s_series_as_the_standard_library_s_erf_gives_it():
    for k in range(-100, 101):
        x = k / 10
        assert abs(jar.normal_cdf(x) - _phi(x)) < 2e-15, x
    assert jar.normal_cdf(-8) == 0 and jar.normal_cdf(8) == 1


def test_the_chance_within_a_share_is_the_normal_distribution_s_between_the_two_bounds():
    for count in jar.JARS:
        for n in (1, 10, 100, 1000):
            lean, s = jar.crowd(count).lean, jar.scatter(count, n)
            for share in (0.01, 0.05, 0.5):
                by_hand = _phi((math.log(1 + share) - lean) / s) - _phi((math.log(1 - share) - lean) / s)
                assert guess_within(count, n, share) == pytest.approx(by_hand, abs=1e-14)


def test_a_thousand_crowds_of_a_hundred_land_within_5_percent_as_often_as_the_formula_says():
    for count in (139, 659):
        medians = jar.crowds(count, 100, 1000, jar.EXHIBIT_SEED)
        share = sum(1 for m in medians if abs(m / count - 1) < 0.05) / len(medians)
        p = guess_within(count, 100, 0.05)
        assert abs(share - p) < 3 * math.sqrt(p * (1 - p) / len(medians))


def test_the_median_of_a_hundred_lands_within_5_percent_49_percent_at_139_10_at_659_and_almost_never_of_a_thousand():
    assert round(100 * guess_within(139, 100, 0.05)) == 49
    assert round(100 * guess_within(139, 100, 0.05), 1) == 49.5
    assert round(100 * guess_within(659, 100, 0.05)) == 10
    assert guess_within(659, 1000, 0.05) < 1e-4
    assert round(guess_within(659, 1000, 0.05), 5) == 6e-5


def test_with_more_people_the_chance_falls_towards_nought_where_the_lean_is_over_5_percent_and_rises_where_under():
    sizes = (10, 100, 1000, 10_000)
    for count in (54, 659, 5897):
        assert abs(math.expm1(jar.crowd(count).lean)) > 0.05
        assert guess_within(count, 10_000, 0.05) < 1e-12
        assert guess_within(count, 1000, 0.05) < guess_within(count, 10, 0.05)
    assert abs(math.expm1(jar.crowd(139).lean)) < 0.05
    chances = [guess_within(139, n, 0.05) for n in sizes]
    assert chances == sorted(chances) and chances[-1] > 0.95


def test_a_hundred_guesses_at_659_scatter_by_0_093_and_land_between_23_and_7_percent_low_two_times_in_three():
    assert round(jar.scatter(659, 100), 3) == 0.093
    low, high = guess_band(659, 100)
    assert (round(100 * low), round(100 * high)) == (-23, -7)
    assert _phi(1) - _phi(-1) == pytest.approx(0.6827, abs=1e-4)


def test_a_single_guess_at_the_exhibit_s_jar_is_off_by_a_third_or_more_more_often_than_not():
    c = jar.crowd(659)
    p = _phi((math.log(2 / 3) - c.lean) / c.sigma) + 1 - _phi((math.log(4 / 3) - c.lean) / c.sigma)
    assert p > 0.5
    gs = jar.guesses(659, jar.MOST_GUESSES, jar.EXHIBIT_SEED)
    assert sum(1 for g in gs if abs(g / 659 - 1) > 1 / 3) / len(gs) > 0.5


def test_twice_the_middle_is_as_common_as_half_of_it():
    c = jar.crowd(659)
    gs = jar.guesses(659, jar.MOST_GUESSES, jar.EXHIBIT_SEED)
    above = sum(1 for g in gs if g >= 2 * c.median) / len(gs)
    below = sum(1 for g in gs if g <= c.median / 2) / len(gs)
    p = 1 - _phi(math.log(2) / c.sigma)
    for share in (above, below):
        assert abs(share - p) < 3 * math.sqrt(p * (1 - p) / len(gs))


def test_galton_s_ox_9_lb_or_0_75_percent_high_and_by_wallis_11_lb_or_0_92_percent_the_mean_exactly_right():
    assert jar.GALTON_GUESSES == 787
    assert jar.GALTON_MEDIAN_LB - jar.GALTON_OX_LB == 9
    assert round(100 * jar.error(jar.GALTON_MEDIAN_LB, jar.GALTON_OX_LB), 2) == 0.75
    assert round(100 * jar.error(jar.GALTON_MEDIAN_LB, jar.GALTON_OX_LB), 1) == 0.8
    assert jar.ARCHIVE_MEDIAN_LB - jar.ARCHIVE_OX_LB == 11
    assert round(100 * jar.error(jar.ARCHIVE_MEDIAN_LB, jar.ARCHIVE_OX_LB), 2) == 0.92
    assert jar.error(jar.GALTON_MEAN_LB, jar.ARCHIVE_OX_LB) == 0


def test_galton_s_crowd_scattered_far_more_narrowly_than_any_jar_s_and_its_long_tail_lay_low():
    # Wallis's quartiles of the 787 guesses, 1162 and 1236 lb: half their
    # spread in the logarithm, against a jar's 0.6745·σ.
    galton_half = math.log(1236 / 1162) / 2
    assert all(galton_half < jar.crowd(j).sigma * 0.6745 / 5 for j in jar.JARS)
    assert jar.GALTON_MEAN_LB < jar.GALTON_MEDIAN_LB and jar.GALTON_MEAN_LB < jar.ARCHIVE_MEDIAN_LB
    assert all(jar.crowd(j).mean > jar.crowd(j).median for j in jar.JARS)


def test_beaten_counts_the_guesses_further_from_the_count_than_an_estimate():
    gs = (100, 600, 650, 700, 2000)
    assert guess_beaten(gs, 659, 659) == 5
    assert guess_beaten(gs, 600, 659) == 2
    assert guess_beaten(gs, 2000, 659) == 0


def test_every_guess_case_holds_and_the_figures_its_words_name_are_these():
    results = {r.key: r for r in checks.results("guess")}
    assert set(results) == {"galton_ox", "kao_median", "kao_mean", "median_scatter", "within_five"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert results["galton_ox"].expected == 9 / 1198
    k = results["kao_median"]
    assert (round(k.expected, 1), k.measured) == (559.4, 556.0)
    assert (round(100 * k.deviation, 1), round(100 * k.tolerance, 1)) == (0.6, 2.8)
    assert round(jar.scatter(659, 10_000), 4) == 0.0093
    m = results["kao_mean"]
    assert (round(m.expected, 1), round(m.measured, 1)) == (734.8, 732.7)
    assert (round(100 * m.deviation, 1), round(100 * m.tolerance, 1)) == (0.3, 2.6)
    s = results["median_scatter"]
    assert (round(s.expected, 4), round(s.measured, 4)) == (0.0926, 0.0909)
    assert (round(100 * s.deviation, 1), round(100 * s.tolerance, 1)) == (1.8, 6.7)
    assert round(100 / math.sqrt(2 * 999), 1) == 2.2
    w = results["within_five"]
    assert (round(100 * w.expected, 1), w.measured) == (49.5, 0.472)
    assert (round(100 * w.deviation, 1), round(100 * w.tolerance, 1)) == (4.6, 9.6)
    assert (round(jar.crowd(139).lean, 3), round(jar.scatter(139, 100), 3)) == (0.039, 0.061)


# ── the refusals ─────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "call",
    [
        lambda: jar.crowd(53),
        lambda: jar.crowd(27_853),
        lambda: jar.guesses(659, 0, 1),
        lambda: jar.guesses(659, jar.MOST_GUESSES + 1, 1),
        lambda: jar.guesses(659, 1, -1),
        lambda: jar.guesses(659, 1, 2**32),
        lambda: jar.middles(()),
        lambda: jar.middles((1.0, 0.0)),
        lambda: jar.error(1.0, 0.0),
        lambda: jar.scatter(659, 0),
        lambda: guess_within(659, 100, 0.0),
        lambda: guess_within(659, 100, 1.0),
        lambda: jar.crowds(659, 100, 0, 1),
        lambda: jar.crowds(659, 1000, 101, 1),
        lambda: jar.crowds(659, 0, 10, 1),
    ],
)
def test_the_jar_refuses_what_it_cannot_be(call):
    with pytest.raises(ValueError):
        call()
