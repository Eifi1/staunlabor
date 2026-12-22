"""The tower of Hanoi's engine against the mathematics its page states.

Every figure in the page's catalogue sentences is asserted here: the exhibit's
five discs, 31 moves at the least, 243 positions, 32 of them on the shortest
way; three discs 7 moves, four 15, Lucas's eight 255, ten 1023; each disc more
doubling the moves plus one; the one shortest way, by a search over every
position; move ``m``'s disc from the binary of ``m``, the smallest every other
move (16 of 31), the largest once, at move 16; English Wikipedia's move 216 of
eight discs; the Gray code's one bit a move; the position after any move from
``m`` alone; the fewest moves left from every position, by a search; the
scrambled tower 13 moves from the middle peg, 18 from the right; eight discs at
one move a second 4.25 minutes; sixty-four 18 446 744 073 709 551 615 moves,
584.5 billion years, 42.4 times the universe's 13.787 billion; the first tower
longer than a minute (6 discs), an hour (12), a day (17), a year (25) and the
universe (59); the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
from collections import deque

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hanoi_figures
from staunlabor.domain.experiments import tower_hanoi as h

pytestmark = pytest.mark.unit

START5 = (0,) * 5


def _neighbours(pegs: tuple[int, ...]) -> list[tuple[int, ...]]:
    """Every position one move away, by the rules: a peg's top disc onto an empty
    peg or a larger disc."""
    n = len(pegs)
    tops = {p: min((k for k in range(n) if pegs[k] == p), default=None) for p in range(3)}
    out = []
    for source, disc in tops.items():
        for target, under in tops.items():
            if disc is not None and source != target and (under is None or under > disc):
                out.append(tuple(target if k == disc else p for k, p in enumerate(pegs)))
    return out


def _distances(goal: tuple[int, ...]) -> dict[tuple[int, ...], int]:
    """A breadth-first search from ``goal`` over every position: the moves are
    reversible, so its distances are the fewest moves to ``goal``."""
    seen, queue = {goal: 0}, deque([goal])
    while queue:
        pegs = queue.popleft()
        for after in _neighbours(pegs):
            if after not in seen:
                seen[after] = seen[pegs] + 1
                queue.append(after)
    return seen


def _recursive(n: int, source: int, target: int, spare: int) -> list[tuple[int, int, int]]:
    """The recursion as German Wikipedia writes it: the tower of n − 1 to the
    spare peg, the largest disc to the target, the n − 1 back onto it."""
    if n == 0:
        return []
    return [*_recursive(n - 1, source, spare, target), (n, source, target), *_recursive(n - 1, spare, target, source)]


def test_the_page_starts_with_the_exhibit_s_five_discs_and_counts_the_legend_s_sixty_four():
    start = h.Tower()
    assert (start.discs, start.count) == (5, 64) == (h.START_DISCS, h.LEGEND_DISCS)
    f = hanoi_figures(START5)
    assert (f.discs, f.least, f.positions) == (5, 31, 243)
    assert (f.goal, f.left, f.solved, f.step) == (2, 31, 0, 0) and not f.solved
    # Five discs, an odd number: the smallest goes straight to the right peg.
    assert f.best == h.Move(disc=1, source=0, target=2)


def test_each_disc_more_doubles_the_moves_plus_one_two_to_the_n_minus_one():
    assert h.least_moves(1) == 1
    for n in range(2, h.MOST_DISCS + 1):
        assert h.least_moves(n) == 2 * h.least_moves(n - 1) + 1 == 2**n - 1
    assert [h.least_moves(n) for n in (3, 4, 5, 8, 10)] == [7, 15, 31, 255, 1023]
    assert h.least_moves(64) == 18_446_744_073_709_551_615
    assert f"{h.least_moves(64):,}".replace(",", " ") == "18 446 744 073 709 551 615"
    assert h.LUCAS_DISCS == 8 and h.positions(5) == 243 and h.positions(10) == 59_049


def test_the_shortest_way_is_the_only_one_of_its_length_by_a_search_over_every_position():
    for n in range(1, 7):
        start, tower = (0,) * n, (2,) * n
        far = _distances(start)
        assert len(far) == 3**n and far[tower] == 2**n - 1
        # Count the shortest ways: each position's ways from those one move nearer.
        ways = {start: 1}
        for pegs in sorted(far, key=far.get):
            if pegs != start:
                ways[pegs] = sum(ways[p] for p in _neighbours(pegs) if far[p] == far[pegs] - 1)
        assert ways[tower] == 1, n


def test_the_page_s_best_moves_the_binary_moves_and_the_recursion_are_one_way():
    for n in range(1, h.MOST_PLAYED + 1):
        way = _recursive(n, 0, 2, 1)
        assert len(way) == 2**n - 1
        pegs = (0,) * n
        for m, (disc, source, target) in enumerate(way, start=1):
            assert h.move_of(n, m) == h.Move(disc, source, target)
            assert h.figures(pegs).best == h.Move(disc, source, target)
            assert h.top_of(pegs, source) == disc and h.refusal(pegs, source, target) is None
            pegs = h.moved(pegs, source, target)
            assert pegs == h.pegs_after(n, m)
            assert h.step_of(pegs, 2) == m
        assert pegs == (2,) * n and h.figures(pegs).solved and h.figures(pegs).best is None


def test_the_disc_of_move_m_is_one_more_than_the_times_m_halves():
    assert [h.disc_of_move(m) for m in range(1, 16)] == [1, 2, 1, 3, 1, 2, 1, 4, 1, 2, 1, 3, 1, 2, 1]
    assert h.disc_of_move(216) == 4 and h.disc_of_move(512) == 10 and h.disc_of_move(1023) == 1


def test_disc_k_moves_two_to_the_n_minus_k_times_first_at_move_two_to_the_k_minus_one():
    for n in range(1, h.MOST_PLAYED + 1):
        for k in range(1, n + 1):
            at = [m for m in range(1, 2**n) if h.move_of(n, m).disc == k]
            assert len(at) == h.moves_of_disc(n, k) == 2 ** (n - k)
            assert at == list(range(2 ** (k - 1), 2**n, 2**k))
    # Five discs: the smallest moves every other move, 16 of 31; the largest once, at move 16.
    smallest = [m for m in range(1, 32) if h.move_of(5, m).disc == 1]
    assert smallest == list(range(1, 32, 2)) and len(smallest) == 16
    assert [m for m in range(1, 32) if h.move_of(5, m).disc == 5] == [16]


def test_wikipedia_s_move_216_of_eight_discs_moves_disc_4_from_the_right_to_the_middle_peg():
    assert f"{216:08b}" == "11011000"
    assert h.move_of(8, 216) == h.Move(disc=4, source=2, target=1)
    # Disc 1 first: discs 1, 2, 3 and 6 on the start, 4 and 5 in the middle, 7 and 8 on the right.
    assert h.pegs_after(8, 216) == (0, 0, 0, 1, 1, 0, 2, 2)


def test_in_the_gray_code_one_bit_changes_a_move_the_moving_disc_s():
    for n in range(1, h.MOST_PLAYED + 1):
        for m in range(1, 2**n):
            changed = h.gray(m) ^ h.gray(m - 1)
            assert changed & (changed - 1) == 0, "one bit"
            assert changed.bit_length() == h.move_of(n, m).disc
    assert [f"{h.gray(m):03b}" for m in range(8)] == ["000", "001", "011", "010", "110", "111", "101", "100"]


def test_the_fewest_moves_left_from_every_position_are_a_search_s_and_the_best_move_takes_one_off():
    for n in range(1, 7):
        for goal in range(3):
            far = _distances((goal,) * n)
            for pegs in itertools.product(range(3), repeat=n):
                assert h.moves_left(pegs, goal) == far[pegs]
                best = h.best_move(pegs, goal)
                if best is None:
                    assert far[pegs] == 0
                else:
                    assert far[h.moved(pegs, best.source, best.target)] == far[pegs] - 1


def test_on_the_shortest_way_the_binary_counter_names_the_best_move_to_either_peg():
    for n in range(1, 7):
        on_way = 0
        for pegs in itertools.product(range(3), repeat=n):
            f = h.figures(pegs)
            assert (f.gray is None) == (f.step is None)
            if f.step is not None:
                on_way += 1
                assert f.gray == h.gray(f.step)
                assert f.counted == f.best, pegs
            else:
                assert f.counted is None
        # The way to the right peg and the way to the middle one, the start shared.
        assert on_way == 2 * 2**n - 1


def test_the_goal_is_the_nearer_of_the_other_two_pegs_the_right_one_on_a_tie():
    for pegs in itertools.product(range(3), repeat=5):
        left = {g: h.moves_left(pegs, g) for g in (1, 2)}
        f = h.figures(pegs)
        assert f.left == min(left.values())
        assert f.goal == (1 if left[1] < left[2] else 2)
        assert f.solved == (len(set(pegs)) == 1 and pegs[0] != 0)
    # The smallest disc to the middle peg first: the tower then goes to the middle, no move lost.
    first = h.moved(START5, 0, 1)
    assert (h.figures(first).goal, h.figures(first).left, h.figures(first).step) == (1, 30, 1)


def test_the_scrambled_tower_is_13_moves_from_the_middle_peg_and_18_from_the_right():
    # Disc 1 on the right, discs 2 and 5 in the middle, discs 3 and 4 on the start.
    pegs = (2, 1, 0, 0, 1)
    assert h.moves_left(pegs, 1) == 13 and h.moves_left(pegs, 2) == 18
    f = h.figures(pegs)
    assert (f.goal, f.left, f.step) == (1, 13, None)
    assert [h.top_of(pegs, p) for p in range(3)] == [3, 2, 1]


def test_the_shortest_way_passes_32_of_the_243_positions():
    on_way = [p for p in itertools.product(range(3), repeat=5) if h.step_of(p, 2) is not None]
    assert len(on_way) == 32 and h.positions(5) == 243
    assert sorted(h.step_of(p, 2) for p in on_way) == list(range(32))


def test_the_preview_s_move_16_sets_the_largest_disc_on_the_right_peg_the_four_smaller_in_the_middle():
    # Three moves a second, 5.4 s in (scripts/write-previews.mjs).
    assert int(5.4 * 3) == 16
    assert h.pegs_after(5, 16) == (1, 1, 1, 1, 2) and h.move_of(5, 16) == h.Move(disc=5, source=0, target=2)


def test_eight_discs_take_4_25_minutes_at_one_move_a_second():
    c = h.count(8)
    assert (c.moves, c.seconds) == (255, 255.0)
    assert (c.span.value, c.span.unit) == (4.25, "minutes")


def test_the_legend_s_sixty_four_take_584_5_billion_years_42_4_times_the_universe():
    c = h.count(64)
    assert c.moves == 18_446_744_073_709_551_615 and c.smallest == 2**63
    assert h.YEAR_S == 31_557_600.0 and h.UNIVERSE_A == 13.787e9
    assert f"{c.years / 1e9:.1f}" == "584.5" and f"{c.years / 1e9:.0f}" == "585"
    assert f"{c.universes:.1f}" == "42.4"
    # Lucas's "more than five billion centuries".
    assert c.years / 100 > 5e9
    assert (f"{c.span.value:.1f}", c.span.unit) == ("584.5", "billion_years")
    assert c.positions == 3**64


def test_the_first_tower_longer_than_a_minute_an_hour_a_day_a_year_and_the_universe():
    spans = (60.0, 3600.0, 86_400.0, h.YEAR_S, h.UNIVERSE_A * h.YEAR_S)
    assert [h.first_longer(s) for s in spans] == [6, 12, 17, 25, 59]
    assert h.count(58).universes < 1 < h.count(59).universes
    assert h.first_longer(2.0**64) is None and h.first_longer(0.0) == 1


def test_the_count_names_the_longest_marked_span_its_tower_takes_longer_than():
    assert [(m.name, m.discs) for m in h.marks()] == [
        ("minute", 6),
        ("hour", 12),
        ("day", 17),
        ("year", 25),
        ("universe", 59),
    ]
    assert [h.count(n).beyond for n in (5, 6, 12, 17, 25, 58, 59, 64)] == [
        None,
        "minute",
        "hour",
        "day",
        "year",
        "year",
        "universe",
        "universe",
    ]


def test_a_time_is_said_in_the_largest_span_it_is_at_least_one_of():
    assert h.span(0.5) == h.Span(0.5, "seconds") and h.span(31.0) == h.Span(31.0, "seconds")
    assert h.span(1023.0) == h.Span(17.05, "minutes")
    assert h.span(65_535.0).unit == "hours" and h.span(131_071.0).unit == "days"
    assert h.span(h.YEAR_S).unit == "years" and h.span(1e9 * h.YEAR_S) == h.Span(1.0, "billion_years")


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="1 to 64 whole discs"):
        h.least_moves(0)
    with pytest.raises(ValueError, match="1 to 64 whole discs"):
        h.count(65)
    with pytest.raises(ValueError, match="1 to 64 whole discs"):
        h.positions(True)
    with pytest.raises(ValueError, match="1 to 10 whole discs"):
        h.pegs_after(11, 0)
    with pytest.raises(ValueError, match="1 to 10 whole discs"):
        h.Tower(discs=0)
    with pytest.raises(ValueError, match="1 to 64 whole discs"):
        h.Tower(count=65)
    with pytest.raises(ValueError, match="naught to 2ⁿ − 1"):
        h.pegs_after(3, 8)
    with pytest.raises(ValueError, match="counted from 1"):
        h.move_of(3, 0)
    with pytest.raises(ValueError, match="a disc is 1 to n"):
        h.moves_of_disc(5, 6)
    with pytest.raises(ValueError, match="a move played is 1 to 1023"):
        h.disc_of_move(0)
    with pytest.raises(ValueError, match="a move played is 1 to 1023"):
        h.disc_of_move(1024)
    with pytest.raises(ValueError, match="a peg is 0, 1 or 2"):
        h.moves_left((0, 3), 2)
    with pytest.raises(ValueError, match="a peg is 0, 1 or 2"):
        h.best_move((0, 0), -1)
    with pytest.raises(ValueError, match="1 to 10 whole discs"):
        h.figures(())
    with pytest.raises(ValueError, match="a step played is naught to 1023"):
        h.gray(-1)
    with pytest.raises(ValueError, match="a time is naught"):
        h.span(float("inf"))
    with pytest.raises(ValueError, match="a time is naught"):
        h.first_longer(-1.0)
    assert h.refusal(START5, 0, 0) == "same"
    assert h.refusal(START5, 1, 2) == "empty"
    assert h.refusal(h.moved(START5, 0, 2), 0, 2) == "larger"
    with pytest.raises(ValueError, match="no such move: larger"):
        h.moved(h.moved(START5, 0, 2), 0, 2)


def test_the_six_checks_hold():
    found = results("hanoi")
    assert [r.key for r in found] == ["five", "four_discs", "move_216", "lucas_eight", "brahma", "anywhere"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("hanoi")}
    assert found["five"].expected == 31.0 and found["four_discs"].expected == 15.0
    assert found["move_216"].expected == 8.0 and found["move_216"].setting["moves"] == 216.0
    assert found["lucas_eight"].expected == 4.25 and found["lucas_eight"].setting["discs"] == 8.0
    assert f"{found['brahma'].expected / 1e9:.1f}" == "584.5" and found["brahma"].setting["count"] == 64.0
    assert found["anywhere"].expected == 13.0 and found["anywhere"].setting["pegs"] == "CBAAB"
    assert found["four_discs"].setting["discs"] == 4.0
