"""The shortest round trip: the exact method against every trip tried and against
the TSPLIB's proven one; the counts; the two quick rules, where they lead and
where they stick; the bound that no trip goes below; the boards; the refusals;
the checks and every figure the words state."""

from __future__ import annotations

import itertools
import math
import statistics
from collections.abc import Callable

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import travelling_salesman as t

pytestmark = pytest.mark.unit

NAMES = [name for name, _, _ in t.SWISS]
TEN = t.board("swiss")
TWELVE = t.board("swiss", 12)
A_SECOND = 1e6
YEAR_S = 365.25 * 86400


def _all(board: t.Board) -> t.Search:
    return t.go_on(board.km, t.begin(board.km), t.tours(len(board.km)) + 1)


@pytest.fixture(scope="module")
def ten_tried() -> t.Search:
    return _all(TEN)


# ── counting ──────────────────────────────────────────────────────────────────


def test_the_round_trips_are_counted_as_the_words_say(ten_tried: t.Search) -> None:
    assert t.tours(10) == 9 * 8 * 7 * 6 * 5 * 4 * 3 * 2 // 2 == 181_440 == ten_tried.tried
    assert t.tours(8) == 2520
    # The eleventh town: ten times as many; the twelfth: eleven times as many again; twelve: 20 million.
    assert t.tours(11) == 10 * t.tours(10)
    assert t.tours(12) == 11 * t.tours(11) == 19_958_400


def test_trying_them_all_takes_the_times_the_words_give() -> None:
    def seconds(n: int) -> float:
        return t.tours(n) / A_SECOND

    assert round(seconds(10), 1) == 0.2
    assert round(seconds(12)) == 20
    assert round(seconds(14) / 60) == 52
    assert round(seconds(20) / YEAR_S, -2) == 1900
    assert 9.5e9 < seconds(25) / YEAR_S < 10e9
    # A thousand million times as fast, thirty towns.
    assert round(seconds(30) / YEAR_S / 1e9, -7) == 140e6


def test_the_table_takes_so_many_additions_and_no_more() -> None:
    for n in range(4, 11):
        assert t.shortest(t.board("ring", n).km).steps == t.steps(n)
    assert t.steps(10) == 9216
    assert t.steps(12) == 56_320
    # Twenty: 45 million, 45 s at a million a second where trying takes 1900 years; rather more than double with every town.
    assert round(t.steps(20) / 1e6) == 45
    assert all(2 < t.steps(n + 1) / t.steps(n) < 2.6 for n in range(10, 30))


# ── the shortest one ──────────────────────────────────────────────────────────


def test_the_shortest_trip_through_the_ten_towns_is_the_one_told(ten_tried: t.Search) -> None:
    best = t.shortest(TEN.km)
    told = "zurich lucerne basel bern lausanne geneva sion lugano chur st_gallen"
    assert [NAMES[k] for k in best.tour] == told.split()
    assert round(best.km) == 768
    assert ten_tried.best_km == pytest.approx(best.km)
    assert ten_tried.best == best.tour
    assert ten_tried.done


@pytest.mark.parametrize("seed", range(8))
def test_table_and_trying_agree_on_thrown_pins(seed: int) -> None:
    board = t.board("random", 7, seed)
    tried = min(t.length(board.km, (0, *rest)) for rest in itertools.permutations(range(1, 7)))
    assert t.shortest(board.km).km == pytest.approx(tried)
    assert _all(board).best_km == pytest.approx(tried)


def test_burma_comes_out_as_the_tsplib_lists_it() -> None:
    assert t.shortest(t.board("burma").km).km == 3323


def test_on_the_circle_it_goes_from_neighbour_to_neighbour() -> None:
    best = t.shortest(t.board("ring", 12).km)
    assert best.tour == tuple(range(12))
    assert best.km == pytest.approx(24 * t.RADIUS_KM * math.sin(math.pi / 12))
    assert round(best.km) == 621


def test_the_average_is_that_of_all_and_good_trips_are_rare(ten_tried: t.Search) -> None:
    assert ten_tried.sum_km / ten_tried.tried == pytest.approx(t.mean_length(TEN.km))
    assert round(t.mean_length(TEN.km)) == 1388
    assert round(t.mean_length(t.board("swiss", 8).km)) == 1077
    # Not more than 10 % longer than the shortest: 13 of them all.
    limit, near = 1.1 * ten_tried.best_km, 0
    trips = ((0, *rest) for rest in itertools.permutations(range(1, 10)) if rest[0] < rest[-1])
    for trip in trips:
        near += sum(TEN.km[trip[k - 1]][trip[k]] for k in range(10)) <= limit
    assert near == 13
    assert sum(ten_tried.bins) == ten_tried.tried


def test_a_search_goes_on_where_it_stopped() -> None:
    board = t.board("random", 7)
    search = t.begin(board.km)
    while not search.done:
        search = t.go_on(board.km, search, 7)
    whole = _all(board)
    assert (search.tried, search.best, search.bins) == (whole.tried, whole.best, whole.bins)
    assert t.go_on(board.km, search, 5) == search


# ── the quick rules ───────────────────────────────────────────────────────────


def test_from_zurich_the_nearest_town_each_time_is_23_percent_too_long_and_untangles_in_three() -> None:
    best = t.shortest(TEN.km).km
    quick = t.nearest(TEN.km, 0)
    assert round(t.length(TEN.km, quick)) == 945
    assert round(100 * (t.length(TEN.km, quick) / best - 1)) == 23
    assert len(t.crossings(TEN.points, quick)) == 2
    after, moves = t.untangled(TEN.km, quick)
    assert moves == 3
    assert t.length(TEN.km, after) == pytest.approx(best)


