"""Eight queens at peace: who threatens whom, the free squares; the search step by step
against all boards at once and against every permutation; the numbers of the On-Line
Encyclopedia and of Wirth's book; turned and mirrored solutions; what is left once some
queens stand; the refusals; the checks and the figures the page's words name."""

from __future__ import annotations

from itertools import permutations, product

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import eight_queens as e

#: OEIS A000170, n = 0 to 30 (read on 2026-12-23): the ways to place n queens at peace.
SOLUTIONS = (
    *(1, 1, 0, 0, 2, 10, 4, 40, 92, 352, 724, 2680, 14200, 73712, 365596, 2279184),
    *(14772512, 95815104, 666090624, 4968057848, 39029188884, 314666222712, 2691008701644),
    *(24233937684440, 227514171973736, 2207893435808352, 22317699616364044, 234907967154122528),
    *(2564269152506723832, 28898919943828158328, 337398182595093939472),
)
#: OEIS A002562, n = 1 to 10: turned and mirrored ones counted once.
FAMILIES = (1, 0, 0, 1, 2, 1, 6, 12, 46, 92)
#: OEIS A319283, n = 0 to 10: the boards without a clash.
BOARDS = (1, 2, 3, 6, 17, 54, 153, 552, 2057, 8394, 35539)
#: OEIS A319235: of eight queens, by the number of queens.
PROFILE = (1, 8, 42, 140, 344, 568, 550, 312, 92)
#: Wirth, Algorithms and Data Structures, table 3.2: the first twelve solutions and the
#: tests for each since the one before.
WIRTH = (
    ((0, 4, 7, 5, 2, 6, 1, 3), 876),
    ((0, 5, 7, 2, 6, 3, 1, 4), 264),
    ((0, 6, 3, 5, 7, 1, 4, 2), 200),
    ((0, 6, 4, 7, 1, 3, 5, 2), 136),
    ((1, 3, 5, 7, 2, 0, 6, 4), 504),
    ((1, 4, 6, 0, 2, 7, 5, 3), 400),
    ((1, 4, 6, 3, 0, 7, 5, 2), 72),
    ((1, 5, 0, 6, 3, 7, 2, 4), 280),
    ((1, 5, 7, 2, 0, 3, 6, 4), 240),
    ((1, 6, 2, 5, 7, 4, 0, 3), 264),
    ((1, 6, 4, 7, 0, 3, 5, 2), 160),
    ((1, 7, 5, 0, 2, 4, 6, 3), 336),
)
YEAR_S = 365.25 * 86_400


def _squares(n: int, queens: e.Queens) -> list[int]:
    return [row * n + column for row, column in enumerate(queens)]


# ── queens put down anywhere ─────────────────────────────────────────────────


def test_the_page_opens_with_eight_queens() -> None:
    assert e.Task() == e.Task(n=8) and (e.LEAST_SIDE, e.MOST_SIDE) == (2, 10)


def test_a_queen_in_the_corner_leaves_42_squares_free_and_threatens_along_three_lines() -> None:
    free = e.free(8, [0])
    assert len(free) == 42 and all(r and c and r != c for r, c in (divmod(square, 8) for square in free))
    assert len(e.free(8, [])) == 64


def test_queens_clash_in_a_row_a_column_and_a_diagonal_each_way_also_past_a_third() -> None:
    assert e.clashes(8, [0, 7]) == ((0, 7),) and e.clashes(8, [0, 56]) == ((0, 56),)
    assert e.clashes(8, [0, 63]) == ((0, 63),) and e.clashes(8, [7, 56]) == ((7, 56),)
    assert e.clashes(8, [0, 10, 20]) == () and e.clashes(8, [0, 9, 63]) == ((0, 9), (0, 63), (9, 63))


def test_the_ways_to_put_eight_queens_down_are_the_pages() -> None:
    ways = e.placements(8)
    assert ways == e.Placements(4_426_165_368, 8**8, 40_320) and ways.one_a_row == 16_777_216
    assert round(ways.anywhere / 92 / 1e6) == 48


def test_the_times_at_a_board_a_second_are_the_pages() -> None:
    ways = e.placements(8)
    assert round(ways.anywhere / YEAR_S) == 140
    assert round(ways.one_a_row / 86_400) == 194
    assert round(ways.one_a_row_and_column / 3600) == 11
    assert round(sum(e.levels(8)) / 60) == 34


# ── the search ───────────────────────────────────────────────────────────────


@pytest.mark.parametrize("n", range(e.LEAST_SIDE, 9))
def test_the_search_goes_through_every_board_once_and_finds_every_solution(n: int) -> None:
    search, seen = e.Search(n), [()]
    solved = []
    while not search.done:
        before, search = search, e.step(search)
        assert abs(len(search.queens) - len(before.queens)) == (0 if search.done else 1)
        if search.boards > before.boards:
            seen.append(search.queens)
            assert e.clashes(n, _squares(n, search.queens)) == ()
        if len(search.queens) == n and search.found > before.found:
            solved.append(search.queens)
    assert seen == list(e.boards(n)) and len(set(seen)) == len(seen) == search.boards
    peace = [p for p in permutations(range(n)) if all(abs(p[j] - p[i]) != j - i for j in range(n) for i in range(j))]
    assert solved == peace == list(e.solutions(n)) and search.found == len(solved)
    # Every board that is not full asks for each square of the next row, once.
    assert search.tests == n * (search.boards - search.found)
    assert e.step(search) is search


