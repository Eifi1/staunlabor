"""What the little rotor at the back is for: every figure the page's sentences state, the readings in free hover, the
turn's exact step against small ones, and the refusals."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import helicopter_tail as h

PAGE = h.Setup()
STOPPED = replace(PAGE, layout="stopped")
POUND_KG = 0.45359237
HORSEPOWER_W = 745.7


def test_the_page_starts_held_still_with_the_figures_it_states() -> None:
    f = h.figures(PAGE)
    assert round(f.torque_nm, -1) == 2810
    assert round(f.hold_n) == 608
    assert f.accel_rad_s2 == pytest.approx(0, abs=1e-12)
    assert round(f.main_w / 1000) == 142
    assert round(f.tail_w / 1000) == 14
    assert round(100 * f.share) == 9
    assert round(h.ideal_power_w(PAGE.mass_kg * h.G_M_S2, h.MAIN.radius_m) / 1000) == 99
    # The push at the tail is as the weight of 62 kg, the helicopter's 1089.
    assert round(f.hold_n / h.G_M_S2) == 62
    assert PAGE.mass_kg == 1089


def test_the_rotors_are_the_helicopters() -> None:
    assert round(h.ARM_M, 2) == 4.62
    assert round(h.MAIN.radius_m, 1) == 4.0
    assert round(h.TAIL.radius_m, 2) == 0.65
    per_min = 30 / math.pi
    assert round(h.MAIN.tip_m_s / h.MAIN.radius_m * per_min) == 483
    # Eight turns a second, and the picture's sixteenth of that half a turn.
    assert round(h.MAIN.tip_m_s / h.MAIN.radius_m / (2 * math.pi)) == 8


def test_the_readings_in_free_hover_the_push_within_six_hundredths_and_the_tail_rotors_power_too_small() -> None:
    short = []
    for thrust_lb, engine_hp, push_lb, tail_hp in h.MEASURED:
        mass = thrust_lb * POUND_KG
        push = h.hold_n(mass, h.ARM_M)
        tail = h.rotor_power_w(h.TAIL, push)
        whole = h.rotor_power_w(h.MAIN, mass * h.G_M_S2) + tail
        assert push / (push_lb * POUND_KG * h.G_M_S2) == pytest.approx(1, abs=0.06)
        assert whole / (engine_hp * HORSEPOWER_W) == pytest.approx(1, abs=0.07)
        short.append(round(100 * (1 - tail / (tail_hp * HORSEPOWER_W))))
    # The page: the tail rotor's power comes out 8 to 13 % too small.
    assert (min(short), max(short)) == (8, 13)


def test_with_the_tail_rotor_stopped_the_first_turn_takes_two_seconds_and_three_end_the_picture() -> None:
    f = h.figures(STOPPED)
    assert round(f.first_turn_s, 1) == 2.1
    assert h.step(STOPPED, h.Turn(), f.first_turn_s).angle_rad == pytest.approx(2 * math.pi)
    second = h.step(STOPPED, h.Turn(), 1.0)
    assert round(math.degrees(second.rate_rad_s), -1) == 170
    assert round(math.degrees(second.angle_rad), -1) == 80
    third = h.step(STOPPED, h.Turn(), f.first_turn_s * math.sqrt(3))
    assert third.angle_rad == pytest.approx(6 * math.pi)
    assert round(f.first_turn_s * math.sqrt(3), 1) == 3.6
    assert round(third.rate_rad_s / (2 * math.pi), 1) == 1.7


def test_a_push_a_tenth_too_small_lets_the_nose_go_right_and_one_too_large_left() -> None:
    short = h.figures(replace(PAGE, push_n=0.9 * PAGE.push_n))
    assert round(math.degrees(short.settle_rad_s)) == 19
    assert h.figures(replace(PAGE, push_n=1.1 * PAGE.push_n)).settle_rad_s == pytest.approx(-short.settle_rad_s)


def test_a_heavier_helicopter_wants_more_push_at_the_tail() -> None:
    assert round(h.hold_n(600, h.ARM_M)) == 320
    assert round(h.hold_n(1270, h.ARM_M)) == 734


def test_a_longer_arm_saves_power_by_more_than_it_is_longer() -> None:
    def held(arm_m: float) -> h.HelicopterFigures:
        return h.figures(replace(PAGE, arm_m=arm_m, push_n=h.hold_n(PAGE.mass_kg, arm_m)))

    assert round(held(4).hold_n) == 702
    assert round(held(7).hold_n) == 401
    assert round(100 * held(4).share, 1) == 10.6
    assert round(100 * held(7).share, 1) == 5.7
    # Without the blades' drag twice the push costs 2.8 times the power.
    assert round(h.ideal_power_w(2.0, 1.0) / h.ideal_power_w(1.0, 1.0), 1) == 2.8


def test_two_rotors_on_one_mast_leave_no_torque_and_lift_88_kg_more_with_the_same_engine() -> None:
    pair = h.figures(replace(PAGE, layout="pair"))
    assert (pair.torque_nm, pair.back_nm, pair.tail_w, pair.accel_rad_s2) == (0, 0, 0, 0)
    held = h.figures(PAGE)
    assert pair.main_w == held.main_w
    whole = held.main_w + held.tail_w
    assert round(whole / 1000) == 156
    more = next(kg for kg in range(1089, 1300) if h.rotor_power_w(h.MAIN, (kg + 0.5) * h.G_M_S2) > whole)
    assert more - 1089 == 88


def test_without_the_engine_there_is_no_torque_and_the_push_left_on_turns_the_nose_left() -> None:
    off = h.figures(replace(PAGE, drive="none"))
    assert (off.main_w, off.torque_nm, off.hold_n, off.share) == (0, 0, 0, 0)
    assert off.settle_rad_s < 0
    still = replace(STOPPED, drive="none")
    assert h.figures(still).accel_rad_s2 == 0
    # What turns already turns on.
    assert h.step(still, h.Turn(1.5, 0.0), 2.0) == h.Turn(1.5, 3.0)


@pytest.mark.parametrize("setup", [replace(PAGE, push_n=300.0), STOPPED, replace(PAGE, drive="none", push_n=900.0)])
def test_one_long_step_is_many_short_ones(setup: h.Setup) -> None:
    turn = h.Turn(0.7, 0.2)
    for _ in range(4000):
        turn = h.step(setup, turn, 0.001)
    once = h.step(setup, h.Turn(0.7, 0.2), 4.0)
    assert turn.rate_rad_s == pytest.approx(once.rate_rad_s, rel=1e-9)
    assert turn.angle_rad == pytest.approx(once.angle_rad, rel=1e-9)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"layout": "three"}, "layout"),
        ({"drive": "pedals"}, "drive"),
        ({"mass_kg": 599.0}, "mass"),
        ({"mass_kg": math.nan}, "mass"),
        ({"arm_m": 7.1}, "lever arm"),
        ({"push_n": -1.0}, "push"),
        ({"push_n": 1201.0}, "push"),
    ],
)
def test_a_setup_out_of_bounds_is_refused(change: dict[str, float | str], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_the_checks_hold_as_the_page_states_them() -> None:
    found = {r.key: r for r in results("helicopter")}
    assert list(found) == ["hold", "light", "share", "momentum", "first_turn", "settled"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [round(found["hold"].expected), round(found["hold"].measured)] == [578, 608]
    assert [round(found["light"].expected), round(found["light"].measured)] == [414, 411]
    assert [round(found["share"].expected, 3), round(found["share"].measured, 3)] == [0.097, 0.09]
    assert round(found["momentum"].measured, 1) == 99.1
    assert [round(found["first_turn"].expected, 2), round(found["first_turn"].measured, 2)] == [2.12, 2.07]
    assert round(found["settled"].measured, 1) == 19.4


def test_the_symbols_and_the_steps_by_hand_have_the_numbers_they_name() -> None:
    assert round(h.MAIN.tip_m_s / h.MAIN.radius_m, 1) == 50.6
    assert [round(r.solidity, 3) for r in (h.MAIN, h.TAIL)] == [0.054, 0.118]
    assert [round(r.tip_m_s) for r in (h.MAIN, h.TAIL)] == [203, 211]
    assert [(r.kappa, r.drag) for r in (h.MAIN, h.TAIL)] == [(1.15, 0.008), (1.4, 0.0107)]
    assert (h.AIR_KG_M3, h.BRAKE_PER_S) == (1.225, 0.8645)
    assert round(h.inertia_kg_m2(1089)) == 960
    read_nm = 130 * POUND_KG * h.G_M_S2 * h.ARM_M
    assert round(read_nm) == 2673
    assert round(read_nm / h.inertia_kg_m2(1089), 2) == 2.79
    assert round(100 * (h.torque_nm(1089) / read_nm - 1)) == 5
    assert round(0.9 * PAGE.push_n) == 547
    assert round(h.torque_nm(1089) / 10) == 281
    assert round(281 / 960 / 0.8645, 3) == 0.339
