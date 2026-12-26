"""The computer that plays by dice (``randomplayer``): the rules, held to a grid written out again; the search's bookkeeping; the
trap, held to a search of every game that is left; the tournament and every other figure the page's prose states; the checks;
and the refusals."""

from __future__ import annotations

import json
import math
import statistics
from functools import cache
from pathlib import Path

import pytest

from staunlabor.domain.checks import randomplayer as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import monte_carlo_tree as e

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/randomplayer"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def _grid(moves: str) -> dict[tuple[int, int], int]:
    """The squares (column, row) and whose stone lies there, by the rule alone."""
    grid: dict[tuple[int, int], int] = {}
    for n, move in enumerate(moves):
        row = sum(1 for column, _ in grid if column == int(move))
        grid[int(move), row] = n % 2
    return grid


def _has_four(moves: str, side: int) -> bool:
    grid = _grid(moves)
    return any(
        all(grid.get((column + k * right, row + k * up)) == side for k in range(4))
        for column, row in grid
        for right, up in ((1, 0), (0, 1), (1, 1), (1, -1))
    )


@cache
def _worth(at: e.Position) -> int:
    """1, 0 or -1 for the one to move, if neither errs."""
    if e.won(at[1]):
        return -1
    return max((-_worth(e.drop(at, column)) for column in e.open_columns(at)), default=0)


def test_games_by_lot_end_with_the_first_four_in_a_line_or_a_full_grid():
    lengths = []
    for seed in range(300):
        moves = e.playout("", seed)
        lengths.append(len(moves))
        last = (len(moves) - 1) % 2
        four = _has_four(moves, last)
        assert four or len(moves) == 42
        assert not _has_four(moves[:-1], 0)
        assert not _has_four(moves[:-1], 1)
        assert e.won(e.board(moves)[1]) == four
        assert max(moves.count(str(column)) for column in range(1, 8)) <= 6
    assert min(lengths) >= 7


def test_a_game_by_lot_takes_about_21_moves():
    assert round(statistics.mean(len(e.playout("", seed)) for seed in range(5000))) == 21


@pytest.mark.parametrize("way", e.WAYS)
@pytest.mark.parametrize("moves", ["", "4", "444444", e.TRAP])
def test_every_game_is_counted_once_and_the_column_taken_is_the_one_that_leads(way, moves):
    found = e.search(e.Setup(moves, "first", way, 200, 7))
    assert sum(c.games for c in found.columns) == 200
    assert [c.column - 1 for c in found.columns] == e.open_columns(e.board(moves))
    taken = next(c for c in found.columns if c.column == found.chosen)
    if way == "even":
        assert taken.share == max(c.share for c in found.columns)
        assert max(c.games for c in found.columns) - min(c.games for c in found.columns) <= 1
        assert found.deepest == 1
        assert taken.scatter == pytest.approx(math.sqrt(taken.share * (1 - taken.share) / taken.games))
    else:
        assert taken.games == max(c.games for c in found.columns)
        assert found.deepest > 1
        assert all(c.scatter is None for c in found.columns)


def test_a_win_at_hand_is_found_and_a_threat_blocked_by_both_ways():
    for way in e.WAYS:
        assert e.search(e.Setup("414141", "second", way, 1000)).chosen == 4
        assert e.search(e.Setup("41414", "first", way, 1000)).chosen == 4


def test_a_hundred_times_the_games_make_the_scatter_ten_times_smaller():
    assert e.scatter(0.4, 100) == pytest.approx(10 * e.scatter(0.4, 10_000))


def test_the_trap_the_best_share_loses_and_the_worst_wins():
    at = e.board(e.TRAP)
    assert len(e.TRAP) == 32
    shares = {c.column: c.share for c in e.endless(e.TRAP)}
    assert {column: round(100 * share) for column, share in shares.items()} == {4: 61, 5: 56, 6: 48}
    assert {column + 1: -_worth(e.drop(at, column)) for column in e.open_columns(at)} == {4: -1, 5: -1, 6: 1}
    # The other wins with column 4 at once, and with no other of his three.
    after = e.drop(at, 3)
    assert [column + 1 for column in e.open_columns(after) if e.won(e.drop(after, column)[1])] == [4]
    assert len(e.open_columns(after)) == 3


def test_endless_shares_are_what_even_games_tend_to():
    found = e.search(e.Setup(e.TRAP, "second", "even", e.MOST_GAMES))
    for counted, rolled in zip(e.endless(e.TRAP), found.columns, strict=True):
        assert rolled.share == pytest.approx(counted.share, abs=4 * rolled.scatter)


