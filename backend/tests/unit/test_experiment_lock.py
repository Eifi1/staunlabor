"""The pin tumbler lock's engine against the counting its page states.

Every figure in the page's catalogue sentences is asserted here: 16,807 rows of five cuts at
seven depths, 10,483 (62 %) with neighbours at most four steps apart, 65,449 with a sixth pin; the
32 mixtures of two keys, one stranger's key in 328 instead of 10,483, one in 1023 with six pins;
13.4 and 8.4 bits; ten depths and seven steps, 79,666. The count pin by pin is held to every row
tried, the draws to an even spread, the refusals and the checks to their words.
"""

from __future__ import annotations

import collections
import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lock_by_pins, lock_figures
from staunlabor.domain.experiments import pin_tumbler as engine

pytestmark = pytest.mark.unit

PAGE = engine.Lock()
MASTERED = replace(PAGE, mastered=True)


def rows(pins: int, depths: int, step: int) -> list[tuple[int, ...]]:
    """Every allowed row, found by trying them all."""
    every = itertools.product(range(1, depths + 1), repeat=pins)
    return [row for row in every if all(abs(a - b) <= step for a, b in itertools.pairwise(row))]


def test_five_pins_and_seven_depths_make_16807_rows_of_which_the_rule_leaves_10483():
    f = lock_figures(PAGE)
    assert len(PAGE.code) == 5 and PAGE.depths == 7 and PAGE.step == 4
    assert f.all_keys == 16_807 and f.keys == 10_483
    assert f"{100 * f.keys / f.all_keys:.0f}" == "62"
    assert f.opening == 1 and f.mixtures == 1 and f.chance == 1 / 10_483


def test_a_sixth_pin_makes_a_good_six_times_as_many():
    assert engine.allowed(6, 7, 4) == 65_449
    assert 6 < 65_449 / 10_483 < 6.5


@pytest.mark.parametrize(("pins", "depths", "step"), [(4, 4, 2), (4, 10, 2), (5, 7, 4), (5, 6, 3), (6, 5, 4)])
def test_the_count_pin_by_pin_is_the_count_of_every_row_tried(pins: int, depths: int, step: int):
    assert engine.allowed(pins, depths, step) == len(rows(pins, depths, step))


def test_without_a_rule_every_row_counts():
    assert engine.allowed(5, 7, 6) == 7**5 and engine.allowed(7, 10, 9) == 10**7


def test_at_first_two_cuts_are_wrong_one_pin_too_low_and_one_too_high():
    f = lock_figures(PAGE)
    assert f.off == (-1, 0, 0, 4, 0) and f.at_line == 3
    assert not f.opens and f.steep is None


def test_the_lock_turns_for_its_own_key_and_for_no_other():
    turning = [row for row in rows(5, 7, 4) if lock_figures(replace(PAGE, key=row)).opens]
    assert turning == [PAGE.code]


def test_with_a_master_key_all_32_mixtures_turn_it_and_a_stranger_s_fits_once_in_328():
    f = lock_figures(MASTERED)
    assert all(c != m for c, m in zip(MASTERED.code, MASTERED.master, strict=True))
    assert f.mixtures == f.opening == 32
    assert f"{1 / f.chance:.0f}" == "328"
    turning = {row for row in rows(5, 7, 4) if lock_figures(replace(MASTERED, key=row)).opens}
    assert turning == set(itertools.product(*zip(MASTERED.code, MASTERED.master, strict=True)))
    # A lock made at random with the page's own scheme: at most 32 of them, the two keys always.
    for seed in range(40):
        drawn = replace(engine.drawn(5, 7, 4, seed), mastered=True)
        assert 2 <= lock_figures(drawn).opening <= lock_figures(drawn).mixtures == 32


def test_even_with_six_pins_a_mastered_lock_lets_one_key_in_1023_through():
    by_pins = {pins: (every, keys, each) for pins, every, keys, each in lock_by_pins(7, 4)}
    assert list(by_pins) == [4, 5, 6, 7]
    assert by_pins[5] == (16_807, 10_483, 10_483 / 32) and by_pins[6][:2] == (117_649, 65_449)
    assert f"{by_pins[6][2]:.0f}" == "1023"


