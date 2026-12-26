"""Two things at once (`task_switching.py`): the cards of a run, its three heaps and what they cost, the second of two decisions, and every
figure the page's sentences give, in all seven languages."""

from __future__ import annotations

import json
import re
from collections import Counter
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import task_switching as e

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/twotasks"
LANGUAGES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: Hirsch, Nolden, Declerck and Koch 2018: how many people, and what a change cost the second of two tasks, ms.
PEOPLE = 32
SECOND_LOST_MS = 1220 - 1139
#: The two delays between their two tasks, ms: "switch costs in T2 were about the same across SOAs".
DELAYS_MS = (100, 600)
#: Sigman and Dehaene 2006: with both stimuli at once "only a very small percentage of trials (0.8%) exhibit an absolute value of RT2-RT1
#: below 150 ms".
TOGETHER_PCT, TOGETHER_MS = 0.8, 150
#: Sigman and Dehaene 2005, the number task as the first and as the second of two, at the longest delay, ms.
NUMBER_FIRST_MS, NUMBER_SECOND_MS = 756, 678


def _experiments(code: str) -> dict:
    return json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"]


def _says(text: str, *numbers: float) -> None:
    said = {float(n.replace(",", ".")) for n in re.findall(r"\d+(?:[.,]\d+)?", text)}
    assert {float(n) for n in numbers} <= said, f"{numbers} in {text!r}"


# ── the cards ────────────────────────────────────────────────────────────────


@pytest.mark.parametrize(("count", "all_cards"), [(16, 37), (32, 69)])
def test_a_run_counts_as_many_cards_alone_as_mixed_and_half_of_these_with_a_new_question(count, all_cards):
    for seed in (0, 1927, 4294967295):
        cards = e.session(seed, count)
        assert len(cards) == all_cards
        assert Counter(c.kind for c in cards) == {"first": 5, "alone": count, "same": count // 2, "new": count // 2}
        assert [c.block for c in cards] == sorted(c.block for c in cards)


def test_the_single_questions_come_in_the_reverse_order_after_the_mixed_round():
    cards = e.session(1927, 16)
    asked = [{c.question for c in cards if c.block == block} for block in range(5)]
    assert asked == [{0}, {1}, {0, 1}, {1}, {0}]


def test_the_mixed_round_goes_two_and_two_and_calls_new_what_is_new():
    mixed = [c for c in e.session(1927, 32) if c.block == 2]
    assert [c.question for c in mixed[:8]] == [0, 0, 1, 1, 0, 0, 1, 1]
    for before, card in pairwise(mixed):
        assert card.kind == ("same" if card.question == before.question else "new")


def test_no_digit_comes_twice_in_a_row_and_each_as_often():
    for seed in range(60):
        row = e.digits(seed, 32)
        assert all(a != b for a, b in pairwise(row))
        assert set(Counter(row).values()) == {4}
        assert set(row) == set(e.DIGITS)
    assert e.MIDDLE not in e.DIGITS


def test_left_is_smaller_and_odd_and_right_is_larger_and_even():
    assert [e.answer_to(d, 0) for d in e.DIGITS] == [0, 0, 0, 0, 1, 1, 1, 1]
    assert [e.answer_to(d, 1) for d in e.DIGITS] == [0, 1, 0, 1, 1, 0, 1, 0]
    # The example card: the 7 in the upper row, and right is correct.
    assert e.answer_to(7, 0) == 1


# ── the heaps ────────────────────────────────────────────────────────────────


def _answers(alone: float, same: float, new: float, many: int = 8) -> list[e.Answer]:
    return [
        e.Answer(k, True, ms + 10 * i)
        for k, ms in (("alone", alone), ("same", same), ("new", new))
        for i in range(many)
    ]


def test_the_costs_are_the_differences_of_the_middle_times():
    found = e.compare(_answers(700, 780, 900), 1)
    assert found.switching.ms == pytest.approx(120)
    assert found.mixing.ms == pytest.approx(80)
    for cost in (found.switching, found.mixing):
        assert 0 < cost.low_ms <= cost.ms <= cost.high_ms


def test_wrong_answers_are_counted_and_their_times_are_not():
    found = e.compare([*_answers(700, 780, 900), e.Answer("new", False, 5000)], 1)
    assert (found.new.right, found.new.wrong) == (8, 1)
    assert found.switching.ms == pytest.approx(120)


def test_one_very_late_answer_hardly_moves_the_middle():
    late = [*_answers(700, 780, 900), e.Answer("new", True, 9000)]
    assert e.compare(late, 1).switching.ms == pytest.approx(125)


def test_fewer_than_three_right_answers_give_no_difference():
    found = e.compare(_answers(700, 780, 900, many=2), 1)
    assert found.switching is None and found.mixing is None
    assert e.compare([], 1).alone == e.Heap(0, 0, None)
    assert e.FEWEST == 3
    assert e.compare(_answers(700, 780, 900, many=3), 1).switching is not None


def test_a_thousand_draws_and_their_middle_95_percent():
    assert e.RESAMPLES == 1000
    assert 1000 - 2 * (e.RESAMPLES // 40) == 950


# ── the two decisions ────────────────────────────────────────────────────────


def test_the_pages_start():
    f = e.figures(e.Pair())
    assert (f.alone_ms, f.second_ms, f.wait_ms) == (700, 1080, 300 + 80)
    assert (f.both_ms, f.in_turn_ms, f.free_ms) == (1080, 1400, 380)


def test_two_decisions_never_overlap_and_the_second_is_never_before_its_card_is_seen():
    for delay in range(0, 1001, 50):
        for change in (0.0, 80.0, 400.0):
            p = e.Pair(delay_ms=float(delay), switch_ms=change)
            begins = e.figures(p).second_from_ms
            assert begins >= p.see_ms + p.decide_ms + change
            assert begins >= delay + p.see_ms


def test_each_millisecond_later_saves_one_until_nothing_waits():
    p = e.Pair()
    assert e.second_ms(p, 100) - e.second_ms(p, 101) == 1
    assert e.second_ms(p, 379) == 701
    assert e.second_ms(p, 380) == e.second_ms(p, 1000) == 700


def test_a_longer_decision_makes_the_second_wait_longer_and_longer_pressing_does_not():
    start = e.figures(e.Pair())
    assert e.figures(e.Pair(decide_ms=500)).wait_ms == start.wait_ms + 200
    assert e.figures(e.Pair(press_ms=400)).wait_ms == start.wait_ms


def test_overlapping_is_never_later_than_strictly_one_after_the_other():
    for see in (50.0, 400.0):
        for change in (0.0, 400.0):
            for press in (50.0, 400.0):
                p = e.Pair(see_ms=see, switch_ms=change, press_ms=press)
                assert e.figures(p).both_ms <= e.figures(p).in_turn_ms


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"delay_ms": 1001}, "after the first"),
        ({"see_ms": 49}, "seeing"),
        ({"decide_ms": 801}, "deciding"),
        ({"switch_ms": -1}, "change"),
        ({"press_ms": float("nan")}, "pressing"),
    ],
)
def test_it_refuses_what_is_not_on_the_page(change, says):
    with pytest.raises(ValueError, match=says):
        e.Pair(**change)


