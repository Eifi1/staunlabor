"""The machine that learns from its mistakes: the boards; the rule, dot by dot; the
margin against every pair and triple tried one by one; Novikoff's limit in many
orders; what a line can part and what not; the dots never taught; the second layer;
the refusals; the checks and every figure the words state."""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import perceptron as p

pytestmark = pytest.mark.unit

START = p.board("rule")
IRIS = p.board("iris")
MIXED = p.board("mixed")
CORNERS = p.board("corners")
UNSEEN = p.fresh(p.EXHIBIT_GAP, p.EXHIBIT_SEED)


def _taught(at: p.Board, shuffled: int = 0, looks: int = 200_000) -> p.Lesson:
    return p.go_on(at, p.order(len(at.dots), shuffled), p.Lesson(), looks)


def _wrong(at: p.Board, lesson: p.Lesson) -> int:
    return len(at.dots) - p.right_on(at, lesson.weights, at.dots)


def _painted(at: p.Board, kinds: tuple[int, ...]) -> p.Board:
    return p.Board(at.per, tuple((x, y, c) for (x, y, _), c in zip(at.dots, kinds, strict=True)))


@pytest.fixture(scope="module")
def mistakes_by_order() -> list[int]:
    return [_taught(START, shuffled).mistakes for shuffled in range(1, 401)]


# ── the boards ────────────────────────────────────────────────────────────────


def test_the_rule_board_keeps_its_dots_off_the_hidden_line_and_colours_them_by_it() -> None:
    assert START.rule is not None
    a, b, c = (w / START.per for w in START.rule)
    for x, y, colour in START.dots:
        side = (a * x / 100 + b * y / 100 + c) / math.hypot(a, b)
        assert colour * side >= p.EXHIBIT_GAP - 1e-12
        assert max(abs(x), abs(y)) <= 100 * p.SIDE
    assert len(START.dots) == 20
    assert {c for *_, c in START.dots} == {1, -1}


def test_more_dots_add_to_the_same_rule_and_the_untaught_ones_stay_the_same() -> None:
    more = p.board("rule", 100)
    assert more.dots[:20] == START.dots
    assert more.rule == START.rule
    assert len(UNSEEN) == p.FRESH == 1000
    # No two in one place, or a dot never taught could lie on one that was.
    assert len({*UNSEEN, *more.dots}) == 1100


def test_the_flowers_are_fifty_and_fifty_as_the_table_has_them() -> None:
    assert [c for *_, c in IRIS.dots] == [-1] * 50 + [1] * 50
    assert [c for *_, c in MIXED.dots] == [1] * 50 + [-1] * 50
    # The table's 1st, 51st and 101st flowers: 5.1/1.4, 7.0/4.7; 3.2/1.4, 3.3/2.5 cm.
    assert IRIS.dots[0][:2] == (51, 14)
    assert IRIS.dots[50][:2] == (70, 47)
    assert MIXED.dots[0][:2] == (32, 14)
    assert MIXED.dots[50][:2] == (33, 25)
    # The 38th flower: 1.5 cm here, 1.4 by Fisher's own table, as the archive notes.
    assert IRIS.dots[37][:2] == (49, 15)


def test_an_order_holds_every_dot_once() -> None:
    assert p.order(5, 0) == (0, 1, 2, 3, 4)
    assert sorted(p.order(20, 7)) == list(range(20))
    assert p.order(20, 7) != p.order(20, 8)


# ── the rule, dot by dot ──────────────────────────────────────────────────────


def test_only_a_mistake_moves_the_weights_and_by_the_dot_itself() -> None:
    lesson, row = p.Lesson(), p.order(20, 0)
    for _ in range(193):
        after = p.go_on(START, row, lesson, 1)
        x, y, colour = START.dots[row[lesson.next]]
        said = 1 if p.score(START, lesson.weights, x, y) >= 0 else -1
        assert after.missed == (said != colour)
        moved = tuple(b - a for a, b in zip(lesson.weights, after.weights, strict=True))
        assert moved == ((colour * x, colour * y, colour * 100) if after.missed else (0, 0, 0))
        assert after.before == lesson.weights
        lesson = after
    assert p.done(START, lesson)


