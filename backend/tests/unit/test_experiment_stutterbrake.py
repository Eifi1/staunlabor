"""Braking without a skid (the page ``stutterbrake``): every figure the page's prose states, the wheel's runaway, the grip's
shares, the step's size, the refusals and the checks."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.stutterbrake import CASES
from staunlabor.domain.experiments import abs_brake as e
from staunlabor.domain.experiments import braking_distance

PAGE = e.Drive()
STRAIGHT = replace(PAGE, steer_deg=0.0)


def test_the_page_opens_with_one_car_in_the_obstacle_and_one_beside_it():
    shown = e.figures(PAGE)
    assert (shown.locked.outcome, shown.antilock.outcome) == ("hits", "passes")
    assert round(shown.locked.side_m, 1) == 0.7
    assert round(shown.antilock.side_m, 1) == 2.5
    assert round(shown.locked.reach_kmh, 1) == 37.7
    assert round(shown.antilock.reach_kmh, 1) == 39.2
    assert round(shown.locked.stop_m, 1) == 30.8
    assert round(shown.antilock.stop_m, 1) == 31.0


def test_the_wheel_stands_within_a_fifth_of_a_second_and_the_antilock_lets_go_about_ten_times_a_second():
    shown = e.figures(PAGE)
    assert round(shown.locked.lock_s, 2) == 0.16
    assert round(e.brake(STRAIGHT, False).lock_s, 2) == 0.17
    assert round(shown.antilock.per_second) == 10
    assert shown.antilock.releases == 28
    assert shown.locked.releases == 0 and shown.locked.per_second == 0
    rates = {road: e.figures(replace(STRAIGHT, road=road)).antilock.per_second for road in e.ROADS}
    assert {road: round(rate) for road, rate in rates.items()} == {"dry": 13, "wet": 9, "gravel": 13}


def test_straight_on_the_ways_are_nearly_alike_on_asphalt_and_much_longer_on_gravel():
    ways = {road: e.figures(replace(STRAIGHT, road=road)) for road in e.ROADS}
    assert [round(ways[r].locked.stop_m, 1) for r in ("dry", "wet", "gravel")] == [22.0, 30.7, 33.0]
    assert [round(ways[r].antilock.stop_m, 1) for r in ("dry", "wet", "gravel")] == [22.2, 29.6, 42.1]
    assert [round(ways[r].longer_pc) for r in ("dry", "wet", "gravel")] == [1, -3, 27]


def test_a_standing_wheel_gives_nothing_across_at_any_angle():
    shown = e.figures(PAGE)
    assert round(shown.brake_grip, 2) == 0.69 and round(shown.side_grip, 2) == 0.36
    assert round(shown.brake_locked, 2) == 0.64
    for steer in (0.0, 1.0, 5.0, 10.0):
        for road in e.ROADS:
            assert e.shares(road, math.radians(steer), 0.0)[1] == 0.0


def test_braking_and_steering_together_never_ask_more_than_the_grip():
    for road in e.ROADS:
        most = max(e.grip(road, k / 1000) for k in range(1001))
        for rim in (0.0, 0.3, 0.7, 0.86, 0.95, 1.0):
            along, across = e.shares(road, math.radians(5), rim)
            assert math.hypot(along, across) <= most + 1e-12
    assert e.shares("dry", 0.0, 1.0) == (0.0, 0.0)


def test_the_grip_is_the_page_of_the_braking_ways():
    for road in ("dry", "wet"):
        for slip in (0.05, 0.18, 0.6, 1.0):
            assert e.grip(road, slip) == braking_distance.grip(road, slip)
    assert round(100 * braking_distance.best_slip("dry")) == 18
    assert round(100 * braking_distance.best_slip("wet")) == 9


def test_past_the_peak_the_wheel_runs_away():
    """A brake just under what the road can hold lets the wheel roll on for good; a little over it, and the wheel stands."""
    hold = e.figures(STRAIGHT).hold_nm
    assert round(hold) == 965
    for torque, stands in ((0.97 * hold, False), (1.06 * hold, True)):
        state = (30.0, 0.0, 30.0 / e.RADIUS_M, 0.0, 0.0)
        steps = 0
        while steps < 4000 and state[2] > 0:
            state = e._step("wet", 0.0, (torque, torque), state)
            steps += 1
        assert (state[2] <= 0) is stands


def test_gravel_has_no_peak_before_the_standstill():
    climbs = [e.grip("gravel", k / 100) for k in range(101)]
    assert climbs == sorted(climbs)
    assert e.figures(replace(PAGE, road="gravel")).hold_nm == pytest.approx(0.3 * 400 * 9.80665 * climbs[-1], rel=1e-12)


def test_at_70_kmh_and_3_degrees_or_more_the_steering_car_ends_2_to_3_metres_aside_and_straight():
    for road in e.ROADS:
        for steer in (3.0, 5.0, 8.0, 10.0):
            end = e.figures(replace(PAGE, road=road, steer_deg=steer)).antilock.trace[-1]
            assert 2.0 < end.side_m < e.LANE_M
            assert abs(end.turn) < 1e-3
            assert max(at.turn for at in e.brake(replace(PAGE, road=road, steer_deg=steer), True).trace) < math.radians(
                12.1
            )


def test_when_slow_the_car_stands_before_the_driver_is_through():
    for road in e.ROADS:
        end = e.figures(replace(PAGE, road=road, speed_kmh=30.0)).antilock.trace[-1]
        assert end.side_m < e.LANE_M / 2 and math.degrees(end.turn) > 11


def test_on_a_wet_road_the_antilock_works_above_the_best_slip():
    assert round(100 * braking_distance.best_slip("wet")) == 9 < 100 * e.SLIP_LOW < 100 * e.SLIP_HIGH


def test_nobody_steers_nobody_passes():
    for road in e.ROADS:
        shown = e.figures(replace(STRAIGHT, road=road, ahead_m=10.0))
        assert shown.locked.side_m == shown.antilock.side_m == 0.0
        assert shown.locked.outcome == shown.antilock.outcome == "hits"
    far = e.figures(replace(PAGE, ahead_m=80.0))
    assert far.locked.outcome == far.antilock.outcome == "stops"
    assert far.locked.reach_s is None and far.antilock.reach_kmh == 0


def test_too_late_for_the_antilock_too():
    shown = e.figures(replace(PAGE, ahead_m=12.0))
    assert shown.antilock.outcome == "hits"


def test_half_the_step_moves_nothing_that_is_shown(monkeypatch: pytest.MonkeyPatch):
    here = e.figures(PAGE)
    monkeypatch.setattr(e, "STEP_S", e.STEP_S / 2)
    finer = e.figures(PAGE)
    assert finer.antilock.stop_m == pytest.approx(here.antilock.stop_m, abs=0.05)
    assert finer.antilock.side_m == pytest.approx(here.antilock.side_m, abs=0.02)
    assert finer.locked.stop_m == pytest.approx(here.locked.stop_m, abs=0.001)


@pytest.mark.parametrize(
    "change",
    [
        *({"speed_kmh": bad} for bad in (19, 131, math.nan)),
        *({"steer_deg": bad} for bad in (-1, 11)),
        *({"ahead_m": bad} for bad in (4, 151)),
        {"road": "ice"},
    ],
)
def test_it_refuses_what_it_cannot_model(change: dict[str, float | str]):
    with pytest.raises(ValueError):
        replace(PAGE, **change)  # type: ignore[arg-type]


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case):
    expected, measured = case.expected(), case.measured()
    off = abs(measured - expected) if expected == 0 else abs(measured - expected) / abs(expected)
    assert off <= case.tolerance
