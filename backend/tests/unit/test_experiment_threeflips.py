"""Three coins against three (``penney_game.py``): every figure the page's words state, the odds held against a chain of tosses
solved exactly, the rule against all other answers, the games drawn, and what the engine refuses."""

from __future__ import annotations

import math
from fractions import Fraction

import pytest

from staunlabor.domain.experiments.penney_game import (
    APART,
    MOST_GAMES,
    STEPS,
    TRIPLES,
    Setup,
    answer,
    duel,
    leading,
    match,
    tosses,
)

PAIRS = [(a, b) for a in TRIPLES for b in TRIPLES if a != b]


def solved(first: str, second: str, heads: Fraction = Fraction(1, 2)) -> tuple[Fraction, Fraction]:
    """The second row's chance and the average tosses, from the chain of the last two tosses: Gauss' elimination over fractions."""
    ends = ("HH", "HT", "TH", "TT")
    chance = {"H": heads, "T": 1 - heads}
    rows = []
    for i, end in enumerate(ends):
        row = [Fraction(int(i == j)) for j in range(4)] + [Fraction(0), Fraction(1)]
        for coin, p in chance.items():
            last = end + coin
            if last == second:
                row[4] += p
            elif last != first:
                row[ends.index(last[1:])] -= p
        rows.append(row)
    for i in range(4):
        pivot = next(k for k in range(i, 4) if rows[k][i] != 0)
        rows[i], rows[pivot] = rows[pivot], rows[i]
        rows[i] = [x / rows[i][i] for x in rows[i]]
        for k in range(4):
            if k != i:
                rows[k] = [x - rows[k][i] * y for x, y in zip(rows[k], rows[i], strict=True)]
    start = [chance[end[0]] * chance[end[1]] for end in ends]
    won = sum((s * row[4] for s, row in zip(start, rows, strict=True)), Fraction(0))
    return won, 2 + sum((s * row[5] for s, row in zip(start, rows, strict=True)), Fraction(0))


@pytest.mark.parametrize(("first", "second"), PAIRS)
def test_conways_odds_and_the_length_are_those_of_the_chain_of_tosses(first: str, second: str):
    found = duel(first, second)
    won, length = solved(first, second)
    assert found.chance == pytest.approx(float(won), abs=1e-12)
    assert found.length == pytest.approx(float(length), abs=1e-12)
    assert Fraction(found.odds[0], sum(found.odds)) == won


def test_the_rule_names_the_best_answer_to_every_row_and_the_only_best_one():
    for first in TRIPLES:
        best = duel(first, answer(first)).chance
        others = [duel(first, row).chance for row in TRIPLES if row not in (first, answer(first))]
        assert max(others) < best


def test_the_opposite_middle_coin_keeps_both_overlaps_small():
    for first in TRIPLES:
        # The answer's end is never its own beginning, and the first row's last two coins are never the answer's first two.
        assert leading(answer(first), answer(first)) == 4
        assert leading(first, answer(first)) <= 1


def test_the_odds_of_the_rule_are_seven_three_and_two_to_one():
    odds = {first: (answer(first), duel(first, answer(first)).odds) for first in TRIPLES}
    assert odds == {
        "HHH": ("THH", (7, 1)),
        "HHT": ("THH", (3, 1)),
        "HTH": ("HHT", (2, 1)),
        "HTT": ("HHT", (2, 1)),
        "THH": ("TTH", (2, 1)),
        "THT": ("TTH", (2, 1)),
        "TTH": ("HTT", (3, 1)),
        "TTT": ("HTT", (7, 1)),
    }


def test_the_first_player_can_hope_for_one_game_in_three_at_most():
    assert max(1 - duel(first, answer(first)).chance for first in TRIPLES) == pytest.approx(1 / 3)


def test_four_rows_beat_one_another_in_a_circle():
    row, circle = "HHT", []
    for _ in range(4):
        circle.append(row)
        row = answer(row)
    assert circle == ["HHT", "THH", "TTH", "HTT"]
    assert row == "HHT"


def test_the_waiting_times_are_fourteen_ten_and_eight_tosses():
    waits = {row: duel(row, answer(row)).wait_first for row in TRIPLES}
    assert waits == {"HHH": 14, "TTT": 14, "HTH": 10, "THT": 10, "HHT": 8, "HTT": 8, "THH": 8, "TTH": 8}


def test_waiting_times_do_not_decide_who_comes_first():
    # Both wait eight tosses, and it is three to one; ten against eight, and it is even.
    start = duel("HHT", "THH")
    assert (start.wait_first, start.wait_second, start.odds) == (8, 8, (3, 1))
    even = duel("HTH", "THH")
    assert (even.wait_first, even.wait_second, even.odds) == (10, 8, (1, 1))


