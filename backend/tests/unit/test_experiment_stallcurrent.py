"""The blocked motor gets hot: the engine against the numbers its page states and against the motor's data sheet.

Every figure in the page's sentences is asserted here: the motor turning and held; its heat and the seconds to 100 °C; what a lower voltage
does; the load that stops it, cold and hot; the best load; the sheet's constants; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.experiments import stallcurrent_figures as figures
from staunlabor.domain.experiments import stallcurrent_outlook as outlook
from staunlabor.domain.experiments import stallcurrent_run as run
from staunlabor.domain.experiments.motor_back_emf import (
    ALPHA_PER_K,
    HORIZON_S,
    HOUSING_J_K,
    INNER_K_W,
    K_NM_A,
    LIMIT_C,
    LOAD_MNM,
    NO_LOAD_A,
    OUTER_K_W,
    R25_OHM,
    ROOM_C,
    SECONDS,
    STEP_S,
    VOLTS,
    WINDING_J_K,
    Heat,
    Setup,
)

pytestmark = pytest.mark.unit

COLD = Heat()
TURNING = Setup()
HELD = Setup(held=True)


def test_the_turning_motor_uses_up_eleven_of_its_twelve_volts_itself():
    f = figures(TURNING, ROOM_C)
    assert round(f.speed_rpm) == 4494
    assert (round(f.back_v, 1), round(f.rest_v, 1)) == (11.0, 1.0)
    assert f.current_a == pytest.approx(0.45, abs=0.005)
    assert (round(f.in_w, 1), round(f.out_w, 1), round(f.heat_w, 2)) == (5.4, 4.7, 0.45)
    # What is missing rubs: the no-load current's torque.
    assert f.in_w - f.out_w - f.heat_w == pytest.approx(NO_LOAD_A * f.back_v)


def test_held_it_draws_twelve_times_the_current_and_makes_147_times_the_heat():
    turning, held = figures(TURNING, ROOM_C), figures(HELD, ROOM_C)
    assert held.current_a == pytest.approx(5.5, abs=0.01)
    assert held.current_a / turning.current_a == pytest.approx(12, abs=0.2)
    assert held.heat_w == pytest.approx(66, abs=0.1)
    assert held.heat_w / turning.heat_w == pytest.approx(147, abs=0.5)
    assert (held.back_v, held.speed_rpm, held.out_w, held.efficiency) == (0, 0, 0, 0)
    assert held.heat_w == pytest.approx(held.in_w)


def test_held_the_winding_reaches_its_limit_in_under_seven_seconds_and_turning_never():
    held = outlook(HELD)
    assert held.limit_s == pytest.approx(6.7, abs=0.05)
    assert held.settled_c is None
    turning = outlook(TURNING)
    assert turning.limit_s is None
    assert turning.settled_c == pytest.approx(33, abs=0.2)
    # At first 17 degrees a second.
    assert figures(HELD, ROOM_C).heat_w / WINDING_J_K == pytest.approx(17, abs=0.1)
    # At the limit 51 W come in and 24 W go on to the housing, which is hardly warm yet.
    end = run(HELD, COLD, 60.0)
    assert end.winding_c == LIMIT_C
    assert end.housing_c < 27
    assert figures(HELD, LIMIT_C).heat_w == pytest.approx(51, abs=0.3)
    assert (end.winding_c - end.housing_c) / INNER_K_W == pytest.approx(24, abs=0.5)


def test_the_hot_winding_resists_more_so_the_current_falls_and_with_it_the_strength():
    hot = figures(HELD, LIMIT_C)
    assert hot.current_a == pytest.approx(4.3, abs=0.05)
    cold_mnm, hot_mnm = figures(TURNING, ROOM_C).stall_mnm, hot.stall_mnm
    assert (round(cold_mnm), round(hot_mnm)) == (128, 99)
    # The handbook: nearly 20 % more at 75 °C.
    assert figures(HELD, ROOM_C).current_a / figures(HELD, 75.0).current_a == pytest.approx(1.19, abs=0.005)
    # At 100 °C 29 % more, 2.81 ohms; the coefficient is 0.00385 a degree.
    assert figures(HELD, ROOM_C).current_a / hot.current_a == pytest.approx(1.29, abs=0.002)
    assert 12 / hot.current_a == pytest.approx(2.81, abs=0.005)
    assert pytest.approx(0.00385, abs=0.00001) == ALPHA_PER_K
    # A load the cold motor turns and the hot one does not.
    s = Setup(volts=6.0, load_mnm=52.0)
    assert not figures(s, ROOM_C).too_heavy
    assert figures(s, LIMIT_C).too_heavy


def test_half_the_voltage_makes_a_quarter_of_the_heat_and_at_three_and_a_half_volts_it_may_stand():
    half = figures(Setup(volts=6.0, held=True), ROOM_C)
    assert half.heat_w / figures(HELD, ROOM_C).heat_w == pytest.approx(0.25)
    assert run(Setup(volts=6.0, held=True), COLD, 10.0).winding_c == pytest.approx(52, abs=0.5)
    settled = outlook(Setup(volts=3.5, held=True)).settled_c
    assert settled is not None
    assert 99 < settled < LIMIT_C
    assert outlook(Setup(volts=3.6, held=True)).settled_c is None


def test_let_go_the_winding_cools_again_but_slower_than_it_warmed():
    four = run(HELD, COLD, 4.0)
    assert four.winding_c == pytest.approx(77, abs=0.5)
    twelve = run(TURNING, four, 12.0)
    assert twelve.winding_c == pytest.approx(46, abs=0.6)
    assert twelve.seconds == pytest.approx(16)


def test_the_best_load_is_a_sixteenth_of_the_one_that_stops_the_motor():
    best = max(range(0, 61), key=lambda load: figures(Setup(load_mnm=float(load)), ROOM_C).efficiency)
    assert best == 8
    assert figures(Setup(load_mnm=8.0), ROOM_C).efficiency == pytest.approx(0.87, abs=0.005)
    # The square root of the no-load and the starting current, as the sheet's maker reckons it.
    stall = 12 / R25_OHM
    assert (1 - math.sqrt(NO_LOAD_A / stall)) ** 2 == pytest.approx(0.867, abs=0.001)
    assert 1000 * K_NM_A * (math.sqrt(NO_LOAD_A * stall) - NO_LOAD_A) == pytest.approx(8.25, abs=0.02)
    assert figures(Setup(load_mnm=8.0), ROOM_C).stall_mnm / 8 == pytest.approx(16, abs=0.1)


def test_the_current_it_bears_for_good_is_the_sheets():
    lasting = outlook(TURNING).lasting_a
    assert lasting == pytest.approx(1.25, abs=0.001)
    # The page says "more than it bears" of a turning motor just when it would pass the limit.
    for load in range(0, 61):
        s = Setup(load_mnm=float(load))
        assert (outlook(s).settled_c is None) == (figures(s, ROOM_C).current_a > lasting)


def test_the_stores_of_heat_are_those_the_page_names():
    assert (pytest.approx(12), 3.1, 14) == (INNER_K_W * WINDING_J_K, INNER_K_W, OUTER_K_W)
    assert pytest.approx(13.6, abs=0.05) == OUTER_K_W * HOUSING_J_K / 60
    assert pytest.approx(3.87, abs=0.005) == WINDING_J_K
    assert pytest.approx(58.4, abs=0.05) == HOUSING_J_K
    assert (STEP_S, HORIZON_S) == (0.05, 60)
    # What the page's symbols state of the sheet.
    assert (R25_OHM, K_NM_A, NO_LOAD_A) == (2.18, 0.0234, 0.026)


@pytest.mark.parametrize("held", [False, True])
@pytest.mark.parametrize(
    ("volts", "load"), list(itertools.product([1.0, 3.0, 3.5, 6.0, 12.0], [0.0, 10.0, 29.0, 60.0]))
)
def test_a_motor_that_settles_below_the_limit_never_reaches_it(volts: float, load: float, held: bool):
    s = Setup(volts, load, held)
    look = outlook(s)
    end = COLD
    for _ in range(12):
        end = run(s, end, SECONDS[1])
    if look.settled_c is None:
        assert end.winding_c == LIMIT_C
    else:
        assert look.limit_s is None
        assert end.winding_c == pytest.approx(look.settled_c, abs=0.3)
    f = figures(s, ROOM_C)
    assert f.back_v + f.rest_v == pytest.approx(volts)
    assert f.speed_rpm >= 0
    assert 0 <= f.efficiency < 1


def test_one_long_run_and_many_short_ones_agree():
    parts = COLD
    for _ in range(300):
        parts = run(HELD, parts, 1 / 60)
    whole = run(HELD, COLD, 5.0)
    assert parts.winding_c == pytest.approx(whole.winding_c, abs=1e-6)
    assert run(HELD, whole, 0.0) == whole


@pytest.mark.parametrize(
    "wrong",
    [
        {"volts": VOLTS[0] - 0.1},
        {"volts": VOLTS[1] + 0.1},
        {"load_mnm": -1.0},
        {"load_mnm": LOAD_MNM[1] + 1},
        {"seconds": -1.0},
        {"seconds": SECONDS[1] + 1},
        {"volts": math.nan},
    ],
)
def test_it_refuses_what_the_page_cannot_ask(wrong):
    with pytest.raises(ValueError, match="must be"):
        Setup(**wrong)


@pytest.mark.parametrize("seconds", [-1.0, 601.0, math.nan])
def test_it_refuses_a_run_of_no_length_it_knows(seconds):
    with pytest.raises(ValueError, match="a run lasts"):
        run(HELD, COLD, seconds)


def test_the_check_cases_hold():
    from staunlabor.domain.checks.stallcurrent import CASES

    assert [case.key for case in CASES] == ["stall", "idle", "best", "lasting", "joule", "time"]
    for case in CASES:
        expected, measured = case.expected(), case.measured()
        assert measured == pytest.approx(expected, rel=case.tolerance), case.key
    # The derived case's step names how many steps of 0.1 ms it takes.
    assert round(CASES[-1].expected() * 10_000) == 67_025
