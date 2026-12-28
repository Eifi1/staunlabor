"""Seventeen numbers are enough (``sudoku_search.py``, the page ``sudoku``): the rule and what a cell may hold, the search in its three ways, step
by step and to the solution, the count of solutions, and every figure the page's words state."""

from __future__ import annotations

import itertools
import json
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import sudoku_search as sudoku

pytestmark = pytest.mark.unit

EMPTY = "." * 81


def _searched(puzzle: str, way: str) -> sudoku.Search:
    return sudoku.leap(sudoku.new_search(sudoku.Setup(sudoku.PUZZLES[puzzle], way)))


def _steps(puzzle: str, way: str) -> list[sudoku.Search]:
    """Every state of a search up to its solution."""
    states = [sudoku.new_search(sudoku.Setup(sudoku.PUZZLES[puzzle], way))]
    while not states[-1].found and not states[-1].done:
        states.append(sudoku.advance(states[-1], 1))
    return states


# ── the rule ─────────────────────────────────────────────────────────────────


def test_every_cell_stands_in_three_units_and_sees_twenty_others():
    assert len(sudoku.UNITS) == 27
    for cell in range(81):
        assert sum(cell in unit for unit in sudoku.UNITS) == 3
        assert len(sudoku.PEERS[cell]) == 8 + 8 + 4 == 20


def test_a_cell_may_hold_what_no_peer_holds():
    grid = sudoku.read(sudoku.PUZZLES["hard"])
    # Norvig's own example, before anything is filled in: G2 may hold 8 or 9.
    assert sudoku.fits(grid, 55) == [8, 9]
    # What stands in the cell itself does not count.
    assert 4 in sudoku.fits(grid, 0)
    assert sudoku.fits(sudoku.read(EMPTY), 40) == list(range(1, 10))


@pytest.mark.parametrize("clues", ["", "." * 80, "0" + "." * 80, "x" + "." * 80])
def test_a_puzzle_is_81_marks(clues):
    with pytest.raises(ValueError, match="81 marks"):
        sudoku.read(clues)


@pytest.mark.parametrize("other", [8, 72, 10])
def test_a_digit_stands_once_in_a_row_a_column_and_a_box(other):
    marks = list(EMPTY)
    marks[0] = marks[other] = "5"
    with pytest.raises(ValueError, match="stands once"):
        sudoku.Setup("".join(marks))


def test_there_are_three_ways():
    with pytest.raises(ValueError, match="turn, fewest, think"):
        sudoku.Setup(way="luck")


# ── the search ───────────────────────────────────────────────────────────────


@pytest.mark.parametrize(("puzzle", "clues"), [("easy", 32), ("medium", 30), ("hard", 17), ("trap", 17)])
def test_every_puzzle_has_one_solution_and_the_ways_that_get_there_agree(puzzle, clues):
    marks = sudoku.PUZZLES[puzzle]
    assert 81 - marks.count(".") == clues
    assert sudoku.solutions(marks) == sudoku.Count(1, True)
    grid = _searched(puzzle, "think").grid
    assert all(sorted(grid[cell] for cell in unit) == list(range(1, 10)) for unit in sudoku.UNITS)
    assert all(mark in (".", str(digit)) for mark, digit in zip(marks, grid, strict=True))
    for way in ("turn", "fewest"):
        other = _searched(puzzle, way)
        assert other.grid == grid or not other.found


@pytest.mark.parametrize(
    ("puzzle", "way", "sets", "tries", "backs"),
    [
        ("easy", "turn", 200, 98, 151),
        ("easy", "fewest", 49, 0, 0),
        ("easy", "think", 49, 0, 0),
        ("medium", "turn", 4208, 2330, 4157),
        ("medium", "fewest", 51, 0, 0),
        ("medium", "think", 51, 0, 0),
        ("hard", "fewest", 481, 130, 417),
        ("hard", "think", 127, 25, 63),
        ("trap", "fewest", 45_267, 12_094, 45_203),
        ("trap", "think", 64, 0, 0),
    ],
)
def test_the_page_s_counts(puzzle, way, sets, tries, backs):
    search = _searched(puzzle, way)
    assert (search.found, search.sets, search.tries, search.backs) == (1, sets, tries, backs)
    # The page's equation: the clues, and what was set and not taken back, fill the square.
    assert 81 - sudoku.PUZZLES[puzzle].count(".") + sets - backs == 81


@pytest.mark.parametrize("puzzle", ["hard", "trap"])
def test_line_by_line_a_hundred_thousand_digits_are_not_enough(puzzle):
    search = _searched(puzzle, "turn")
    assert not search.found and not search.done
    assert search.sets == sudoku.LEAP == 100_000
    if puzzle == "trap":
        # The first cell still holds a 2 where a 9 belongs.
        assert (search.grid[0], _searched(puzzle, "think").grid[0]) == (2, 9)


def test_the_hard_puzzle_step_by_step():
    states = _steps("hard", "think")
    kinds = [state.event.kind for state in states]
    # 127 digits set, 63 taken back, stuck ten times: 200 steps.
    assert len(states) - 1 == 200
    assert kinds.count("stuck") == 10
    # Three digits follow at once; then a cell with 8 or 9, the first guess.
    assert kinds[:5] == ["start", "place", "place", "place", "guess"]
    assert (states[4].event.cell, states[4].event.digit) == (55, 8)
    # Only 9 cells ever held a guess.
    assert len({state.event.cell for state in states if state.event.kind == "guess"}) == 9
    assert states[-1].trail == [
        17 + len(state.frames) - (not state.frames[-1].digit if state.frames else 0) for state in states
    ]


