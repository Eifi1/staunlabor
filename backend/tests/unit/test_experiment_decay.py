"""Decay with dice: the engine against the decay law and the binomial
distribution, and every figure its page states.

The second computation is written here: the mean count by exact fractions,
the spread by the binomial distribution of the dice still in, the throws
until the box is empty by summing the chance that some die is left, the
generator against Mulberry32's published first draw, a run by counting its
dice's faces.
"""

from __future__ import annotations

import math
from fractions import Fraction

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import decay, galton

pytestmark = pytest.mark.unit

SIX = 1 / 6


def test_the_chance_is_the_faces_taken_out_over_the_faces():
    assert decay.chance(6, 1) == SIX
    assert decay.chance(6, 2) == 1 / 3
    assert decay.chance(20, 1) == 0.05
    assert decay.chance(4, 3) == 0.75
    assert decay.DICE == (4, 6, 8, 10, 12, 20)


def test_the_mean_count_is_n0_times_five_sixths_to_the_throws_and_the_decay_law_through_it():
    c = decay.curve(100, SIX, 30)
    for k, mean in enumerate(c.mean):
        assert mean == pytest.approx(float(100 * Fraction(5, 6) ** k), rel=1e-13)
        # The law N₀·e^(−λt) with λ = ln(6/5) goes through every whole throw.
        assert decay.expected(100, SIX, k) == pytest.approx(mean, rel=1e-13)
    assert decay.rate(SIX) == pytest.approx(math.log(6 / 5), rel=1e-15)


def test_the_stepped_spread_is_the_binomial_spread_of_the_dice_still_in():
    for dice, p in ((100, SIX), (1000, 0.05), (10, 0.75), (1, 0.5)):
        c = decay.curve(dice, p, 40)
        for k, spread in enumerate(c.spread):
            left = (1 - p) ** k
            assert spread == pytest.approx(math.sqrt(dice * left * (1 - left)), rel=1e-10, abs=1e-12)


def test_the_box_empties_after_the_sum_of_the_chances_that_a_die_is_left():
    # P(T > k) = 1 − (1 − qᵏ)^N by exact fractions for a small box, summed far out.
    q = Fraction(5, 6)
    by_hand = sum(1 - (1 - q**k) ** 3 for k in range(400))
    assert decay.empty_after(3, SIX) == pytest.approx(float(by_hand), rel=1e-12)
    # One die stays 1/p throws: the geometric distribution's mean.
    assert decay.empty_after(1, SIX) == pytest.approx(6, rel=1e-12)
    assert decay.empty_after(1, 0.05) == pytest.approx(20, rel=1e-12)


def test_the_generator_is_mulberry32_as_the_galton_board_draws_it():
    # mulberry32(1)'s first draw, as every JavaScript copy of it gives it.
    assert decay.uniforms(1, 1)[0] == 0.6270739405881613
    assert decay.uniforms(decay.EXHIBIT_SEED, 50) == galton.uniforms(decay.EXHIBIT_SEED, 50)
    assert decay.uniforms(2**32 - 1, 8) == galton.uniforms(2**32 - 1, 8)


def test_a_run_throws_the_dice_still_in_in_their_places_order_and_takes_out_the_marked_faces():
    run = decay.throw(100, 6, 1, decay.EXHIBIT_SEED)
    assert run == decay.throw(100, 6, 1, decay.EXHIBIT_SEED), "the same seed, the same run"
    u = decay.uniforms(decay.EXHIBIT_SEED, 100 + run.counts[1])
    # The first throw: every die one draw, in its place's order.
    assert tuple(f[0] for f in run.faces) == tuple(math.floor(x * 6) + 1 for x in u[:100])
    # The second: the dice still in take the next draws.
    still = [i for i in range(100) if run.faces[i][0] != 6]
    assert [run.faces[i][1] for i in still] == [math.floor(x * 6) + 1 for x in u[100:]]
    for faces, life in zip(run.faces, run.lifetimes, strict=True):
        assert len(faces) == life
        assert faces[-1] == 6 and 6 not in faces[:-1]
    for k in range(len(run.counts)):
        assert run.counts[k] == sum(1 for life in run.lifetimes if life > k)
    assert run.counts[-1] == 0 and run.counts[-2] > 0


