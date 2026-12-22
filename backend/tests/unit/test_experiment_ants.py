"""The ants on two bridges' engine against the experiments its page states.

Every figure in the page's catalogue sentences is asserted here: Goss et al.'s
bridge, 12.5 and 25 cm, ``r`` 2, an ant's 2 cm/s, 6.25 and 12.5 s over the
branches, the long branch's first ants 6.25 s behind, by then 10 marks against
2 at the food's end and 65 % for the short branch there; the choice with ``k`` 20
and ``n`` 2, a half at equal marks, 79.0 % at the page's 77 and 30 marks after
a minute; the page's run, one ant a second, 3594 crossings, 70.8 % on the short
branch in the first minute, 88.4 % in the second and from then on four fifths
or more, 99.9 % in the last ten; its hundred runs, 67 at 80–100 %, 30 at
0–20 %, 69 won, against Goss et al.'s 13 of 14 (93 and 7 %) and what 14 runs
leave open; the second run settling on the long branch; equal branches each
won in 50 runs; ``n`` 1 settling none, 80 runs at 40–60 %; ``n`` 4 66 runs;
10, 120 and 240 ants a minute, 46, 72 and 77 runs, a 37.5 cm branch 74;
69 % at a share of 0.6 with many marks; the short branch put in after 30
minutes, 3576 marks on the long one, one ant in 32,300, all hundred runs below
a fifth against Goss et al.'s 8, 6, 2, 2 of 18; the marks the page shows
counted from the log; the generator; the refusals; and the checks' figures
held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ant_bridge, ants_figures

pytestmark = pytest.mark.unit

A = ant_bridge
PAGE = A.Bridge()
EQUAL = A.Bridge(long_cm=A.SHORT_CM)


@pytest.fixture(scope="module")
def page_run() -> A.AntRun:
    return A.run(PAGE)


@pytest.fixture(scope="module")
def page_many() -> A.Many:
    return A.many(PAGE)


def test_goss_s_bridge_is_12_5_and_25_cm_crossed_at_2_cm_a_second():
    assert (A.SHORT_CM, PAGE.long_cm, A.GOSS_RATIO, A.SPEED_CM_S) == (12.5, 25.0, 2.0, 2.0)
    assert A.ratio(PAGE) == A.GOSS_RATIO
    f = ants_figures(PAGE)
    assert (f.short_s, f.long_s, f.lead_s) == (6.25, 12.5, 6.25)
    assert A.crossing_ticks(A.SHORT_CM) == 25 and A.crossing_ticks(PAGE.long_cm) == 50
    assert A.TICK_S * A.TICKS_PER_MIN == 60
    # One ant a second: every fourth tick.
    assert [A.departure_tick(i, PAGE.ants_per_min) for i in range(4)] == [0, 4, 8, 12]
    assert (PAGE.exponent, PAGE.late, PAGE.seed) == (2, False, 1989)


def test_the_choice_is_deneubourg_s_with_k_20_and_n_2():
    assert (A.THRESHOLD, A.EXHIBIT_EXPONENT, A.EXPONENTS) == (20.0, 2, (1, 2, 4))
    assert A.choice(0.0, 0.0) == 0.5 and A.choice(35.0, 35.0, 4) == 0.5
    assert A.choice(77.0, 30.0) == 97.0**2 / (97.0**2 + 50.0**2)
    assert f"{100 * A.choice(77.0, 30.0):.1f}" == "79.0"
    assert A.choice(30.0, 77.0) == pytest.approx(1 - A.choice(77.0, 30.0), rel=1e-15)
    # Linear: the chance is the share of k + marks; steeper with n.
    assert A.choice(60.0, 20.0, 1) == 80 / 120
    assert A.choice(60.0, 20.0, 1) < A.choice(60.0, 20.0, 2) < A.choice(60.0, 20.0, 4)
    # Many marks: only the share x counts, x² / (x² + (1 − x)²), 69 % at 0.6; linear, the share itself.
    assert A.choice(0.6e9, 0.4e9) == pytest.approx(0.36 / 0.52, rel=1e-7) and f"{100 * 0.36 / 0.52:.0f}" == "69"
    assert A.choice(0.6e9, 0.4e9, 1) == pytest.approx(0.6, rel=1e-7)


def test_the_page_s_run_settles_on_the_short_branch_from_its_second_minute(page_run: A.AntRun):
    r = page_run
    assert r.minutes == 30 and len(r.log) == 3594 and sum(r.total) == 3594
    first, second = r.short[0] / r.total[0], r.short[1] / r.total[1]
    assert f"{100 * first:.1f}" == "70.8" and f"{100 * second:.1f}" == "88.4"
    assert all(s >= A.DECIDED * n for s, n in zip(r.short[1:], r.total[1:], strict=True))
    f = ants_figures(PAGE, r)
    assert f.decided_min == 1 and f.short_wins and f.crossings == 3594
    assert f"{100 * f.share:.1f}" == "99.9"


def test_the_first_ants_at_the_food_come_by_the_short_branch_6_25_s_before_the_long_one_s(page_run: A.AntRun):
    at_food = [(t, branch) for t, fork, branch in page_run.log if fork == A.FOOD]
    first_short = min(t for t, b in at_food if b == A.SHORT) if at_food[0][1] == A.SHORT else None
    assert page_run.log[0] == (0, A.NEST, A.SHORT)
    assert first_short == 25, "the first ant over the short branch turns at the food after 6.25 s"
    went_long = min(t for t, fork, b in page_run.log if fork == A.NEST and b == A.LONG)
    assert went_long == 16 and min(t for t, b in at_food if t >= went_long + 50) == 66
    # Before the first ant over the long branch arrives, the food's end of the short branch holds 10 marks, the
    # long one's 2 (of ants turning back onto it): 65 % for the short there, 57 % at the nest's fork.
    nest, food = A.marks_at(page_run, went_long + 49)
    assert (nest, food) == ((12.0, 8.0), (10.0, 2.0))
    assert f"{100 * A.choice(*food):.0f}" == "65" and f"{100 * A.choice(*nest):.0f}" == "57"


def test_the_marks_the_page_shows_are_counted_from_the_log(page_run: A.AntRun):
    assert A.marks_at(page_run, 240) == ((77.0, 30.0), (76.0, 30.0))
    assert A.marks_at(page_run, page_run.minutes * A.TICKS_PER_MIN - 1) == page_run.marks
    assert A.marks_at(page_run, 0) == ((1.0, 0.0), (0.0, 0.0))
    nest, food = page_run.marks
    assert nest == food == (3517.0, 71.0), "every crossing marks both ends, but for the ants still on the way"


def test_a_hundred_runs_settle_67_on_the_short_branch_against_goss_s_13_of_14(page_many: A.Many):
    m = page_many
    assert m.bins == (30, 0, 3, 0, 67) and m.wins == 69 and sum(m.bins) == A.RUNS
    assert A.GOSS_BINS == (0, 0, 0, 1, 13) and sum(A.GOSS_BINS) == 14
    assert f"{100 * 13 / 14:.0f}" == "93" and f"{100 * 1 / 14:.0f}" == "7"
    assert f"{100 * (1 - 0.67 / (13 / 14)):.0f}" == "28"
    # What 14 runs leave open: 13 of 14 at a true share of 66.13 % is the 2.5 % tail (Clopper–Pearson).
    lowest = 0.6613
    tail = sum(math.comb(14, k) * lowest**k * (1 - lowest) ** (14 - k) for k in (13, 14))
    assert tail == pytest.approx(0.025, abs=2e-4) and lowest < 0.67


def test_chance_can_still_settle_a_run_on_the_long_branch():
    second = A.run(A.Bridge(seed=A.EXHIBIT_SEED + 1))
    assert A.share(second) < 1 - A.DECIDED and A.decided_min(second) is not None


def test_equal_branches_are_each_taken_in_half_the_runs():
    m = A.many(EQUAL)
    assert m.wins == 50 and m.bins == (48, 2, 1, 1, 48)
    assert ants_figures(EQUAL).lead_s == 0.0


def test_a_linear_choice_settles_no_run_and_a_steeper_one_no_better():
    linear = A.many(A.Bridge(long_cm=A.SHORT_CM, exponent=1))
    assert linear.bins == (0, 12, 80, 8, 0)
    assert ants_figures(A.Bridge(exponent=1)).decided_min is None
    assert A.many(A.Bridge(exponent=4)).bins[-1] == 66


def test_more_ants_and_a_longer_branch_favour_the_short_one():
    assert A.many(A.Bridge(ants_per_min=10.0)).bins[-1] == 46
    assert A.many(A.Bridge(ants_per_min=120.0)).bins[-1] == 72
    assert A.many(A.Bridge(ants_per_min=240.0)).bins[-1] == 77
    assert A.many(A.Bridge(long_cm=37.5)).bins[-1] == 74
    assert A.ratio(A.Bridge(long_cm=37.5)) == 3.0


def test_a_short_branch_put_in_after_30_minutes_draws_one_ant_in_32300():
    late = A.Bridge(late=True)
    r = A.run(late)
    assert r.minutes == 60 and A.run_minutes(late) == 60
    assert all(b == A.LONG for t, _, b in r.log if t < 30 * A.TICKS_PER_MIN)
    (_, long_marks), _ = A.marks_at(r, 30 * A.TICKS_PER_MIN)
    assert long_marks - 1 == 3576, "the 1800 ants that left and the 1776 back, before the first offered"
    assert r.late_chance == 20.0**2 / (20.0**2 + 3596.0**2)
    assert f"{1 / r.late_chance:,.0f}" == "32,329" and f"{r.late_chance:.2e}" == "3.09e-05"
    assert A.share(r) == 0.0 and not ants_figures(late, r).short_wins
    assert A.many(late).bins == (100, 0, 0, 0, 0)
    assert A.GOSS_LATE_BINS == (8, 6, 2, 2, 0) and sum(A.GOSS_LATE_BINS) == 18
    assert [f"{100 * k / 18:.0f}" for k in A.GOSS_LATE_BINS[:4]] == ["44", "33", "11", "11"]
    assert sum(A.GOSS_LATE_BINS[:2]) == 14 and A.GOSS_LATE_BINS[-1] == 0, "14 of 18 below 40 %, none above 80 %"
    assert ants_figures(PAGE).late_chance is None


def test_the_generator_is_mulberry32_and_the_bins_are_fifths():
    colony = A._Colony(bridge=PAGE, ticks=(25, 50), opens=0, state=1989)
    draws = [colony.draw() for _ in range(3)]
    assert all(0 <= u < 1 for u in draws) and len(set(draws)) == 3
    assert [A.bin_of(s) for s in (0.0, 0.19, 0.2, 0.6, 0.99, 1.0)] == [0, 0, 1, 3, 4, 4]
    many = A.many(PAGE, runs=3)
    assert many.bins == tuple(
        sum(1 for j in range(3) if A.bin_of(A.share(A.run(A.Bridge(seed=1989 + j)))) == k) for k in range(5)
    )


def test_the_engine_refuses_what_it_does_not_model():
    with pytest.raises(ValueError, match=r"12\.5 to 50 cm in half centimetres"):
        A.Bridge(long_cm=12.0)
    with pytest.raises(ValueError, match="in half centimetres"):
        A.Bridge(long_cm=20.3)
    with pytest.raises(ValueError, match="in half centimetres"):
        A.Bridge(long_cm=math.nan)
    with pytest.raises(ValueError, match="1 to 600 ants"):
        A.Bridge(ants_per_min=0.5)
    with pytest.raises(ValueError, match="exponent n is a whole number from 1 to 4"):
        A.Bridge(exponent=5)
    with pytest.raises(ValueError, match="exponent n"):
        A.Bridge(exponent=True)
    with pytest.raises(ValueError, match="from the start or comes late"):
        A.Bridge(late=1)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="a seed is a whole number"):
        A.Bridge(seed=-1)
    with pytest.raises(ValueError, match="naught or more"):
        A.choice(-1.0, 0.0)
    with pytest.raises(ValueError, match="exponent n"):
        A.choice(1.0, 1.0, 0)
    with pytest.raises(ValueError, match="whole tick"):
        A.marks_at(A.run(PAGE), -1)
    with pytest.raises(ValueError, match="1 to 1000 runs"):
        A.many(PAGE, runs=0)


def test_the_five_checks_hold_and_their_words_figures():
    found = {r.key: r for r in results("ants")}
    assert list(found) == ["choice", "equal", "goss", "linear", "trapped"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{found['choice'].expected:.3f}" == "0.790" and found["choice"].deviation == 0
    assert found["equal"].measured == 0.5 and found["equal"].tolerance == 0.2
    assert f"{found['goss'].expected:.3f}" == "0.929" and found["goss"].measured == 0.67
    assert f"{100 * found['goss'].deviation:.1f}" == "27.8" and f"{100 * found['goss'].tolerance:.1f}" == "28.8"
    assert found["linear"].measured == 0.0
    assert f"{found['trapped'].expected:.3e}" == "3.093e-05" and found["trapped"].deviation == 0
    assert [r.derived for r in found.values()] == [False, False, False, False, True]