def test_the_first_mistake_moves_the_first_dots_sum_by_what_the_words_say() -> None:
    x, y, colour = START.dots[0]
    assert (x / 100, y / 100, colour) == (-1.25, 0.28, -1)
    after = p.go_on(START, p.order(20, 0), p.Lesson(), 1)
    assert after.missed
    assert round(p.score(START, after.weights, x, y) / 100**2, 2) == -2.64


def test_the_page_starts_with_twenty_dots_learnt_after_twenty_one_mistakes() -> None:
    lesson = _taught(START)
    assert (lesson.mistakes, lesson.looks, lesson.rounds) == (21, 193, 10)
    assert lesson.tail[-1] == 0
    assert all(lesson.tail[:-1])
    assert _wrong(START, lesson) == 0
    # Halfway a corrected dot may still be wrong, and another become so.
    stops = [p.go_on(START, p.order(20, 0), p.Lesson(), k) for k in range(1, 194)]
    wrong = [_wrong(START, s) for s in stops]
    assert any(b > a for a, b in itertools.pairwise(wrong))


def test_the_same_dots_in_another_order_take_two_to_thirty_mistakes(mistakes_by_order: list[int]) -> None:
    assert (min(mistakes_by_order), max(mistakes_by_order)) == (2, 30)
    lines = {_taught(START, k).weights for k in range(5)}
    assert len(lines) == 5


def test_the_beginning_matters_and_the_step_does_not() -> None:
    row = p.order(20, 0)
    other = p.go_on(START, row, replace(p.Lesson(), weights=(300, 0, 0)), 10_000)
    assert p.done(START, other)
    assert other.mistakes == 2
    weights = _taught(START).weights
    small, large = p.shown(START, weights, 0.1), p.shown(START, weights, 2.0)
    assert [b / a for a, b in zip(small, large, strict=True)] == pytest.approx([20.0] * 3)


def test_a_dot_that_joins_keeps_what_was_learnt() -> None:
    at = p.own(p.OWN)
    lesson = _taught(at)
    assert p.done(at, lesson)
    more = p.own((*p.OWN, (0, 30, -1)))
    after = p.joined(lesson)
    assert after.weights == lesson.weights
    assert not p.done(more, after)
    assert p.done(more, p.go_on(more, p.order(7, 0), after, 10_000))


def test_a_lesson_goes_on_where_it_stopped_and_keeps_the_last_rounds() -> None:
    row = p.order(4, 0)
    pieces = p.Lesson()
    for looks in (1, 2, 50, 347):
        pieces = p.go_on(CORNERS, row, pieces, looks)
    assert pieces == p.go_on(CORNERS, row, p.Lesson(), 400)
    assert pieces.rounds == 100
    assert len(pieces.tail) == p.ROUNDS


# ── the margin and the limit ──────────────────────────────────────────────────


def _brute(at: p.Board) -> float:
    """The best plane through the origin by trying: every direction that a pair or a triple of dots settles."""
    signed = [(c * x / at.per, c * y / at.per, float(c)) for x, y, c in at.dots]

    def cross(a: tuple[float, ...], b: tuple[float, ...]) -> tuple[float, float, float]:
        return a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]

    def less(a: tuple[float, ...], b: tuple[float, ...]) -> tuple[float, ...]:
        return tuple(u - v for u, v in zip(a, b, strict=True))

    tries: list[tuple[float, ...]] = list(signed)
    for a, b in itertools.combinations(signed, 2):
        d = less(b, a)
        # The point of the leg nearest the origin, taken as a direction.
        share = -sum(u * v for u, v in zip(a, d, strict=True)) / (sum(v * v for v in d) or 1.0)
        tries.append(tuple(u + share * v for u, v in zip(a, d, strict=True)))
    for a, b, c in itertools.combinations(signed, 3):
        n = cross(less(b, a), less(c, a))
        tries += [n, tuple(-v for v in n)]
    best = 0.0
    for w in tries:
        length = math.sqrt(sum(v * v for v in w))
        if length > 1e-9:
            best = max(best, min(sum(u * v for u, v in zip(w, z, strict=True)) for z in signed) / length)
    return best