def test_a_step_changes_one_cell_at_most_and_leaves_the_search_before_it():
    states = _steps("hard", "fewest")
    for before, after in itertools.pairwise(states):
        assert sum(a != b for a, b in zip(before.grid, after.grid, strict=True)) == (after.event.kind != "stuck")


def test_the_place_named_is_the_only_one():
    for state in _steps("hard", "think"):
        event = state.event
        if event.kind != "place":
            continue
        grid = list(state.grid)
        grid[event.cell] = 0
        places = [c for c in sudoku.UNITS[event.unit] if not grid[c] and event.digit in sudoku.fits(grid, c)]
        assert places == [event.cell]


def test_stuck_means_a_cell_without_a_digit_or_a_digit_without_a_place():
    states = [
        s for way in sudoku.WAYS for s in _steps("hard" if way != "turn" else "easy", way) if s.event.kind == "stuck"
    ]
    assert {state.event.unit < 0 for state in states} == {True, False}
    for state in states:
        event = state.event
        if event.unit < 0:
            assert sudoku.fits(state.grid, event.cell) == []
        else:
            assert not any(
                event.digit in sudoku.fits(state.grid, c) for c in sudoku.UNITS[event.unit] if not state.grid[c]
            )


def test_a_long_search_keeps_the_last_two_hundred_steps_only():
    search = sudoku.advance(sudoku.new_search(sudoku.Setup(sudoku.PUZZLES["medium"], "turn")), 1000)
    assert len(search.trail) == sudoku.TRAIL == 201
    assert search.trail[-1] == 81 - search.grid.count(0)


def test_a_search_stops_at_the_solution():
    solved = _searched("easy", "think")
    assert sudoku.advance(solved, 5) == solved == sudoku.leap(solved)


# ── how many solutions ───────────────────────────────────────────────────────


@pytest.mark.parametrize("puzzle", ["hard", "trap"])
def test_a_puzzle_of_seventeen_needs_every_clue(puzzle):
    marks = sudoku.PUZZLES[puzzle]
    for cell in (c for c in range(81) if marks[c] != "."):
        assert sudoku.solutions(f"{marks[:cell]}.{marks[cell + 1 :]}") == sudoku.Count(2, True)


def test_an_empty_square_has_more_than_one_solution():
    assert sudoku.solutions(EMPTY) == sudoku.Count(2, True)


def test_a_wrong_digit_leaves_none():
    marks = sudoku.PUZZLES["easy"]
    grid = sudoku.read(marks)
    wrong = next(d for d in sudoku.fits(grid, 0) if d != 4)
    clues = f"{wrong}{marks[1:]}"
    assert sudoku.solutions(clues) == sudoku.Count(0, True)
    search = sudoku.leap(sudoku.new_search(sudoku.Setup(clues, "turn")))
    assert search.done and not search.found and sudoku.advance(search, 3) == search


def test_the_question_stays_open_after_too_many_digits(monkeypatch):
    monkeypatch.setattr(sudoku, "SURE", 20)
    assert sudoku.solutions(sudoku.PUZZLES["hard"]) == sudoku.Count(0, False)


# ── how many fillings ────────────────────────────────────────────────────────


def test_the_fillings_left_after_all_that_follows():
    assert sudoku.fillings(sudoku.PUZZLES["hard"]) == pytest.approx(4.62838344192e38, rel=1e-12)
    # Nothing is left to choose where thinking alone solves the puzzle.
    for puzzle in ("easy", "medium", "trap"):
        assert sudoku.fillings(sudoku.PUZZLES[puzzle]) == 1
    assert sudoku.fillings(EMPTY) == pytest.approx(9.0**81)


# ── the page's words ─────────────────────────────────────────────────────────

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/sudoku"
#: H. Garns's "Number Place" in a Dell magazine (Wikipedia, "Sudoku"), and McGuire's, Tugemann's and Civario's announcement (arXiv:1201.0749).
FIRST_PRINTED, ANNOUNCED = 1979, 2012


@pytest.mark.parametrize("language", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_figures_in_the_words_are_the_engine_s(language):
    words = json.loads((LOCALES / f"{language}.json").read_text(encoding="utf-8"))["experiments"]
    comma = "," if language in ("en", "zh") else "\u00a0"

    def written(value: int) -> str:
        return f"{value:,}".replace(",", comma)

    def said(part: str, key: str) -> str:
        return words["sudoku"][part][key]

    thinking, narrow = _searched("hard", "think"), _searched("hard", "fewest")
    hard = said("sweet", "hard")
    assert all(written(n) in hard for n in (sudoku.LEAP, narrow.sets, thinking.sets, thinking.tries))
    trap = said("sweet", "trap")
    assert all(written(n) in trap for n in (sudoku.LEAP, _searched("trap", "fewest").sets))
    assert "".join(map(str, _searched("trap", "think").grid[:9])) in trap
    assert written(sudoku.LEAP) in said("sweet", "caption") and written(sudoku.SURE) in said("computed", "count")
    assert str(sudoku.TRAIL - 1) in words["sudoku"]["trail_axis"]
    assert str(FIRST_PRINTED) in said("at", "history") and str(ANNOUNCED) in said("model", "proof")
    cases = words["checks"]["cases"]["sudoku"]
    assert str(len(str(int(sudoku.fillings(sudoku.PUZZLES["hard"]))))) == "39" and "39" in cases["fillings"]["title"]
    assert written(987_654_321) in cases["trap"]["reads"]


def test_the_checks_hold():
    for result in results("sudoku"):
        assert result.deviation <= result.tolerance, result.key
