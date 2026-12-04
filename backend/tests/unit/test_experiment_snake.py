"""The dice snake: the engine against every row of a few dice thrown and counted
by hand, against the tables of Lagarias, Rains and Vanderbei, against its own
thrown rows, and every figure its page states.

The second computation is written here: every possible row of a few dice
listed with ``itertools.product`` and its paths walked, counted in whole
numbers; the renewal sequence in exact fractions; the generator against
Mulberry32's published first draw and against the Galton board's.
"""

from __future__ import annotations

import math
from fractions import Fraction
from itertools import product

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import galton, snake, snake_mean_step

pytestmark = pytest.mark.unit


def _walk(faces: tuple[int, ...], start: int) -> list[int]:
    """A path walked by hand: the dice from ``start`` on, each by its eyes."""
    out = [start]
    while out[-1] + faces[out[-1] - 1] <= len(faces):
        out.append(out[-1] + faces[out[-1] - 1])
    return out


def _apart_by_hand(starts: tuple[int, ...], dice: int, sides: int) -> Fraction:
    """Every row of ``dice`` dice listed, each as likely: the share in which the
    paths from ``starts`` do not all end on the same die."""
    apart = 0
    total = 0
    for faces in product(range(1, sides + 1), repeat=dice):
        total += 1
        apart += len({_walk(faces, s)[-1] for s in starts}) > 1
    return Fraction(apart, total)


# ── the chance, exactly ──────────────────────────────────────────────────────


@pytest.mark.parametrize(
    ("starts", "dice", "sides"),
    [
        ((1, 2), 4, 4),
        ((1, 4), 7, 4),
        ((1, 2, 3, 4), 8, 4),
        ((2, 3), 6, 6),
        ((1, 6), 7, 6),
        ((1, 3, 5), 7, 6),
        ((1, 2, 3, 4, 5, 6), 7, 6),
    ],
)
def test_the_chain_gives_what_every_row_of_a_few_dice_counted_by_hand_gives(starts, dice, sides):
    assert snake.apart(starts, dice, sides) == pytest.approx(float(_apart_by_hand(starts, dice, sides)), abs=1e-14)


def test_the_curve_is_the_chance_row_by_row_from_the_farthest_start():
    curve = snake.apart_curve((1, 3, 5), 6, 40)
    assert len(curve) == 40 - 5 + 1
    for n in (5, 6, 17, 40):
        assert curve[n - 5] == snake.apart((1, 3, 5), n, 6)


def test_one_path_is_never_apart_and_a_start_named_twice_counts_once():
    assert snake.apart((3,), 30, 6) == 0.0
    assert snake.apart_curve((3,), 6, 10) == (0.0,) * 8
    assert snake.apart((1, 5, 5, 1), 60, 6) == snake.apart((5, 1), 60, 6)


def test_the_chain_matches_the_papers_exact_uniform_column_for_cards_valued_1_to_10():
    """Table 5.2, the column "uniform": 52 cards valued 1 to 10 at random, the
    magician on the j-th card, the subject on one of the first ten at random;
    the last row, the magician at random too."""
    table = (0.150944, 0.153684, 0.156407, 0.159109, 0.161789, 0.164444, 0.167070, 0.169665, 0.172225, 0.174747)
    rows = []
    for j, figure in enumerate(table, start=1):
        miss = sum(snake.apart((j, s), 52, 10) for s in range(1, 11)) / 10
        assert round(miss, 6) == figure, j
        rows.append(miss)
    assert round(sum(rows) / 10, 6) == 0.163008
    # The magician does best to start on the first card.
    assert rows[0] == min(rows)
    assert snake.magician_miss(52, 10) == pytest.approx(rows[0], rel=1e-14)


def test_the_magicians_curve_is_the_mean_over_the_visitors_starts_row_by_row():
    misses = snake.magician_misses(6, 60)
    assert len(misses) == 60 - 6 + 1
    for n in (6, 12, 60):
        assert misses[n - 6] == pytest.approx(sum(snake.apart((1, s), n, 6) for s in range(1, 7)) / 6, rel=1e-14)


