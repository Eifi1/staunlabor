"""The engine of chance in heredity against what its page states.

Every figure in the page's catalogue sentences is asserted here: Buri's 107
bottles of sixteen flies, 30 without the red copy and 28 with nothing else after 19
generations, his table 13 typed in and held to its own sums, to his tables 7 and
17 and to the engine's counts; one bottle in seven, 14 %, with 16 of 32 again; 8.8
and 3.5 percentage points a throw; 3.1 and 5.6 % of the mixedness a generation; the
share at the start as the chance to take over, 3.1 % for a new copy, 61 and 6.5
generations; 44.4 and 277.3 by the formula, 42.7 and 275.0 by the draws; 82, 50 and
49 bottles; 17.86 of 32, 56 %; twelve animals, 4 and 88 %; 3424 throws; his second
series' 43 of 105; 46.9 to 50.6 % and 16.2 % against 16.9, 27.4 and 45.5; the dice
against the distribution; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import drift_begin, drift_breed, drift_figures, drift_outlook
from staunlabor.domain.experiments import genetic_drift as drift

pytestmark = pytest.mark.unit

BURI = drift.Population()
NINE = drift.Population(9)
#: Buri's table 13, generation 1 to 19: how many bottles newly or still hold 0, 1,
#: … 32 genes for red (those decided earlier are not counted again).
TABLE_13 = (
    "0 0 0 0 0 0 0 1 0 0 0 2 5 8 10 13 22 9 14 14 7 1 1 0 0 0 0 0 0 0 0 0 0",
    "0 0 1 0 0 0 2 3 1 1 4 8 7 7 2 15 9 8 13 7 5 3 1 2 4 1 0 2 0 1 0 0 0",
    "0 0 0 2 0 1 1 2 3 5 3 4 9 8 8 9 8 6 7 4 7 2 5 2 2 2 2 3 0 0 1 1 0",
    "0 0 0 2 0 2 1 5 4 6 8 6 6 2 5 8 9 3 3 7 4 3 3 6 4 2 2 2 0 1 2 0 1",
    "0 0 1 1 2 3 5 3 6 5 1 6 4 5 4 4 5 10 7 5 3 4 3 2 1 4 5 3 1 0 2 0 1",
    "1 1 2 1 2 2 3 6 2 10 7 2 4 4 7 4 9 4 2 1 4 6 7 0 4 0 3 3 2 0 1 0 1",
    "2 2 1 0 0 1 5 5 7 5 2 4 3 5 12 5 5 5 4 5 1 1 3 1 2 5 1 2 7 1 1 0 0",
    "2 0 1 1 2 3 4 4 2 10 3 4 3 4 5 8 6 6 3 2 2 5 3 1 3 1 0 0 3 2 3 3 2",
    "0 1 2 5 3 2 1 3 5 3 7 7 5 3 4 2 5 4 2 1 4 4 3 3 1 3 3 2 3 1 1 3 1",
    "2 2 4 3 5 0 3 1 4 2 3 2 4 5 3 4 3 6 7 4 5 2 1 5 1 2 2 1 2 2 2 2 2",
    "4 1 1 3 6 3 5 2 1 2 1 3 2 2 3 5 4 2 3 5 3 4 5 5 2 2 0 2 2 2 2 3 2",
    "1 1 0 4 6 2 2 4 2 2 1 3 0 6 3 5 1 4 4 2 4 5 3 2 4 3 0 1 2 1 0 1 7",
    "0 4 3 3 4 0 3 3 2 4 1 3 3 0 2 1 7 5 4 3 4 2 1 2 1 2 2 2 2 1 2 1 1",
    "3 6 1 5 2 0 3 1 2 2 4 1 3 3 3 1 6 3 5 2 2 0 0 1 2 2 3 2 1 2 3 0 3",
    "3 4 4 2 3 3 0 0 1 1 5 2 5 3 1 4 4 1 1 0 2 2 0 1 2 1 6 0 2 2 1 3 2",
    "5 0 2 4 1 3 2 1 1 2 1 2 2 7 1 2 2 3 3 2 2 0 1 0 2 0 2 0 4 3 1 3 2",
    "3 0 1 4 1 2 4 1 4 1 0 0 3 3 3 2 3 1 2 2 2 0 2 2 1 2 1 2 1 2 2 1 1",
    "1 3 1 3 1 4 2 0 0 3 1 1 1 4 2 3 1 3 2 0 2 2 3 0 3 1 3 0 0 1 1 1 2",
    "3 2 0 3 1 2 0 5 2 3 1 1 1 5 2 0 0 2 0 2 2 3 2 1 2 2 1 0 0 0 0 4 0",
)
#: Its two last rows, the sums over generations 1 to 19 and 11 to 19.
SUMS = "30 27 25 46 39 33 46 50 49 67 53 61 70 84 80 95 109 85 86 68 65 49 47 36 41 35 36 27 32 22 25 26 28"
LATE = "23 21 13 31 25 19 21 17 15 20 15 16 20 33 20 23 28 24 24 18 23 18 17 14 19 15 18 9 14 14 12 17 20"
#: Its "Total frequency", and N in table 7: the bottles undecided the generation before.
STILL = (107, 107, 107, 107, 106, 105, 103, 101, 97, 96, 92, 86, 78, 77, 71, 66, 59, 55, 52)


def _table() -> list[list[int]]:
    return [[int(n) for n in row.split()] for row in TABLE_13]


def test_buri_s_table_agrees_with_its_own_sums():
    rows = _table()
    assert len(rows) == 19 and all(len(row) == 33 for row in rows)
    assert [sum(column) for column in zip(*rows, strict=True)] == [int(n) for n in SUMS.split()]
    assert [sum(column) for column in zip(*rows[10:], strict=True)] == [int(n) for n in LATE.split()]
    assert tuple(sum(row) for row in rows) == STILL


def test_the_engine_s_counts_are_the_table_s():
    rows = _table()
    lost = tuple(itertools.accumulate((row[0] for row in rows), initial=0))
    taken = tuple(itertools.accumulate((row[32] for row in rows), initial=0))
    assert lost == drift.BURI_LOST and taken == drift.BURI_TAKEN
    assert lost[-1] == 30 and taken[-1] == 28 and drift.BOTTLES - lost[-1] - taken[-1] == 49
    assert len(lost) == drift.BURI_GENERATIONS + 1 == 20
    for g, row in enumerate(rows, 1):
        bottles = [k for k, n in enumerate(row) for _ in range(n)] + [0] * lost[g - 1] + [32] * taken[g - 1]
        now = drift.tally(BURI, tuple(bottles))
        assert (now.lost, now.taken) == (lost[g], taken[g])
        # Table 7's mean share and the mixedness worked out here.
        assert now.share == pytest.approx(drift.BURI_SHARE[g], abs=6e-4)
        assert round(now.mixed, 3) == drift.BURI_MIXED[g]


def test_buri_s_mean_share_stays_while_the_mixedness_goes():
    assert (min(drift.BURI_SHARE), max(drift.BURI_SHARE)) == (0.469, 0.506)
    assert drift.BURI_MIXED[0] == 0.5 and drift.BURI_MIXED[-1] == 0.162
    assert all(a > b for a, b in itertools.pairwise(drift.BURI_MIXED))
    end = [drift_outlook(drift.Population(n), 19).mixed[19] for n in (9, 16, 100)]
    assert [f"{100 * h:.1f}" for h in end] == ["16.9", "27.4", "45.5"]


def test_sixteen_flies_leave_82_bottles_undecided_and_nine_50():
    left = {n: 107 * drift_outlook(drift.Population(n), 19).both[19] for n in range(6, 21)}
    assert f"{left[16]:.0f}" == "82" and f"{left[9]:.0f}" == "50"
    # Over all nineteen generations too, nine or ten flies come nearest to Buri's counts.
    seen = [107 - a - b for a, b in zip(drift.BURI_LOST, drift.BURI_TAKEN, strict=True)]

    def off(n: int) -> float:
        by = drift_outlook(drift.Population(n), 19).both
        return sum((107 * share - count) ** 2 for share, count in zip(by, seen, strict=True))

    assert sorted(range(6, 21), key=off)[:2] == [10, 9]
    assert f"{100 * 17.86 / 32:.0f}" == "56"


def test_the_second_series_went_as_eleven_flies_would():
    # Buri, p. 379: 13 (bw) to 30 (bw75) of 105 bottles.
    assert 13 + 30 == 43
    assert f"{105 * (1 - drift_outlook(drift.Population(11), 19).both[19]):.0f}" == "44"


def test_one_bottle_in_seven_has_sixteen_again():
    again = math.comb(32, 16) / 2**32
    assert f"{100 * again:.0f}" == "14" and round(1 / again) == 7


def test_a_throw_strays_by_8_8_points_with_sixteen_flies_and_3_5_with_a_hundred():
    for n, words in ((16, "8.8"), (100, "3.5")):
        by_formula = math.sqrt(0.25 / (2 * n))
        assert f"{100 * by_formula:.1f}" == words
        # The variance of the engine's own next generation: ¼ − H/2.
        variance = 0.25 - drift_outlook(drift.Population(n), 1).mixed[1] / 2
        assert math.sqrt(variance) == pytest.approx(by_formula, rel=1e-9)


def test_the_mixedness_falls_by_a_2n_th_a_generation():
    for p in (BURI, NINE, drift.Population(50, 0.01), drift.Population(3, 0.7)):
        mixed = drift_outlook(p, 60).mixed
        x = p.start / p.copies
        assert mixed[0] == pytest.approx(2 * x * (1 - x))
        for g, h in enumerate(mixed):
            assert h == pytest.approx(mixed[0] * drift_figures(p).kept ** g, rel=1e-9)
    assert f"{100 / 32:.1f}" == "3.1" and f"{100 / 18:.1f}" == "5.6"
    twelve = drift_outlook(drift.Population(12), 50).mixed
    assert f"{100 * (1 - twelve[1] / twelve[0]):.0f}" == "4"
    assert f"{100 * (1 - twelve[50] / twelve[0]):.0f}" == "88"


def test_the_chance_to_take_over_is_the_share_at_the_start():
    for n, share in ((16, 0.5), (10, 0.2), (50, 0.01), (7, 0.93), (100, 0.37)):
        p = drift.Population(n, share)
        assert drift_figures(p).takes_over == pytest.approx(p.start / p.copies, rel=1e-9)


def test_a_new_copy_among_sixteen_flies():
    alone = drift.Population(16, 0.01)
    assert alone.start == 1
    shown = drift_figures(alone)
    assert f"{100 * shown.takes_over:.1f}" == "3.1"
    assert f"{shown.decided_taken:.0f}" == "61" and f"{shown.decided_lost:.1f}" == "6.5"


def test_the_draws_are_a_little_faster_than_the_formula():
    for n, formula, draws in ((16, "44.4", "42.7"), (100, "277.3", "275.0")):
        assert f"{4 * n * math.log(2):.1f}" == formula
        shown = drift_figures(drift.Population(n))
        assert f"{shown.decided_taken:.1f}" == draws
        assert shown.decided == pytest.approx(shown.decided_lost, rel=1e-6)


def test_the_mean_time_is_the_sum_of_the_undecided_over_the_generations():
    # E[T] = Σ P(T > g): the elimination against the distribution handed on.
    for p in (NINE, drift.Population(5, 0.3)):
        assert drift_figures(p).decided == pytest.approx(sum(drift_outlook(p, 600).both), rel=1e-9)


def test_the_dice_do_what_the_distribution_says():
    p = drift.Population(9)
    runs = [drift_breed(p, drift_begin(p, seed), 19) for seed in range(12)]
    both = sum(drift.tally(p, run.history[-1]).both for run in runs) / len(runs)
    # Twelve runs' mean scatters by √(107·0.469·0.531)/√12 = 1.5 bottles; three times that.
    assert both == pytest.approx(107 * drift_outlook(p, 19).both[19], abs=4.5)
    ends = [drift.tally(p, drift_breed(p, run, 2_000).history[-1]) for run in runs]
    assert all(end.both == 0 for end in ends)
    taken = sum(end.taken for end in ends) / (12 * 107)
    assert taken == pytest.approx(0.5, abs=3 * 0.5 / math.sqrt(12 * 107))
    assert 107 * 2 * 16 == 3424


def test_a_run_is_the_same_in_one_go_or_in_steps_and_stops_when_all_is_decided():
    at_once = drift_breed(BURI, drift_begin(BURI, 1956), 25)
    stepped = drift_begin(BURI, 1956)
    for _ in range(25):
        stepped = drift_breed(BURI, stepped, 1)
    assert stepped == at_once and len(at_once.history) == 26
    over = drift_breed(BURI, at_once, drift.MOST_GENERATIONS)
    assert set(over.history[-1]) == {0, 32} and len(set(over.history[-2])) > 2
    assert drift_breed(BURI, over, 5) == over
    # A bottle once decided stays so.
    for bottle in zip(*over.history, strict=True):
        first = next(g for g, k in enumerate(bottle) if k in (0, 32))
        assert set(bottle[first:]) == {bottle[first]}


def test_the_flies_carry_the_bottle_s_copies():
    run = drift_begin(BURI, 1956)
    # As Buri began: every fly with one of each.
    assert drift.flies(BURI, run, 0) == (1,) * 16
    assert drift.flies(drift.Population(4, 0.75), drift_begin(drift.Population(4, 0.75), 1), 3) == (2, 2, 1, 1)
    for _ in range(12):
        run = drift_breed(BURI, run, 1)
        for bottle in (0, 50, 106):
            inside = drift.flies(BURI, run, bottle)
            assert len(inside) == 16 and sum(inside) == run.history[-1][bottle]


def test_the_share_is_taken_to_whole_copies_never_to_none_or_all():
    assert [drift.Population(n, x).start for n, x in ((16, 0.5), (16, 0.001), (16, 0.999), (2, 0.4))] == [16, 1, 31, 2]


def test_the_engine_refuses_what_no_bottle_can_be():
    for animals, share, words in (
        (1, 0.5, "2 to 100"),
        (101, 0.5, "2 to 100"),
        (9.5, 0.5, "2 to 100"),
        (16, 0.0, "between 0 and 1"),
        (16, math.nan, "between 0 and 1"),
    ):
        with pytest.raises(ValueError, match=words):
            drift.Population(animals, share)
    with pytest.raises(ValueError, match="32 bits"):
        drift_begin(BURI, 2**32)
    with pytest.raises(ValueError, match="go forward"):
        drift_breed(BURI, drift_begin(BURI, 1), -1)
    with pytest.raises(ValueError, match="one of the 107"):
        drift.flies(BURI, drift_begin(BURI, 1), 107)
    with pytest.raises(ValueError, match="0 to 2000"):
        drift_outlook(BURI, 2_001)


def test_the_six_checks_hold():
    found = results("drift")
    assert [r.key for r in found] == ["four", "spread", "buri", "fifth", "newcomer", "half"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("drift")}
    assert found["four"].expected == 87.5
    assert f"{found['spread'].measured:.4f}" == "0.1656"
    assert found["spread"].measured == pytest.approx(0.25 * (1 - (17 / 18) ** 19), rel=1e-9)
    assert f"{found['buri'].measured:.1f}" == "50.2" and found["buri"].expected == 49
    share = found["buri"].measured / 107
    assert f"{math.sqrt(107 * share * (1 - share)):.1f}" == "5.2"
    assert f"{100 * 2 * 5.2 / 49:.0f}" == "21"
    assert drift.Population(10, 0.2).start == 4 and drift.Population(50, 0.01).start == 1
    assert f"{found['newcomer'].measured:.1f}" == "196.7"
    assert f"{100 * found['newcomer'].deviation:.1f}" == "1.6"
    assert f"{found['half'].expected:.1f}" == "44.4" and f"{found['half'].measured:.1f}" == "42.7"
    assert f"{100 * found['half'].deviation:.1f}" == "3.7"
    assert 1.5 < found["half"].expected - found["half"].measured < 2
