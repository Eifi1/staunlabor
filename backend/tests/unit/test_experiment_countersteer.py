"""Steering into a bend (``motorbike_lean.py``): Fajans's equations against his own figures and against solutions by
hand, the push to the left that leans to the right, the bars forced into the bend at once, the refusals, and every
figure the page's words state."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.countersteer import CASES
from staunlabor.domain.experiments import motorbike_lean as e

PAGE = e.Setup()
BICYCLE = e.Setup("bicycle", 7.0, 0.44)
#: Both machines over their sliders: slowest, as read, fastest; the least, the source's and the most push.
EVERYWHERE = [e.Setup("motorbike", v, push) for v in (10.0, 13.0, 16.0, 20.0, 22.0) for push in (1.0, 12.7, 20.0)] + [
    e.Setup("bicycle", v, push) for v in (4.0, 5.5, 7.0, 10.0) for push in (0.05, 0.44, 1.0)
]


def _left(s: e.Setup, seconds: float) -> list[e.Sample]:
    return e.run(s, [(0.0, -s.push_n_m)], False, seconds)


def _angles(s: e.Setup, seconds: float) -> tuple[float, float]:
    last = _left(s, seconds)[-1]
    return last.lean_deg, last.steer_deg


def test_a_push_to_the_left_turns_the_bars_left_first_then_right_while_the_hands_still_push_left():
    for s in EVERYWHERE:
        ride = _left(s, 1.5)
        f = e.figures(s)
        assert min(p.steer_deg for p in ride) < 0
        # The caption: the bars are past straight before the hands let up at a second and a half, and stay right.
        assert f.back_s < 0.75 < e.PUSH_S == 1.5
        later = [p for p in ride if f.back_s + 0.01 < p.t_s < 1.45]
        assert all(p.steer_deg > 0 and p.torque_n_m < 0 for p in later), s
        assert all(p.lean_deg > 0 for p in ride[2:]), s


def test_the_course_of_the_pages_push():
    f = e.figures(PAGE)
    assert round(f.first_steer_deg, 2) == 0.05
    assert round(f.back_s, 1) == 0.5
    assert (round(f.most_lean_deg, 1), round(f.most_lean_s, 1)) == (11.3, 1.8)
    assert round(f.aside_cm, 1) == 2.3
    # Then a right-hand bend: lean and bars both to the right.
    lean, steer = _angles(PAGE, 2.0)
    assert lean > 11 and steer > 0.4
    # The hands only damp: ten seconds after the push began.
    assert round(_angles(PAGE, 10.0)[0], 1) == 5.8


def test_the_bicycle_goes_aside_no_further_than_the_sources_examples():
    f = e.figures(BICYCLE)
    assert (round(f.aside_cm, 1), round(f.most_lean_deg, 1)) == (5.8, 11.2)
    # "less than 6 cm in all the examples shown here"
    assert e.figures(PAGE).aside_cm < f.aside_cm < 6


def test_the_wheels_run_left_and_the_centre_of_mass_does_not_follow():
    ride = _left(PAGE, 1.2)
    assert min(p.weight_m for p in ride) > -0.001
    assert min(p.wheels_m for p in ride) == pytest.approx(-0.023, abs=5e-4)
    # The trick's chart holds both lines, 5 cm to the left to 20 cm to the right.
    assert max(p.weight_m for p in ride) < 0.20
    assert all(p.wheels_m > -0.05 for p in ride)


def test_the_bend_of_two_hundred_metres():
    f = e.figures(PAGE)
    assert f.bend_m == 200
    assert round(math.degrees(math.atan(20**2 / (e.G_M_S2 * 200))), 1) == 11.5
    # Fajans's figure 3(b) draws the equilibrium at 12 degrees, and 3(a) some 1 N*m in the bend.
    assert round(f.bend_lean_deg, 1) == 12.0
    assert round(f.bend_steer_deg, 2) == 0.44
    assert round(f.hold_n_m, 1) == 1.0
    assert round(20 * 3.6) == 72
    # A bend to the right (lean and bars positive), held: nothing changes, and the torque is to the left.
    lean, steer = math.radians(f.bend_lean_deg), math.radians(f.bend_steer_deg)
    k = e.terms(PAGE)
    assert k.gravity * lean == pytest.approx(k.away * steer)
    assert -f.hold_n_m + k.trail_lean * lean - k.trail_steer * steer == pytest.approx(0, abs=1e-9)
    # His figure 2(b), the bicycle's: 11.5 degrees and some 2.3.
    b = e.figures(BICYCLE)
    assert (b.bend_m, round(b.bend_lean_deg, 1), round(b.bend_steer_deg, 1)) == (25, 11.5, 2.3)


def test_the_sources_own_push_and_hold_ride_its_bend():
    """Fajans's figure 3: 12.7 N*m, then what holds the bend; the lean settles near the 12 degrees he draws."""
    f = e.figures(PAGE)
    holds = [(e.PUSH_PART_S * 2 + i * 1.0, -f.hold_n_m) for i in range(8)]
    lean = e.run(PAGE, [(0.0, -12.7), *holds], False, 6.0)[-1].lean_deg
    assert lean == pytest.approx(12.0, abs=0.7)


