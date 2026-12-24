"""The engine of the last match: every figure the page's prose states, and Bouton's rule held to what it
replaces, every game tried to its end without it."""

from __future__ import annotations

from functools import cache
from itertools import combinations_with_replacement, product

import pytest

from staunlabor.domain.checks.nim import CASES
from staunlabor.domain.experiments import nim_game as e

PAGE = e.heaps_of(e.Start())


@cache
def _wins(heaps: e.Heaps, last: e.Last) -> bool:
    """Whether the player to move can win, by trying every move; no rule. Before an empty table the
    other has just taken the last match."""
    if max(heaps) == 0:
        return last == "loses"
    return any(not _wins(e.after(heaps, move), last) for move in e.moves(heaps))


@pytest.mark.parametrize("last", e.LASTS)
def test_the_rule_names_the_lost_positions_as_trying_every_game_does(last: e.Last):
    for a, b, c, d in combinations_with_replacement(range(7), 4):
        assert e.safe((a, b, c, d), last) == (not _wins((a, b, c, d), last)), (a, b, c, d)


def test_three_four_and_five_leave_the_two_without_a_partner():
    assert PAGE == (3, 4, 5, 0)
    assert e.columns(PAGE) == [0, 2, 1, 2]
    assert e.nim_sum(PAGE) == 2
    # One good move of the twelve: two from the first heap, and every group has its partner.
    assert (e.good_moves(PAGE, "wins"), len(e.moves(PAGE))) == ([(0, 2)], 12)
    assert e.columns((1, 4, 5, 0)) == [0, 2, 0, 2]
    assert all(sum(group for group in e.GROUPS if h & group) == h for h in range(e.MOST + 1))


def test_from_a_safe_position_no_move_is_safe_and_from_any_other_one_is():
    for last in e.LASTS:
        for a, b, c, d in combinations_with_replacement(range(11), 4):
            if max(a, b, c, d) > 0:
                assert (e.good_moves((a, b, c, d), last) == []) == e.safe((a, b, c, d), last)


def test_three_heaps_have_no_good_move_or_one_or_three():
    assert {len(e.good_moves(heaps, "wins")) for heaps in e.triples(16)} == {0, 1, 3}


def test_35_of_the_680_starts_are_lost_for_whoever_begins():
    assert e.safe_starts(16) == (35, 680)
    assert 680 - 35 == 645
    assert round(100 * 35 / 680, 1) == 5.1
    for n in (2, 3, 4):
        lost, starts = e.safe_starts(2**n)
        assert lost == (2 ** (n - 1) - 1) * (2**n - 1) / 3
        assert lost / starts == pytest.approx((2 ** (n - 1) - 1) / (2 ** (n - 1) * (2**n + 1)), rel=1e-12)


def test_the_last_match_that_loses_changes_the_rule_among_single_matches_only():
    for a, b, c, d in combinations_with_replacement(range(11), 4):
        same = e.safe((a, b, c, d), "wins") == e.safe((a, b, c, d), "loses")
        assert same == (max(a, b, c, d) > 1)
    assert e.good_moves((1, 1, 5, 0), "wins") == [(2, 5)]
    assert e.good_moves((1, 1, 5, 0), "loses") == [(2, 4)]


def test_guessing_wins_one_game_in_11340():
    assert 1 / e.guess_chance(PAGE, "wins") == pytest.approx(11_340, rel=1e-9)
    assert e.guess_chance((5, 9, 12, 0), "wins") == 0
    assert e.guess_chance((1, 1, 1, 0), "wins") == 1
    # The order of the heaps does not matter.
    assert e.guess_chance((5, 0, 3, 4), "loses") == e.guess_chance((3, 4, 5, 0), "loses")
    # Never where the start is safe, and now and then everywhere else.
    for last in e.LASTS:
        for heaps in e.triples(8):
            assert (e.guess_chance(heaps, last) == 0) == e.safe(heaps, last)


@pytest.mark.parametrize("last", e.LASTS)
def test_the_page_never_loses_from_a_position_it_can_win(last: e.Last):
    """Against every answer, from every start of three small heaps that is not safe."""

    @cache
    def held(heaps: e.Heaps) -> bool:
        left = e.after(heaps, e.reply(heaps, last))
        if max(left) == 0:
            return last == "wins"
        beyond = (e.after(left, move) for move in e.moves(left))
        return all(last == "loses" if max(after) == 0 else held(after) for after in beyond)

    assert all(held(heaps) for heaps in e.triples(7) if not e.safe(heaps, last))


def test_the_page_takes_as_few_as_it_can():
    assert e.reply((7, 11, 13, 0), "wins") == (2, 1)
    assert e.reply((5, 9, 12, 0), "wins") == (2, 1), "one from the largest heap, where no move is good"
    # The preview's first move: seven of the nine.
    assert e.reply((5, 7, 9, 0), "wins") == (2, 7)


def test_every_first_heap_has_exactly_one_second_heap():
    for last in e.LASTS:
        for c, d in product(range(16), repeat=2):
            second = e.partners(c, d, last)
            assert sorted(second) == list(range(16))
            assert all(sum(e.safe((a, b, c, d), last) for b in range(16)) == 1 for a in (0, 1, 7, 15))


def test_the_engine_refuses_what_is_no_game():
    for start in (e.Start(a=0), e.Start(b=16), e.Start(d=-1), e.Start(c=2.5), e.Start(last="draws")):  # type: ignore[arg-type]
        with pytest.raises(ValueError):
            e.heaps_of(start)
    for move in ((0, 0), (0, 4), (4, 1), (3, 1), (-1, 1)):
        with pytest.raises(ValueError):
            e.after(PAGE, move)
    for empty in (e.reply, e.guess_chance):
        with pytest.raises(ValueError):
            empty((0, 0, 0, 0), "wins")
    for below in (1, 17):
        with pytest.raises(ValueError):
            e.safe_starts(below)


def test_the_six_checks_hold_and_their_words_are_right():
    values = {case.key: (case.expected(), case.measured()) for case in CASES}
    assert values == {
        "sum": (2, 2),
        "move": (10, 10),
        "count": (35, 35),
        "trying": (64, 64),
        "misere": (4, 4),
        "guess": (25, 25),
    }
    assert 8**3 == 512, "the positions tried"
    for lost in ((5, 9, 12, 0), (2, 5, 7, 0)):
        assert e.safe(lost, "wins")
