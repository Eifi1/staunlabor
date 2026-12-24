"""Eight queens at peace: as many chess queens as the board has rows, none on a line
with another, set down by hand or by a search that turns back at the first clash.

**The board** has ``n`` rows of ``n`` squares, 2 to 10. A square is a number,
``row·n + column``, both counted from 0, the rows from the top. Two queens threaten
each other if they stand in one row, one column or one diagonal (:func:`clashes`);
whether a third stands between them does not matter here. "a solution requires that
no two queens share the same row, column, or diagonal" (English Wikipedia, "Eight
queens puzzle").

**The search** (:class:`Search`, :func:`step`). Row by row from the top, each time in
the first column from the left where no queen above threatens the new one; where there
is none, the last queen is taken back and goes on from the next column. This is
Wirth's program for all solutions (*Algorithms and Data Structures*, §3.5, there by
columns). It counts two things: the *boards* it passes through, that is every
arrangement of the first rows without a clash, the empty board included (the nodes of
the backtrack tree, OEIS A319283), and the *tests*, how often it asks whether a square
is safe. Eight queens: 2057 boards, 15,720 tests, 92 solutions; the first after 876.

**The same boards without the machine** (:func:`boards`): all of them in the search's
order, from which :func:`levels`, :func:`solutions` and :func:`completions` count.

**How many there are** (:func:`placements`): the ways to put ``n`` queens on ``n²``
squares, ``C(n², n)``; one in each row, ``nⁿ``; one in each row and column, ``n!``.

**Turning and mirroring** (:func:`turned`, :func:`forms`). The square's eight
symmetries make of a solution up to eight; counted once, 12 are left of the 92.

**What it leaves out.** Shortcuts through the symmetry (half of the first row would
do), and the ways to find one solution without a search: rules exist for every board
from four rows on, and a start by chance repaired queen by queen does for a million
(Minton and others 1992). For the number of solutions no formula is known; this
engine counts them one by one, as the records do, only that those take a year.
"""

from __future__ import annotations

import math
from collections.abc import Iterator, Sequence
from dataclasses import dataclass, replace

LEAST_SIDE = 2
MOST_SIDE = 10

#: A queen's column in each row from the top; shorter than the board while rows are empty.
Queens = tuple[int, ...]


@dataclass(frozen=True)
class Task:
    """The page's start: a board of so many rows, for as many queens."""

    n: int = 8

    def __post_init__(self) -> None:
        _check_side(self.n)


@dataclass(frozen=True)
class Placements:
    """In how many ways ``n`` queens can be put down, clashes included."""

    anywhere: int
    one_a_row: int
    one_a_row_and_column: int


@dataclass(frozen=True)
class Search:
    """Where the search stands and what it has counted."""

    n: int
    queens: Queens = ()
    #: The column from which the next row is tried; above 0 a queen has just been taken back.
    column: int = 0
    #: Boards without a clash passed through, the empty one included.
    boards: int = 1
    #: How often it was asked whether a square is safe.
    tests: int = 0
    found: int = 0
    done: bool = False

    def __post_init__(self) -> None:
        _check_side(self.n)


def _check_side(n: int) -> None:
    if not LEAST_SIDE <= n <= MOST_SIDE:
        raise ValueError(f"the board has {LEAST_SIDE} to {MOST_SIDE} rows")


def _check_squares(n: int, squares: Sequence[int]) -> None:
    _check_side(n)
    if any(not 0 <= square < n * n for square in squares):
        raise ValueError("a queen stands on the board")
    if len(set(squares)) != len(squares):
        raise ValueError("a square holds one queen")


# ── queens put down anywhere ─────────────────────────────────────────────────


def on_a_line(n: int, one: int, other: int) -> bool:
    """Whether two squares share a row, a column or a diagonal."""
    (r, c), (s, d) = divmod(one, n), divmod(other, n)
    return r == s or c == d or abs(r - s) == abs(c - d)