def test_the_chance_to_stay_apart_keeps_its_digits_far_down_the_row():
    q = snake.apart_curve((1, 2), 4, snake.MOST_DICE)
    assert q[-1] > 0
    assert q[-1] < 1e-16, "a chance below what one minus the chance to meet could hold"
    ratios = [q[k + 1] / q[k] for k in range(150, 197)]
    assert max(ratios) - min(ratios) < 1e-12


# ── a path's step and its landings ───────────────────────────────────────────


def test_a_path_steps_by_the_mean_face_3_5_on_a_six_sided_die():
    assert snake_mean_step(6) == 3.5
    for sides in snake.DICE:
        assert snake_mean_step(sides) == sum(range(1, sides + 1)) / sides


def test_the_landing_chance_is_the_renewal_sequence_and_tends_to_one_over_the_mean_step():
    u = [Fraction(1)]
    for n in range(2, 31):
        u.append(sum((u[n - 1 - a] for a in range(1, 7) if n - a >= 1), Fraction(0)) / 6)
    for n in (1, 2, 3, 6, 7, 30):
        assert snake.landing(n, 6) == pytest.approx(float(u[n - 1]), rel=1e-14)
    # By hand: die 2 only by a 1; die 3 by 1-1 or a 2.
    assert u[1] == Fraction(1, 6)
    assert u[2] == Fraction(7, 36)
    for sides in snake.DICE:
        assert snake.landing(snake.MOST_DICE, sides) == pytest.approx(2 / (sides + 1), rel=1e-9)
    assert snake.landing(60, 6) == pytest.approx(2 / 7, rel=1e-8)


def test_a_path_from_the_first_die_lands_on_the_last_die_of_every_row_as_often_as_counted():
    for dice in (5, 7):
        landed = sum(_walk(faces, 1)[-1] == dice for faces in product(range(1, 7), repeat=dice))
        assert snake.landing(dice, 6) == pytest.approx(landed / 6**dice, rel=1e-14)


# ── how fast the chance falls ────────────────────────────────────────────────


def _root(total, target: float) -> float:
    low, high = 0.0, 1.0
    for _ in range(200):
        middle = (low + high) / 2
        low, high = (middle, high) if total(middle) < target else (low, middle)
    return low


@pytest.mark.parametrize("sides", snake.DICE)
def test_the_rate_lies_between_the_papers_bounds_for_every_die(sides):
    """Theorem 4.2: α⁻/2 the root of Σ e^(iα) = B, α⁺/2 of Σ e^((i+1)α) = B."""
    minus = 2 * _root(lambda a: sum(math.exp(i * a) for i in range(1, sides)), sides)
    plus = 2 * _root(lambda a: sum(math.exp((i + 1) * a) for i in range(1, sides)), sides)
    assert plus < snake.fade(sides) < minus


def test_the_rate_is_the_same_for_every_pair_of_starts_and_for_all_of_them():
    q = {starts: snake.apart_curve(starts, 6, 160) for starts in ((1, 2), (1, 6), (2, 5), (1, 2, 3, 4, 5, 6))}
    for curve in q.values():
        assert -math.log(curve[-1] / curve[-2]) == pytest.approx(snake.fade(6), rel=1e-9)


def test_times_the_faces_squared_the_rate_climbs_toward_the_papers_4():
    scaled = [snake.fade(s) * s**2 for s in snake.DICE]
    assert scaled == sorted(scaled)
    assert (round(scaled[0], 2), round(scaled[-1], 2)) == (3.26, 3.70)
    assert scaled[-1] < 4


# ── the thrown rows ──────────────────────────────────────────────────────────


def test_the_generator_is_mulberry32_as_the_galton_board_draws_it():
    draws = snake._draws(1)
    # mulberry32(1)'s first draw, as every JavaScript copy of it gives it.
    assert next(draws) == 0.6270739405881613
    mine = snake._draws(snake.EXHIBIT_SEED)
    assert [next(mine) for _ in range(50)] == list(galton.uniforms(snake.EXHIBIT_SEED, 50))
    last = snake._draws(2**32 - 1)
    assert [next(last) for _ in range(8)] == list(galton.uniforms(2**32 - 1, 8))


