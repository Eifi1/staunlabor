"""It says red and it is blue (``stroop_effect.py``, the page ``stroop``): every figure its prose
states, the cards, the bootstrap, and the model's walk against the gambler's ruin, Wald's equation, a
crowd of drawn walks and the rule of thumb; the refusals; the checks."""

from __future__ import annotations

import json
import math
from collections import Counter
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import stroop_effect as e

#: Stroop 1935: the students of his experiment 1 (reading) and of his experiment 2 (naming).
READERS = 70
NAMERS = 100

START = e.Reader()
PLAIN = replace(START, word=0.0, first=0.0)


def test_stroops_own_numbers_are_the_pages() -> None:
    assert pytest.approx(47.0) == e.CLASH_S - e.SQUARES_S
    assert f"{e.increase_pct():.0f}" == "74"
    assert e.READING_MORE_S == 2.3
    path = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/en.json"
    numbers = json.loads(path.read_text(encoding="utf-8"))["experiments"]["stroop"]["sweet"]["numbers"]
    assert f"{NAMERS} students took {e.SQUARES_S} seconds" in numbers
    assert f"with {READERS} students the colour hardly disturbed the reading: {e.READING_MORE_S} seconds" in numbers
    # A colour every 0.63 s, and every 1.10 s as the print of another word.
    assert (f"{e.SQUARES_S / 100:.2f}", f"{e.CLASH_S / 100:.2f}") == ("0.63", "1.10")


