"""The flash that lags: every figure its page states, the three explanations worked out by hand and by summing, the
staircase with a model that answers, and what the engine refuses."""

from __future__ import annotations

import itertools
import math
import statistics

import pytest

from staunlabor.domain.checks import flashlag as checks
from staunlabor.domain.experiments import flash_lag as engine

PAGE = engine.Pass()

#: How many people looked: Eagleman and Sejnowski (2000), "Five participants" (p. 2036) and "n = 6" for the turn that comes
#: late (figure 2); Wang, Reynaud and Hess (2021), "11 controls with normal vision".
RING_PEOPLE, LATE_TURN_PEOPLE, BARS_PEOPLE = 5, 6, 11
#: M. Subramaniyan and others (PLoS ONE 8, 2013, e58788), introduction: "Visual signals, for example, can take more than
#: 100 ms to reach higher order cortical areas in primates".
HIGHER_STAGES_MS = 100


def _all(after: str, change_ms: float = 0.0, lag_ms: float = 40.0) -> tuple[float, float, float]:
    e = engine.expected(engine.Pass(after=after, change_ms=change_ms, lag_ms=lag_ms))
    return e.foreseen, e.sooner, e.averaged


def test_all_three_explanations_say_the_lag_for_a_bar_that_goes_on():
    assert _all("on") == (40.0, 40.0, 40.0)
    assert _all("on", lag_ms=69.0) == (69.0, 69.0, 69.0)


def test_only_the_foreseen_place_ignores_what_comes_after_the_flash():
    assert _all("stops") == (40.0, 0.0, 0.0)
    assert _all("turns") == (40.0, -40.0, -40.0)


def test_only_the_averaging_has_a_lag_for_a_bar_that_begins_with_the_flash():
    assert _all("starts") == (0.0, 0.0, 40.0)


@pytest.mark.parametrize("after", engine.AFTERS)
@pytest.mark.parametrize("change_ms", [0.0, 10.0, 26.0, 60.0, 80.0, 150.0])
def test_the_averaging_is_the_mean_of_the_places_in_its_window(after, change_ms):
    p = engine.Pass(after=after, change_ms=change_ms)
    window, n = 80.0, 80_000
    summed = sum(engine.way_ms(p, window * (k + 0.5) / n) or 0.0 for k in range(n)) / n
    assert engine.expected(p).averaged == pytest.approx(summed, abs=1e-5)


def test_a_change_after_the_window_is_no_change():
    for after in ("stops", "turns"):
        assert _all(after, 80.0) == (40.0, 40.0, 40.0)


def test_a_turn_after_23_ms_leaves_the_averaging_level_near_the_26_measured():
    level = engine.figures(PAGE).level_ms
    assert level == pytest.approx(23.4, abs=0.05)
    assert _all("turns", level)[2] == pytest.approx(0.0, abs=1e-9)
    assert engine.figures(PAGE).window_ms == 80.0


def test_the_measured_figures_in_time():
    assert engine.measured_ms("on") == pytest.approx(15.0, abs=0.05)
    assert engine.measured_ms("stops") == pytest.approx(-1.0, abs=0.01)
    assert engine.measured_ms("turns") == pytest.approx(-18.0, abs=0.05)
    assert engine.measured_ms("starts") is None
    # The slower ring: 3.3° at 180° a second.
    slower_ms = 1000 * 3.3 / 180
    assert slower_ms == pytest.approx(18.3, abs=0.05)
    assert engine.SEEN_LAGS_MS == (15.0, 60.0, 68.9)


def test_the_sources_counts_of_people_are_the_pages():
    assert (RING_PEOPLE, LATE_TURN_PEOPLE, BARS_PEOPLE) == (5, 6, 11)


def test_the_page_starts_with_a_lead_of_1_6_percent_of_the_picture():
    f = engine.figures(PAGE)
    assert (f.foreseen_pct, f.sooner_pct, f.averaged_pct) == pytest.approx((1.6, 1.6, 1.6))
    assert f.behind_level == pytest.approx(0.841, abs=5e-4)


def test_the_way_doubles_with_the_speed_and_the_time_does_not():
    slow, fast = (engine.figures(engine.Pass(speed_pct_s=v)) for v in (20.0, 40.0))
    assert fast.averaged_pct == pytest.approx(2 * slow.averaged_pct)
    assert fast.expected == slow.expected


def test_a_car_at_70_goes_almost_two_metres_in_a_tenth_of_a_second():
    metres = 70 / 3.6 * HIGHER_STAGES_MS / 1000
    assert metres == pytest.approx(1.94, abs=0.005)


