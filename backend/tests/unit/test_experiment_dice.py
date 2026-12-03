"""Efron's dice: the engine against the pairs of faces counted by hand, the
games against the binomial distribution, and every figure its page states.

The second computation is written here: every pair of faces (or of sums of
two dice) listed with ``itertools.product`` and counted in exact fractions,
the generator against Mulberry32's published first draw and against the
Galton board's, a run of games by its draws.
"""

from __future__ import annotations

import math
from fractions import Fraction
from itertools import product

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import dice, dice_average, dice_standard_error, galton

pytestmark = pytest.mark.unit

TWO_THIRDS = Fraction(2, 3)


def _by_hand(first: str, second: str, each: int = 1) -> tuple[Fraction, Fraction, Fraction]:
    """Every pair of sums of ``each`` dice listed and counted: the first's wins,
    losses and draws, as shares of all the pairs."""
    mine = [sum(t) for t in product(dice.FACES[first], repeat=each)]
    theirs = [sum(t) for t in product(dice.FACES[second], repeat=each)]
    pairs = len(mine) * len(theirs)
    wins = sum(1 for x in mine for y in theirs if x > y)
    losses = sum(1 for x in mine for y in theirs if x < y)
    return Fraction(wins, pairs), Fraction(losses, pairs), Fraction(pairs - wins - losses, pairs)


def _odds(first: str, second: str, each: int = 1) -> tuple[Fraction, Fraction, Fraction]:
    o = dice.odds(first, second, each)
    assert o.wins + o.losses + o.draws == o.pairs == 6 ** (2 * each)
    return Fraction(o.wins, o.pairs), Fraction(o.losses, o.pairs), Fraction(o.draws, o.pairs)


def test_the_dice_are_efrons_four():
    assert dice.FACES == {
        "A": (4, 4, 4, 4, 0, 0),
        "B": (3, 3, 3, 3, 3, 3),
        "C": (6, 6, 2, 2, 2, 2),
        "D": (5, 5, 5, 1, 1, 1),
    }
    assert dice.NAMES == ("A", "B", "C", "D")


def test_every_pair_of_dice_is_counted_as_its_pairs_of_faces_listed_one_by_one():
    for first, second in product(dice.NAMES, repeat=2):
        if first == second:
            continue
        for each in (1, 2):
            assert _odds(first, second, each) == _by_hand(first, second, each), (first, second, each)
            assert dice.chance(first, second, each) == float(_by_hand(first, second, each)[0])


def test_each_die_beats_the_next_on_24_of_the_36_pairs_round_a_circle():
    for first, second in (("A", "B"), ("B", "C"), ("C", "D"), ("D", "A")):
        o = dice.odds(first, second)
        assert (o.wins, o.losses, o.draws, o.pairs) == (24, 12, 0, 36), (first, second)
        assert Fraction(o.wins, o.pairs) == TWO_THIRDS
        assert round(100 * dice.chance(first, second)) == 67


def test_the_circles_pairs_by_their_parts_c_12_and_12_d_18_and_6():
    def pairs(first: str, second: str, face: int, against: set[int] | None = None) -> int:
        """The pairs where ``first`` shows ``face`` and beats ``second`` (or, if
        given, ``second`` shows one of ``against``)."""
        return sum(
            1
            for x in dice.FACES[first]
            for y in dice.FACES[second]
            if x == face and x > y and (against is None or y in against)
        )

    assert pairs("A", "B", 4) == 24
    assert sum(1 for x in dice.FACES["B"] for y in dice.FACES["C"] if y == 2 and x > y) == 24
    assert (pairs("C", "D", 6), pairs("C", "D", 2, {1})) == (12, 12)
    assert (pairs("D", "A", 5), pairs("D", "A", 1, {0})) == (18, 6)
    assert (pairs("C", "A", 6), pairs("C", "A", 2, {0})) == (12, 8)
    # Two A add up to 8, the only sum over B's 6, with the chance (4/6)².
    eights = sum(1 for t in product(dice.FACES["A"], repeat=2) if sum(t) == 8)
    assert Fraction(eights, 36) == Fraction(4, 9)


def test_the_second_to_choose_takes_the_die_before_and_wins_two_in_three():
    assert {die: dice.counter(die) for die in dice.NAMES} == {"A": "D", "B": "A", "C": "B", "D": "C"}
    for die in dice.NAMES:
        best = dice.counter(die)
        assert dice.chance(best, die) == pytest.approx(2 / 3, rel=1e-15)
        # No die beats it more often: two thirds is the most against every die.
        assert all(dice.chance(other, die) <= dice.chance(best, die) for other in dice.NAMES if other != die)


