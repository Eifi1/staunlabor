"""The opponent who never loses: every figure the page's prose states; minimax held to the rule itself, every game played to
its end; pruning held to the search it shortens; and the refusals."""

from __future__ import annotations

import math
from functools import cache
from itertools import permutations

import pytest

from staunlabor.domain.checks.tictactoe import CASES
from staunlabor.domain.experiments import minimax as e

THREE_LEFT = "o.o.x.xox"


def _free(board: str) -> list[int]:
    return [k for k in range(9) if board[k] == "."]


def _over(board: str) -> bool:
    return e.winner(board) is not None or not _free(board)


@cache
def _reached() -> frozenset[str]:
    """Every position a game can lead to."""
    seen, left = {e.EMPTY}, [e.EMPTY]
    while left:
        board = left.pop()
        if not _over(board):
            fresh = {e.after(board, k) for k in _free(board)} - seen
            seen |= fresh
            left.extend(fresh)
    return frozenset(seen)


@cache
def _outcome(board: str) -> int:
    """1, 0 or -1 for the cross, by the rule alone: no weight for a quick win."""
    if _over(board):
        return {"x": 1, "o": -1, None: 0}[e.winner(board)]
    outcomes = [_outcome(e.after(board, k)) for k in _free(board)]
    return max(outcomes) if e.turn(board) == "x" else min(outcomes)


def _walk(board: str, order: tuple[int, ...], alpha: float, beta: float) -> tuple[float, int]:
    """Alpha-beta written again, its squares in any order."""
    if _over(board):
        return e.value(board), 1
    sign = 1 if e.turn(board) == "x" else -1
    best, met = -math.inf, 1
    for k in (k for k in order if board[k] == "."):
        worth, below = _walk(e.after(board, k), order, alpha, beta)
        met += below
        best = max(best, sign * worth)
        if sign == 1:
            alpha = max(alpha, best)
        else:
            beta = min(beta, -best)
        if alpha >= beta:
            break
    return sign * best, met


def test_there_are_255168_games_and_how_they_end():
    f = e.figures(e.EMPTY)
    assert (f.games, f.cross, f.nought, f.drawn) == (255_168, 131_184, 77_904, 46_080)
    assert [round(100 * n / f.games) for n in (f.cross, f.nought, f.drawn)] == [51, 31, 18]
    assert math.factorial(9) == 362_880, "the nine squares filled in every order"


def test_a_count_over_the_orders_of_the_squares_agrees():
    """Every order of nine squares, each game weighted by the orders that share it. The first mark stands for its like
    under a turn of the board: a corner and an edge four times, the middle once."""
    ends = {"x": 0.0, "o": 0.0, None: 0.0}
    for first, alike in ((0, 4), (1, 4), (4, 1)):
        for rest in permutations(k for k in range(9) if k != first):
            order = (first, *rest)
            owner = {square: "xo"[ply % 2] for ply, square in enumerate(order)}
            at = {square: ply + 1 for ply, square in enumerate(order)}
            done = [
                (max(at[k] for k in line), owner[line[0]])
                for line in e.LINES
                if owner[line[0]] == owner[line[1]] == owner[line[2]]
            ]
            ply, who = min(done, default=(9, None))
            ends[who] += alike / math.factorial(9 - ply)
    assert [round(ends[who], 6) for who in ("x", "o", None)] == [131_184, 77_904, 46_080]


def test_the_search_costs_549946_positions_20866_with_pruning_and_5478_with_memory():
    f = e.figures(e.EMPTY)
    assert (f.positions, f.pruned, f.different) == (549_946, 20_866, 5478)
    assert len(_reached()) == 5478
    assert round(100 * f.pruned / f.positions, 1) == 3.8
    assert round(100 * f.different / f.positions) == 1


def test_pruning_never_changes_the_value_and_counts_as_written_here():
    for board in sorted(_reached()):
        if board.count(".") <= 5:
            worth, met = _walk(board, tuple(range(9)), -math.inf, math.inf)
            assert (worth, met) == (e.value(board), e.figures(board).pruned), board


def test_how_much_is_cut_depends_on_the_order_of_the_squares():
    middle_first = _walk(e.EMPTY, (4, 0, 2, 6, 8, 1, 3, 5, 7), -math.inf, math.inf)
    edges_first = _walk(e.EMPTY, (1, 3, 5, 7, 0, 2, 6, 8, 4), -math.inf, math.inf)
    assert middle_first[0] == edges_first[0] == 0
    assert middle_first[1] < e.figures(e.EMPTY).pruned < edges_first[1]


def test_the_value_names_the_winner_the_rule_names():
    for board in _reached():
        worth = e.value(board)
        assert (worth > 0) - (worth < 0) == _outcome(board), board
        assert abs(worth) <= 5


def test_the_empty_board_is_a_draw_wherever_the_cross_begins():
    assert e.value(e.EMPTY) == 0
    assert [e.value(e.after(e.EMPTY, k)) for k in range(9)] == [0] * 9