def test_the_scatter_is_the_monkeys():
    # 65 of 100 "behind" for level bars, 0.31° ahead for a balance, at 20° a second.
    spread = 1000 * 0.31 / 20 / statistics.NormalDist().inv_cdf(0.65)
    assert spread == pytest.approx(40.2, abs=0.05)
    assert PAGE.scatter_ms == 40.0


def test_the_flash_is_called_behind_half_the_time_where_its_lead_is_the_lag():
    assert engine.chance_behind(40.0, 40.0, 40.0) == 0.5


def test_the_staircase_steps_40_until_it_turns_and_20_from_then_on():
    c = engine.course([True, True, True, False, True])
    assert c.leads_ms == (0.0, 40.0, 80.0, 120.0, 100.0)
    assert c.turns_ms == (120.0, 100.0)
    assert c.next_ms == 120.0
    assert c.found_ms is None


def test_the_staircase_ends_at_the_eighth_turn_with_the_mean_of_the_last_six():
    said = [True, True, False, True, False, True, False, True, False, True]
    c = engine.course(said)
    assert len(c.turns_ms) == 8 and len(c.leads_ms) == 10
    assert c.found_ms == pytest.approx(sum(c.turns_ms[-6:]) / 6)
    with pytest.raises(ValueError, match="ended"):
        engine.course([*said, True])


def test_a_staircase_that_never_turns_stays_at_its_end():
    assert engine.course([True] * 20).next_ms == 200.0
    assert engine.course([False] * 20).next_ms == -160.0


@pytest.mark.parametrize("lag", [-40.0, 0.0, 40.0, 69.0])
def test_a_run_takes_some_15_answers_and_two_of_three_come_within_15_ms(lag):
    runs = [engine.course(engine.answers(lag, 40.0, seed)) for seed in range(600)]
    found = [r.found_ms for r in runs if r.found_ms is not None]
    assert len(found) == 600
    assert statistics.mean(len(r.leads_ms) for r in runs) == pytest.approx(15, abs=0.6)
    assert statistics.mean(found) == pytest.approx(lag, abs=2.0)
    assert statistics.pstdev(found) == pytest.approx(engine.RUN_SCATTER_MS, abs=1.2)
    assert sum(abs(f - lag) <= engine.RUN_SCATTER_MS for f in found) / 600 == pytest.approx(2 / 3, abs=0.06)


def test_the_scatter_of_one_run_is_the_pages():
    assert engine.RUN_SCATTER_MS == 15.0


def test_two_results_may_differ_by_more_than_20_ms():
    assert math.sqrt(2) * engine.RUN_SCATTER_MS > 20


def test_a_screen_with_60_pictures_a_second_shows_the_flash_in_one_of_17_ms():
    picture = 1000 / 60
    assert picture == pytest.approx(17, abs=0.5)
    assert picture > engine.FLASH_MS


def test_no_second_holds_more_than_one_flash_and_the_bar_stays_in_the_picture():
    assert engine.LEAD_IN_MS >= 1000
    v = engine.SPEEDS[1] / 1000
    assert 50 - engine.OFF_MIDDLE - v * engine.LEAD_IN_MS >= 5
    assert 50 + engine.OFF_MIDDLE + v * engine.AFTER_MS <= 95


def test_the_flash_changes_its_place_by_up_to_5_percent():
    places = [engine.off_middle_pct(k) for k in range(40)]
    assert places[0] == -5.0
    assert all(-5 <= place < 5 for place in places)
    assert min(abs(a - b) for a, b in itertools.pairwise(places)) > 3
    with pytest.raises(ValueError):
        engine.off_middle_pct(-1)


@pytest.mark.parametrize(
    "bad",
    [
        {"after": "jumps"},
        {"speed_pct_s": 41.0},
        {"speed_pct_s": math.nan},
        {"lag_ms": -1.0},
        {"change_ms": 201.0},
        {"scatter_ms": 4.0},
    ],
)
def test_it_refuses_what_it_does_not_model(bad):
    with pytest.raises(ValueError):
        engine.Pass(**bad)


def test_a_time_and_a_case_must_be_real():
    with pytest.raises(ValueError):
        engine.way_ms(PAGE, math.inf)
    with pytest.raises(ValueError):
        engine.measured_ms("jumps")


def test_a_bar_that_begins_with_the_flash_is_not_there_before():
    assert engine.way_ms(engine.Pass(after="starts"), -1.0) is None


@pytest.mark.parametrize("case", checks.CASES, ids=lambda c: c.key)
def test_every_check_holds(case):
    expected, measured = case.expected(), case.measured()
    off = abs(measured - expected) / abs(expected) if expected else abs(measured)
    assert off <= case.tolerance


def test_there_are_six_checks():
    assert len(checks.CASES) == 6