def test_die_i_shows_the_i_th_draw_and_a_longer_row_keeps_the_shorter_ones_dice():
    u = galton.uniforms(snake.EXHIBIT_SEED, 120)
    row = snake.throw(120, 6, snake.EXHIBIT_SEED)
    assert row == tuple(math.floor(6 * x) + 1 for x in u)
    assert snake.throw(60, 6, snake.EXHIBIT_SEED) == row[:60]
    assert snake.throw(60, 10, snake.EXHIBIT_SEED) == tuple(math.floor(10 * x) + 1 for x in u[:60])


def test_a_path_steps_by_the_eyes_to_its_last_die_and_paths_that_meet_stay_together():
    faces = snake.throw(snake.EXHIBIT_DICE, 6, snake.EXHIBIT_SEED)
    for start in range(1, 7):
        p = snake.path(faces, start)
        assert list(p) == _walk(faces, start)
        assert p[-1] + faces[p[-1] - 1] > len(faces)
    a, b = snake.path(faces, 1), snake.path(faces, 5)
    meet = snake.meeting(faces, (1, 5))
    assert meet is not None
    assert a[a.index(meet) :] == b[b.index(meet) :]
    assert not set(a[: a.index(meet)]) & set(b[: b.index(meet)])


def test_the_paths_meet_where_they_first_share_a_die_or_nowhere():
    faces = (2, 2, 6, 6, 6, 6)
    assert snake.path(faces, 1) == (1, 3)
    assert snake.path(faces, 2) == (2, 4)
    assert snake.meeting(faces, (1, 2)) is None
    assert snake.meeting(faces, (3,)) == 3
    assert snake.meeting((1, 1, 1, 1), (1, 3)) == 3


def test_a_tally_counts_the_rows_from_consecutive_seeds_and_wraps_past_the_last():
    by_hand = sum(snake.meeting(snake.throw(12, 4, seed), (1, 2, 3, 4)) is not None for seed in range(40))
    assert snake.tally(12, 4, (4, 3, 2, 1), 40, 0) == by_hand
    wrapped = [2**32 - 2, 2**32 - 1, 0, 1]
    by_hand = sum(snake.meeting(snake.throw(20, 6, seed), (1, 6)) is not None for seed in wrapped)
    assert snake.tally(20, 6, (1, 6), 4, 2**32 - 2) == by_hand


def test_rows_from_many_seeds_end_together_as_often_as_the_chain_says():
    for starts, dice in (((1, 2), 20), ((1, 2, 3, 4, 5, 6), 30), ((1, 6), 12)):
        p = 1 - snake.apart(starts, dice, 6)
        share = snake.tally(dice, 6, starts, 4000, 7) / 4000
        assert abs(share - p) < 3 * math.sqrt(p * (1 - p) / 4000), (starts, dice)


# ── what the page states ─────────────────────────────────────────────────────


def test_the_exhibit_is_sixty_six_sided_dice_paths_from_dice_1_and_5_and_the_seed_1975():
    assert snake.EXHIBIT_DICE == 60
    assert snake.EXHIBIT_SIDES == 6
    assert snake.EXHIBIT_STARTS == (1, 5)
    assert snake.EXHIBIT_SEED == 1975
    assert snake.DICE == (4, 6, 8, 10, 12)
    assert snake.MOST_ROWS == 10_000


def test_the_exhibits_first_row_the_paths_from_1_and_5_meet_on_die_20_and_end_on_56():
    faces = snake.throw(60, 6, snake.EXHIBIT_SEED)
    assert snake.meeting(faces, (1, 5)) == 20
    assert snake.path(faces, 1)[-1] == snake.path(faces, 5)[-1] == 56
    assert snake.meeting(faces, (1, 2, 3, 4, 5, 6)) == 20


