"""Mozart's dice game: the engine against the pairs of faces and the table
counted by hand, the throws against the generator they are drawn from, and
every figure its page states.

The second computation is written here: the 36 pairs of faces listed with
``itertools.product``, the different bars of a column found by comparing the
score's own text (not the parsed notes), the chances in exact fractions, the
throws from the Galton board's draws.
"""

from __future__ import annotations

import math
from fractions import Fraction
from itertools import product

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import (
    dice_standard_error,
    galton,
    mozart_dice,
    mozart_hz,
    mozart_naive,
    mozart_notes,
    mozart_performance,
    mozart_waltz,
    mozart_waltz_chance,
)

pytestmark = pytest.mark.unit

SUMS = range(2, 13)


def _pairs(total: int) -> int:
    return sum(1 for a, b in product(range(1, 7), repeat=2) if a + b == total)


def _text_groups(column: int) -> dict[str, list[int]]:
    """A column's sums grouped by their bar's text in the score: the same
    text, the same bar."""
    out: dict[str, list[int]] = {}
    for total in SUMS:
        number = mozart_dice.TABLE[total - 2][column]
        out.setdefault(" ".join(mozart_dice.SCORE[number].split()), []).append(total)
    return out


# ── the table and the score ──────────────────────────────────────────────────


def test_the_table_is_eleven_sums_by_sixteen_columns_naming_each_of_the_176_bars_once():
    assert len(mozart_dice.TABLE) == 11
    assert all(len(row) == 16 for row in mozart_dice.TABLE)
    numbers = sorted(n for row in mozart_dice.TABLE for n in row)
    assert numbers == list(range(1, 177))
    assert sorted(mozart_dice.SCORE) == list(range(1, 177))
    assert len(mozart_dice.BARS) == 176


def test_the_table_reads_as_the_print_column_a_of_the_first_part_and_h_of_the_second():
    # The print's example: a 6 in column A gives bar 148, a 9 in column B bar 84.
    assert mozart_dice.bar_at(0, 6) == 148
    assert mozart_dice.bar_at(1, 9) == 84
    assert [mozart_dice.bar_at(0, s) for s in SUMS] == [96, 32, 69, 40, 148, 104, 152, 119, 98, 3, 54]
    assert [mozart_dice.bar_at(15, s) for s in SUMS] == [14, 83, 79, 170, 93, 151, 172, 111, 8, 78, 131]


def test_every_voice_of_every_bar_fills_its_six_sixteenths_and_every_note_lies_on_the_keyboard():
    for number, bar in mozart_dice.BARS.items():
        for voice in (bar.treble, bar.bass):
            for note in voice:
                assert 0 <= note.onset < 6 and note.onset + note.length <= 6, number
                assert 36 <= note.key <= 86, number
    # Middle C is 60, the A above it 69: bar 3's treble g5 c5 e5.
    assert [n.key for n in mozart_dice.BARS[3].treble] == [79, 72, 76]
    assert mozart_dice.parse("c4+e4:4 r:2 | c3:6").treble == (
        mozart_dice.Note(onset=0, length=4, key=60),
        mozart_dice.Note(onset=0, length=4, key=64),
    )


def test_the_waltz_is_in_c_its_first_part_ends_on_g_and_its_last_bar_on_c():
    names = ["c", "c#", "d", "d#", "e", "f", "f#", "g", "g#", "a", "a#", "b"]
    for total in SUMS:
        first = mozart_dice.BARS[mozart_dice.bar_at(0, total)]
        assert names[first.bass[0].key % 12] in {"c", "e"}, total
        half = mozart_dice.BARS[mozart_dice.bar_at(7, total)]
        assert names[half.bass[0].key % 12] == "g"
        last = mozart_dice.BARS[mozart_dice.bar_at(15, total)]
        assert {names[n.key % 12] for n in last.treble + last.bass} <= {"c", "g"}
        assert names[last.bass[-1].key % 12] == "c"


# ── the chance ───────────────────────────────────────────────────────────────


