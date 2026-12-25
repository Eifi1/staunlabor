"""The engine of how fast one forgets, against the measurements its page tells of.

Every figure in the page's sentences is asserted here: Ebbinghaus's savings and his formula beside them, half gone in an hour;
the page's start, 12 facts of 32 where 17 are possible; the best gap that grows with the delay, 5, 13, 17 and 24 days, beside the
measured ones; the week in which no gap is ahead; half gone after 36 days or 76; and where the surface misses the measurement.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import forgetting as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import forgetting_curve as engine
from staunlabor.domain.experiments import forgetting_figures

pytestmark = pytest.mark.unit

PAGE = engine.Plan()
#: Cepeda et al. 2008: "The 7-, 35-, 70-, and 350-day RIs yielded 10, 59, 111, and 77% improvement in recall for the optimal gap".
GAINS = {7: 10, 35: 59, 70: 111, 350: 77}
#: Murre and Dros 2015: Dros's saving after 31 days, "corrected for this steady increase" of his learning time over the 75 days.
DROS_CORRECTED = 0.137


def _facts(share: float) -> int:
    return math.floor(engine.FACTS * share + 0.5)


def test_an_hour_after_learning_more_than_half_is_gone_and_then_it_slows():
    hours = (0.0, 1 / 3, 1.0, 9.0, 24.0, 144.0, 744.0)
    assert [f"{100 * engine.saved(h):.0f}" for h in hours] == ["100", "56", "47", "34", "30", "25", "21"]
    # Ebbinghaus's own savings after 1 hour, 1 day and 31 days.
    assert [row[1] for row in engine.SAVINGS if row[0] in (1.0, 24.0, 744.0)] == [0.442, 0.337, 0.211]


def test_ebbinghaus_s_formula_stays_within_3_3_points_of_his_own_savings_and_misses_dros_by_17():
    def worst(person: int) -> float:
        return max(100 * abs(row[person] - engine.saved(row[0])) for row in engine.SAVINGS)

    assert f"{worst(1):.1f}" == "3.3"
    assert f"{worst(4):.0f}" == "17"
    assert engine.SAVINGS[-1][4] == 0.041
    # Corrected for his growing learning time some 14 %, still below the three others.
    assert f"{100 * DROS_CORRECTED:.0f}" == "14"
    assert min(engine.SAVINGS[-1][1:4]) > DROS_CORRECTED


def test_the_page_starts_at_12_facts_where_10_stay_without_a_gap_and_17_at_best():
    f = forgetting_figures(PAGE)
    assert (PAGE.gap_d, PAGE.delay_d, PAGE.after_h, engine.FACTS) == (1.0, 70.0, 1.0, 32)
    assert [_facts(share) for share in (f.recall, f.recall_none, f.recall_best)] == [12, 10, 17]
    assert f"{f.best_d:.0f}" == "17"


@pytest.mark.parametrize(("delay", "best", "measured"), [(7, "5", 3), (35, "13", 8), (70, "17", 12), (350, "24", 27)])
def test_the_best_gap_grows_with_the_delay(delay: int, best: str, measured: int):
    found = engine.best_gap(delay)
    assert f"{found:.0f}" == best
    assert (delay, measured) in engine.MEASURED_BEST_D
    # No gap in steps of a tenth of a day does better.
    assert engine.recall(found, delay) >= max(engine.recall(g / 10, delay) for g in range(1051))


def test_the_best_gap_s_share_of_the_delay_shrinks_from_about_70_to_7_per_cent():
    assert f"{100 * engine.best_gap(7) / 7:.0f}" == "71"
    assert f"{100 * engine.best_gap(350) / 350:.0f}" == "7"


def test_too_late_costs_less_than_too_early():
    # A test after 70 days: a gap 16 days short of the best against one 16 days beyond it.
    best = engine.best_gap(70)
    top = engine.recall(best, 70)
    assert top - engine.recall(best - 16, 70) > 5 * (top - engine.recall(best + 16, 70))


def test_without_a_gap_one_is_ahead_for_a_week_and_then_behind():
    day = engine.overtakes(24.0)
    assert day is not None and f"{day:.0f}" == "7"
    assert engine.recall(0.0, day - 1) > engine.recall(24.0, day - 1)
    assert engine.recall(0.0, day + 1) < engine.recall(24.0, day + 1)
    assert engine.overtakes(0.0) is None
    assert f"{100 * engine.fresh(24.0):.0f}" == "92" and engine.fresh(0.0) == 1.0
    assert [f"{engine.rate(g):.2f}" for g in (0.0, 24.0)] == ["2.10", "1.01"]


def test_half_is_gone_after_36_days_without_a_gap_and_after_76_with_24_days():
    f = forgetting_figures(engine.Plan(gap_d=24.0))
    assert [f"{d:.0f}" for d in (f.half_none_d, f.half_d)] == ["36", "76"]
    for gap in (0.0, 24.0, 105.0):
        assert engine.recall(gap, engine.half_life(gap)) == pytest.approx(0.5)


def test_after_350_days_the_surface_makes_far_more_of_the_gap_than_was_measured():
    f = forgetting_figures(engine.Plan(delay_d=350.0))
    assert f"{f.recall_best / f.recall_none:.0f}" == "5"
    assert [f"{100 * v:.0f}" for v in (f.recall_none, f.recall_best)] == ["4", "19"]
    assert GAINS[350] == 77
    # And too little after 70 days: 73 % more, measured 111 %.
    assert f"{100 * (engine.recall(engine.best_gap(70), 70) / engine.recall(0, 70) - 1):.0f}" == "73"
    assert GAINS[70] == 111


@pytest.mark.parametrize("gap", [0.0, 1.0, 24.0, 105.0])
def test_more_is_forgotten_every_day(gap: float):
    shares = [engine.recall(gap, day) for day in range(351)]
    assert all(later < earlier for earlier, later in itertools.pairwise(shares))
    assert 0 < shares[-1] < shares[0] <= 1


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"gap_d": -1.0}, "0 to 105 days"),
        ({"gap_d": math.nan}, "0 to 105 days"),
        ({"delay_d": 351.0}, "7 to 350 days"),
        ({"delay_d": 6.0}, "7 to 350 days"),
        ({"after_h": 745.0}, "31 days ago"),
        ({"after_h": math.nan}, "31 days ago"),
    ],
)
def test_it_refuses_what_was_not_measured(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        forgetting_figures(engine.Plan(**change))


def test_a_day_before_the_repeat_is_refused():
    with pytest.raises(ValueError, match="naught or more"):
        engine.recall(1.0, -1.0)


def test_forgetting_is_slowest_after_about_a_month_and_never_starts_below_76_per_cent():
    slowest = min(range(106), key=engine.rate)
    assert slowest == 31
    assert engine.FLOOR == 0.76 and all(engine.fresh(g) > 0.76 for g in range(106))


def test_the_measured_best_gaps_are_43_per_cent_of_a_week_and_8_of_350_days():
    first, *_, last = engine.MEASURED_BEST_D
    assert [f"{100 * gap / delay:.0f}" for delay, gap in (first, last)] == ["43", "8"]


def test_with_the_test_day_fixed_30_days_after_learning_the_last_moment_wins():
    assert max(range(31), key=lambda gap: engine.recall(gap, 30 - gap)) == 30


def test_the_examples_steps_give_the_figures_they_name():
    assert f"{engine.fresh(1.0):.3f} {engine.rate(1.0):.2f} {engine.SCALE * 70 + 1:.2f}" == "0.996 1.70 1.77"
    assert f"{engine.fresh(24.0):.3f} {engine.rate(24.0):.3f} {engine.rate(0.0):.3f}" == "0.920 1.005 2.097"
    assert f"{2 ** (1 / engine.rate(0.0)):.3f}" == "1.392"
    # Ebbinghaus's logarithm is the common one: the natural one would leave 8.7 % after 31 days.
    assert f"{100 * engine.K / (math.log(44641) ** engine.POWER + engine.K):.1f}" == "8.7"


def test_the_checks_hold():
    found = {r.key: r for r in results("forgetting")}
    assert list(found) == [case.key for case in checks.CASES]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["by_hand", "crossing", "half_gone"]
    assert f"{found['ridge'].measured:.1f}" == "23.6"
    assert f"{found['by_hand'].measured:.3f}" == "0.377"
    assert f"{found['crossing'].measured:.1f}" == "7.3"
    assert f"{found['half_gone'].measured:.1f}" == "35.6"