def clashes(n: int, squares: Sequence[int]) -> tuple[tuple[int, int], ...]:
    """The pairs of queens that threaten each other."""
    _check_squares(n, squares)
    return tuple((a, b) for i, a in enumerate(squares) for b in squares[i + 1 :] if on_a_line(n, a, b))


def free(n: int, squares: Sequence[int]) -> tuple[int, ...]:
    """The squares no queen stands on or threatens."""
    _check_squares(n, squares)
    return tuple(place for place in range(n * n) if not any(on_a_line(n, place, queen) for queen in squares))


def placements(n: int) -> Placements:
    _check_side(n)
    return Placements(math.comb(n * n, n), n**n, math.factorial(n))


# ── the search, step by step ─────────────────────────────────────────────────


def _safe(queens: Queens, column: int) -> bool:
    """Whether no queen above threatens this column of the next row."""
    row = len(queens)
    return all(c != column and abs(c - column) != row - r for r, c in enumerate(queens))


def step(search: Search) -> Search:
    """One queen set, or one taken back; done once the first row has been tried through."""
    n, queens = search.n, search.queens
    if search.done:
        return search
    tests = search.tests
    if len(queens) < n:
        for column in range(search.column, n):
            tests += 1
            if _safe(queens, column):
                queens = (*queens, column)
                found = search.found + (len(queens) == n)
                return Search(n, queens, 0, search.boards + 1, tests, found)
    if not queens:
        return replace(search, column=n, tests=tests, done=True)
    return replace(search, queens=queens[:-1], column=queens[-1] + 1, tests=tests)


def next_solution(search: Search) -> Search:
    """On to the next solution, or to the end."""
    search = step(search)
    while not search.done and len(search.queens) < search.n:
        search = step(search)
    return search


def to_the_end(search: Search) -> Search:
    while not search.done:
        search = step(search)
    return search


# ── all boards at once ───────────────────────────────────────────────────────


def boards(n: int, squares: Sequence[int] = ()) -> Iterator[Queens]:
    """Every board without a clash whose rows are filled from the top, in the search's
    order, the empty one first; only those with a queen on each of ``squares`` whose row
    they reach."""
    _check_squares(n, squares)
    held = [{square % n for square in squares if square // n == row} for row in range(n)]

    def below(queens: Queens) -> Iterator[Queens]:
        yield queens
        if len(queens) == n:
            return
        asked = held[len(queens)]
        for column in range(n):
            if asked <= {column} and _safe(queens, column):
                yield from below((*queens, column))

    return below(())


def levels(n: int) -> tuple[int, ...]:
    """How many boards there are with no queen, one, two, … ``n``."""
    counts = [0] * (n + 1)
    for queens in boards(n):
        counts[len(queens)] += 1
    return tuple(counts)


def solutions(n: int) -> tuple[Queens, ...]:
    """All of them, in the order the search finds them."""
    return tuple(queens for queens in boards(n) if len(queens) == n)


def completions(n: int, squares: Sequence[int]) -> int:
    """In how many solutions these queens stand as they do."""
    return sum(len(queens) == n for queens in boards(n, squares))


# ── turning and mirroring ────────────────────────────────────────────────────


def turned(queens: Queens) -> frozenset[Queens]:
    """A solution turned by quarters and mirrored: eight boards, or fewer if some are alike."""
    alike = set()
    for start in (queens, queens[::-1]):
        board = start
        for _ in range(4):
            alike.add(board)
            # A quarter turn: row r, column c goes to row c, column n − 1 − r.
            board = tuple(len(board) - 1 - board.index(c) for c in range(len(board)))
    return frozenset(alike)


def forms(n: int) -> tuple[Queens, ...]:
    """The solutions with turned and mirrored ones counted once: of each family the first."""
    return tuple(queens for queens in solutions(n) if queens == min(turned(queens)))