def test_the_lock_asks_13_4_bits_and_every_second_cut_costs_one():
    assert f"{lock_figures(PAGE).bits:.1f}" == "13.4" and f"{lock_figures(MASTERED).bits:.1f}" == "8.4"
    assert lock_figures(PAGE).bits - lock_figures(MASTERED).bits == pytest.approx(5, abs=1e-12)
    assert lock_figures(PAGE).bits == pytest.approx(math.log2(10_483), rel=1e-15)


def test_typical_locks_have_several_thousand_to_several_million_keys():
    """Blaze's range, which the page quotes: his pins and depths reach over it at both ends."""
    assert engine.allowed(4, 4, 3) == 256 and engine.allowed(5, 7, 4) > 5000
    assert engine.allowed(7, 10, 9) == 10_000_000


def test_mixtures_against_the_rule_are_no_keys():
    lock = replace(MASTERED, master=(5, 2, 6, 3, 1), key=(2, 2, 6, 6, 1))
    f = lock_figures(lock)
    assert f.mixtures == 32 and f.opening == 24
    assert f.off == (0,) * 5 and f.steep == 3 and not f.opens


def test_a_pin_whose_two_cuts_are_one_counts_once():
    f = lock_figures(replace(MASTERED, master=(2, 3, 3, 4, 6)))
    assert f.mixtures == 8


def test_locks_are_drawn_evenly_and_the_master_key_differs_at_every_pin():
    allowed = rows(4, 4, 2)
    seen = collections.Counter(engine.drawn(4, 4, 2, seed).code for seed in range(20_000))
    assert set(seen) == set(allowed)
    mean = 20_000 / len(allowed)
    # Chi-squared over the rows: its mean is their number less one, its spread the root of twice that.
    free = len(allowed) - 1
    assert sum((n - mean) ** 2 / mean for n in seen.values()) < free + 5 * math.sqrt(2 * free)
    for seed in range(300):
        lock = engine.drawn(6, 10, 2, seed)
        assert all(c != m for c, m in zip(lock.code, lock.master, strict=True))
        assert engine.steep_at(lock.key, 2) is None and not lock.mastered
    assert engine.drawn(5, 7, 4, 3) == engine.drawn(5, 7, 4, 3)


def test_the_engine_refuses_what_is_no_lock():
    with pytest.raises(ValueError, match="4 to 7 pins"):
        engine.Lock(code=(1, 1, 1))
    with pytest.raises(ValueError, match="4 to 10 depths"):
        replace(PAGE, depths=11)
    with pytest.raises(ValueError, match="2 to 9 steps"):
        replace(PAGE, step=1)
    with pytest.raises(ValueError, match="a cut for every pin"):
        replace(PAGE, key=(1, 1, 1, 1))
    for cut in (0, 8, 1.5, True):
        with pytest.raises(ValueError, match="from 1 to 7"):
            replace(PAGE, key=(cut, 1, 1, 1, 1))
    with pytest.raises(ValueError, match="keep the rule"):
        replace(PAGE, code=(1, 7, 7, 7, 7))
    with pytest.raises(ValueError, match="keep the rule"):
        replace(PAGE, master=(1, 7, 7, 7, 7))
    for seed in (-1, 2**32, 0.5):
        with pytest.raises(ValueError, match="32 bits"):
            engine.drawn(5, 7, 4, seed)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="4 to 7 pins"):
        engine.allowed(8, 7, 4)


def test_the_six_checks_hold_with_the_figures_their_words_state():
    found = {r.key: r for r in results("lock")}
    assert list(found) == ["all_rows", "four_steps", "ten_depths", "stranger", "lock_a", "six_pins"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, True, True, False, False, False]
    expected = [r.expected for r in found.values()]
    assert expected == [16_807, 10_483, 79_666, 1 / 1024, 32, 64]
    assert found["lock_a"].setting["key"] == "1-1-1-1-4" and found["six_pins"].setting["code"] == "2-5-3-6-4-3"