def test_a_game_takes_five_to_seven_tosses_on_average():
    lengths = [duel(*pair).length for pair in PAIRS]
    assert min(lengths) == pytest.approx(5)
    assert max(lengths) == pytest.approx(7)
    assert duel("HHT", "THH").length == pytest.approx(6.5)


def test_the_worked_example_of_the_leading_numbers():
    assert [leading("HHT", "HHT"), leading("HHT", "THH"), leading("THH", "THH"), leading("THH", "HHT")] == [4, 1, 4, 3]
    # Two heads and a tail win only if no tail comes before two heads: 1/8 + 1/16 + 1/32 + … = 1/4.
    assert sum(1 / 2**n for n in range(3, 60)) == pytest.approx(1 / 4)


def test_three_heads_win_only_with_the_first_three_tosses():
    for game in range(1, 2001):
        row = tosses(1969, game, "HHH", "THH")
        assert row.endswith("HHH") == (row == "HHH")


def test_a_coin_that_mostly_falls_on_heads_can_favour_the_first_player():
    # Miller's figure 2a: against every answer three heads come first more often than not if the coin shows heads 19 times of 20.
    lopsided = Fraction(19, 20)
    assert all(solved("HHH", row, lopsided)[0] < Fraction(1, 2) for row in TRIPLES if row != "HHH")


def test_a_game_ends_with_the_first_of_the_two_rows():
    for game in range(1, 300):
        row = tosses(7, game, "HTH", "TTH")
        assert row[-3:] in ("HTH", "TTH")
        assert "HTH" not in row[:-1]
        assert "TTH" not in row[:-1]


def test_another_answer_judges_the_same_tosses():
    for game in range(1, 100):
        one, other = tosses(1969, game, "HHT", "THH"), tosses(1969, game, "HHT", "TTT")
        assert one.startswith(other) or other.startswith(one)


def test_a_game_past_its_own_tosses_comes_less_than_once_in_a_million_million():
    for first, second in PAIRS:
        open_games = dict.fromkeys(("HH", "HT", "TH", "TT"), 0.25)
        for _ in range(32 * APART - 2):
            after = dict.fromkeys(open_games, 0.0)
            for end, share in open_games.items():
                for coin in "HT":
                    if end + coin not in (first, second):
                        after[end[1] + coin] += share / 2
            open_games = after
        assert sum(open_games.values()) < 1e-12


def test_the_page_opens_on_a_game_of_four_tosses_that_the_answer_wins():
    page = Setup()
    assert tosses(page.seed, 1, page.first, page.second) == "HTHH"
    assert tosses(page.seed, 2, page.first, page.second) == "THH"
    assert page.second == answer(page.first)
    assert [won for _, won in match(page.seed, 3, page.first, page.second).trail] == [1, 2, 2]


def test_the_checks_4096_games_stray_by_a_hundredth_of_their_share():
    assert math.sqrt(2 / 3 * 1 / 3 / 4096) / (2 / 3) == pytest.approx(0.011, abs=0.0005)
    assert match(1969, 4096, "HTT", "HHT").won / 4096 == pytest.approx(2 / 3, rel=0.033)


@pytest.mark.parametrize("first", TRIPLES)
def test_the_drawn_games_come_near_the_odds(first: str):
    games = 10_000
    found, says = match(3, games, first, answer(first)), duel(first, answer(first))
    assert found.won / games == pytest.approx(says.chance, abs=0.015)
    assert found.tosses / games == pytest.approx(says.length, abs=0.2)


def test_the_count_is_kept_at_the_steps_and_at_the_last_game():
    found = match(1969, 57, "HHT", "THH")
    assert [games for games, _ in found.trail] == [*(step for step in STEPS if step < 57), 57]
    assert found.trail[-1][1] == found.won
    assert STEPS[-1] == MOST_GAMES


@pytest.mark.parametrize("row", ["", "HH", "HHHH", "HHX", "hht"])
def test_a_row_is_three_of_heads_and_tails(row: str):
    with pytest.raises(ValueError, match="three of H and T"):
        answer(row)
    with pytest.raises(ValueError, match="three of H and T"):
        duel("HHH", row)
    with pytest.raises(ValueError, match="three of H and T"):
        match(1, 1, row, "HHH")


def test_the_same_row_twice_and_too_many_games_are_refused():
    with pytest.raises(ValueError, match="two different rows"):
        duel("HHT", "HHT")
    for games in (0, MOST_GAMES + 1, 2.5):
        with pytest.raises(ValueError, match="1 to 100000 games"):
            match(1, games, "HHT", "THH")  # type: ignore[arg-type]
