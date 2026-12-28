"""Good odds, too much staked: the engine against the counting its page states.

Every figure in the page's catalogue sentences is asserted here: the shares of fastest and of no growth, what a few tosses leave, the
middle, the average and the players under a franc after three hundred, Kelly's bits, and the counts of Haghani and Dewey. The sums
over the binomial distribution are held to exact fractions and to thousands of drawn players.
"""

from __future__ import annotations

import math
from fractions import Fraction

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import kelly_criterion as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()


def after(share: int, tosses: int = 300, chance: int = 60) -> e.Figures:
    return e.figures(e.Setup(chance_pct=chance, share_pct=share, tosses=tosses))


def test_the_middle_grows_fastest_at_the_edge_and_shrinks_from_just_under_twice_it():
    assert (after(0).best_pct, f"{after(0).even_pct:.1f}") == (20, "38.9")
    for chance in range(e.CHANCE_LOW, e.CHANCE_HIGH + 1):
        growth = [after(share, 0, chance).growth_pct for share in range(101)]
        best, even = 2 * chance - 100, after(0, 0, chance).even_pct
        assert growth.index(max(growth)) == after(0, 0, chance).best_pct == best
        assert 1.85 * best < even < 2 * best
        assert all((rate > 0) == (0 < share < even) for share, rate in enumerate(growth) if share)


def test_the_status_line_calls_a_rate_still_only_next_to_the_turning_point():
    still = [
        (chance, share)
        for chance in range(e.CHANCE_LOW, e.CHANCE_HIGH + 1)
        for share in range(1, 100)
        if abs(after(share, 0, chance).growth_pct) < 0.005
    ]
    assert (51, 4) in still
    assert all(abs(share - after(0, 0, chance).even_pct) < 1 for chance, share in still)


def test_the_rates_of_the_page():
    assert [f"{after(share, 0).growth_pct:.2f}" for share in (10, 20, 40)] == ["1.52", "2.03", "-0.24"]
    assert after(10, 0).growth_pct / after(20, 0).growth_pct == pytest.approx(0.75, abs=0.01)
    assert after(20, 0).average_growth_pct == 4


def test_a_win_and_a_loss_do_not_cancel():
    assert (e.money(50, 1, 0), e.money(50, 1, 1)) == (150, 75)
    assert (round(e.money(50, 3, 2)), round(e.money(20, 3, 2))) == (84, 111)


def test_half_staked_leaves_74_of_100_under_a_franc_and_13_ahead_while_the_average_is_260_million_million():
    half = after(50)
    assert (round(half.broke_pct), round(half.ahead_pct)) == (74, 13)
    assert half.average == pytest.approx(2.6e14, rel=0.01)
    assert half.middle < 0.005


def test_at_the_fastest_share_four_of_a_hundred_still_have_less_than_at_the_start():
    assert round(100 - after(20).ahead_pct) == 4
    assert 290 < after(20).average / after(20).middle < 320
    # Twice the share: the middle has lost half of its money.
    assert round(after(40).middle) == 48


def test_everything_staked_is_gone_after_five_tosses_in_92_of_100_cases():
    assert round(after(100, 5).broke_pct) == 92
    assert after(100, 300).middle == 0
    # The hundred of the page's start, whom the check's words put near it.
    drawn = e.table(e.Setup(share_pct=100, tosses=5), e.tosses_won(PAGE.seed, 60))
    assert abs(drawn.broke - 92) <= 5


def test_the_sums_agree_with_exact_fractions():
    p, n = Fraction(3, 5), 25
    share = Fraction(3, 10)
    ways = [
        (math.comb(n, won) * p**won * (1 - p) ** (n - won), 100 * (1 + share) ** won * (1 - share) ** (n - won))
        for won in range(n + 1)
    ]
    found = after(30, n)
    assert found.ahead_pct == pytest.approx(float(100 * sum(c for c, purse in ways if purse > 100)))
    assert found.broke_pct == pytest.approx(float(100 * sum(c for c, purse in ways if purse < 1)))
    assert found.average == pytest.approx(float(sum(c * purse for c, purse in ways)))


def test_the_growth_over_the_middle_is_that_of_the_median_of_many_tosses():
    assert 100 * (1 + after(20).growth_pct / 100) ** 300 == pytest.approx(after(20).middle, rel=1e-9)


def test_kellys_bits_are_the_doublings_a_toss_and_a_sure_wire_would_double_every_time():
    found = after(20)
    assert found.bits == pytest.approx(math.log2(1 + found.growth_pct / 100), rel=1e-12)
    assert f"{found.bits:.4f}" == "0.0290"
    assert e.money(100, 1, 0) / e.START == 2


def test_the_first_hundred_players_end_as_the_sums_let_one_expect():
    players = e.tosses_won(PAGE.seed, 60)
    assert len(players) == 100 and all(len(won) == 301 for won in players)
    half = e.table(e.Setup(tosses=300), players)
    assert (half.ahead, half.broke) == (12, 77)
    assert e.table(PAGE, players) == e.Table(ahead=0, broke=0, middle=100, richest_pct=1)


def test_the_drawn_tosses_win_as_often_as_the_coin_says():
    for chance in (51, 60, 65):
        won = sum(player[-1] for seed in range(20) for player in e.tosses_won(seed, chance))
        n = 20 * e.PLAYERS * e.MOST_TOSSES
        due = n * chance / 100
        assert abs(won - due) < 4 * math.sqrt(due * (1 - chance / 100))


def test_another_coin_makes_wins_of_the_same_draws():
    worse, better = e.tosses_won(7, 51), e.tosses_won(7, 65)
    assert all(a <= b for one, other in zip(worse, better, strict=True) for a, b in zip(one, other, strict=True))


def test_the_people_who_were_given_25_dollars():
    assert (e.SUBJECTS, e.WENT_BUST_PCT, e.REACHED_PCT, e.STAKED_ALL) == (61, 28, 21, 18)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"chance_pct": 50}, "a chance of"),
        ({"chance_pct": 66}, "a chance of"),
        ({"share_pct": -1}, "a share of"),
        ({"share_pct": 101}, "a share of"),
        ({"tosses": -1}, "0 to 300 tosses"),
        ({"tosses": 301}, "0 to 300 tosses"),
        ({"share_pct": 2.5}, "whole numbers"),
        ({"seed": -1}, "a seed"),
    ],
)
def test_a_question_without_an_answer_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        e.figures(e.Setup(**change))


def test_the_checks_hold_and_say_what_the_page_says():
    found = {result.key: result for result in results("howmuchbet")}
    assert list(found) == ["best", "rate", "even", "allin", "middle", "average"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert f"{100 * math.expm1(0.001801):.5f} {math.exp(0.001801):.7f}" == "0.18026 1.0018026"
    assert f"{found['even'].measured / 100:.5f}" == "0.11971"
    assert f"{0.6**5:.5f}" == "0.07776"
    assert (found["middle"].expected, found["average"].expected) == (42_016, 12_882_548)