def _holding(opening: int) -> list[int]:
    board = e.after(e.EMPTY, opening)
    return [k + 1 for k in _free(board) if e.value(e.after(board, k)) == 0]


def test_the_answers_that_hold_the_draw():
    # Counted from 1: a corner is answered by the middle alone, the middle by any corner, an edge by four squares.
    assert _holding(0) == [5]
    assert _holding(4) == [1, 3, 7, 9]
    assert _holding(1) == [1, 3, 5, 8]


@pytest.mark.parametrize("you", e.MARKS)
def test_the_page_never_loses_whatever_the_visitor_does(you: e.Mark):
    """Every move of the visitor's, and every one the page may draw among its best."""

    @cache
    def safe(board: str) -> bool:
        if _over(board):
            return e.winner(board) != you
        if e.turn(board) == you:
            return all(safe(e.after(board, k)) for k in _free(board))
        chosen = {e.move(board, 0.0, 0.0, (i + 0.5) / 9) for i in range(9)}
        return all(safe(e.after(board, k)) for k in chosen)

    assert safe(e.EMPTY)
    assert e.chances(e.Start(you=you))[0] == 0


def test_the_page_takes_the_quickest_win_and_the_latest_loss():
    # Two crosses in the top row: the third square wins at once and is worth 1 + 4 empty squares.
    quick = "xx.oo...."
    assert e.value(quick) == 5
    assert {e.move(quick, 0.0, 0.0, p / 10) for p in range(10)} == {2}
    # Lost either way for the nought, but blocking the diagonal holds out longer.
    lost = "xo..x...."
    assert e.value(lost) > 0
    assert {e.move(lost, 0.0, 0.0, p / 10) for p in range(10)} == {8}
    assert e.value(e.after(lost, 8)) < e.value(e.after(lost, 2))


@pytest.mark.parametrize(
    ("you", "mistakes", "percent"),
    [
        ("x", 0.0, (0, 22, 78)),
        ("o", 0.0, (0, 3, 97)),
        ("x", 0.5, (28, 19, 53)),
        ("x", 1.0, (58, 13, 29)),
        ("o", 1.0, (29, 13, 58)),
    ],
)
def test_how_a_visitor_who_only_guesses_fares(you: e.Mark, mistakes: float, percent: tuple[int, int, int]):
    chances = e.chances(e.Start(you=you, mistakes=mistakes))
    assert tuple(round(100 * c) for c in chances) == percent
    assert sum(chances) == pytest.approx(1, abs=1e-12)


def test_the_tricks_tree():
    assert e.turn(THREE_LEFT) == "x"
    assert [(k + 1, e.value(e.after(THREE_LEFT, k))) for k in _free(THREE_LEFT)] == [(2, 0), (4, -2), (6, -2)]
    assert e.move(THREE_LEFT, 0.0, 0.0, 0.9) == 1
    f = e.figures(THREE_LEFT)
    assert (f.games, f.cross, f.nought, f.drawn, f.positions, f.pruned) == (6, 0, 2, 4, 14, 10)
    # The two branches the drawing cuts: after 4 and after 6 the nought's first answer, 2, already wins.
    for k in (3, 5):
        assert e.value(e.after(e.after(THREE_LEFT, k), 1)) == -2


def test_a_move_by_lot_takes_any_empty_square_and_any_other_the_best():
    assert e.move(THREE_LEFT, 1.0, 0.999, 0.999) == 5
    assert e.move(THREE_LEFT, 0.5, 0.49, 0.5) == 3
    assert e.move(THREE_LEFT, 0.5, 0.5, 0.5) == 1


def test_the_engine_refuses_what_is_no_game():
    for board in ("", "x" * 9, "o........", "xx.......", "xxxooo...", "xxx.oo..o", "xxxoo...x", "q........"):
        with pytest.raises(ValueError):
            e.checked(board)
    for square in (0, 9, -1):
        with pytest.raises(ValueError):
            e.after(THREE_LEFT, square)
    with pytest.raises(ValueError):
        e.after("xxxoo....", 8)
    with pytest.raises(ValueError):
        e.move("xxxoo....", 0.0, 0.0, 0.0)
    for draws in ((1.0, 0.0), (0.0, -0.1), (math.nan, 0.0)):
        with pytest.raises(ValueError):
            e.move(e.EMPTY, 0.0, *draws)
    for mistakes in (-0.1, 1.1, math.nan):
        with pytest.raises(ValueError):
            e.chances(e.Start(mistakes=mistakes))
    with pytest.raises(ValueError):
        e.chances(e.Start(you="z"))  # type: ignore[arg-type]


def test_the_six_checks_hold():
    values = {case.key: (case.expected(), round(case.measured(), 9)) for case in CASES}
    assert values == {
        "games": (255_168, 255_168),
        "first": (131_184, 131_184),
        "positions": (5478, 5478),
        "edge": (4, 4),
        "cut": (10, 10),
        "guess": (50, 50),
    }