def test_across_the_circle_c_beats_a_on_20_of_36_and_b_and_d_are_even():
    c_a = dice.odds("C", "A")
    assert (c_a.wins, c_a.losses) == (20, 16)
    assert Fraction(c_a.wins, 36) == Fraction(5, 9)
    assert Fraction(c_a.losses, 36) == Fraction(4, 9)
    assert round(100 * dice.chance("C", "A")) == 56
    assert round(100 * dice.chance("A", "C")) == 44
    b_d = dice.odds("B", "D")
    assert (b_d.wins, b_d.losses) == (18, 18)
    assert dice.chance("B", "D") == 0.5


def test_one_die_each_never_draws_no_two_dice_share_a_number():
    for first, second in product(dice.NAMES, repeat=2):
        if first != second:
            assert dice.odds(first, second).draws == 0
            assert not set(dice.FACES[first]) & set(dice.FACES[second])


def test_the_average_face_does_not_decide_a_lowest_beats_b_c_highest_loses_to_b():
    assert dice_average("A") == pytest.approx(8 / 3)
    assert dice_average("B") == 3
    assert dice_average("C") == pytest.approx(10 / 3)
    assert dice_average("D") == 3
    assert [round(dice_average(d), 2) for d in dice.NAMES] == [2.67, 3.0, 3.33, 3.0]
    assert dice_average("A") < dice_average("B") and dice.chance("A", "B") > 0.5
    assert dice_average("C") > dice_average("B") and dice.chance("B", "C") > 0.5


def test_two_of_each_make_no_circle_c_beats_every_other_and_a_loses_to_all():
    assert dice.odds("A", "B", 2).pairs == 1296
    # B and D now beat A, C beats B and D: two of the circle's arrows turn round.
    for first, second in (("B", "A"), ("D", "A"), ("C", "B"), ("C", "D")):
        wins, losses, draws = _odds(first, second, 2)
        assert (wins, losses, draws) == (Fraction(5, 9), Fraction(4, 9), 0), (first, second)
    # C against A: 33 of 81 against 16 of 81, the rest drawn.
    assert _odds("C", "A", 2) == (Fraction(11, 27), Fraction(16, 81), Fraction(32, 81))
    assert dice.odds("A", "C", 2).wins == 256
    # B against D: a quarter each way, half drawn.
    assert _odds("B", "D", 2) == (Fraction(1, 4), Fraction(1, 4), Fraction(1, 2))
    for other in ("A", "B", "D"):
        assert dice.chance("C", other, 2) > dice.chance(other, "C", 2)
    for other in ("B", "C", "D"):
        assert dice.chance("A", other, 2) < dice.chance(other, "A", 2)


def test_the_share_scatters_by_the_binomial_standard_error_4_7_points_after_100_games_1_5_after_1000():
    assert dice_standard_error(2 / 3, 100) == pytest.approx(math.sqrt(2 / 9 / 100))
    assert round(100 * dice_standard_error(2 / 3, 100), 1) == 4.7
    assert round(100 * dice_standard_error(2 / 3, 1000), 1) == 1.5
    assert round(100 * dice_standard_error(2 / 3, 1000), 2) == 1.49
    assert dice_standard_error(0.5, 1) == 0.5


def test_the_generator_is_mulberry32_as_the_galton_board_draws_it():
    draws = dice._draws(1)
    # mulberry32(1)'s first draw, as every JavaScript copy of it gives it.
    assert next(draws) == 0.6270739405881613
    mine = dice._draws(dice.EXHIBIT_SEED)
    assert [next(mine) for _ in range(50)] == list(galton.uniforms(dice.EXHIBIT_SEED, 50))
    last = dice._draws(2**32 - 1)
    assert [next(last) for _ in range(8)] == list(galton.uniforms(2**32 - 1, 8))