def test_the_charts_counts_are_those_of_a_hundred_searches():
    counts = {
        way: tuple(
            sum(e.search(e.Setup(e.TRAP, "second", way, games, seed)).chosen == 6 for seed in range(1, 101))
            for games in e.BUDGETS
        )
        for way in e.WAYS
    }
    assert counts == e.RIGHT
    assert dict(zip(e.BUDGETS, e.RIGHT["tree"], strict=True))[100] == 100
    assert dict(zip(e.BUDGETS, e.RIGHT["even"], strict=True))[300] == 0


def test_the_trap_button_makes_the_page_lose_at_once():
    # The page's button: even games, a thousand of them, the first seed.
    assert e.search(e.Setup(e.TRAP, "second", "even", 1000, 1)).chosen == 4


def _tournament(one: tuple[str, int], other: tuple[str, int]) -> tuple[int, int, int]:
    """Forty games, the first move in turn: won, drawn and lost for ``one``."""
    ends = [0, 0, 0]
    for game in range(40):
        moves = ""
        while not e.is_over(e.board(moves)):
            way, games = (one, other)[(len(moves) + game) % 2]
            moves += str(e.search(e.Setup(moves, "first", way, games, 1000 * game + len(moves))).chosen)
        drawn = not e.won(e.board(moves)[1])
        ends[1 if drawn else 0 if (len(moves) - 1 + game) % 2 == 0 else 2] += 1
    return ends[0], ends[1], ends[2]


def test_the_tournament_of_the_page_against_itself():
    assert _tournament(("tree", 100), ("tree", 10)) == (34, 0, 6)
    assert _tournament(("tree", 100), ("even", 100)) == (18, 0, 22)


def test_18_of_20_searches_open_in_the_middle():
    assert sum(e.search(e.Setup(seed=seed)).chosen == 4 for seed in range(1, 21)) == 18


@pytest.mark.parametrize(
    "change",
    [
        {"way": "dice"},
        {"you": "third"},
        {"games": 9},
        {"games": 10_001},
        {"games": 10.5},
        {"seed": -1},
        {"seed": 2**32},
        {"moves": "8"},
        {"moves": "x"},
        {"moves": "4444444"},
        {"moves": "12121213"},
    ],
)
def test_the_engine_refuses_what_is_no_game(change):
    with pytest.raises(ValueError):
        e.Setup(**change)


def test_a_game_that_is_over_is_not_searched_and_a_long_one_not_counted_out():
    with pytest.raises(ValueError):
        e.search(e.Setup("1212121"))
    for moves in ("", e.TRAP[:-1], e.TRAP + "44"):
        with pytest.raises(ValueError):
            e.endless(moves)


def test_the_check_cases_hold(monkeypatch):
    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"randomplayer": checks.CASES})
    found = {r.key: r for r in results("randomplayer")}
    assert list(found) == ["bonus", "positions", "opening", "trap", "chance", "scatter"]
    assert all(r.deviation <= case.tolerance for r, case in zip(found.values(), checks.CASES, strict=True))
    expected = [r.expected for r in found.values()]
    assert expected == pytest.approx([1.5597, 184_275, 4, 6, 0.25, 0.0836], rel=1e-3)
    for case in checks.CASES:
        e.Setup(**case.setting)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_figures(code):
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]
    page, cases = words["randomplayer"], words["checks"]["cases"]["randomplayer"]
    point = code in ("de-CH", "en", "zh")

    def states(where: str, *values: str) -> None:
        for value in values:
            assert (value if point else value.replace(".", ",")) in where

    states(page["computed"]["steps"], "21")
    states(page["computed"]["strength"], "40", "100", "34", "10", "18", "22")
    states(page["model"]["history"], "2006", "2016")
    states(page["sweet"]["trap"], "61", "48", "4", "6")
    states(page["sweet"]["tree"], "100", "6")
    states(page["sweet"]["chart_caption"], "300")
    states(cases["bonus"]["why"], "1.560")
    states(cases["positions"]["why"], "184,275" if code in ("en", "zh") else "184 275")
    states(cases["opening"]["why"], "20", "18")
    states(cases["scatter"]["step"], "34", "0.611", "0.0836")
    assert set(cases) == {case.key for case in checks.CASES}
    assert all(("step" in cases[case.key]) == case.derived for case in checks.CASES)
    assert set(page["play"]["ways"]) == set(e.WAYS)
    assert set(page["play"]["firsts"]) == set(e.SIDES)