def test_it_refuses_other_runs_and_seeds():
    for count in (0, 24, True):
        with pytest.raises(ValueError, match="16 or 32"):
            e.session(1, count)
    for seed in (-1, 2**32, True, 0.5):
        with pytest.raises(ValueError, match="32 bits"):
            e.compare([], seed)


# ── the prose and the checks ─────────────────────────────────────────────────


def test_what_was_measured():
    assert e.published() == e.Costs(mixing_ms=67, switch_ms=36)
    assert SECOND_LOST_MS == 81
    assert abs(e.Pair().switch_ms - SECOND_LOST_MS) <= 1
    # Measured as the mean over delays of 100 and 600 ms, about the same at both; the model has it at the short one alone.
    for delay, lost in zip(DELAYS_MS, (SECOND_LOST_MS, 0), strict=True):
        changed, stayed = e.Pair(delay_ms=delay, switch_ms=SECOND_LOST_MS), e.Pair(delay_ms=delay, switch_ms=0)
        assert e.figures(changed).second_ms - e.figures(stayed).second_ms == lost
    assert e.figures(e.Pair(delay_ms=DELAYS_MS[1])).wait_ms == 0
    # The first answer too is slower where a second is to come, which the model leaves out.
    assert NUMBER_FIRST_MS > NUMBER_SECOND_MS


@pytest.mark.parametrize("code", LANGUAGES)
def test_the_texts_say_these_numbers(code):
    words = _experiments(code)
    t = words["twotasks"]
    f = e.figures(e.Pair())
    _says(t["at"]["cards"], e.MIDDLE)
    _says(t["view_measured"], e.ALONE_MS, e.STAYED_MS, e.CHANGED_MS)
    _says(
        t["model"]["numbers"], f.alone_ms, f.second_ms, e.Pair().decide_ms, e.Pair().switch_ms, f.in_turn_ms, f.free_ms
    )
    _says(t["model"]["assumed"], SECOND_LOST_MS, 2018)
    _says(t["model"]["intro"], 2005)
    _says(t["computed"]["rounds"], *e.COUNTS)
    _says(t["computed"]["left_out"], *DELAYS_MS)
    _says(t["computed"]["sure"], 95)
    _says(t["sweet"]["numbers"], PEOPLE, e.ALONE_MS, e.STAYED_MS, e.CHANGED_MS, 67, 36)
    _says(t["sweet"]["caption"], PEOPLE, 2018)
    _says(t["sweet"]["together"], 2006, TOGETHER_PCT, TOGETHER_MS)
    _says(t["run"]["caption"], 5)
    cases = words["checks"]["cases"]["twotasks"]
    checked = {r.key: r for r in results("twotasks")}
    _says(cases["change"]["why"], *DELAYS_MS)
    assert set(cases) == set(checked)
    for key, r in checked.items():
        _says(cases[key]["why"], round(r.expected))
        assert ("step" in cases[key]) == r.derived


def test_the_checks_hold():
    found = results("twotasks")
    assert len(found) == 6
    assert all(r.deviation <= r.tolerance for r in found)