@pytest.mark.parametrize("count", e.COUNTS)
@pytest.mark.parametrize("seed", [0, 1935, 2**32 - 1])
def test_a_deck_is_half_and_half_with_every_colour_as_often(seed: int, count: int) -> None:
    cards = e.deck(seed, count)
    fits = [c for c in cards if c.word == c.ink]
    clash = [c for c in cards if c.word != c.ink]
    assert len(fits) == len(clash) == count // 2
    for heap in (fits, clash):
        assert set(Counter(c.ink for c in heap).values()) == {count // 8}
    assert all(0 <= c.word < e.CHOICES for c in cards)


def test_a_run_has_four_practice_cards_before_the_counted_ones() -> None:
    cards = e.session(1935, 24)
    assert e.PRACTICE == 4 and e.COUNTS == (24, 48)
    assert len(cards) == 28 and cards[4:] == e.deck(1935, 24)
    assert e.session(1936, 24) != cards


def test_the_middle_time_does_not_mind_one_very_late_answer() -> None:
    assert e.median([500, 700, 600]) == 600
    assert e.median([500, 700, 600, 60_000]) == 650
    with pytest.raises(ValueError, match="no times"):
        e.median([])


def _answers(fits: list[float], clash: list[float], missed: int = 0) -> list[e.Answer]:
    out = [e.Answer(True, True, ms) for ms in fits] + [e.Answer(False, True, ms) for ms in clash]
    return out + [e.Answer(False, False, 1.0)] * missed


def test_a_comparison_counts_right_answers_only_and_needs_three_in_each_heap() -> None:
    found = e.compare(_answers([500, 520, 540], [700, 720, 740], missed=2))
    assert (found.fits_right, found.fits_wrong, found.clash_right, found.clash_wrong) == (3, 0, 3, 2)
    assert (found.fits_ms, found.clash_ms, found.difference_ms) == (520, 720, 200)
    assert found.low_ms is not None and found.high_ms is not None
    assert 160 <= found.low_ms <= 200 <= found.high_ms <= 240
    few = e.compare(_answers([500, 520], [700, 720, 740]))
    assert few.fits_ms == 510 and few.difference_ms is None and few.low_ms is None
    assert e.compare([]).fits_ms is None


def test_equal_times_leave_no_doubt_and_a_faster_clash_is_told_as_such() -> None:
    same = e.compare(_answers([600.0] * 5, [600.0] * 5))
    assert (same.difference_ms, same.low_ms, same.high_ms) == (0, 0, 0)
    faster = e.compare(_answers([900, 910, 920], [600, 610, 620]))
    assert faster.high_ms is not None and faster.high_ms < 0


def test_the_pages_start() -> None:
    f = e.figures(START)
    assert f"{f.fits.mean_ms:.0f}" == "643" and f"{f.clash.mean_ms:.0f}" == "826"
    assert f"{f.delay_ms:.0f}" == "183" and f"{f.rule_ms:.0f}" == "192" and f"{f.turn_ms:.0f}" == "55"
    assert f"{100 * f.fits.wrong:.1f}" == "0.1" and f"{100 * f.clash.wrong:.1f}" == "2.5"
    # The quickest tenth and the slowest: 110 ms apart and 250.
    assert f.clash.fast_ms - f.fits.fast_ms == 110 and f.clash.slow_ms - f.fits.slow_ms == 250


def test_the_word_pulls_the_clashing_walk_down_first_and_the_fitting_one_never() -> None:
    clash, fits = e.middle_path(START, False), e.middle_path(START, True)
    lowest = clash.index(min(clash))
    assert min(clash) < -1 and abs(lowest * e.STEP_MS - e.turn_ms(START)) <= e.STEP_MS
    assert min(fits) == 0 and len(fits) < len(clash)
    assert e.lean(START, False, 0) < 0 < e.lean(START, False, 60)


def test_a_stronger_word_costs_more_and_none_costs_nothing() -> None:
    assert f"{e.figures(replace(START, word=0.6)).delay_ms:.0f}" == "351"
    # Nor does a word that gets no attention.
    for silent in (replace(START, word=0.0), replace(START, first=0.0)):
        none = e.figures(silent)
        assert none.delay_ms == 0 and none.rule_ms == 0 and none.turn_ms == 0


def test_a_hasty_reader_lets_the_word_answer_nearly_every_second_time() -> None:
    hasty, careful = e.figures(replace(START, barrier=5)), e.figures(replace(START, barrier=25))
    assert f"{100 * hasty.clash.wrong:.0f}" == "47"
    assert 100 * careful.clash.wrong < 0.1 and f"{careful.delay_ms:.0f}" == "197"
    assert careful.clash.mean_ms > hasty.clash.mean_ms


def test_the_clash_is_never_quicker_on_average_anywhere_on_the_sliders() -> None:
    for word in (0.05, 0.3, 0.6):
        for colour in (0.05, 0.2, 0.6):
            for first in (0.2, 1.0):
                for shift in (10.0, 400.0):
                    for barrier in (5, 25):
                        f = e.figures(e.Reader(word, colour, first, shift, barrier))
                        assert f.delay_ms > 0
                        assert f.clash.wrong > f.fits.wrong


@pytest.mark.parametrize(("colour", "barrier"), [(0.05, 5), (0.1, 10), (0.2, 15), (0.6, 25)])
def test_with_a_constant_lean_the_walk_is_the_gamblers_ruin(colour: float, barrier: int) -> None:
    heap = e.heap(replace(PLAIN, colour=colour, barrier=barrier), True)
    p = (1 + colour) / 2
    wrong = 1 / (1 + (p / (1 - p)) ** barrier)
    assert heap.wrong == pytest.approx(wrong, rel=1e-6, abs=1e-9)
    assert heap.mean_ms == pytest.approx(300 + 5 * barrier * (1 - 2 * wrong) / colour, rel=1e-6)


def test_drawn_walks_come_out_as_the_whole_distribution_says() -> None:
    weak = replace(START, barrier=8)
    exact, walks = e.heap(weak, False), [e.walk(weak, False, seed) for seed in range(3000)]
    wrong = sum(path[-1] < 0 for path in walks) / len(walks)
    times = [300 + 5 * (len(path) - 1) for path in walks if path[-1] > 0]
    assert abs(wrong - exact.wrong) < 4 * math.sqrt(exact.wrong * (1 - exact.wrong) / len(walks))
    assert sum(times) / len(times) == pytest.approx(exact.mean_ms, rel=0.03)


def test_every_trial_ends_at_a_barrier_and_the_shares_add_up() -> None:
    slow = e.Reader(word=0.6, colour=0.05, first=1.0, shift_ms=400.0, barrier=25)
    right, wrong = e.arrivals(slow, False)
    assert len(right) < e.MOST_STEPS and sum(right) + sum(wrong) == pytest.approx(1, abs=1e-8)


def test_a_short_run_is_sure_in_about_half_the_cases_and_a_longer_one_more_often() -> None:
    unsure = {}
    for count in e.COUNTS:
        found = [e.compare(e.take(START, seed, count), seed) for seed in range(1, 101)]
        unsure[count] = sum(c.low_ms is not None and c.low_ms <= 0 for c in found)
    assert unsure == {24: 48, 48: 27}


def test_the_preview_ends_on_the_word_red_in_yellow_with_both_heaps_filled() -> None:
    assert e.deck(1936, 24)[22] == e.Trial(word=0, ink=3)


def test_it_refuses_what_is_no_reader_no_run_and_no_seed() -> None:
    for bad in (
        {"word": 0.7},
        {"word": math.nan},
        {"colour": 0.0},
        {"first": 1.1},
        {"shift_ms": 5.0},
        {"barrier": 4},
        {"barrier": True},
        {"rest_ms": -1.0},
    ):
        with pytest.raises(ValueError):
            replace(START, **bad)
    for count in (0, 12, 104, True):
        with pytest.raises(ValueError, match="in eights"):
            e.deck(1, count)
    for seed in (-1, 2**32, True):
        with pytest.raises(ValueError, match="32 bits"):
            e.session(seed, 24)


def test_the_checks_hold() -> None:
    found = {r.key: r for r in results("stroop")}
    assert list(found) == ["stroop", "wrong", "time", "turn", "delay"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert {k for k, r in found.items() if r.derived} == {"time", "turn", "delay"}
    assert f"{found['wrong'].expected:.2f}" == "11.85" and f"{found['time'].expected:.0f}" == "673"
    assert f"{found['turn'].expected:.1f}" == "55.5" and f"{found['delay'].expected:.0f}" == "192"