def test_the_figures_of_the_model_a_sixth_a_step_two_in_seven_and_the_rows_chances():
    assert round(2 * 60 / snake_mean_step(6)) == 34
    assert round(100 * snake.landing(60, 6), 1) == 28.6
    assert round(100 * (1 - snake.apart((1, 5), 60, 6)), 1) == 99.6
    assert round(100 * (1 - snake.apart(range(1, 7), 60, 6)), 1) == 99.1
    assert round(100 * (1 - snake.apart(range(1, 7), 20, 6)), 1) == 58.8
    assert round(100 * (1 - snake.apart(range(1, 7), 30, 6)), 1) == 83.8


def test_the_chance_to_stay_apart_falls_by_0_908_a_die_and_halves_every_7_2_dice():
    assert round(math.exp(-snake.fade(6)), 3) == 0.908
    assert round(math.log(2) / snake.fade(6), 1) == 7.2
    halving = {s: round(math.log(2) / snake.fade(s), 1) for s in snake.DICE}
    assert halving == {4: 3.4, 6: 7.2, 8: 12.4, 10: 19.0, 12: 27.0}


def test_the_magician_misses_15_1_percent_with_52_cards_and_is_right_99_7_with_sixty_dice():
    assert round(100 * snake.magician_miss(52, 10), 1) == 15.1
    assert round(100 * (1 - snake.magician_miss(60, 6)), 1) == 99.7


# ── the checks ───────────────────────────────────────────────────────────────


def test_every_snake_case_holds_and_the_figures_its_words_name_are_these():
    results = {r.key: r for r in checks.results("snake")}
    assert set(results) == {"landing", "cards", "rows", "rate"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert results["landing"].expected == pytest.approx(2 / 7)
    assert round(results["landing"].measured, 10) == 0.2857142873
    assert round(results["landing"].deviation * 1e9, 1) == 5.5
    assert results["cards"].expected == 0.150944
    assert round(results["cards"].measured, 7) == 0.1509440
    rows = results["rows"]
    assert round(100 * rows.expected, 3) == 99.650
    assert round(rows.measured * 10_000) == 9973
    error = math.sqrt(rows.expected * (1 - rows.expected) / 10_000)
    assert round((rows.measured - rows.expected) / error, 1) == 1.4
    assert round(100 * rows.tolerance, 2) == 0.18
    rate = results["rate"]
    assert round(rate.measured, 4) == 0.0961
    assert round(rate.expected, 4) == 0.1047
    assert round(100 * rate.tolerance, 1) == 13.9
    plus, minus = rate.expected * (1 - rate.tolerance), rate.expected * (1 + rate.tolerance)
    assert (round(plus, 4), round(minus, 4)) == (0.0901, 0.1192)


# ── the refusals ─────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "call",
    [
        lambda: snake_mean_step(7),
        lambda: snake.landing(0, 6),
        lambda: snake.landing(snake.MOST_DICE + 1, 6),
        lambda: snake.apart((), 60, 6),
        lambda: snake.apart((1, 7), 60, 6),
        lambda: snake.apart((0, 2), 60, 6),
        lambda: snake.apart((1, 6), 5, 6),
        lambda: snake.apart((1, 2), snake.MOST_DICE + 1, 6),
        lambda: snake.apart_curve((1, 6), 6, 5),
        lambda: snake.apart((1, 2), 60, 20),
        lambda: snake.magician_miss(5, 6),
        lambda: snake.fade(3),
        lambda: snake.throw(60, 6, -1),
        lambda: snake.throw(60, 6, 2**32),
        lambda: snake.throw(0, 4, 1),
        lambda: snake.throw(snake.MOST_DICE + 1, 4, 1),
        lambda: snake.tally(4, 6, (1, 5), 10, 1),
        lambda: snake.path((1, 2, 3), 4),
        lambda: snake.meeting((1, 2, 3), ()),
        lambda: snake.tally(60, 6, (1, 2), 0, 1),
        lambda: snake.tally(60, 6, (1, 2), snake.MOST_ROWS + 1, 1),
    ],
)
def test_the_snake_refuses_what_it_cannot_be(call):
    with pytest.raises(ValueError):
        call()
