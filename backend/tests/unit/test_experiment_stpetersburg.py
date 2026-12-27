"""What is this game worth?: the engine against the counting its page states.

Every figure in the page's catalogue sentences is asserted here: the half of the games that pays two francs and the one in 16 that
covers twenty, the long games' rarity, Feller's rule at 1024 games and at a million and how far a thousand games stray from it, the
banks, the purses, and Buffon's counts. The average of a bank with an end is held to the sum over its games.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import st_petersburg as e
from staunlabor.domain.experiments import stpetersburg_bank_value as bank_value
from staunlabor.domain.experiments import stpetersburg_buffon_mean as buffon_mean
from staunlabor.domain.experiments import stpetersburg_covers as covers
from staunlabor.domain.experiments import stpetersburg_price as price
from staunlabor.domain.experiments import stpetersburg_run as run
from staunlabor.domain.experiments import stpetersburg_tosses as tosses

pytestmark = pytest.mark.unit

PAGE = e.Setup()


def test_the_first_ten_games_pay_34_francs_and_the_largest_pays_8():
    first = run(PAGE.seed, 10)
    assert [tosses(PAGE.seed, game) for game in range(1, 11)] == [1, 1, 1, 1, 3, 1, 1, 1, 2, 3]
    assert (first.total, first.largest, first.counts[:4]) == (34, 8, [7, 1, 2, 0])
    assert first.trail[0] == (1, 2.0) and first.trail[-1] == (10, 3.4)


def test_a_game_of_n_tosses_comes_half_as_often_as_one_of_n_less_one():
    games = 2**16
    counts = run(PAGE.seed, games).counts
    assert sum(counts) == games
    for i in range(8):
        due = games / 2 ** (i + 1)
        assert abs(counts[i] - due) < 4 * math.sqrt(due)


def test_the_average_is_kept_at_eight_steps_to_every_doubling_and_at_the_last_game():
    assert (e.STEPS[0], e.STEPS[-1], len(e.STEPS)) == (1, e.MOST_GAMES, 143)
    assert e.MOST_GAMES == 2**20
    # The preview's first and last step.
    assert (e.STEPS[78], e.STEPS[118]) == (4096, 131_072)
    assert [game for game, _ in run(3, 100).trail] == [step for step in e.STEPS if step < 100] + [100]


def test_half_of_the_games_pay_two_francs_and_one_in_16_covers_a_stake_of_twenty():
    assert 1 - covers(3) == 0.5
    assert covers(20) == 1 / 16
    assert [covers(stake) for stake in (1, 2, 4, 5, 100)] == [1, 1, 0.5, 0.25, 1 / 64]


def test_a_game_of_twenty_tosses_or_more_comes_once_in_a_good_half_million():
    assert 500_000 < 2**19 < 530_000
    # All 32 bits naught: once in a good four thousand million games.
    assert 4.2e9 < 2**32 < 4.3e9


def test_fellers_rule_is_ten_francs_for_1024_games_and_twenty_for_about_a_million():
    assert math.log2(1024) == 10
    assert math.log2(e.MOST_GAMES) == 20


def test_a_thousand_games_mostly_average_a_little_over_ten_eight_rows_in_ten_from_9_to_27():
    means = sorted(run(1_000_000 + 7919 * i, 1000).total / 1000 for i in range(800))
    assert 11.5 < means[400] < 13.5
    assert sum(9 <= mean <= 27 for mean in means) / 800 == pytest.approx(0.8, abs=0.045)
    assert means[80] == pytest.approx(9, abs=0.4)


def test_after_a_million_games_one_large_win_can_still_lift_the_average_far_above_the_rule():
    # A game of 23 tosses adds eight francs to the average of 2**20 games, two fifths of the rule's twenty; more than one row in
    # five has a game at least that long.
    assert 2**23 / e.MOST_GAMES == 8 == 0.4 * math.log2(e.MOST_GAMES)
    lifted = 1 - (1 - 1 / 2**22) ** e.MOST_GAMES
    assert lifted == pytest.approx(0.22, abs=0.005)


def test_a_bank_with_an_end_pays_what_the_sum_over_its_games_says():
    for bank in (10, 100, 1000, 2048, 12_345):
        added = sum(min(2**n, bank) / 2**n for n in range(1, 200))
        assert bank_value(bank) == pytest.approx(added, rel=1e-12)


def test_the_banks_of_the_page():
    assert f"{bank_value(1e6):.2f} {bank_value(1e9):.2f}" == "20.91 30.86"
    assert e.WORLD == 83.8e12
    assert round(bank_value(e.WORLD)) == 47


def test_the_purses_of_the_page():
    assert f"{price(1000):.2f} {price(1e6):.2f}" == "10.95 20.87"
    # A thousand times the wealth: about ten francs more.
    assert price(1e6) - price(1000) == pytest.approx(10, abs=0.1)


def test_bernoullis_price_leaves_the_logarithm_of_the_wealth_as_it_was():
    for wealth in (10, 1000, 1e6):
        stake = price(wealth)
        after = sum(math.log(wealth + 2.0**n - stake) / 2**n for n in range(1, 200))
        assert after == pytest.approx(math.log(wealth), abs=1e-9)


def test_the_two_lines_all_but_coincide():
    for step in range(8, 73):
        money = 10 ** (step / 8)
        assert abs(price(money) - bank_value(money)) < (0.75 if money < 100 else 0.3)


def test_buffons_child_tossed_2048_games_and_they_paid_4_9_ecus():
    assert sum(e.BUFFON) == 2048
    assert len(e.BUFFON) == 9
    assert sum(count * 2**i for i, count in enumerate(e.BUFFON)) == 10_057
    assert f"{buffon_mean():.2f} {2 * buffon_mean():.1f}" == "4.91 9.8"
    # The page's own 2048 games, which the check's words set apart from Buffon's.
    assert f"{run(PAGE.seed, 2048).total / 2048:.2f}" == "13.56"


def test_twenty_people_bid_less_than_twice_the_first_pot():
    assert e.BID == 1.75


def test_a_question_without_an_answer_is_refused():
    for games in (0, 1_048_577, 2.5):
        with pytest.raises(ValueError, match="1 to 1048576 games"):
            run(1713, games)
    for stake in (0, 101):
        with pytest.raises(ValueError, match="a stake of 1 to 100"):
            covers(stake)
    for bank in (9, 1e15):
        with pytest.raises(ValueError, match="a bank of 10"):
            bank_value(bank)
    for wealth in (9, 1e10):
        with pytest.raises(ValueError, match="a wealth of 10"):
            price(wealth)


def test_the_checks_hold_and_say_what_the_page_says():
    found = {result.key: result for result in results("stpetersburg")}
    assert list(found) == ["thousand", "million", "bank", "covered", "first", "buffon"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert f"{found['million'].measured:.3f}" == "20.874"
    assert found["bank"].measured == 12
    assert found["covered"].measured == 25
    assert f"{100 / math.sqrt(4096):.1f}" == "1.6"