def test_a_sum_comes_from_its_pairs_of_the_36_a_7_six_times_as_often_as_a_2_or_a_12():
    for total in SUMS:
        assert mozart_dice.ways(total) == _pairs(total), total
        assert mozart_dice.chance(total) == float(Fraction(_pairs(total), 36))
    assert [mozart_dice.ways(s) for s in SUMS] == [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1]
    assert sum(mozart_dice.ways(s) for s in SUMS) == 36
    assert mozart_dice.chance(7) == pytest.approx(1 / 6)
    assert mozart_dice.ways(7) == 6 * mozart_dice.ways(2) == 6 * mozart_dice.ways(12)
    assert round(100 * mozart_dice.chance(7), 1) == 16.7
    assert round(100 * mozart_dice.chance(2), 1) == 2.8


# ── the waltzes ──────────────────────────────────────────────────────────────


def test_fourteen_columns_hold_eleven_different_bars_the_eighth_one_the_sixteenth_two():
    for column in range(16):
        by_text = _text_groups(column)
        assert mozart_dice.different(column) == len(by_text), column
        assert sorted(g.sums for g in mozart_dice.groups(column)) == sorted(tuple(s) for s in by_text.values())
    assert [mozart_dice.different(c) for c in range(16)] == [11] * 7 + [1] + [11] * 7 + [2]
    # The sixteenth: ten sums close on one bar, the 11's bar 78 otherwise.
    odd = [g for g in mozart_dice.groups(15) if len(g.sums) == 1]
    assert odd == [mozart_dice.Group(bar=78, sums=(11,), ways=2)]
    assert mozart_dice.BARS[78] != mozart_dice.BARS[151]


def test_the_table_makes_2_times_11_to_the_14_different_waltzes_not_11_to_the_16():
    assert mozart_dice.waltzes() == 2 * 11**14 == 759_499_667_166_482
    assert mozart_naive() == 11**16 == 45_949_729_863_572_161
    assert f"{mozart_naive():.2e}" == "4.59e+16"
    assert f"{mozart_dice.waltzes():.2e}" == "7.59e+14"
    assert Fraction(mozart_naive(), mozart_dice.waltzes()) == Fraction(121, 2)


def test_the_likeliest_waltz_is_sixteen_sevens_one_in_83_billion():
    best = mozart_dice.likeliest()
    assert best.bars == mozart_dice.TABLE[7 - 2]
    exact = Fraction(1, 6) ** 14 * Fraction(34, 36)
    assert best.chance == pytest.approx(float(exact), rel=1e-12)
    assert f"{best.chance:.2e}" == "1.21e-11"
    assert f"{best.chance:.1e}" == "1.2e-11"
    assert round(1 / best.chance / 1e9) == 83


def test_two_sets_of_sixteen_throws_give_the_same_waltz_one_time_in_21_trillion():
    column = sum(Fraction(_pairs(s), 36) ** 2 for s in SUMS)
    assert column == Fraction(146, 1296)
    exact = column**14 * (Fraction(34, 36) ** 2 + Fraction(2, 36) ** 2)
    assert mozart_dice.same_chance() == pytest.approx(float(exact), rel=1e-12)
    assert f"{mozart_dice.same_chance():.2e}" == "4.75e-14"
    assert f"{mozart_dice.same_chance():.1e}" == "4.7e-14"
    assert round(1 / mozart_dice.same_chance() / 1e12) == 21
    assert round(100 * float(column), 1) == 11.3


def test_a_waltz_comes_with_the_chance_of_its_bars_the_same_bar_under_several_sums_adding_up():
    assert mozart_waltz_chance([7] * 16) == pytest.approx(mozart_dice.likeliest().chance, rel=1e-12)
    # Any sum in the eighth column, any but 11 in the sixteenth: the same waltz.
    assert mozart_waltz_chance([7] * 7 + [2] + [7] * 7 + [12]) == pytest.approx(mozart_waltz_chance([7] * 16))
    odd = [7] * 15 + [11]
    assert mozart_waltz_chance(odd) == pytest.approx(float(Fraction(1, 6) ** 14 * Fraction(2, 36)))
    sums = [t.first + t.second for t in mozart_dice.throws(mozart_dice.EXHIBIT_SEED)]
    by_hand = Fraction(1)
    for column, total in enumerate(sums):
        by_hand *= Fraction(36 if column == 7 else 34 if column == 15 and total != 11 else _pairs(total), 36)
    assert mozart_waltz_chance(sums) == pytest.approx(float(by_hand), rel=1e-12)
    assert f"{mozart_waltz_chance(sums):.2e}" == "8.61e-16"