def test_all_counts_are_the_encyclopedias() -> None:
    for n in range(e.LEAST_SIDE, e.MOST_SIDE + 1):
        levels = e.levels(n)
        assert (sum(levels), levels[-1]) == (BOARDS[n], SOLUTIONS[n])
        assert len(e.forms(n)) == FAMILIES[n - 1]
    assert e.levels(8) == PROFILE and max(PROFILE) == PROFILE[5] == 568
    assert [SOLUTIONS[n] for n in (2, 3, 4, 5, 6, 10)] == [0, 0, 2, 10, 4, 724]
    # As far as the page's words go: the count of 2016, and the list up to 30.
    assert SOLUTIONS[27] == 234_907_967_154_122_528 and len(SOLUTIONS) == 31


def test_the_first_twelve_solutions_and_their_tests_are_wirths() -> None:
    search, tests = e.Search(8), 0
    for queens, asked in WIRTH:
        search = e.next_solution(search)
        assert (search.queens, search.tests - tests) == (queens, asked)
        tests = search.tests


def test_the_whole_search_for_eight_queens_is_the_pages() -> None:
    end = e.to_the_end(e.Search(8))
    assert (end.boards, end.tests, end.found, end.queens) == (2057, 15_720, 92, ())
    assert e.next_solution(end) == end
    first = e.next_solution(e.Search(8))
    assert (first.boards, first.tests) == (114, 876)


def test_the_overviews_picture_shows_the_first_solution() -> None:
    # 194 steps before the preview, a step every 0.16 s, the picture taken at 5 s, a rest of 2.5 s.
    search, steps = e.Search(8), 0
    while len(search.queens) < 8:
        search, steps = e.step(search), steps + 1
    assert steps == 218 and 3.8 < (steps - 194) * 0.16 < 4.5


# ── what turning back saves ──────────────────────────────────────────────────


def test_22_of_64_ways_to_begin_are_wrong_and_each_would_go_on_in_262144_ways() -> None:
    wrong = sum(bool(e.clashes(8, _squares(8, pair))) for pair in product(range(8), repeat=2))
    assert wrong == 22 == 64 - PROFILE[2]
    assert 8**6 == 262_144 and wrong * 8**6 == 5_767_168


def test_a_corner_and_the_third_square_below_are_at_peace_yet_lead_nowhere_in_38_boards() -> None:
    two = _squares(8, (0, 2))
    assert e.clashes(8, two) == () and len(e.free(8, two)) == 25
    assert e.completions(8, two) == 0
    assert sum(queens[:2] == (0, 2) for queens in e.boards(8)) == 38


# ── what is left once some queens stand ──────────────────────────────────────


def test_completions_count_the_solutions_that_hold_these_queens() -> None:
    solutions = [set(_squares(8, queens)) for queens in e.solutions(8)]
    for squares in ([], [0], [27], [3, 13], [60, 0], [63, 3], [1, 2], [0, 9], sorted(solutions[40])):
        assert e.completions(8, squares) == sum(set(squares) <= held for held in solutions), squares
    # Each solution has one queen in the first row.
    assert [e.completions(8, [c]) for c in range(8)] == [4, 8, 16, 18, 18, 16, 8, 4]


# ── turning and mirroring ────────────────────────────────────────────────────


def test_eleven_solutions_give_eight_each_and_the_twelfth_the_same_after_half_a_turn_four() -> None:
    sizes = [len(e.turned(queens)) for queens in e.forms(8)]
    assert sorted(sizes) == [4, *[8] * 11] and sum(sizes) == 92
    even = e.forms(8)[sizes.index(4)]
    assert tuple(7 - c for c in reversed(even)) == even
    assert set().union(*(e.turned(queens) for queens in e.forms(8))) == set(e.solutions(8))


# ── the refusals and the checks ──────────────────────────────────────────────


def test_the_engine_refuses_what_the_page_does_not_offer() -> None:
    for n in (1, 11):
        for refused in (lambda n=n: e.Task(n), lambda n=n: e.Search(n), lambda n=n: e.placements(n)):
            with pytest.raises(ValueError, match="the board has 2 to 10 rows"):
                refused()
    for squares, why in (([64], "a queen stands on the board"), ([-1], "on the board"), ([3, 3], "holds one queen")):
        with pytest.raises(ValueError, match=why):
            e.clashes(8, squares)
        with pytest.raises(ValueError, match=why):
            e.completions(8, squares)


def test_the_checks_hold_exactly() -> None:
    results = {r.key: r for r in checks.results("queens")}
    assert {key: (r.expected, r.measured) for key, r in results.items()} == {
        "ways": (4_426_165_368, 4_426_165_368),
        "families": (92, 92),
        "four": (17, 17),
        "nodes": (2057, 2057),
        "tests": (15_720, 15_720),
        "first": (876, 876),
    }