@pytest.mark.parametrize("at", [START, p.board("own"), CORNERS, *(p.board("rule", 9, 0.05, s) for s in range(6))])
def test_the_margin_is_the_best_of_all_lines_tried(at: p.Board) -> None:
    assert p.margin(at) == pytest.approx(_brute(at), abs=1e-9)


def test_a_margin_of_dots_at_right_angles_is_known_beforehand() -> None:
    # Three dots that are at right angles to one another as (x1, x2, 1): 1/γ² is the sum of the 1/r².
    dots = ((-30, -10, -1), (4, 28, -1), (19, -17, -1))
    squares = [(x * x + y * y) / 400 + 1 for x, y, _ in dots]
    assert p.margin(p.own(dots)) == pytest.approx(1 / math.sqrt(sum(1 / r for r in squares)))
    assert p.most(p.own(dots)) == pytest.approx(3.5)


def test_no_order_makes_more_mistakes_than_the_limit(mistakes_by_order: list[int]) -> None:
    limit = p.most(START)
    assert limit is not None
    assert math.floor(limit) == 107
    assert max(mistakes_by_order) <= limit
    for seed in range(1, 40):
        at = p.board("rule", 15, 0.05, seed)
        bound = p.most(at)
        assert bound is not None
        assert max(_taught(at, k).mistakes for k in range(3)) <= bound


def test_a_narrower_strip_allows_more_mistakes() -> None:
    limits = [p.most(p.board("rule", 20, gap)) or 0 for gap in (0.05, 0.1, 0.2, 0.4)]
    assert limits == sorted(limits, reverse=True)


def test_the_weights_grow_between_the_straight_line_and_the_root() -> None:
    gamma, reach = p.margin(START), p.reach(START)
    grown = p.lengths(START, p.order(20, 0), 1000)
    assert len(grown) == 21
    for k, length in enumerate(grown, start=1):
        assert k * gamma <= length <= math.sqrt(k) * reach + 1e-12
    # Two mistakes, the most there can be: the pair the check sets.
    pair = p.own(((20, 0, -1), (-20, 0, -1)))
    assert _taught(pair).mistakes == 2
    assert p.most(pair) == pytest.approx(2)


# ── what a line can part ──────────────────────────────────────────────────────


def test_of_the_corners_patterns_all_but_the_either_or_are_learnt() -> None:
    learnt = []
    for kinds in itertools.product((1, -1), repeat=4):
        at = _painted(CORNERS, kinds)
        lesson = _taught(at, looks=2_000)
        assert p.done(at, lesson) == (p.margin(at) > 0)
        learnt.append(p.done(at, lesson))
        if not learnt[-1]:
            assert kinds in ((-1, 1, 1, -1), (1, -1, -1, 1))
            # Four mistakes in every round from the third on, and four sets of weights, round and round.
            row = p.order(4, 0)
            early = p.go_on(at, row, p.Lesson(), 40)
            assert early.tail[2:] == (4,) * 8
            assert set(early.tail[:2]) <= {1, 2, 3}
            seen = [p.go_on(at, row, p.Lesson(), k).weights for k in range(8, 40)]
            assert len(set(seen)) == 4
            assert all(a == b for a, b in zip(seen, seen[4:], strict=False))
    assert sum(learnt) == 14


def test_half_the_colourings_of_the_own_boards_dots_are_learnt() -> None:
    # No three of them in a row, or the count would not be the formula's.
    for a, b, c in itertools.combinations(p.OWN, 3):
        assert (b[0] - a[0]) * (c[1] - a[1]) != (b[1] - a[1]) * (c[0] - a[0])
    learnt = 0
    for kinds in itertools.product((1, -1), repeat=6):
        at = _painted(p.own(p.OWN), kinds)
        lesson = _taught(at, looks=20_000)
        assert p.done(at, lesson) == (p.margin(at) > 0)
        learnt += p.done(at, lesson)
    assert learnt == 32