def test_from_lausanne_through_twelve_towns_untangling_sticks_at_9_percent() -> None:
    start = NAMES.index("lausanne")
    after, _ = t.untangled(TWELVE.km, t.nearest(TWELVE.km, start))
    assert round(100 * (t.length(TWELVE.km, after) / t.shortest(TWELVE.km).km - 1)) == 9
    assert t.untangle(TWELVE.km, after) == after


def test_on_a_hundred_pins_the_rules_are_25_and_about_5_percent_too_long() -> None:
    n = t.HUNDRED
    formula = (0.70805 + 0.52229 / n**0.5 + 1.31572 / n - 3.07474 / n**1.5) * math.sqrt(n) * t.SIDE_KM
    boards = [t.board("hundred", seed=1954 + k) for k in range(40)]
    quick = [t.nearest(b.km, 0) for b in boards]
    after = [t.untangled(b.km, q)[0] for b, q in zip(boards, quick, strict=True)]

    def over(trips: list[t.Tour]) -> float:
        lengths = [t.length(b.km, trip) for b, trip in zip(boards, trips, strict=True)]
        return 100 * (sum(lengths) / len(lengths) / formula - 1)

    assert over(quick) == pytest.approx(25, abs=2)
    assert over(after) == pytest.approx(5, abs=1.5)


def test_the_average_of_two_hundred_boards_scatters_by_some_0_6_points() -> None:
    n = t.HUNDRED
    formula = (0.70805 + 0.52229 / n**0.5 + 1.31572 / n - 3.07474 / n**1.5) * math.sqrt(n) * t.SIDE_KM
    boards = (t.board("hundred", seed=k) for k in range(200))
    over = [100 * t.length(b.km, t.nearest(b.km, 0)) / formula for b in boards]
    assert statistics.stdev(over) / 200**0.5 == pytest.approx(0.6, abs=0.1)


def test_the_shortest_trip_never_crosses_itself_and_untangled_ones_do_not_either() -> None:
    for seed in range(12):
        board = t.board("random", 9, seed)
        assert not t.crossings(board.points, t.shortest(board.km).tour)
        assert not t.crossings(board.points, t.untangled(board.km, tuple(range(9)))[0])


def test_two_crossed_legs_are_longer_than_the_two_that_replace_them() -> None:
    square = t.flat([(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)])
    assert t.crossings(square.points, (0, 2, 1, 3)) == ((0.5, 0.5),)
    assert t.length(square.km, (0, 2, 1, 3)) == pytest.approx(2 + 2 * math.sqrt(2))
    assert t.length(square.km, t.untangle(square.km, (0, 2, 1, 3))) == pytest.approx(4)


# ── the bound ─────────────────────────────────────────────────────────────────


def test_no_round_trip_goes_below_the_bound() -> None:
    for seed in range(6):
        board = t.board("random", 10, seed)
        best = t.shortest(board.km).km
        bound = t.lower_bound(board.km, 1.2 * best)
        assert 0.93 * best < bound <= best + 1e-6
    # A net that is a round trip already is the shortest one, and the search for the bound ends there.
    ring = t.board("ring", 8)
    assert t.lower_bound(ring.km, 700) == pytest.approx(t.shortest(ring.km).km)


def test_for_very_many_random_points_it_is_0_6_percent_below_the_shortest() -> None:
    # Johnson and McGeoch's two limits: the shortest trip's .7124 and the bound's .70805.
    assert round(100 * (1 - 0.70805 / 0.7124), 1) == 0.6


# ── the boards and what they refuse ───────────────────────────────────────────


def test_thrown_pins_lie_on_the_square_apart_from_each_other_and_come_back_with_their_seed() -> None:
    for seed in (0, 1954, 2**32 - 1):
        points = t.board("random", 12, seed).points
        assert all(0 <= v <= t.SIDE_KM for p in points for v in p)
        assert all(math.dist(a, b) >= t.APART_KM for a, b in itertools.combinations(points, 2))
        assert points == t.board("random", 12, seed).points
    assert len(t.board("hundred").points) == 100
    assert t.board("hundred").points != t.board("hundred", seed=1955).points


@pytest.mark.parametrize(
    "ask",
    [
        lambda: t.board("moon"),
        lambda: t.board("swiss", 3),
        lambda: t.board("swiss", 13),
        lambda: t.board("random", 10, -1),
        lambda: t.board("random", 10, 2**32),
        lambda: t.tours(2),
        lambda: t.steps(2),
        lambda: t.length(TEN.km, (0, 1, 2)),
        lambda: t.untangle(TEN.km, (0,) * 10),
        lambda: t.nearest(TEN.km, 10),
        lambda: t.shortest(t.board("hundred").km),
        lambda: t.go_on(TWELVE.km, t.begin(TEN.km), 1),
        lambda: t.go_on(TEN.km, t.begin(TEN.km), -1),
    ],
)
def test_what_is_no_board_no_trip_or_no_search_is_refused(ask: Callable[[], object]) -> None:
    with pytest.raises(ValueError):
        ask()


def test_the_checks_hold_and_say_the_figures_their_words_do() -> None:
    found = {r.key: r for r in checks.results("salesman")}
    assert list(found) == ["burma", "tours", "nearest", "steps", "mean", "ring"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    said = {key: round(r.measured) for key, r in found.items()}
    assert said == {"burma": 3323, "tours": 181_440, "nearest": 25, "steps": 56_320, "mean": 1077, "ring": 621}
    assert [r.key for r in found.values() if r.derived] == ["mean", "ring"]
