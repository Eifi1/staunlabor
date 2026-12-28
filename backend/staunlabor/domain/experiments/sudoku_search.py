"""Seventeen numbers are enough: a Sudoku filled in by a search that gets stuck, steps back and goes on, in three ways.

**The rule.** A square of 81 cells, some of them given. Every row, every column and every box of 3 by 3 holds each of the digits 1 to 9 once.
A cell therefore sees 20 others (:data:`PEERS`), and what none of them holds may stand in it (:func:`fits`). A cell is a number,
``9·row + column``, both from 0; a digit is 1 to 9 and 0 an empty cell.

**The search** (:class:`Search`, :func:`advance`). It sets one digit at a time. Where nothing goes any more it is *stuck*; it then takes the
digits back one by one, the last first, up to a cell where another digit was possible too, and sets that. Trying all of one branch before the
next is depth-first search, called backtracking (English Wikipedia, "Sudoku solving algorithms"). The three ways (:data:`WAYS`) differ only in
which cell is next:

* ``turn``: the first empty one, line by line, the smallest digit that fits first. Wikipedia's "brute force";
* ``fewest``: the one with the fewest digits that fit, the first of them in reading order. With one digit left there is nothing to guess;
* ``think``: as before, but in front of every guess the 27 rows, columns and boxes are looked through for a digit that has only one place
  left. This is P. Norvig's program ("Solving Every Sudoku Puzzle"), one digit a step instead of all that follows from it at once.

It counts the digits *set*, those taken *back*, and the *tries*: digits set in a cell where more than one was possible. Norvig's own count for
his second puzzle, 25 possibilities in 9 cells, comes out here as well.

**How many solutions** (:func:`solutions`): the thinking search goes on after the first, up to the second, for a proper Sudoku has exactly one.
It gives up after :data:`SURE` digits and says so.

**What it leaves out.** Every further way of thinking (two cells that share two digits, and dozens more), Knuth's dancing links, and the
search by chance. That no 16 clues are enough is not shown here: G. McGuire, B. Tugemann and G. Civario searched every completed grid for it.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass, field

CELLS = 81
WAYS = ("turn", "fewest", "think")
#: The puzzles of the page, line by line, a dot for an empty cell: Norvig's first, Wikipedia's picture, Norvig's second, and Wikipedia's puzzle
#: "designed to work against the brute force algorithm".
PUZZLES = {
    "easy": "..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..",
    "medium": "53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79",
    "hard": "4.....8.5.3..........7......2.....6.....8.4......1.......6.3.7.5..2.....1.4......",
    "trap": "..............3.85..1.2.......5.7.....4...1...9.......5......73..2.1........4...9",
}
#: How many digits :func:`leap` sets at most before it stops without a solution.
LEAP = 100_000
#: How many digits :func:`solutions` sets at most before it leaves the question open.
SURE = 10_000
#: How many values a search keeps of how full the square was: the present one and those before the last 200 steps.
TRAIL = 201

#: The rows 0 to 8, the columns 9 to 17 and the boxes 18 to 26, each with its nine cells.
UNITS = (
    *(tuple(range(9 * r, 9 * r + 9)) for r in range(9)),
    *(tuple(range(c, CELLS, 9)) for c in range(9)),
    *(tuple(27 * (b // 3) + 3 * (b % 3) + 9 * (k // 3) + k % 3 for k in range(9)) for b in range(9)),
)
#: For every cell the 20 others in its row, its column and its box.
PEERS = tuple(
    tuple(sorted({other for unit in UNITS if cell in unit for other in unit} - {cell})) for cell in range(CELLS)
)

_ALL = 0b111_111_111


@dataclass(frozen=True)
class Setup:
    """The page's start: the clues, line by line, and the way the search takes."""

    clues: str = PUZZLES["hard"]
    way: str = "think"

    def __post_init__(self) -> None:
        if self.way not in WAYS:
            raise ValueError(f"the way is one of {', '.join(WAYS)}")
        read(self.clues)


@dataclass(frozen=True)
class Event:
    """What the last step did: ``start``, ``turn``, ``digit`` (the only one for the cell), ``place`` (the only place in the unit), ``guess``,
    ``next`` (another digit after one that led nowhere), ``back`` or ``stuck`` (at a cell, or at a unit without a place for the digit).
    -1 for no cell and no unit, 0 for no digit."""

    kind: str = "start"
    cell: int = -1
    digit: int = 0
    unit: int = -1


@dataclass(frozen=True)
class Frame:
    """A digit the search has set: 0 while it is taken back and another waits; ``rest`` has a bit for every digit still to be tried."""

    cell: int
    digit: int
    rest: int
    choice: bool


@dataclass
class Search:
    """Where the search stands and what it has counted."""

    grid: list[int]
    way: str
    frames: list[Frame] = field(default_factory=list)
    #: On its way back, until another digit is set.
    retreat: bool = False
    sets: int = 0
    tries: int = 0
    backs: int = 0
    found: int = 0
    done: bool = False
    event: Event = field(default_factory=Event)
    #: How many cells were filled after each of the last steps, the present one included.
    trail: list[int] = field(default_factory=list)


@dataclass(frozen=True)
class Count:
    """How many solutions were found, two at most, and whether the search came far enough to be sure."""

    found: int
    sure: bool


def read(clues: str) -> list[int]:
    """The 81 cells of a puzzle written line by line."""
    if len(clues) != CELLS or any(mark not in ".123456789" for mark in clues):
        raise ValueError("a puzzle is 81 marks: the digits 1 to 9, and a dot for an empty cell")
    grid = [0 if mark == "." else int(mark) for mark in clues]
    if any(digit and digit in (grid[peer] for peer in PEERS[cell]) for cell, digit in enumerate(grid)):
        raise ValueError("a digit stands once in a row, a column and a box")
    return grid