def test_the_flowers_apart_are_learnt_as_raschka_has_it() -> None:
    lesson = _taught(IRIS)
    assert lesson.mistakes == 10
    assert lesson.tail == (2, 2, 3, 2, 1, 0)
    w1, w2, b = p.shown(IRIS, lesson.weights, 0.2)
    assert (round(b, 9), round(w1, 9), round(w2, 9)) == (-0.4, -0.68, 1.82)


def test_the_mixed_flowers_are_never_learnt_and_what_came_last_counts() -> None:
    assert p.most(MIXED) is None
    assert _wrong(MIXED, _taught(MIXED, looks=2_500)) == 47
    assert _wrong(MIXED, _taught(MIXED, 1, looks=2_500)) == 7


def test_two_layers_set_by_hand_solve_what_one_cannot() -> None:
    for x, y, colour in CORNERS.dots:
        first, second, last = p.layered(x, y)
        assert first == (x + y >= 1)
        assert second == (x + y < 2)
        assert last == (colour > 0)
    # Between the two lines, "circle"; outside, "square".
    assert [p.layered(v, v)[2] for v in (0.2, 0.25, 0.5, 0.75, 0.8)] == [0, 1, 1, 1, 0]
    assert len((*p.FIRST, *p.SECOND, *p.LAST)) == 9


# ── dots it was never taught ──────────────────────────────────────────────────


def test_it_does_better_on_new_dots_the_more_it_was_shown() -> None:
    curve = dict(p.curve(p.EXHIBIT_GAP))
    assert tuple(curve) == p.CURVE_DOTS
    assert [round(curve[n]) for n in (5, 20)] == [84, 97]
    assert round(curve[100], 1) == 99.5
    assert list(curve.values()) == sorted(curve.values())
    # The start's own machine, on the same thousand dots.
    assert p.right_on(START, _taught(START).weights, UNSEEN) == 984


# ── the edges ─────────────────────────────────────────────────────────────────


def test_an_empty_board_teaches_nothing() -> None:
    empty = p.own(())
    assert p.go_on(empty, (), p.Lesson(), 10) == p.Lesson()
    assert not p.done(empty, p.Lesson())
    assert p.most(empty) is None


def test_it_refuses_what_has_no_answer() -> None:
    with pytest.raises(ValueError, match="one of"):
        p.board("moon")
    with pytest.raises(ValueError, match="2 to 100"):
        p.board("rule", 1)
    with pytest.raises(ValueError, match="away from the line"):
        p.board("rule", 20, 0.5)
    with pytest.raises(ValueError, match="32 bits"):
        p.board("rule", seed=-1)
    with pytest.raises(ValueError, match="at most 40"):
        p.own([(0, 0, 1)] * 41)
    with pytest.raises(ValueError, match="lies on the board"):
        p.own([(31, 0, 1)])
    with pytest.raises(ValueError, match="lies on the board"):
        p.own([(0, 0, 2)])
    with pytest.raises(ValueError, match="every dot"):
        p.go_on(CORNERS, (0, 1, 1, 2), p.Lesson(), 1)
    with pytest.raises(ValueError, match="a step"):
        p.shown(CORNERS, (0, 0, 0), 0)


# ── the checks ────────────────────────────────────────────────────────────────


def test_the_checks_hold_and_say_what_their_words_say() -> None:
    results = {r.key: r for r in checks.results("perceptron")}
    assert list(results) == ["iris", "corners", "colourings", "pair", "push", "layers"]
    assert all(r.deviation <= r.tolerance for r in results.values())
    values = {key: round(r.expected, 2) for key, r in results.items()}
    assert values == {"iris": 1.82, "corners": 14, "colourings": 32, "pair": 2, "push": 2.64, "layers": 4}
