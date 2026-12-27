"""The engine of the page on jet lag, against what its sentences state.

Every figure of the page's prose is asserted here: 5.9 days west and 8.7 east for six time zones; the turn at 8.8 hours, 19.9
days for nine and 13.2 for ten; 6.3 days either way for a clock of exactly 24 hours, 6.9 and 6.0 for the measured 24.18; the
drift, the speeds, the lag at home; the source's many cells; what others measured; the refusals, and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import jetlag as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import circadian_clock as engine
from staunlabor.domain.experiments import jetlag_figures

pytestmark = pytest.mark.unit

PAGE = engine.Clock()
#: Czeisler and others, Science 284, 2177 (1999): "the intrinsic period of the human circadian pacemaker averages 24.18 hours".
MEASURED_H = 24.18
#: Minutes a day after flights west and east, as Eastman and Burgess (PMC2829880) give them from Aschoff and others 1975.
TRAVELLERS = {"west": 92, "east": 57}
#: The fitted curve of St Hilaire and others 2012 (PMC3406389) for an hour of bright light: hours put back and forward.
LIGHT_H = {"back": 1.75, "forward": 0.45}


def days(clock: engine.Clock, zones: int) -> tuple[str, str]:
    shown = jetlag_figures(replace(clock, zones=zones))
    return f"{shown.east_days:.1f}", f"{shown.west_days:.1f}"


def test_six_time_zones_east_take_longer_than_west():
    assert days(PAGE, 6) == ("8.7", "5.9")


def test_a_clock_of_exactly_a_day_takes_as_long_either_way_and_the_measured_one_nearly():
    assert days(replace(PAGE, period_h=24.0), 6) == ("6.3", "6.3")
    assert days(replace(PAGE, period_h=MEASURED_H), 6) == ("6.9", "6.0")


def test_a_clock_that_runs_fast_finds_west_harder():
    shown = jetlag_figures(replace(PAGE, period_h=23.6))
    assert shown.turn_way == "west"
    assert (shown.west_days or 0) > (shown.east_days or 0)


def test_past_the_turn_the_clock_goes_the_long_way_and_nine_zones_take_longest():
    turn = jetlag_figures(PAGE).turn_h
    assert f"{turn:.1f}" == "8.8"
    assert (days(PAGE, 9)[0], days(PAGE, 10)[0]) == ("19.9", "13.2")
    east = [jetlag_figures(replace(PAGE, zones=z)) for z in range(13)]
    assert max(east, key=lambda f: f.east_days or 0) == east[9]
    assert [f.east_long for f in east] == [z > turn for z in range(13)]
    assert not any(f.west_long for f in east)
    assert engine.off_h(PAGE, 8, 60) == pytest.approx(0, abs=1e-5)
    assert engine.off_h(PAGE, 9, 60) == pytest.approx(24, abs=1e-4)


def test_twelve_time_zones_are_the_same_flight_either_way():
    shown = jetlag_figures(replace(PAGE, zones=12))
    assert shown.east_days == pytest.approx(shown.west_days)
    assert engine.off_h(PAGE, 12, 3) - engine.off_h(PAGE, -12, 3) == pytest.approx(24)


def test_on_the_turn_the_clock_stays_where_it_is():
    clock = engine.Clock(period_h=24.0, zones=12)
    shown = jetlag_figures(clock)
    assert (shown.east_days, shown.west_days, shown.turn_way) == (None, None, "both")
    assert engine.off_h(clock, 12, 21) == 12


def test_the_speeds_the_drift_and_the_lag_at_home():
    shown = jetlag_figures(PAGE)
    assert [f"{60 * v:.0f}" for v in (shown.drift_h, shown.forward_h, shown.back_h)] == ["29", "44", "103"]
    assert (f"{shown.forward_h:.1f}", f"{shown.back_h:.1f}", f"{shown.habit_h:.1f}") == ("0.7", "1.7", "1.6")
    rates = [engine.catching_h(PAGE, x / 100) for x in range(-1200, 1201)]
    assert max(rates) == pytest.approx(shown.forward_h, abs=1e-4)
    assert min(rates) == pytest.approx(-shown.back_h, abs=1e-4)
    assert engine.catching_h(PAGE, 0) == pytest.approx(0, abs=1e-12)
    assert engine.catching_h(PAGE, shown.turn_h) == pytest.approx(0, abs=1e-12)


@pytest.mark.parametrize("zones", [12, 9, 6, 2, -2, -6, -12])
def test_the_closed_form_obeys_the_equation(zones: int):
    for day in (0.3, 2.0, 7.0, 15.0):
        slope = (engine.off_h(PAGE, zones, day + 1e-4) - engine.off_h(PAGE, zones, day - 1e-4)) / 2e-4
        assert slope == pytest.approx(-engine.catching_h(PAGE, engine.off_h(PAGE, zones, day)), abs=1e-6)
    needed = engine.days_needed(PAGE, zones)
    assert needed is not None
    off = engine.off_h(PAGE, zones, needed)
    assert min(abs(off), abs(off - 24), abs(off + 24)) == pytest.approx(engine.NEAR_H)


def test_the_travellers_were_faster_than_the_model_but_as_uneven():
    minutes = {way: 60 * 5 / (engine.days_needed(PAGE, zones) or 1) for way, zones in (("west", -6), ("east", 6))}
    assert {way: f"{value:.0f}" for way, value in minutes.items()} == {"west": "51", "east": "34"}
    assert all(TRAVELLERS[way] > minutes[way] for way in minutes)
    assert minutes["west"] / minutes["east"] == pytest.approx(TRAVELLERS["west"] / TRAVELLERS["east"], rel=0.1)
    assert LIGHT_H["back"] > LIGHT_H["forward"]


def test_the_sources_many_cells_hang_less_at_the_turn():
    many = {zones: checks._crowd_days(zones) for zones in range(7, 13)}
    assert max(many, key=lambda zones: many[zones]) == 9
    assert f"{many[9]:.1f}" == "14.0"


def test_the_pull_is_the_sources_and_the_number_shrinks_to_a_third():
    drive = 3.5 * 3.8e-3 * 24 * 24 / (2 * math.pi)
    assert f"{drive:.2f}" == "1.22"
    habit = math.asin(jetlag_figures(PAGE).drift_h / PAGE.pull_h)
    assert f"{1 / (PAGE.pull_h * 2 * math.pi / 24 * math.cos(habit)):.1f}" == "3.4"
    assert f"{100 * math.exp(-1):.0f}" == "37"


def test_no_flight_and_one_hour_count_as_adjusted():
    assert days(PAGE, 0) == days(PAGE, 1) == ("0.0", "0.0")


@pytest.mark.parametrize(
    "change",
    [{"period_h": 23.5}, {"period_h": math.nan}, {"pull_h": 0.9}, {"pull_h": 3.1}, {"zones": 13}, {"zones": -1}],
)
def test_a_clock_out_of_bounds_is_refused(change: dict[str, float]):
    with pytest.raises(ValueError):
        replace(PAGE, **change)


def test_the_weakest_pull_still_holds_the_slowest_clock():
    slowest = engine.Clock(period_h=engine.PERIOD_H[1], pull_h=engine.PULL_H[0])
    assert engine.drift_h(slowest) < slowest.pull_h


def test_the_checks_hold():
    found = {r.key: r for r in results("jetlag")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    said = {"drift": "0.49", "turn": "8.84", "ratio": "1.48", "crowd": "8.70", "even": "6.35", "west": "5.88"}
    assert {key: f"{r.measured:.2f}" for key, r in found.items()} == said
    assert (f"{found['crowd'].expected:.2f}", f"{found['crowd'].expected:.1f}") == ("8.83", "8.8")
    logarithm = math.log(math.tan(math.pi / 4) / math.tan(math.pi / 24))
    assert (f"{logarithm:.2f}", f"{PAGE.pull_h * 2 * math.pi / 24:.3f}") == ("2.03", "0.319")