def test_game_i_rolls_the_first_die_with_draw_2i_and_the_second_with_draw_2i_plus_1():
    run = dice.duel("A", "D", 200, dice.EXHIBIT_SEED)
    assert run == dice.duel("A", "D", 200, dice.EXHIBIT_SEED), "the same seed, the same games"
    u = galton.uniforms(dice.EXHIBIT_SEED, 400)
    assert run.first == tuple(dice.FACES["A"][math.floor(x * 6)] for x in u[0::2])
    assert run.second == tuple(dice.FACES["D"][math.floor(x * 6)] for x in u[1::2])
    won = 0
    for k, (x, y) in enumerate(zip(run.first, run.second, strict=True)):
        won += y > x
        assert run.won[k] == won
    # Another die against the same draws: the first die's faces stay.
    assert dice.duel("A", "C", 200, dice.EXHIBIT_SEED).first == run.first


def test_every_counter_wins_its_thousand_games_within_three_standard_errors_from_ten_seeds():
    error = dice_standard_error(2 / 3, 1000)
    for seed in range(10):
        for die in dice.NAMES:
            run = dice.duel(die, dice.counter(die), 1000, seed)
            assert abs(run.won[-1] / 1000 - 2 / 3) < 3 * error, (seed, die)


def test_the_counters_share_over_200_seeds_scatters_as_the_binomial_distribution_says():
    shares = [dice.duel("B", "A", 100, seed).won[-1] / 100 for seed in range(200)]
    mean = sum(shares) / len(shares)
    scatter = math.sqrt(sum((s - mean) ** 2 for s in shares) / (len(shares) - 1))
    assert abs(mean - 2 / 3) < 4 * dice_standard_error(2 / 3, 100) / math.sqrt(200)
    assert scatter == pytest.approx(dice_standard_error(2 / 3, 100), rel=0.15)


# ── what the page states ─────────────────────────────────────────────────────


def test_the_exhibit_starts_with_a_against_d_from_the_seed_1970():
    assert dice.EXHIBIT_DIE == "A"
    assert dice.counter(dice.EXHIBIT_DIE) == "D"
    assert dice.EXHIBIT_SEED == 1970
    assert dice.MOST_GAMES == 1000


def test_the_exhibits_run_you_win_the_first_game_d_wins_8_of_10_66_of_100_637_of_1000():
    run = dice.duel("A", "D", 1000, dice.EXHIBIT_SEED)
    assert (run.first[0], run.second[0]) == (4, 1)
    assert run.won[0] == 0
    assert run.won[9] == 8
    assert run.won[99] == 66
    assert run.won[999] == 637
    error = dice_standard_error(2 / 3, 1000)
    assert round((run.won[999] / 1000 - 2 / 3) / error, 1) == -2.0


# ── the checks ───────────────────────────────────────────────────────────────


def test_every_dice_case_holds_and_the_figures_its_words_name_are_these():
    results = {r.key: r for r in checks.results("dice")}
    assert set(results) == {"a_beats_b", "d_beats_a", "c_beats_a", "b_against_d", "two_dice", "seeded_run"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert results["a_beats_b"].expected == pytest.approx(2 / 3)
    assert results["d_beats_a"].expected == pytest.approx(2 / 3)
    assert results["c_beats_a"].expected == pytest.approx(5 / 9)
    assert results["b_against_d"].expected == 0.5
    assert results["two_dice"].expected == pytest.approx(5 / 9)
    assert round(results["seeded_run"].measured, 3) == 0.637
    assert round(results["seeded_run"].tolerance * 100, 2) == 6.71
    assert round(results["seeded_run"].deviation * 100, 2) == 4.45
    # Three standard errors of a thousand games, in points of the share.
    assert round(300 * dice_standard_error(2 / 3, 1000), 2) == 4.47


# ── the refusals ─────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "call",
    [
        lambda: dice.odds("A", "E"),
        lambda: dice.odds("A", "A"),
        lambda: dice.odds("A", "B", 0),
        lambda: dice.odds("A", "B", dice.MOST_DICE + 1),
        lambda: dice.chance("a", "B"),
        lambda: dice.counter("E"),
        lambda: dice_average("E"),
        lambda: dice_standard_error(1.5, 10),
        lambda: dice_standard_error(0.5, 0),
        lambda: dice.duel("A", "A", 10, 1),
        lambda: dice.duel("A", "D", 0, 1),
        lambda: dice.duel("A", "D", dice.MOST_GAMES + 1, 1),
        lambda: dice.duel("A", "D", 10, -1),
        lambda: dice.duel("A", "D", 10, 2**32),
    ],
)
def test_the_dice_refuse_what_they_cannot_be(call):
    with pytest.raises(ValueError):
        call()