def test_ones_and_twos_never_go_and_the_highest_faces_do():
    run = decay.throw(50, 20, 3, 7)
    assert all(f[-1] >= 18 for f in run.faces)
    assert all(max(f[:-1], default=0) <= 17 for f in run.faces)
    sure = decay.throw(200, 4, 3, 0)
    assert all(f[-1] >= 2 and all(x == 1 for x in f[:-1]) for f in sure.faces)


def test_a_thousand_dice_fall_along_the_curve_within_four_standard_deviations():
    for seed in (0, decay.EXHIBIT_SEED, 2**32 - 1):
        run = decay.throw(1000, 6, 1, seed)
        c = decay.curve(1000, SIX, len(run.counts) - 1)
        for count, mean, spread in zip(run.counts[1:15], c.mean[1:15], c.spread[1:15], strict=True):
            assert abs(count - mean) <= 4 * spread


def test_each_throw_takes_out_the_binomial_share_of_the_dice_still_in():
    # The first throw of a thousand dice from a hundred seeds: a sixth go,
    # scattering by √(N·p·(1 − p)) = 11.8 dice.
    out = [1000 - decay.throw(1000, 6, 1, seed).counts[1] for seed in range(100)]
    mean = sum(out) / len(out)
    spread = math.sqrt(sum((x - mean) ** 2 for x in out) / (len(out) - 1))
    assert round(math.sqrt(1000 * SIX * (1 - SIX)), 1) == 11.8
    assert abs(mean - 1000 * SIX) < 4 * 11.8 / math.sqrt(100)
    assert 9 < spread < 15


def test_a_die_has_no_memory_the_dice_left_after_five_throws_stay_six_more():
    run = decay.throw(1000, 6, 1, decay.EXHIBIT_SEED + 1)
    older = [life - 5 for life in run.lifetimes if life > 5]
    error = math.sqrt(5 / 6) * 6 / math.sqrt(len(older))
    assert abs(sum(older) / len(older) - 6) < 3 * error


# ── the page's figures ───────────────────────────────────────────────────────


def test_the_exhibit_is_a_hundred_dice_the_sixes_out_from_the_seed_1907():
    assert (decay.EXHIBIT_DICE, decay.EXHIBIT_SIDES, decay.EXHIBIT_MARKED) == (100, 6, 1)
    assert decay.EXHIBIT_SEED == 1907
    assert decay.MOST_DICE == 1000


def test_a_six_goes_with_0_167_the_rate_is_0_182_and_half_the_dice_go_in_3_80_throws():
    f = decay.figures(100, 6, 1)
    assert round(f.p, 3) == 0.167
    assert round(f.rate, 3) == 0.182
    assert round(f.half_life, 2) == 3.80
    # "knapp vier", "knapp acht": just under four and eight throws.
    assert 3.5 < f.half_life < 4 and 7 < 2 * f.half_life < 8


def test_taking_the_chance_for_the_rate_gives_6_ln_2_4_16_throws():
    f = decay.figures(100, 6, 1)
    assert f.continuous_half_life == pytest.approx(6 * math.log(2))
    assert round(f.continuous_half_life, 2) == 4.16
    # Its curve halves there, and lies above the dice's after every throw.
    assert decay.continuous(100, SIX, f.continuous_half_life) == pytest.approx(50, rel=1e-12)
    assert all(decay.continuous(100, SIX, k) > decay.expected(100, SIX, k) for k in range(1, 30))


def test_a_d20_with_one_face_out_halves_in_13_51_throws_against_13_86():
    f = decay.figures(100, 20, 1)
    assert round(f.half_life, 2) == 13.51
    assert round(f.continuous_half_life, 2) == 13.86


def test_a_six_or_a_one_halves_the_box_in_1_71_throws():
    assert round(decay.figures(100, 6, 2).half_life, 2) == 1.71


def test_a_die_stays_six_throws_on_average():
    assert decay.figures(100, 6, 1).mean_life == 6


def test_a_throw_of_a_hundred_takes_out_16_7_dice_give_or_take_3_7():
    assert round(100 * SIX, 1) == 16.7
    assert round(math.sqrt(100 * SIX * (1 - SIX)), 1) == 3.7
    assert round(decay.curve(100, SIX, 1).spread[1], 1) == 3.7


