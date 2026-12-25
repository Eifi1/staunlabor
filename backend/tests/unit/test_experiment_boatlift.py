"""The boat that weighs nothing (``boat_lift``): every figure the page's texts state, the laws behind them and the bounds."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.boatlift import CASES
from staunlabor.domain.experiments import boat_lift as engine

PAGE = engine.Lift()


def test_a_boat_that_comes_in_through_open_gates_changes_no_weight():
    empty = engine.figures(replace(PAGE, rising_t=0.0)).rising
    with_boat = engine.figures(PAGE).rising
    assert (empty.water_t, empty.load_t, empty.level_m) == (250.0, 300.0, 1.25)
    assert (with_boat.boat_t, with_boat.water_t, with_boat.load_t, with_boat.level_m) == (20.0, 230.0, 300.0, 1.25)
    for boat in (1.0, 33.3, 60.0):
        shown = engine.figures(replace(PAGE, rising_t=boat, sinking_t=60.0 - boat))
        assert shown.excess_t == pytest.approx(0.0, abs=1e-9)
        assert shown.motor_kwh == pytest.approx(1.5, abs=1e-9)


def test_the_model_s_water_is_shallower_than_the_draught_boats_may_have_at_falkirk():
    # German Wikipedia: "eine für Boote nutzbare Größe von 21,33 m Länge, 6 m Breite, 1,37 m Tiefgang".
    assert engine.DEPTH_M == 250.0 / PAGE.area_m2 == 1.25
    assert engine.DEPTH_M < 1.37
    # The English article's gondola, 21.3 m by 6.5 m, would hold the 250 t deeper.
    assert f"{21.3 * 6.5:.0f}" == "138" and f"{250 / (21.3 * 6.5):.1f}" == "1.8"


def test_with_equal_troughs_the_motors_bring_the_friction_alone():
    shown = engine.figures(PAGE)
    assert engine.HALF_TURN_S == 240.0
    assert shown.motor_kwh == 1.5
    assert shown.mean_kw == shown.middle_kw == 22.5
    assert PAGE.height_m == 24.0 and PAGE.area_m2 == 200.0


def test_a_boat_lowered_in_with_the_gates_shut_weighs_all_it_weighs():
    shown = engine.figures(replace(PAGE, gates="shut"))
    assert shown.rising.load_t == 320.0
    assert shown.rising.level_m - 1.25 == pytest.approx(0.10)
    assert shown.excess_t == -20.0
    assert shown.motor_kwh == pytest.approx(2.81, abs=0.005)
    # Two alike keep the balance even so.
    both = engine.figures(replace(PAGE, gates="shut", sinking_t=20.0))
    assert both.excess_t == 0.0 and both.sinking.load_t == 320.0


def test_the_wheel_lifts_thirteen_times_what_its_motors_bring():
    shown = engine.figures(PAGE)
    assert shown.lone_kwh == pytest.approx(19.6, abs=0.05)
    assert shown.lone_kwh / shown.motor_kwh == pytest.approx(13, abs=0.1)
    # The boat alone on a crane without friction: hardly less than the wheel takes.
    assert shown.boat_kwh == pytest.approx(1.3, abs=0.05)


def test_a_little_more_water_drives_the_wheel():
    centimetre = engine.figures(replace(PAGE, extra_cm=1.0))
    assert centimetre.excess_t == pytest.approx(2.0)
    assert centimetre.given_kwh == pytest.approx(0.13, abs=0.005)
    free = engine.figures(PAGE).free_cm
    assert free == pytest.approx(11.5, abs=0.05)
    assert engine.figures(replace(PAGE, extra_cm=free)).motor_kwh == pytest.approx(0.0, abs=1e-9)
    assert engine.figures(replace(PAGE, extra_cm=12.0)).motor_kwh < 0


def test_the_wheels_limit_on_the_levels_costs_half_a_kilowatt_hour():
    shown = engine.figures(replace(PAGE, extra_cm=-3.7))
    assert shown.excess_t == pytest.approx(-7.4)
    assert shown.given_kwh == pytest.approx(-0.48, abs=0.005)
    assert shown.middle_kw == pytest.approx(33.9, abs=0.05)


def test_peterboroughs_foot_of_water_gives_far_more_than_the_wheels_friction():
    shown = engine.figures(replace(PAGE, extra_cm=30.48, area_m2=429.2, height_m=19.8))
    assert shown.excess_t == pytest.approx(131, abs=0.5)
    assert shown.given_kwh == pytest.approx(7.1, abs=0.05)
    assert shown.motor_kwh < 0


def test_the_power_over_the_half_turn_adds_up_to_the_energy():
    lift = replace(PAGE, gates="shut", extra_cm=5.0, height_m=40.0)
    shown = engine.figures(lift)
    n = 2000
    mean = sum(engine.power_kw(lift, (k + 0.5) / n) for k in range(n)) / n
    assert mean == pytest.approx(shown.mean_kw, rel=1e-6)
    assert mean * engine.HALF_TURN_S / 3600 == pytest.approx(shown.motor_kwh, rel=1e-6)
    # Top over bottom a heavier trough has no lever: the motors bring the friction.
    assert engine.power_kw(lift, 0.0) == 22.5
    assert engine.power_kw(lift, 1.0) == pytest.approx(22.5)
    assert engine.power_kw(lift, 0.5) == shown.middle_kw


def test_every_boat_floats_free_of_the_floor_and_leaves_water_beside_it():
    lift = engine.Lift(60.0, 60.0, "open", -35.0, 150.0)
    for side in (True, False):
        trough = engine.trough(lift, sinking=side)
        assert trough.draught_m < trough.level_m
        assert trough.water_t > 0
    assert engine.trough(lift, sinking=True).draught_m == 0.75


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"rising_t": 61.0}, "0 to 60 t"),
        ({"sinking_t": -1.0}, "0 to 60 t"),
        ({"rising_t": math.nan}, "0 to 60 t"),
        ({"gates": "ajar"}, "open or shut"),
        ({"extra_cm": 36.0}, "35 cm"),
        ({"area_m2": 100.0}, "150 to 450"),
        ({"height_m": 80.0}, "10 to 75 m"),
    ],
)
def test_a_lift_outside_the_bounds_is_refused(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_moment_outside_the_half_turn_is_refused():
    with pytest.raises(ValueError, match="0 to 1"):
        engine.power_kw(PAGE, 1.1)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_check_cases_hold(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