def test_a_waltz_takes_its_bars_column_by_column_from_the_first():
    assert mozart_waltz([7] * 16) == mozart_dice.TABLE[5]
    assert mozart_waltz([2, 12]) == (96, 130)
    assert mozart_waltz([]) == ()


# ── the throws ───────────────────────────────────────────────────────────────


def test_the_generator_is_mulberry32_as_the_galton_board_draws_it():
    draws = mozart_dice._draws(1)
    assert next(draws) == 0.6270739405881613
    mine = mozart_dice._draws(mozart_dice.EXHIBIT_SEED)
    assert [next(mine) for _ in range(32)] == list(galton.uniforms(mozart_dice.EXHIBIT_SEED, 32))


def test_throw_i_takes_draw_2i_for_the_first_die_and_2i_plus_1_for_the_second():
    for seed in (0, 1, mozart_dice.EXHIBIT_SEED, 2**32 - 1):
        thrown = mozart_dice.throws(seed)
        u = galton.uniforms(seed, 32)
        assert [t.first for t in thrown] == [math.floor(x * 6) + 1 for x in u[0::2]]
        assert [t.second for t in thrown] == [math.floor(x * 6) + 1 for x in u[1::2]]
    assert mozart_dice.throws(5, 3) == mozart_dice.throws(5)[:3]


def test_the_exhibits_first_waltz_opens_with_6_and_4_for_bar_98():
    thrown = mozart_dice.throws(mozart_dice.EXHIBIT_SEED)
    sums = [t.first + t.second for t in thrown]
    assert (thrown[0].first, thrown[0].second) == (6, 4)
    assert sums == [10, 5, 4, 12, 3, 9, 12, 3, 7, 10, 10, 7, 3, 6, 7, 8]
    assert mozart_waltz(sums) == (98, 17, 158, 103, 146, 86, 106, 81, 138, 77, 19, 29, 174, 136, 23, 172)


def test_a_tally_counts_each_waltzs_sixteen_throws_waltz_k_from_the_seed_plus_k():
    one = mozart_dice.tally(mozart_dice.EXHIBIT_SEED, 1)
    assert sum(one) == 16
    sums = [t.first + t.second for t in mozart_dice.throws(mozart_dice.EXHIBIT_SEED)]
    assert one == tuple(sums.count(s) for s in SUMS)
    two = mozart_dice.tally(mozart_dice.EXHIBIT_SEED, 2)
    after = [t.first + t.second for t in mozart_dice.throws(mozart_dice.EXHIBIT_SEED + 1)]
    assert two == tuple(sums.count(s) + after.count(s) for s in SUMS)
    # Past 2³² − 1 the seeds start again at 0.
    wrapped = mozart_dice.tally(2**32 - 1, 2)
    again = [t.first + t.second for t in mozart_dice.throws(2**32 - 1) + mozart_dice.throws(0)]
    assert wrapped == tuple(again.count(s) for s in SUMS)


def test_a_thousand_waltzes_from_the_exhibits_seed_throw_2680_sevens_in_16000():
    counts = mozart_dice.tally(mozart_dice.EXHIBIT_SEED, mozart_dice.MOST_WALTZES)
    assert sum(counts) == 16_000
    assert counts == (433, 846, 1353, 1781, 2164, 2680, 2189, 1820, 1327, 908, 499)
    share = counts[5] / 16_000
    assert round(100 * share, 2) == 16.75
    error = dice_standard_error(1 / 6, 16_000)
    assert round(100 * error, 2) == 0.29
    assert abs(share - 1 / 6) < error
    for total in SUMS:
        expected = 16_000 * mozart_dice.ways(total) / 36
        assert abs(counts[total - 2] - expected) < 3 * math.sqrt(expected), total


