"""How much fits into the head (``sevendigits``): every figure the page, its checks and its catalogue text state.

Ten digits one by one are ten pieces, three too many for seven places; in groups 3-3-2-2 they are four, which even four
places hold; a digit is worth 3.3 bits, seven 23, ten 33; the hypothesis of a fixed 23 bits against the spans found
(23 against 9 binary digits, 4.9 against 6 letters, 2.3 against 5 words); 1000 groups of three digits; Smith's 24, 36
and 40 against the count's 48 and 60; the visitor's lists, their lengths and what a run of them says.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import memory_span as engine
from staunlabor.domain.experiments import sevendigits_figures
from staunlabor.domain.experiments.memory_span import Setup, Trial
from staunlabor.domain.experiments.stroop_effect import draw

pytestmark = pytest.mark.unit

PAGE = Setup()


def test_ten_digits_are_ten_pieces_one_by_one_and_four_in_groups():
    assert (PAGE.kind, PAGE.items, PAGE.group, PAGE.slots) == ("digits", 10, 1, 7)
    alone = sevendigits_figures(PAGE)
    assert (alone.pieces, alone.over, alone.fits, alone.most_items) == (10, 3, False, 7)
    grouped = sevendigits_figures(replace(PAGE, group=3))
    assert (grouped.pieces, grouped.over, grouped.fits, grouped.most_items) == (4, 0, True, 21)
    # Even with Cowan's four places the number fits, and one digit fewer to a group no longer does.
    assert sevendigits_figures(replace(PAGE, group=3, slots=4)).fits
    assert not sevendigits_figures(replace(PAGE, group=2, slots=4)).fits
    assert sevendigits_figures(replace(PAGE, group=3, slots=4)).most_items == 12


def test_the_groups_are_written_like_a_swiss_telephone_number():
    # "0xx xxx xx xx": ten digits, 3-3-2-2.
    assert engine.groups(10, 3) == [3, 3, 2, 2]
    assert engine.groups(7, 3) == [3, 2, 2]
    assert engine.groups(9, 4) == [4, 3, 2]
    assert engine.groups(5, 2) == [2, 2, 1]
    assert engine.groups(1, 3) == [1]
    for items in range(1, engine.MOST_ITEMS + 1):
        for group in range(1, engine.MOST_GROUP + 1):
            sizes = engine.groups(items, group)
            assert sum(sizes) == items and max(sizes) <= group
            assert len(sizes) == math.ceil(items / group)
            assert group < 3 or items == 1 or min(sizes) >= 2


def test_a_digit_is_worth_three_bits_and_a_third_and_seven_make_23():
    assert f"{engine.bits_each(10):.1f}" == "3.3" and engine.bits_each(2) == 1.0
    assert f"{engine.bits_each(26):.1f}" == "4.7" and f"{engine.bits_each(1000):.0f}" == "10"
    assert f"{sevendigits_figures(replace(PAGE, items=7)).bits:.0f}" == "23"
    # Grouping changes nothing about the information, only how it is packed: 33 bits either way, 10 to a group of three.
    alone, grouped = sevendigits_figures(PAGE), sevendigits_figures(replace(PAGE, group=3))
    assert f"{alone.bits:.0f}" == "33" and alone.bits == grouped.bits
    assert f"{alone.piece_bits:.1f}" == "3.3" and f"{grouped.piece_bits:.0f}" == "10"


def test_the_spans_found_are_not_those_a_fixed_information_would_give():
    seven = engine.SEVEN * engine.bits_each(10)
    found = {kind: (f"{seven / engine.bits_each(choices):.1f}", span) for kind, choices, span in engine.SPANS}
    assert found == {"binary": ("23.3", 9), "digits": ("7.0", 7), "letters": ("4.9", 6), "words": ("2.3", 5)}


def test_a_group_has_to_be_known_out_of_a_thousand():
    names = [sevendigits_figures(replace(PAGE, group=g)).names for g in (1, 2, 3, 4)]
    assert names == [10, 100, 1000, 10_000]
    binary = [sevendigits_figures(replace(PAGE, kind="binary", group=g)).names for g in (3, 4, 5)]
    assert binary == [8, 16, 32]


def test_smith_s_binary_digits_follow_the_count_up_to_threes_and_then_fall_behind():
    count = [sevendigits_figures(Setup(kind="binary", items=40, group=g, slots=12)).most_items for g in (1, 2, 3, 4, 5)]
    assert count == [12, 24, 36, 48, 60]
    assert sevendigits_figures(Setup(kind="binary", items=18, group=3)).pieces == 6


def test_the_lists_have_no_repeats_and_no_even_steps():
    seen = [0] * 10
    for seed in range(1956, 2356):
        row = engine.drawn(seed, engine.LONGEST, 10)
        assert len(row) == engine.LONGEST and set(row) <= set(range(10))
        assert all(a != b for a, b in itertools.pairwise(row))
        assert all(b - a != c - b for a, b, c in zip(row, row[1:], row[2:], strict=False))
        for digit in row:
            seen[digit] += 1
    # Every digit about as often as any other: 800 each, the outer ones a little more.
    assert min(seen) > 700 and max(seen) < 920
    # Binary digits do repeat; with only two there is nothing else to draw.
    row = engine.drawn(1, 60, 2)
    assert set(row) == {0, 1} and any(a == b for a, b in itertools.pairwise(row))


def _run(knows, group: int = 1) -> list[Trial]:
    """A run of a made-up visitor: ``knows(length, k)`` says whether list ``k`` comes back."""
    trials: list[Trial] = []
    for k in range(engine.LISTS):
        length = engine.result(trials).next
        trials.append(Trial(length, knows(length, k)))
    return trials


def test_the_test_starts_with_five_digits_and_settles_between_right_and_wrong():
    assert (engine.LISTS, engine.FIRST, engine.TEST_GROUP, engine.DIGIT_S) == (10, 5, 3, 1.0)
    # Someone who always knows seven and never eight.
    run = _run(lambda n, _: n <= 7)
    assert [t.length for t in run] == [5, 7, 9, 8, 7, 8, 7, 8, 7, 8]
    found = engine.result(run)
    assert found.turns == 7 and found.low == 7.5 and found.high == 8.0
    assert found.span == pytest.approx(7.5 + 0.5 / 7, rel=1e-12)


def test_a_run_without_a_mistake_or_without_a_right_answer_has_no_result():
    perfect = _run(lambda n, _: True)
    assert [t.length for t in perfect] == [5, 7, 9, 11, 13, 15, 17, 19, 20, 20]
    assert engine.result(perfect) == engine.Result(turns=0, span=None, low=None, high=None, next=20)
    never = _run(lambda n, _: False)
    assert [t.length for t in never][:5] == [5, 4, 3, 2, 2]
    assert engine.result(never).span is None
    assert engine.result([]).span is None


def test_the_lengths_settle_where_half_the_lists_come_back():
    """A made-up visitor who knows a list of ``n`` with the chance ``1/(1 + e^((n − 7.3)/0.8))``: over 400 runs the mean
    result is near the length where the chance is a half, and two runs often lie half a digit and more apart."""
    spans = []
    for visitor in range(400):
        run = _run(lambda n, k, v=visitor: draw(9000 + v, k) < 1 / (1 + math.exp((n - 7.3) / 0.8)))
        span = engine.result(run).span
        if span is not None:
            spans.append(span)
    assert len(spans) > 390
    assert sum(spans) / len(spans) == pytest.approx(7.3, abs=0.3)
    apart = [abs(a - b) for a, b in zip(spans[::2], spans[1::2], strict=False)]
    assert sum(d >= 0.5 for d in apart) / len(apart) > 0.3


def test_refuses_what_makes_no_list():
    for change in ({"kind": "words"}, {"items": 0}, {"items": 61}, {"group": 0}, {"group": 6}, {"slots": 13}):
        with pytest.raises(ValueError):
            replace(PAGE, **change)
    for bad in (2.5, True):
        with pytest.raises(ValueError):
            replace(PAGE, items=bad)
    with pytest.raises(ValueError):
        engine.groups(0, 3)
    with pytest.raises(ValueError):
        engine.drawn(1, 5, 1)
    with pytest.raises(ValueError):
        engine.drawn(1, 0, 10)
    with pytest.raises(ValueError):
        engine.bits_each(1)


def test_the_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("sevendigits")}
    assert list(found) == ["phone", "bits", "octal", "smith", "fours", "four"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.key for r in found.values() if r.derived] == ["four"]
    assert f"{found['bits'].measured:.2f}" == "23.25"
    assert (found["fours"].expected, found["fours"].measured) == (40.0, 48.0)
    assert found["fours"].deviation == pytest.approx(0.2)
    assert found["four"].measured == 12.0
