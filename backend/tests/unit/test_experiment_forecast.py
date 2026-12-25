"""Fifty weathers for tomorrow: the engine against what its page states.

Every figure in the page's sentences is asserted here: the page's fifty runs, one mind until
the fourth day and thirty-five to fifteen after 8.75; the doubling in 2.0 days; four starts,
each twice as good as the one before, and what they buy; the ordered air; what 70 % came
to; the usual weather; the sources' own numbers; and the refusals.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ensemble_forecast as e
from staunlabor.domain.experiments import forecast_figures

pytestmark = pytest.mark.unit

PAGE = e.Outlook()
#: Zhang et al. 2019: ten times better starts buy the real forecast at most five days more, from about ten.
REAL_GAIN_DAYS = 5
REAL_LIMIT_DAYS = 10
#: NOAA/NESDIS, "How Reliable Are Weather Forecasts?": right in five days, in seven, in ten and more, per cent.
NOAA = {5: 90, 7: 80, 10: 50}


@pytest.fixture(scope="module")
def seen() -> e.Ensemble:
    return e.ensemble(PAGE)


def on(seen: e.Ensemble, day: float) -> e.ForecastFigures:
    return forecast_figures(PAGE, seen, day)


def test_the_page_s_fifty_agree_for_days_and_then_fall_apart(seen):
    assert (PAGE.error, PAGE.drive, e.MEMBERS, e.SITES, e.DAYS) == (10.0, 8.0, 50, 40, 15)
    assert on(seen, 1).wet_runs == 50 and on(seen, 1).rained
    for day in (2, 3, 4):
        assert on(seen, day).wet_runs == 0 and not on(seen, day).rained
    late = on(seen, 8.75)
    assert late.wet_runs == 35 and late.wet_percent == 70 and late.rained
    # Two days on, the same share and no rain: 70 % is no promise.
    assert on(seen, 10.5).wet_runs == 35 and not on(seen, 10.5).rained
    assert on(seen, 0).sees_days == 4.75
    assert f"{on(seen, 10).spread_percent:.0f}" == "87" and f"{on(seen, 15).spread_percent:.0f}" == "95"


def test_an_error_doubles_in_two_days_and_from_a_tenth_to_a_half_takes_four_and_three_quarters():
    doubling = e.climate(8.0).doubling_days
    assert doubling and f"{doubling:.2f}" == "2.05"
    assert f"{math.log2(50 / 10):.2f}" == "2.32" and f"{doubling * math.log2(50 / 10):.2f}" == "4.75"
    assert (e.SPIN / e.STEPS_A_DAY, e.LONG / e.STEPS_A_DAY) == (90, 1000)
    # Ten times as good a start.
    assert f"{doubling * math.log2(10):.1f}" == "6.8" and doubling * math.log2(10) > REAL_GAIN_DAYS
    assert REAL_LIMIT_DAYS == 10 and list(NOAA.values()) == [90, 80, 50]


def test_each_start_twice_as_good_buys_about_two_days():
    lines = e.growth()
    assert [line.error for line in lines] == [20.0, 10.0, 5.0, 2.5]
    assert [line.sees_days for line in lines] == [2.5, 4.5, 7.0, 8.75]
    gains = [b.sees_days - a.sees_days for a, b in itertools.pairwise(lines) if a.sees_days and b.sees_days]
    assert all(1.75 <= gain <= 2.5 for gain in gains) and sum(gains) / 3 == pytest.approx(2.05, abs=0.05)
    # At the end hardly anything of the start is left, but for the best.
    assert all(line.spread_percent[-1] > 84 for line in lines)
    # From the page's error, two weeks on, nearly the usual swing.
    assert lines[1].spread_percent[14 * e.STEPS_A_DAY] > 90


def test_in_the_ordered_air_the_runs_stay_together():
    calm = e.climate(4.0)
    assert calm.doubling_days is None and f"{calm.wet_percent:.0f}" == "7"
    outlook = replace(PAGE, drive=4.0)
    far = forecast_figures(outlook, e.ensemble(outlook), 15)
    assert far.sees_days is None and far.spread_percent < 20
    assert e.climate(3.0).doubling_days is None and e.climate(3.0).wet_percent == 0
    stirred = e.climate(4.5).doubling_days
    assert stirred and stirred > 15


def test_it_rains_a_third_of_the_time_and_seventy_per_cent_came_to_sixty_seven():
    assert f"{e.climate(8.0).wet_percent:.0f}" == "33"
    groups = e.told()
    assert len(groups) == 10 and sum(g.count for g in groups) == e.TOLD_STARTS * e.SITES == 2400
    assert groups[7].count == 112
    assert f"{groups[7].said_percent:.0f}" == "74" and f"{groups[7].came_percent:.0f}" == "67"
    # Everywhere what was said is about what came.
    assert all(abs(g.said_percent - g.came_percent) < 8 for g in groups)


def test_nature_is_one_run_among_the_others():
    # Measured as nature plus an error, the runs as the measurement plus another: how often nature lies above
    # the middle of the fifty is even.
    above = 0
    for seed in range(1, 31):
        seen = e.ensemble(replace(PAGE, seed=seed))
        above += seen.nature[-1] > sorted(run for run in seen.runs[-1])[25]
    assert 7 <= above <= 23


def test_a_day_is_taken_to_six_hours_and_kept_within_the_fifteen(seen):
    assert on(seen, 8.7) == on(seen, 8.75) and on(seen, 99) == on(seen, 15) and on(seen, -1) == on(seen, 0)


def test_an_outlook_out_of_bounds_is_refused():
    for change in ({"error": 0.5}, {"error": 31.0}, {"drive": 2.9}, {"drive": 10.5}, {"seed": 0}, {"seed": 1000}):
        with pytest.raises(ValueError, match=" is "):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="the drive"):
        e.Outlook(drive=math.nan)


def test_every_check_case_agrees():
    found = {r.key: r for r in results("forecast")}
    assert set(found) == {"doubling", "harder", "usual", "balance", "share", "seventy"}
    assert [k for k, r in found.items() if r.derived] == ["balance", "seventy"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    says = {k: (f"{r.expected:.2f}", f"{r.measured:.2f}") for k, r in found.items()}
    assert says["doubling"] == ("2.10", "2.05") and says["harder"] == ("1.50", "1.53")
    assert says["usual"] == ("3.60", "3.64") and says["balance"] == ("4.37", "4.37")
    assert f"{e.climate(10.0).mean:.2f}" == "2.57"
    assert says["share"] == ("60.00", "60.00") and says["seventy"] == ("73.79", "66.96")
