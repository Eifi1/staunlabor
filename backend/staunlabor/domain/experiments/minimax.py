"""The opponent who never loses (the page ``tictactoe``): noughts and crosses against a machine that plays every game to its
end before it moves.

**The board** is nine letters, row by row: ``x``, ``o`` or ``.`` for an empty square. The cross begins. Three in a row,
a column or a diagonal win; a full board without them is a draw.

**Minimax** (`value`). A finished game is worth something to the cross: a win ``1 + f`` with ``f`` squares still empty, a
loss ``-(1 + f)``, a draw 0; so a quick win counts more than a late one and a late loss less than a quick one. Any other
position is worth the largest value among its next ones if the cross moves, the smallest if the nought does. The weight
by ``f`` is a choice made here; the usual ``+1, 0, -1`` names the same winner.

**What it costs** (`figures`): the games still possible and how they end; the positions met when every one of them is walked
through; the positions met with alpha-beta pruning, square by square in the board's order, which leaves a branch as soon
as it can no longer change the choice; and the positions that differ, all one has to work out if one remembers.

**The weaker opponent** (`move`, `chances`). With the chance ``mistakes`` a move is drawn by lot from all empty squares, else by lot
from the best ones. `chances` is exact, summed over all games, against a visitor who draws every move by lot.

From: Wikipedia, "Minimax", "Alpha-beta pruning", "Tic-tac-toe", "Game complexity"; OEIS A061526 to A061529.

Left out: the board's symmetry, by which fewer positions would do; larger boards; how people really play.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cache
from typing import Literal

Mark = Literal["x", "o"]

#: The marks, the cross first since it begins.
MARKS: tuple[Mark, ...] = ("x", "o")
SQUARES = 9
#: Three rows, three columns, two diagonals.
LINES = ((0, 1, 2), (3, 4, 5), (6, 7, 8), (0, 3, 6), (1, 4, 7), (2, 5, 8), (0, 4, 8), (2, 4, 6))
EMPTY = "." * SQUARES


@dataclass(frozen=True)
class Start:
    """The board a game begins with, the visitor's mark, and how often the page moves by lot (0 to 1)."""

    board: str = EMPTY
    you: Mark = "x"
    mistakes: float = 0.0


@dataclass(frozen=True)
class Figures:
    """What lies ahead of a position: the games, how many the cross wins, the nought wins and nobody wins; the positions
    in all of them, those met with pruning, and those that differ. The position itself counts."""

    games: int
    cross: int
    nought: int
    drawn: int
    positions: int
    pruned: int
    different: int


def _has_line(board: str, mark: str) -> bool:
    return any(all(board[k] == mark for k in line) for line in LINES)


def winner(board: str) -> Mark | None:
    """Who has three in a line."""
    return next((mark for mark in MARKS if _has_line(board, mark)), None)


def turn(board: str) -> Mark:
    """Whose move it is: the cross's while both have as many marks."""
    return "x" if board.count("x") == board.count("o") else "o"


def checked(board: str) -> str:
    """The board, if a game can lead to it."""
    if len(board) != SQUARES or any(c not in "xo." for c in board):
        raise ValueError("a board is nine squares, each x, o or a point")
    if board.count("x") - board.count("o") not in (0, 1):
        raise ValueError("the marks take turns, and the cross begins")
    won = winner(board)
    if (won and _has_line(board, "x") and _has_line(board, "o")) or (won and turn(board) == won):
        raise ValueError("a game ends with the first three in a line")
    return board


def _empty(board: str) -> list[int]:
    return [k for k in range(SQUARES) if board[k] == "."]


def _over(board: str) -> bool:
    return winner(board) is not None or "." not in board


def _put(board: str, square: int) -> str:
    return board[:square] + turn(board) + board[square + 1 :]


def after(board: str, square: int) -> str:
    """The board once the one whose turn it is has marked ``square`` (0 to 8)."""
    checked(board)
    if _over(board) or square not in _empty(board):
        raise ValueError("a move marks an empty square while the game runs")
    return _put(board, square)


def _worth(board: str) -> int:
    """What a finished game is worth to the cross."""
    won = winner(board)
    left = 1 + board.count(".")
    return 0 if won is None else left if won == "x" else -left