def test_the_bars_forced_right_throw_the_machine_to_the_left():
    f = e.figures(PAGE)
    assert round(f.fall_s, 2) == 0.47
    for s in EVERYWHERE:
        ride = e.run(s, [], True, 5.0)
        assert ride[-1].lean_deg <= -30
        assert all(p.lean_deg < 0 for p in ride[1:])
        assert all(p.wheels_m >= 0 for p in ride)
        assert abs(ride[-1].t_s - e.figures(s).fall_s) <= 0.001


def test_the_gyroscopes_share_is_small_and_the_same_at_every_speed():
    shares = {round(e.figures(e.Setup(speed_m_s=v)).spin_share, 12) for v in (10.0, 15.0, 22.0)}
    assert len(shares) == 1
    assert round(100 * shares.pop()) == 3
    assert round(100 * e.figures(BICYCLE).spin_share, 1) == 0.5


def test_the_spin_helps_to_turn_the_bars_back():
    """The only place it counts: with the lean growing to the right, ``H * lean'`` turns the bars to the right."""
    k = e.terms(PAGE)
    ride = _left(PAGE, 1.0)
    rate = math.radians(ride[600].lean_deg - ride[599].lean_deg) / e.STEP_S
    assert k.spin * rate > 5


def test_the_push_scales_and_mirrors():
    small, large = _angles(replace(PAGE, push_n_m=5.0), 2.0), _angles(replace(PAGE, push_n_m=10.0), 2.0)
    assert large == pytest.approx((2 * small[0], 2 * small[1]))
    right = e.run(PAGE, [(0.0, 12.7)], False, 2.0)[-1]
    assert (right.lean_deg, right.steer_deg) == pytest.approx(tuple(-a for a in _angles(PAGE, 2.0)))


def test_without_the_arms_damping_the_bars_shake_until_the_machine_is_down(monkeypatch):
    """So the machine that rights itself has hands on its bars: "hands off" would be false."""
    for s in (PAGE, BICYCLE):
        assert abs(_angles(s, 10.0)[0]) < 12
        monkeypatch.setitem(e.MACHINES, s.machine, replace(e.MACHINES[s.machine], damping_n_m_s=0.0))
        ride = _left(s, 10.0)
        assert abs(ride[-1].lean_deg) >= 30 and ride[-1].t_s < 7, s


def _back(s: e.Setup, wait: float, push: float) -> tuple[float, float]:
    """The lean before a push to the right, and three seconds after it began."""
    ride = e.run(s, [(0.0, -s.push_n_m), (wait, push)], False, wait + 3.0)
    return ride[round(wait / e.STEP_S)].lean_deg, ride[-1].lean_deg