def _open(grid: Sequence[int], cell: int) -> int:
    """The digits that no cell seen from here holds, a bit for each."""
    seen = 0
    for peer in PEERS[cell]:
        if grid[peer]:
            seen |= 1 << (grid[peer] - 1)
    return _ALL & ~seen


def _lowest(digits: int) -> int:
    """The smallest digit of a set of bits."""
    return (digits & -digits).bit_length()


def fits(grid: Sequence[int], cell: int) -> list[int]:
    """The digits that may stand in the cell, whatever stands there now."""
    digits = _open(grid, cell)
    return [digit for digit in range(1, 10) if digits >> (digit - 1) & 1]


# ── which cell is next ───────────────────────────────────────────────────────

#: A cell, the digits to try there as bits, and why; no digits where the search is stuck.
_Choice = tuple[int, Event]


def _only_place(grid: Sequence[int], opened: Sequence[int]) -> _Choice | None:
    """The first row, column or box in which a digit has one place left, or none at all."""
    for index, unit in enumerate(UNITS):
        held = once = twice = 0
        for cell in unit:
            if grid[cell]:
                held |= 1 << (grid[cell] - 1)
            else:
                twice |= once & opened[cell]
                once |= opened[cell]
        if nowhere := _ALL & ~held & ~once:
            return 0, Event("stuck", digit=_lowest(nowhere), unit=index)
        if single := once & ~twice:
            digit = _lowest(single)
            place = next(cell for cell in unit if not grid[cell] and opened[cell] >> (digit - 1) & 1)
            return 1 << (digit - 1), Event("place", place, digit, index)
    return None


def _choose(grid: Sequence[int], way: str) -> _Choice:
    if way == "turn":
        cell = grid.index(0)
        digits = _open(grid, cell)
        return digits, Event("turn", cell, _lowest(digits)) if digits else Event("stuck", cell)
    opened = [0 if grid[cell] else _open(grid, cell) for cell in range(CELLS)]
    cell = min((cell for cell in range(CELLS) if not grid[cell]), key=lambda cell: opened[cell].bit_count())
    digits = opened[cell]
    if not digits:
        return 0, Event("stuck", cell)
    if digits.bit_count() == 1:
        return digits, Event("digit", cell, _lowest(digits))
    forced = _only_place(grid, opened) if way == "think" else None
    return forced or (digits, Event("guess", cell, _lowest(digits)))


# ── the search, step by step ─────────────────────────────────────────────────


def new_search(setup: Setup) -> Search:
    grid = read(setup.clues)
    return Search(grid, setup.way, trail=[CELLS - grid.count(0)])


def _set(search: Search, digits: int, choice: bool, event: Event) -> None:
    """The smallest of ``digits`` into the cell, the others kept for later."""
    digit = event.digit
    search.frames.append(Frame(event.cell, digit, digits & (digits - 1), choice))
    search.grid[event.cell] = digit
    search.sets += 1
    search.tries += choice
    search.found += 0 not in search.grid
    search.event = event
    search.retreat = False


def _back(search: Search) -> None:
    """One digit taken back, or, where one waits, the next set in its place; done once there is nothing left to take back."""
    if not search.frames:
        search.done = True
        return
    last = search.frames.pop()
    if not last.digit:
        _set(search, last.rest, last.choice, Event("next", last.cell, _lowest(last.rest)))
        return
    search.retreat = True
    search.grid[last.cell] = 0
    search.backs += 1
    search.event = Event("back", last.cell, last.digit)
    if last.rest:
        search.frames.append(Frame(last.cell, 0, last.rest, last.choice))


def _step(search: Search) -> None:
    if search.retreat or 0 not in search.grid:
        _back(search)
    else:
        digits, event = _choose(search.grid, search.way)
        if digits:
            _set(search, digits, digits.bit_count() > 1, event)
        else:
            search.retreat = True
            search.event = event
    if not search.done:
        search.trail.append(CELLS - search.grid.count(0))
        if len(search.trail) > 2 * TRAIL:
            del search.trail[:-TRAIL]


def _run(search: Search, steps: float, sets: float, found: int) -> Search:
    """A copy, so many steps on, or until so many digits are set, so many solutions found or everything is tried."""
    after = Search(**{**vars(search), "grid": [*search.grid], "frames": [*search.frames], "trail": [*search.trail]})
    while steps > 0 and after.sets < sets and after.found < found and not after.done:
        _step(after)
        steps -= 1
    del after.trail[:-TRAIL]
    return after


def advance(search: Search, steps: int) -> Search:
    """So many steps on; it stops at a solution and when everything is tried."""
    return _run(search, steps, math.inf, 1)


def leap(search: Search) -> Search:
    """On to the solution, or to the end, or :data:`LEAP` digits further."""
    return _run(search, math.inf, search.sets + LEAP, 1)


def solutions(clues: str) -> Count:
    search = _run(new_search(Setup(clues)), math.inf, SURE, 2)
    return Count(search.found, search.done or search.found == 2)


def fillings(clues: str) -> float:
    """How many ways there are to give every empty cell one of its digits, once all that follows without a guess is filled in."""
    search = new_search(Setup(clues))
    ahead = advance(search, 1)
    while not (ahead.tries or ahead.retreat or ahead.done or ahead.found > search.found):
        search, ahead = ahead, advance(ahead, 1)
    return math.prod((float(len(fits(search.grid, cell))) for cell in range(CELLS) if not search.grid[cell]), start=1.0)
