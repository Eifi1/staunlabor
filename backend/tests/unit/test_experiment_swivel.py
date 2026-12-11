"""The chair and the wheel: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import swivel as e

pytestmark = pytest.mark.unit

WHEEL = e.Wheel()
CHAIR = e.Chair()
FREE = e.Chair(friction_n_m=0.0)
OVER = ((0.0, 180.0),)


def test_the_wheel_is_a_2_kg_rim_of_33_cm_with_0_218_kg_m2_and_4_11_kg_m2_s_at_three_turns_a_second():
    assert (WHEEL.rim_kg, WHEEL.radius_m, WHEEL.turns_per_s) == (2.0, 0.33, 3.0)
    f = e.figures(CHAIR, WHEEL)
    assert f.wheel_inertia_kg_m2 == pytest.approx(0.218, abs=0.0005)
    assert f.wheel_momentum == pytest.approx(4.11, abs=0.005)
    # About a diameter, half of it.
    assert e.across_inertia_kg_m2(WHEEL) == pytest.approx(f.wheel_inertia_kg_m2 / 2, rel=1e-15)


def test_the_chair_with_the_person_and_the_wheel_has_3_18_kg_m2_upright_and_3_29_level():
    f = e.figures(CHAIR, WHEEL)
    assert (CHAIR.seated_kg_m2, CHAIR.arm_kg, CHAIR.shoulder_m, CHAIR.reach_m) == (2.0, 3.5, 0.20, 0.50)
    assert f.chair_inertia_kg_m2 == pytest.approx(3.18, abs=0.005)
    assert f.level_inertia_kg_m2 == pytest.approx(3.29, abs=0.005)
    # Upside down the wheel's own turn about the vertical is naught again, as upright.
    assert e.chair_inertia_kg_m2(CHAIR, WHEEL, math.pi) == pytest.approx(f.chair_inertia_kg_m2, rel=1e-15)


def test_an_arm_from_the_shoulder_to_the_hub_counts_as_the_rod_s_mass_spread_along_it():
    # Summed along the rod, piece by piece: Σ m_k·r_k², against m_a·(s² + d²)/3.
    s, d, pieces = CHAIR.shoulder_m, CHAIR.reach_m, 20000
    summed = 0.0
    for k in range(pieces):
        u = (k + 0.5) / pieces
        x, y = s * (1 - u), d * u
        summed += CHAIR.arm_kg / pieces * (x * x + y * y)
    assert 2 * summed == pytest.approx(e.arms_kg_m2(CHAIR), rel=1e-8)


def test_turned_over_from_rest_the_chair_turns_at_0_41_turns_a_second_twice_the_wheel_s_momentum_over_its_inertia():
    f = e.figures(CHAIR, WHEEL)
    assert f.flip_turns_per_s == pytest.approx(0.41, abs=0.005)
    assert f.flip_turns_per_s * 2 * math.pi == pytest.approx(2 * f.wheel_momentum / f.chair_inertia_kg_m2, rel=1e-15)
    # The page's loop lands on it: the axle over after a second, then held.
    run = e.run(FREE, WHEEL, OVER, 2.0)
    assert run.tilt_deg[60] == 180.0
    assert run.turns_per_s[-1] == pytest.approx(f.flip_turns_per_s, rel=1e-12)
    # Brought back, it stands again.
    back = e.run(FREE, WHEEL, ((0.0, 180.0), (2.0, 0.0)), 4.0)
    assert back.tilt_deg[-1] == 0.0
    assert back.turns_per_s[-1] == pytest.approx(0.0, abs=1e-14)


def test_tilted_level_it_turns_at_0_20_turns_a_second_so_the_flip_is_2_07_times_as_fast():
    f = e.figures(CHAIR, WHEEL)
    assert f.level_turns_per_s == pytest.approx(0.20, abs=0.005)
    assert f.flip_ratio == pytest.approx(2.07, abs=0.005)
    # A little more than two: the level wheel's own diameter turns with the chair.
    assert f.flip_ratio == pytest.approx(2 * f.level_inertia_kg_m2 / f.chair_inertia_kg_m2, rel=1e-14)
    assert e.run(FREE, WHEEL, ((0.0, 90.0),), 1.0).turns_per_s[-1] == pytest.approx(f.level_turns_per_s, rel=1e-12)


def test_without_friction_the_angular_momentum_about_the_vertical_is_kept_whatever_the_hands_do():
    moves = ((0.0, 40.0), (0.3, 170.0), (1.2, 10.0), (1.5, 120.0), (2.5, 0.0), (2.6, 180.0))
    run = e.run(FREE, WHEEL, moves, 4.0)
    l_w = e.spin_momentum(WHEEL)
    assert all(m == pytest.approx(l_w, rel=1e-13) for m in run.momentum)
    # At every tilt the chair turns as if it had come there straight from rest.
    for tilt_deg, rate in zip(run.tilt_deg, run.turns_per_s, strict=True):
        assert rate * 2 * math.pi == pytest.approx(
            e.from_rest_rad_s(FREE, WHEEL, math.radians(tilt_deg)), rel=1e-12, abs=1e-15
        )
    # The chair's part and the wheel's upright part add up to it at every step.
    i0 = e.chair_inertia_kg_m2(FREE, WHEEL, math.radians(run.tilt_deg[100]))
    rate0 = run.turns_per_s[100] * 2 * math.pi
    assert i0 * rate0 + l_w * math.cos(math.radians(run.tilt_deg[100])) == pytest.approx(l_w, rel=1e-13)


def test_the_hands_give_12_9_nm_turning_the_axle_half_a_turn_a_second_and_the_chair_gets_its_vertical_part():
    f = e.figures(CHAIR, WHEEL)
    assert f.flip_torque_n_m == pytest.approx(12.9, abs=0.05)
    assert math.pi == e.TILT_RATE_RAD_S
    run = e.run(FREE, WHEEL, OVER, 1.5)
    assert max(run.torque_n_m) == pytest.approx(f.flip_torque_n_m, rel=1e-12)
    # The push over each step is the torque times the sine of the tilt in its middle, to the step's sin x/x.
    for n in range(1, 61):
        middle = math.radians((run.tilt_deg[n - 1] + run.tilt_deg[n]) / 2)
        assert run.push_n_m[n] == pytest.approx(f.flip_torque_n_m * math.sin(middle), rel=5e-4)
    # Next to upright it gets almost nothing, at the level all of it.
    assert run.push_n_m[1] < 0.03 * f.flip_torque_n_m
    assert max(run.push_n_m) == pytest.approx(f.flip_torque_n_m, rel=5e-4)
    # Held still, nothing.
    assert run.torque_n_m[-1] == 0.0 and run.push_n_m[-1] == 0.0


def test_turned_over_the_chair_holds_10_6_j_which_only_the_person_can_have_given():
    f = e.figures(CHAIR, WHEEL)
    assert f.flip_energy_j == pytest.approx(10.6, abs=0.05)
    # ½·I_c·Ω² = (2·I_w·ω)²/(2·I_c), and the loop's chair has it once the axle is over.
    assert f.flip_energy_j == pytest.approx((2 * f.wheel_momentum) ** 2 / (2 * f.chair_inertia_kg_m2), rel=1e-14)
    run = e.run(FREE, WHEEL, OVER, 1.5)
    omega = run.turns_per_s[-1] * 2 * math.pi
    assert f.chair_inertia_kg_m2 * omega**2 / 2 == pytest.approx(f.flip_energy_j, rel=1e-12)
    # The wheel's own spin energy is what it was: its spin along the axle is kept.
    assert e.spin_rad_s(WHEEL) == 2 * math.pi * WHEEL.turns_per_s


def test_turned_over_and_held_the_bearing_stops_the_chair_after_82_s():
    f = e.figures(CHAIR, WHEEL)
    assert CHAIR.friction_n_m == 0.1
    assert f.stops_after_s == pytest.approx(82.1, abs=0.05)
    run = e.run(CHAIR, WHEEL, OVER, 85.0)
    stopped = next(t for t, rate in zip(run.t, run.turns_per_s, strict=True) if t > 1 and rate == 0.0)
    assert stopped == pytest.approx(f.stops_after_s, abs=2 * e.STEP_S)
    # It slows in a straight line: the same each second.
    second = round(1 / e.STEP_S)
    drops = [run.turns_per_s[n] - run.turns_per_s[n + second] for n in (120, 1200, 3000)]
    assert drops[0] == pytest.approx(drops[1], rel=1e-9) and drops[1] == pytest.approx(drops[2], rel=1e-9)
    assert e.figures(FREE, WHEEL).stops_after_s is None


def test_brought_back_after_ten_seconds_the_chair_turns_back_at_0_053_turns_a_second_until_the_bearing_stops_it():
    f = e.figures(CHAIR, WHEEL)
    assert e.REPLAY == ((1.0, 180.0), (11.0, 0.0)) and e.REPLAY_S == 30.0
    assert f.back_turns_per_s == pytest.approx(-0.053, abs=0.0005)
    run = e.run(CHAIR, WHEEL, e.REPLAY, e.REPLAY_S)
    l_w = e.spin_momentum(WHEEL)
    back = next(n for n, t in enumerate(run.t) if t > 11.0 and run.tilt_deg[n] == 0.0)
    # What the bearing took is what the chair turns back with.
    assert f.back_turns_per_s * 2 * math.pi * f.chair_inertia_kg_m2 == pytest.approx(
        run.momentum[back] - l_w, rel=1e-12
    )
    # Then it stops, and the angular momentum is the wheel's alone again.
    assert run.turns_per_s[-1] == 0.0
    assert run.momentum[-1] == pytest.approx(l_w, rel=1e-12)


def test_arms_out_the_chair_turns_slower_and_pulled_in_while_turning_faster_by_the_inertias():
    out, inn = e.Chair(reach_m=0.70), e.Chair(reach_m=0.45)
    assert e.figures(out, WHEEL).flip_turns_per_s < e.figures(CHAIR, WHEEL).flip_turns_per_s
    assert e.figures(inn, WHEEL).flip_turns_per_s > e.figures(CHAIR, WHEEL).flip_turns_per_s
    s = e.rest(WHEEL)
    for _ in range(60):
        s = e.step(e.Chair(reach_m=0.70, friction_n_m=0.0), WHEEL, s, math.pi, e.STEP_S)
    before = e.chair_rate_rad_s(out, WHEEL, s.momentum, s.tilt_rad)
    s = e.step(e.Chair(reach_m=0.45, friction_n_m=0.0), WHEEL, s, math.pi, e.STEP_S)
    after = e.chair_rate_rad_s(inn, WHEEL, s.momentum, s.tilt_rad)
    assert after / before == pytest.approx(
        e.chair_inertia_kg_m2(out, WHEEL, math.pi) / e.chair_inertia_kg_m2(inn, WHEEL, math.pi), rel=1e-12
    )


def test_the_hands_turn_the_axle_at_most_half_a_turn_a_second_and_land_on_the_wish():
    assert e.tilt_step(0.0, math.pi, 0.5) == pytest.approx(math.pi / 2, rel=1e-15)
    assert e.tilt_step(math.pi, 0.0, 0.25) == pytest.approx(0.75 * math.pi, rel=1e-15)
    assert e.tilt_step(1.0, 1.01, e.STEP_S) == 1.01
    assert e.friction_step(0.001, 0.1, 1.0) == 0.0
    assert e.friction_step(-0.001, 0.1, 1.0) == 0.0
    assert e.friction_step(-1.0, 0.1, 1.0) == pytest.approx(-0.9, rel=1e-15)


def test_it_refuses_what_is_not_a_wheel_a_chair_or_a_tilt():
    with pytest.raises(ValueError, match="rim"):
        e.Wheel(rim_kg=0.0)
    with pytest.raises(ValueError, match="radius"):
        e.Wheel(radius_m=1.0)
    with pytest.raises(ValueError, match="spins"):
        e.Wheel(turns_per_s=-1.0)
    with pytest.raises(ValueError, match="seated"):
        e.Chair(seated_kg_m2=0.1)
    with pytest.raises(ValueError, match="arm"):
        e.Chair(arm_kg=11.0)
    with pytest.raises(ValueError, match="shoulder"):
        e.Chair(shoulder_m=0.5)
    with pytest.raises(ValueError, match="hub"):
        e.Chair(reach_m=0.3)
    with pytest.raises(ValueError, match="friction"):
        e.Chair(friction_n_m=3.0)
    with pytest.raises(ValueError, match="upright"):
        e.tilt_step(0.0, 4.0, e.STEP_S)
    with pytest.raises(ValueError, match="step"):
        e.step(CHAIR, WHEEL, e.rest(WHEEL), 0.0, 0.0)
    with pytest.raises(ValueError, match="takes time"):
        e.push_n_m(WHEEL, 0.0, 1.0, 0.0)
    with pytest.raises(ValueError, match="lasts"):
        e.run(CHAIR, WHEEL, OVER, 200.0)


def test_a_wheel_at_rest_turns_nothing():
    still = e.Wheel(turns_per_s=0.0)
    f = e.figures(CHAIR, still)
    assert f.flip_turns_per_s == 0.0 and f.flip_ratio == 0.0 and f.stops_after_s is None
    assert f.back_turns_per_s == 0.0


def test_without_friction_the_chair_keeps_its_turn_while_held_over_and_stops_exactly_when_the_wheel_is_back():
    run = e.run(FREE, WHEEL, e.REPLAY, e.REPLAY_S)
    held = [rate for t, rate in zip(run.t, run.turns_per_s, strict=True) if 2.1 <= t <= 11.0]
    assert max(held) == min(held)
    back = next(n for n, t in enumerate(run.t) if t > 11.0 and run.tilt_deg[n] == 0.0)
    assert run.turns_per_s[back] == 0.0 and run.turns_per_s[-1] == 0.0
    assert e.figures(FREE, WHEEL).back_turns_per_s == 0.0


def test_its_checks_hold_with_the_figures_their_words_give():
    found = {r.key: r for r in checks.results("swivel")}
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert found["wheel"].measured == pytest.approx(4.11, abs=0.005)
    assert found["flip"].measured == pytest.approx(2.58, abs=0.005)
    assert found["flip"].measured / (2 * math.pi) == pytest.approx(0.41, abs=0.005)
    assert found["level"].measured == pytest.approx(1.25, abs=0.005)
    assert found["push"].measured == pytest.approx(12.9, abs=0.05)
    assert found["bearing"].measured == pytest.approx(2.27, abs=0.005)
    # The cases' settings: 2 kg at 33 cm, three turns a second, 0.1 N·m.
    assert found["bearing"].setting["friction_n_m"] == 0.1 and found["flip"].setting["friction_n_m"] == 0.0
