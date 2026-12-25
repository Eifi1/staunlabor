"""Six numbers and a lucky one (`domain/experiments/lottery_odds.py`): the odds against counting every draw's matches, the
play against the odds, the money, and every figure the page's words state."""

from __future__ import annotations

import math
from itertools import combinations

import pytest

from staunlabor.domain.experiments import lottery_odds as lotto

#: Wang, Potter van Loon, van den Assem and van Dolder 2016: the tips in their data, the possible ones of the Dutch six out
#: of 45, and how often 1, 2, 3, 4, 5, 6 was among them.
PAPER_TIPS = 5_108_343
PAPER_POSSIBLE = 8_145_060
PAPER_ROW = 1_944
#: Swisslos's rules: the share of the stakes paid out, and the shares of ranks 1 and 2 and of ranks 3 to 8.
PAID_OUT, TOP_TWO, REST = 0.545, 0.305, 0.24


def _after(draws: int, hits: tuple[int, ...] = (0,) * 8) -> lotto.LotteryFigures:
    return lotto.figures(lotto.Play(draws, hits, (), 0, 0))


def test_the_odds_are_those_of_counting_every_draw() -> None:
    # A draw is told by which of the tip's six it hits: with 36 others left, each way of k fills up in C(36, 6 − k) ways.
    ways = [0] * 7
    for size in range(7):
        ways[size] = sum(1 for _ in combinations(range(6), size)) * math.comb(36, 6 - size)
    assert sum(ways) == math.comb(42, 6) == 5_245_786
    for (right, lucky), one_in in zip(lotto.RANKS, lotto.odds(), strict=True):
        assert one_in == pytest.approx(5_245_786 * 6 / (ways[right] * (1 if lucky else 5)))


def test_the_ranks_odds_are_what_the_page_and_its_words_say() -> None:
    odds = [round(o) for o in lotto.odds()]
    assert odds == [31_474_716, 6_294_943, 145_716, 29_143, 3_331, 666, 220, 44]
    assert round(lotto.at_least(3)) == 34
    assert lotto.at_least(6) == pytest.approx(5_245_786)


def test_the_jackpot_takes_three_hundred_thousand_years_on_average() -> None:
    wait = lotto.odds()[0] / lotto.DRAWS_A_YEAR
    assert wait == pytest.approx(302_641.5)
    assert wait == pytest.approx(300_000, rel=0.01)
    # Ten thousand years a second: half a minute.
    assert wait / 10_000 == pytest.approx(30, abs=0.5)
    assert math.ceil(wait) == 302_642
    # After the average wait 63 % have had it, half already after 210 000 years.
    assert lotto.by_then(lotto.odds()[0], lotto.odds()[0]) == pytest.approx(0.632, abs=5e-4)
    assert lotto.by_then(lotto.odds()[0], 209_775 * 104) == pytest.approx(0.5, abs=1e-5)


def test_the_waits_the_chart_names() -> None:
    def half_years(right: int) -> float:
        return math.log(2) * lotto.at_least(right) / lotto.DRAWS_A_YEAR

    assert half_years(3) * 12 == pytest.approx(2.75, abs=0.01)
    assert half_years(4) == pytest.approx(3.6, abs=0.05)
    assert half_years(5) == pytest.approx(161, abs=0.5)
    assert half_years(6) == pytest.approx(35_000, rel=0.002)


def test_a_life_of_playing() -> None:
    life = _after(60 * lotto.DRAWS_A_YEAR)
    assert life.years == 60
    assert life.staked_chf == 15_600
    assert life.expected_chf == pytest.approx(3_749, abs=0.5)
    assert life.expected_chf == pytest.approx(3_750, abs=1)
    assert 1 / life.jackpot_chance == pytest.approx(5_000, rel=0.01)
    assert life.jackpot_chance == pytest.approx(0.000198, abs=5e-7)
    assert 100 * life.jackpot_chance == pytest.approx(0.02, abs=2e-4)


def test_ranks_three_to_eight_give_back_sixty_centimes_of_a_tip() -> None:
    one = _after(1)
    assert one.staked_chf == 2.5
    assert one.expected_chf == pytest.approx(0.60, abs=0.001)
    assert one.expected_chf / 2.5 == pytest.approx(REST, rel=0.002)
    assert math.isclose(TOP_TWO + REST, PAID_OUT)
    # What is staked for one jackpot on average.
    assert lotto.odds()[0] * 2.5 / 1e6 == pytest.approx(78.7, abs=0.05)