def test_a_push_the_other_way_sets_it_upright_and_one_too_strong_leans_it_to_the_other_side():
    before, after = _back(PAGE, 4.0, 9.0)
    assert before > 9 and abs(after) < 0.2
    # As strong as the first it is too much, the more so the longer the machine has righted itself.
    assert [round(_back(PAGE, wait, 12.7)[1], 1) for wait in (4.0, 10.0)] == [-3.0, -6.0]
    assert round(_back(BICYCLE, 4.0, 0.44)[1], 1) == -0.5


def test_the_bars_turn_to_the_side_the_machine_tips_to():
    """The bicycle nobody steers: with no push, the lean and its growth both turn the bars their way."""
    for s in (PAGE, BICYCLE):
        k = e.terms(s)
        assert k.trail_lean > 0 and k.spin > 0
        tipped = e.step(s, [], False, 0.0, (0.05, 0.1, 0.0, 0.0, 0.0, 0.0))
        assert tipped[2] > 0


def test_the_push_rises_holds_and_falls_half_a_second_each():
    assert [round(e.push_shape(t), 3) for t in (0.0, 0.25, 0.5, 0.8, 1.0, 1.25, 1.5, 9.0)] == [
        0,
        0.5,
        1,
        1,
        1,
        0.5,
        0,
        0,
    ]
    assert e.torque_n_m([(0.0, -12.7), (0.5, 2.0)], 1.0) == pytest.approx(-10.7)
    # The slider's hint: grips half a metre apart, a couple of 25 N on each.
    assert round(PAGE.push_n_m / 0.5) == 25


def test_half_the_step_gives_the_same_ride(monkeypatch):
    whole = _angles(PAGE, 2.0)
    monkeypatch.setattr(e, "STEP_S", 0.0005)
    assert _angles(PAGE, 2.0) == pytest.approx(whole, rel=1e-5)


def test_a_ride_ends_at_thirty_degrees():
    ride = _left(e.Setup("bicycle", 4.0, 1.0), 5.0)
    assert 30 <= ride[-1].lean_deg < 30.2
    assert ride[-1].t_s < 2


def test_it_refuses_what_it_cannot_ride():
    with pytest.raises(ValueError, match="motorbike or the bicycle"):
        e.Setup("car")
    for speed in (9.9, 22.1, math.nan):
        with pytest.raises(ValueError, match="10 to 22 m/s"):
            e.Setup(speed_m_s=speed)
    with pytest.raises(ValueError, match="4 to 10 m/s"):
        e.Setup("bicycle", 20.0, 0.44)
    for push in (0.0, 51.0, math.nan):
        with pytest.raises(ValueError, match="the push is"):
            e.Setup(push_n_m=push)
    for seconds in (0.0, 31.0):
        with pytest.raises(ValueError, match="up to 30 s"):
            e.run(PAGE, [], False, seconds)


def test_the_checks_hold_and_say_the_figures_they_state():
    values = {c.key: (c.measured(), c.expected()) for c in CASES}
    for c in CASES:
        measured, expected = values[c.key]
        assert abs(measured - expected) <= c.tolerance * abs(expected), c.key
    assert [round(v, 4) for v in values["spin_motorbike"]] == [0.0295, 0.029]
    assert [round(v, 5) for v in values["spin_bicycle"]] == [0.00461, 0.00459]
    assert round(values["spin_bicycle"][1], 4) == 0.0046
    # The wheel's mass behind the source's 9.0 kg, and the lean's 4.4 % by its two parts.
    assert round(e.MOTORBIKE.wheel_kg_m2 / e.MOTORBIKE.wheel_m**2, 2) == 9.16
    measured, expected = values["lean"]
    assert round(100 * (measured / expected - 1), 1) == 4.4
    tangent = math.tan(math.radians(expected))
    assert round(100 * (tangent / math.radians(expected) - 1), 1) == 1.4
    assert round(values["hold"][0], 2) == 1.04
    assert (e.MOTORBIKE.wheelbase_m, e.MOTORBIKE.mass_kg) == (1.54, 300)