@cache
def _value(board: str) -> int:
    if _over(board):
        return _worth(board)
    values = [_value(_put(board, k)) for k in _empty(board)]
    return max(values) if turn(board) == "x" else min(values)


def value(board: str) -> int:
    """What the position is worth to the cross if neither makes a mistake."""
    return _value(checked(board))


def _best(board: str) -> list[int]:
    """The empty squares whose value is the best for the one to move."""
    values = {k: _value(_put(board, k)) for k in _empty(board)}
    best = _value(board)
    return [k for k, worth in values.items() if worth == best]


def move(board: str, mistakes: float, lot: float, pick: float) -> int:
    """The square the page marks. ``lot`` below ``mistakes`` makes it any empty one, else it is one of the best; ``pick``
    draws among them. Both draws lie in [0, 1)."""
    checked(board)
    if _over(board):
        raise ValueError("the game is over")
    if not all(math.isfinite(d) and 0 <= d < 1 for d in (lot, pick)):
        raise ValueError("a draw lies from 0 to below 1")
    squares = _empty(board) if lot < _share(mistakes) else _best(board)
    return squares[math.floor(pick * len(squares))]


def _share(mistakes: float) -> float:
    if not (math.isfinite(mistakes) and 0 <= mistakes <= 1):
        raise ValueError("the share of moves by lot lies from 0 to 1")
    return mistakes


@cache
def _tally(board: str) -> tuple[int, int, int, int]:
    """The games the cross wins, the nought wins, nobody wins, and the positions in all of them."""
    if _over(board):
        won = winner(board)
        return (int(won == "x"), int(won == "o"), int(won is None), 1)
    below = [_tally(_put(board, k)) for k in _empty(board)]
    cross, nought, drawn, positions = (sum(part) for part in zip(*below, strict=True))
    return (cross, nought, drawn, 1 + positions)


def _pruned(board: str, alpha: float, beta: float) -> tuple[float, int]:
    """The position's value and the positions met, with ``alpha`` what the cross and ``beta`` what the nought is sure of."""
    if _over(board):
        return _worth(board), 1
    cross = turn(board) == "x"
    best = -math.inf if cross else math.inf
    met = 1
    for square in _empty(board):
        worth, below = _pruned(_put(board, square), alpha, beta)
        met += below
        if cross:
            best = max(best, worth)
            alpha = max(alpha, best)
        else:
            best = min(best, worth)
            beta = min(beta, best)
        if alpha >= beta:
            break
    return best, met


def _different(board: str) -> int:
    seen = {board}
    left = [board]
    while left:
        at = left.pop()
        if _over(at):
            continue
        fresh = {_put(at, k) for k in _empty(at)} - seen
        seen |= fresh
        left.extend(fresh)
    return len(seen)


def figures(board: str) -> Figures:
    """What lies ahead of the position."""
    cross, nought, drawn, positions = _tally(checked(board))
    return Figures(
        games=cross + nought + drawn,
        cross=cross,
        nought=nought,
        drawn=drawn,
        positions=positions,
        pruned=_pruned(board, -math.inf, math.inf)[1],
        different=_different(board),
    )


def chances(start: Start) -> tuple[float, float, float]:
    """How likely a visitor who draws every move by lot wins, draws and loses from the start."""
    mistakes = _share(start.mistakes)
    if start.you not in MARKS:
        raise ValueError("the visitor plays x or o")

    @cache
    def ahead(board: str) -> tuple[float, float, float]:
        if _over(board):
            won = winner(board)
            return (float(won == start.you), float(won is None), float(won not in (None, start.you)))

        def mean(squares: list[int]) -> tuple[float, float, float]:
            rows = [ahead(_put(board, k)) for k in squares]
            wins, draws, losses = (sum(part) / len(rows) for part in zip(*rows, strict=True))
            return (wins, draws, losses)

        guessed = mean(_empty(board))
        if turn(board) == start.you:
            return guessed
        played = mean(_best(board))
        wins, draws, losses = (mistakes * g + (1 - mistakes) * p for g, p in zip(guessed, played, strict=True))
        return (wins, draws, losses)

    return ahead(checked(start.board))