def test_the_row_from_one_to_six_is_marked_three_thousand_times_too_often() -> None:
    by_chance = PAPER_TIPS / PAPER_POSSIBLE
    assert by_chance == pytest.approx(0.63, abs=0.005)
    assert PAPER_ROW / by_chance == pytest.approx(3_100, rel=0.001)


def test_the_play_draws_six_different_numbers_and_every_one_equally_often() -> None:
    tip = lotto.Tip()
    play, seen = lotto.fresh(tip), [0] * 43
    lucky = [0] * 7
    rounds = 21_000
    for _ in range(rounds):
        play = lotto.advance(tip, play, 1)
        assert len(set(play.drawn)) == 6 and play.drawn == tuple(sorted(play.drawn))
        for ball in play.drawn:
            seen[ball] += 1
        lucky[play.drawn_lucky] += 1
    assert seen[0] == lucky[0] == 0
    # 3000 times each with a spread of 51; 3500 with one of 54.
    assert all(abs(count - rounds / 7) < 4 * 51 for count in seen[1:])
    assert all(abs(count - rounds / 6) < 4 * 54 for count in lucky[1:])


def test_the_play_wins_as_often_as_the_odds_say() -> None:
    draws = 200_000
    for tip in (lotto.Tip(), lotto.Tip((1, 2, 3, 4, 5, 6), 1, 7)):
        play = lotto.advance(tip, lotto.fresh(tip), draws)
        assert play.draws == draws and play.hits[0] == 0
        for count, one_in in zip(play.hits, lotto.odds(), strict=True):
            mean = draws / one_in
            assert abs(count - mean) < 4 * math.sqrt(mean) + 1


def test_the_play_is_the_same_in_one_go_or_in_many() -> None:
    tip = lotto.Tip()
    once = lotto.advance(tip, lotto.fresh(tip), 500)
    often = lotto.fresh(tip)
    for part in (1, 99, 0, 400):
        often = lotto.advance(tip, often, part)
    assert once == often


def test_the_previews_third_draw_has_three_right_and_the_lucky_number() -> None:
    tip = lotto.Tip()
    play = lotto.advance(tip, lotto.fresh(tip), 3)
    assert play.hits == (0, 0, 0, 0, 0, 0, 1, 0)
    assert len(set(play.drawn) & set(tip.numbers)) == 3 and play.drawn_lucky == tip.lucky


def test_the_play_ends_at_the_jackpot() -> None:
    first = lotto.advance(lotto.Tip(), lotto.fresh(lotto.Tip()), 1)
    # A tip that is the first draw of the same seed.
    lucky_one = lotto.Tip(first.drawn, first.drawn_lucky)
    play = lotto.advance(lucky_one, lotto.fresh(lucky_one), 100)
    assert play.draws == 1 and play.hits == (1, 0, 0, 0, 0, 0, 0, 0)
    assert lotto.advance(lucky_one, play, 100) == play
    # The jackpot's sum is not counted.
    assert lotto.figures(play).won_chf == 0


def test_the_wins_are_counted_at_their_prizes() -> None:
    assert _after(104, (0, 1, 1, 1, 1, 1, 1, 1)).won_chf == 1_011_260


@pytest.mark.parametrize(
    ("tip", "says"),
    [
        ({"numbers": (1, 2, 3, 4, 5)}, "six different"),
        ({"numbers": (1, 2, 3, 4, 5, 5)}, "six different"),
        ({"numbers": (0, 2, 3, 4, 5, 6)}, "1 to 42"),
        ({"numbers": (1, 2, 3, 4, 5, 43)}, "1 to 42"),
        ({"lucky": 7}, "1 to 6"),
        ({"seed": 2**32}, "32 bits"),
        ({"seed": -1}, "32 bits"),
    ],
)
def test_a_wrong_tip_is_refused(tip: dict[str, object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        lotto.Tip(**tip)  # type: ignore[arg-type]


def test_draws_are_counted_in_whole_numbers() -> None:
    tip = lotto.Tip()
    for draws in (-1, 1.5, math.nan):
        with pytest.raises(ValueError, match="whole numbers"):
            lotto.advance(tip, lotto.fresh(tip), draws)  # type: ignore[arg-type]