# ── the waltz as it is played ────────────────────────────────────────────────


def test_the_first_part_plays_twice_the_second_ending_before_the_second_part_twenty_four_bars():
    bars = mozart_dice.TABLE[5]
    order = mozart_performance(bars)
    assert len(order) == 24
    assert order == bars[:8] + bars[:8] + bars[8:]
    played = mozart_notes(bars)
    assert max(n.start + n.length for n in played) == 24 * 6
    # The two passes of bar 8: the same chord, the bass apart.
    first = [n for n in played if 42 <= n.start < 48]
    second = [n for n in played if 90 <= n.start < 96]
    assert [n.key for n in first if not n.bass] == [n.key for n in second if not n.bass]
    assert [n.key for n in first if n.bass] == [43, 55, 53, 52, 50]
    assert [n.key for n in second if n.bass] == [43, 59, 55, 54, 52]
    assert mozart_dice.BAR_S == 0.75
    assert 24 * mozart_dice.BAR_S == 18


def test_every_bar_of_the_eighth_column_ends_the_first_part_alike_both_times():
    for total in SUMS:
        assert mozart_dice.BARS[mozart_dice.bar_at(7, total)] == mozart_dice.BARS[91]
    assert mozart_dice.parse(mozart_dice.SECOND_ENDING).treble == mozart_dice.BARS[91].treble


def test_a_key_sounds_in_equal_temperament_at_440_hz_for_the_a():
    assert mozart_hz(69) == 440.0
    assert mozart_hz(81) == 880.0
    assert round(mozart_hz(60), 1) == 261.6
    assert mozart_hz(70) / mozart_hz(69) == pytest.approx(2 ** (1 / 12))


# ── the checks ───────────────────────────────────────────────────────────────


def test_every_mozart_case_holds_and_the_figures_its_words_name_are_these():
    results = {r.key: r for r in checks.results("mozart")}
    assert set(results) == {"seven", "table_size", "different_waltzes", "likeliest", "same_waltz", "seeded_tally"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert results["seven"].expected == pytest.approx(1 / 6)
    assert results["table_size"].expected == 176
    assert results["different_waltzes"].expected == 759_499_667_166_482
    assert results["likeliest"].derived and results["same_waltz"].derived and results["seeded_tally"].derived
    assert round(results["seeded_tally"].measured, 4) == 0.1675
    assert round(results["seeded_tally"].tolerance * 100, 2) == 5.30
    assert round(results["seeded_tally"].deviation * 100, 2) == 0.50


# ── the refusals ─────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "call",
    [
        lambda: mozart_dice.ways(1),
        lambda: mozart_dice.chance(13),
        lambda: mozart_dice.bar_at(16, 7),
        lambda: mozart_dice.bar_at(-1, 7),
        lambda: mozart_dice.groups(16),
        lambda: mozart_waltz([7] * 17),
        lambda: mozart_waltz([1]),
        lambda: mozart_waltz_chance([7] * 15),
        lambda: mozart_waltz_chance([7] * 15 + [13]),
        lambda: mozart_dice.throws(-1),
        lambda: mozart_dice.throws(2**32),
        lambda: mozart_dice.throws(1, 0),
        lambda: mozart_dice.throws(1, 17),
        lambda: mozart_dice.tally(1, 0),
        lambda: mozart_dice.tally(1, mozart_dice.MOST_WALTZES + 1),
        lambda: mozart_performance(mozart_dice.TABLE[5][:15]),
        lambda: mozart_notes((1,) * 16),
        lambda: mozart_dice.parse("c4:6"),
        lambda: mozart_dice.parse("c4:5 | c3:6"),
        lambda: mozart_dice.parse("h4:6 | c3:6"),
        lambda: mozart_dice.parse("c4:x | c3:6"),
    ],
)
def test_the_game_refuses_what_it_cannot_be(call):
    with pytest.raises(ValueError):
        call()
