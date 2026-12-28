"""Four propellers, four motions: the engine against the numbers its page states and against what follows by hand from the tabled drone.

Every figure in the page's sentences is asserted here: a propeller's pull and speed in hover; which propellers each motion asks for more; that a
tilt once held needs no difference; how far each order goes; what the gust does; how strong the controller's brake must be, by Routh and
Hurwitz and by the flight; how fast the drone tips over or spins when a motor stops; the refusals; the check cases.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import drone_craft as craft
from staunlabor.domain.experiments import drone_outcome as outcome
from staunlabor.domain.experiments import drone_run as run
from staunlabor.domain.experiments.quadcopter import (
    ARM_M,
    GUST_NM,
    GUST_S,
    INERTIA_ROLL,
    INERTIA_TURN,
    LAG_S,
    LEAST_RPM,
    LEVER_M,
    MASS_KG,
    MOST_RPM,
    SIGNS,
    STIFFNESS,
    TORQUE_M,
    TURN_GAIN,
    Setup,
    mix,
)

pytestmark = pytest.mark.unit

PAGE = Setup()
LEVEL = Setup(pitch_deg=0.0, air="calm")
HOVER_N = craft().hover_n


def shares(s: Setup, t: float) -> list[int]:
    """The four thrusts at ``t``, per cent beside hover."""
    return [round(100 * (f / HOVER_N - 1)) for f in run(s)[round(50 * t)].thrust_n]


def test_in_hover_each_propeller_carries_a_quarter_at_some_3450_turns_a_minute():
    c = craft()
    assert (round(1000 * MASS_KG), round(100 * ARM_M)) == (429, 18)
    assert round(c.hover_n, 2) == 1.05
    assert round(c.hover_rpm, -1) == 3450
    # Fifty-eight a second.
    assert round(c.hover_rpm / 60) == 58
    # The maker's range, and twice the hover's pull at most.
    assert (round(LEAST_RPM), round(MOST_RPM)) == (1220, 4879)
    assert (round(c.least_n, 2), round(c.most_n, 1)) == (0.13, 2.1)
    # Twice the speed, four times the pull.
    assert (2 * c.hover_rpm) ** 2 / c.hover_rpm**2 == 4


def test_each_motion_has_its_own_pattern_and_leaves_the_other_three_alone():
    even = mix(4.0, 0, 0, 0)
    assert even == (1, 1, 1, 1)
    # Front right, back right, back left, front left.
    for torques, pattern in (((0.1, 0, 0), "-++-"), ((0, 0.1, 0), "--++"), ((0, 0, 0.1), "+-+-")):
        four = mix(4.0, *torques)
        assert "".join("+" if f > 1 else "-" for f in four) == pattern
        assert sum(four) == pytest.approx(4)
        made = [sum(sign[k] * f for sign, f in zip(SIGNS, four, strict=True)) for k in range(3)]
        assert [LEVER_M * made[0], LEVER_M * made[1], TORQUE_M * made[2]] == pytest.approx(torques, abs=1e-15)


def test_a_newton_turns_the_drone_four_times_less_than_it_tilts_it():
    assert (round(100 * LEVER_M, 1), round(100 * TORQUE_M, 1)) == (12.6, 3.0)
    assert round(LEVER_M / TORQUE_M, 1) == 4.2


def test_the_page_flies_two_and_a_half_metres_ahead_and_stands():
    calm = replace(PAGE, air="calm")
    end = outcome(calm)
    assert (round(end.away_m, 1), round(end.top_m_s, 1)) == (2.6, 2.5)
    assert end.drift_m_s < 0.05
    assert end.sway_deg < 1
    # By hand: g tan 15° = 2.6 m/s², a second there and a second back.
    assert round(9.81 * math.tan(math.radians(15)), 1) == 2.6
    assert [round(100 * f / HOVER_N) for f in (outcome(PAGE).most_n, outcome(PAGE).least_n)] == [116, 90]


def test_the_back_pulls_more_only_for_a_moment_and_a_held_tilt_needs_none():
    # A tenth of a second after the order: the back 5 % more, the front 5 % less.
    assert shares(PAGE, 0.3) == [-5, 5, 5, -5]
    # While it is held, at 15°, all four pull alike, 4 % more than in hover.
    held = run(PAGE)[60]
    assert round(held.pitch_deg) == 15
    assert max(held.thrust_n) - min(held.thrust_n) < 0.01 * HOVER_N
    assert round(100 * (1 / math.cos(math.radians(15)) - 1)) == 4
    assert round(100 * (sum(held.thrust_n) / 4 / HOVER_N - 1)) in (3, 4)


@pytest.mark.parametrize("t", (0.3, 0.8, 1.3))
def test_a_turn_keeps_the_drone_level_and_in_its_place(t: float):
    moment = run(replace(LEVEL, turn_deg_s=45.0))[round(50 * t)]
    assert (moment.pitch_deg, moment.roll_deg, moment.speed_m_s) == (0, 0, 0)
    assert abs(moment.height_m) < 1e-12


def test_the_four_buttons_go_as_far_as_they_say():
    assert run(replace(LEVEL, climb_m_s2=2.0))[-1].height_m == pytest.approx(2)
    assert run(replace(LEVEL, turn_deg_s=45.0))[-1].turned_deg == pytest.approx(90)
    ahead, aside = run(replace(LEVEL, pitch_deg=15.0))[-1], run(replace(LEVEL, roll_deg=15.0))[-1]
    assert (round(ahead.ahead_m, 1), ahead.aside_m) == (2.6, 0)
    assert (aside.ahead_m, round(aside.aside_m, 1)) == (0, 2.6)


def test_who_turns_while_tilted_does_not_come_to_a_stand():
    assert outcome(Setup(turn_deg_s=45.0, air="calm")).drift_m_s > 1.9


def test_the_gust_tips_it_by_18_degrees_and_leaves_a_drift():
    end = outcome(PAGE)
    assert round(end.gust_deg) == 18
    assert end.sway_deg < 0.05
    assert round(end.drift_m_s, 1) == 0.7
    # By hand, small tilts: g times the gust's push over I K_P.
    push = GUST_NM * (GUST_S[1] - GUST_S[0])
    assert round(9.81 * push / (INERTIA_ROLL * STIFFNESS), 1) == 0.7


def test_the_brake_must_be_stronger_than_the_stiffness_times_the_lag():
    c = craft()
    assert c.least_brake == LAG_S * STIFFNESS
    assert round(c.least_brake, 1) == 2.5
    # At the edge the cubic τs³ + s² + K_D s + K_P has the roots ±i√K_P: it swings for ever, eight radians a second.
    root = 1j * math.sqrt(STIFFNESS)
    assert abs(LAG_S * root**3 + root**2 + c.least_brake * root + STIFFNESS) < 1e-12

    def second_over_first(brake: float) -> float:
        flight = run(Setup(pitch_deg=0.0, brake=brake))
        peak = [max(m.roll_deg for m in flight if a <= m.t <= b) for a, b in ((3.2, 3.6), (3.9, 4.4))]
        return peak[1] / peak[0]

    assert second_over_first(2.0) > 1.15
    assert second_over_first(3.0) < 0.85
    # The turn's own controller is calm: its two roots are real.
    assert 4 * LAG_S * TURN_GAIN < 1


def test_without_the_brake_it_tips_over_after_1_7_seconds():
    end = outcome(replace(PAGE, brake=0.0))
    assert end.tipped_s is not None
    assert round(end.tipped_s, 1) == 1.7
    assert run(replace(PAGE, brake=0.0))[-1].t == end.tipped_s
    # With the brake at 5 it still sways a little at the end; without a push nothing sways at all.
    assert round(outcome(replace(PAGE, brake=5.0)).sway_deg) == 4
    assert outcome(replace(LEVEL, brake=0.0)).sway_deg == 0


def test_the_five_seconds_never_ask_a_motor_for_more_than_it_has_with_the_pages_brake():
    c = craft()
    for signs in (1, -1):
        wild = outcome(Setup(20.0, 20.0, 90.0 * signs, 2.0 * signs))
        assert c.least_n < wild.least_n
        assert wild.most_n < c.most_n


def test_a_lost_motor_tips_it_in_a_fifth_of_a_second_and_two_left_make_it_spin():
    c = craft()
    assert round(c.tip_s, 2) == 0.21
    assert round(c.spin_rad_s2) == 26
    # Twenty radians a second, three turns, after 0.8 s.
    assert round(20 / c.spin_rad_s2, 1) == 0.8
    assert round(20 / math.tau) == 3
    # Two would have to pull 2.10 N each, as much as they can at the most.
    assert 2 * c.hover_n == pytest.approx(c.most_n, rel=0.002)
    assert c.spin_rad_s2 * INERTIA_TURN == pytest.approx(4 * HOVER_N * TORQUE_M)
    # The check case's step: 4.21 N times 0.0301 m is 0.127 N m.
    assert (round(4 * HOVER_N, 2), round(TORQUE_M, 4)) == (4.21, 0.0301)
    assert round(4 * HOVER_N * TORQUE_M, 3) == 0.127


@pytest.mark.parametrize(
    "change",
    (
        {"pitch_deg": 21.0},
        {"roll_deg": math.nan},
        {"turn_deg_s": -91.0},
        {"climb_m_s2": 2.1},
        {"brake": -0.1},
        {"air": "storm"},
    ),
)
def test_it_refuses_what_lies_beyond_the_sliders(change: dict):
    with pytest.raises(ValueError, match=r"must be|one of"):
        replace(PAGE, **change)


def test_the_check_cases_hold():
    held = results("drone")
    assert [r.key for r in held] == ["hover", "flight", "climb", "turn", "edge", "spin"]
    assert [r.derived for r in held] == [False, True, True, True, True, True]
    for r in held:
        assert r.deviation <= r.tolerance, (r.key, r.deviation)
    assert [round(r.measured, 2) for r in held] == [3452.28, 1.72, 2, 90, 1, 26.36]
    assert [round(r.expected, 2) for r in held] == [3300, 1.73, 2, 90, 1, 26.36]