def test_after_four_throws_48_2_dice_are_left_give_or_take_5_0():
    c = decay.curve(100, SIX, 4)
    assert round(c.mean[4], 1) == 48.2
    assert round(c.spread[4], 1) == 5.0


def test_at_one_half_life_the_band_is_half_the_root_of_the_dice_5_of_100_and_16_of_1000():
    for dice, band in ((100, 5.0), (1000, 15.8)):
        left = (5 / 6) ** decay.figures(dice, 6, 1).half_life
        assert left == pytest.approx(0.5, rel=1e-12)
        assert round(math.sqrt(dice * left * (1 - left)), 1) == band == round(math.sqrt(dice) / 2, 1)


def test_a_hundred_dice_are_gone_after_29_throws_on_average_a_thousand_only_12_6_later():
    hundred, thousand = decay.empty_after(100, SIX), decay.empty_after(1000, SIX)
    assert round(hundred) == 29
    assert round(thousand, 1) == 41.6
    assert round(thousand - hundred, 1) == 12.6
    assert round(decay.empty_after(10, SIX), 1) == 16.6


def test_the_exhibits_run_is_half_gone_after_five_throws_and_empty_after_23():
    run = decay.throw(100, 6, 1, decay.EXHIBIT_SEED)
    assert run.counts[:6] == (100, 88, 78, 63, 51, 44)
    assert len(run.counts) - 1 == 23
    assert sum(run.lifetimes) / 100 == pytest.approx(6.19)


def test_a_thousand_dice_from_the_seed_stay_6_017_throws_0_1_standard_errors_over_six():
    run = decay.throw(1000, 6, 1, decay.EXHIBIT_SEED)
    stay = sum(run.lifetimes) / 1000
    assert stay == pytest.approx(6.017)
    error = math.sqrt(5 / 6) * 6 / math.sqrt(1000)
    assert round(error, 3) == 0.173
    assert round((stay - 6) / error, 1) == 0.1


# ── the checks ───────────────────────────────────────────────────────────────


def test_every_decay_case_holds_and_the_figures_its_words_name_are_these():
    results = {r.key: r for r in checks.results("decay")}
    assert set(results) == {"half_life", "four_throws", "three_half_lives", "spread", "stay", "six_or_one"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert round(results["half_life"].expected, 4) == 3.8018
    assert round(results["four_throws"].expected, 2) == 48.23
    assert results["three_half_lives"].expected == 12.5
    # "nach drei Halbwertszeiten, 11.4 Würfen"; 100·625/1296 is (5/6)⁴ of a hundred.
    assert round(3 * results["half_life"].measured, 1) == 11.4
    assert results["four_throws"].expected == pytest.approx(100 * 625 / 1296)
    assert round(results["spread"].expected, 3) == 4.997
    assert round(results["spread"].expected, 2) == 5.00
    assert round(results["stay"].measured, 3) == 6.017
    assert round(results["stay"].tolerance * 100, 2) == 8.66
    assert round(results["stay"].deviation * 100, 2) == 0.28
    assert round(results["six_or_one"].expected, 4) == 1.7095


# ── the refusals ─────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "call",
    [
        lambda: decay.chance(7, 1),
        lambda: decay.chance(6, 0),
        lambda: decay.chance(6, 6),
        lambda: decay.rate(0.0),
        lambda: decay.rate(1.0),
        lambda: decay.expected(100, SIX, -1),
        lambda: decay.expected(0, SIX, 1),
        lambda: decay.continuous(100, SIX, -1),
        lambda: decay.continuous(100, 1.0, 1),
        lambda: decay.curve(decay.MOST_DICE + 1, SIX, 3),
        lambda: decay.curve(100, SIX, -1),
        lambda: decay.curve(100, SIX, decay.MOST_THROWS + 1),
        lambda: decay.empty_after(100, 0.0),
        lambda: decay.uniforms(-1, 1),
        lambda: decay.uniforms(2**32, 1),
        lambda: decay.uniforms(0, -1),
        lambda: decay.throw(0, 6, 1, 1),
        lambda: decay.throw(100, 5, 1, 1),
        lambda: decay.throw(100, 6, 1, 2**32),
    ],
)
def test_the_box_refuses_what_it_cannot_be(call):
    with pytest.raises(ValueError):
        call()
