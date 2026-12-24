"""The ball that does not tumble against the physics its page states: every figure of the prose is asserted here."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import spiralpass as checks
from staunlabor.domain.experiments import spinning_football as engine

pytestmark = pytest.mark.unit

PAGE = engine.Throw()
F = engine.figures(PAGE)
SHOWN, STILL, AIRLESS = engine.flights(PAGE)
#: The ranges at the spins the page's chart is drawn from.
CURVE = {rpm: engine.fly(replace(PAGE, spin_rpm=float(rpm))).range_m for rpm in range(0, 1001, 50)}


def _drag_coefficient(off_deg: float) -> float:
    """The drag's coefficient as the motion feels it, read back from the rates of a level flight."""
    a = math.radians(off_deg)
    v = 20.0
    y = (0.0, 0.0, v, 0.0, 0.0, 0.0, 0.0, math.cos(a), math.sin(a), 0.0)
    return -engine._rates(y, True)[2] * engine.MASS_KG / engine._push_n(v)


def test_the_page_throws_the_long_bomb_with_600_turns_a_minute():
    assert (PAGE.speed_m_s, PAGE.launch_deg, PAGE.spin_rpm, PAGE.tilt_deg, PAGE.air) == (27.4, 30.0, 600.0, 0.0, True)
    assert f"{100 * engine.WIDTH_M:.1f}" == "17.3" and engine.MASS_KG == 0.410
    assert (engine.SPIN_KG_M2, engine.CROSS_KG_M2, engine.AIR_KG_M3) == (0.00194, 0.00321, 1.225)


def test_with_a_spin_it_lands_at_50_metres_and_without_one_it_tumbles_to_43():
    assert f"{F.range_m:.0f}" == "50" and f"{F.still_range_m:.1f}" == "42.8"
    assert f"{F.airless_range_m:.1f}" == "66.3"
    assert f"{F.greatest_deg:.0f}" == "13"
    assert STILL.greatest_deg > 170


def test_without_a_spin_it_flies_broadside_after_four_tenths_of_a_second():
    assert f"{next(m.t_s for m in STILL.moments if m.off_deg >= 90):.1f}" == "0.4"


def test_broadside_the_air_brakes_it_four_times_as_hard():
    assert f"{F.side_drag_n / F.nose_drag_n:.1f}" == "4.1"


def test_the_nose_circles_about_once_a_second_with_a_quick_trembling():
    assert F.slow_hz is not None and F.quick_hz is not None
    assert f"{F.slow_hz:.2f}" == "0.95" and f"{F.quick_hz:.1f}" == "5.1"
    # Dzielski and Blackburn print 32.01 rad/s for the quick one.
    assert 2 * math.pi * F.quick_hz == pytest.approx(32.01, rel=0.01)


def test_the_stepped_flight_circles_as_the_formula_says():
    # Without weight's bend the middle is the path; here a small tilt at a speed that hardly changes in a tenth of a
    # second shows the slow turn: from above to the right.
    moments = engine.fly(replace(PAGE, tilt_deg=5.0)).moments
    quarter = next(m for m in moments if m.t_s >= 0.25)
    assert quarter.right > 0.05


def test_pushed_up_the_nose_goes_right_and_pushed_right_it_goes_down():
    spin = engine.SPIN_KG_M2 * PAGE.spin_rpm * math.pi / 30
    a = math.radians(5)
    up = (0.0, 0.0, 20.0, 0.0, spin * math.cos(a), spin * math.sin(a), 0.0, math.cos(a), math.sin(a), 0.0)
    side = (0.0, 0.0, 20.0, 0.0, spin * math.cos(a), 0.0, spin * math.sin(a), math.cos(a), 0.0, math.sin(a))
    # The angular momentum, and with it the axis, moves to the right (z), and down (-y).
    assert engine._rates(up, True)[6] > 0 and engine._rates(up, True)[5] == 0
    assert engine._rates(side, True)[5] < 0 and engine._rates(side, True)[6] == 0


def test_the_middle_of_the_circles_stands_three_and_a_half_degrees_to_the_right():
    assert f"{F.lean_deg:.1f}" == "3.5"
    rights = [m.right for m in SHOWN.moments]
    assert sum(rights) / len(rights) > 0
    faster, more = engine.figures(replace(PAGE, speed_m_s=30.0)), engine.figures(replace(PAGE, spin_rpm=900.0))
    assert faster.lean_deg == pytest.approx(F.lean_deg * (27.4 / 30) ** 3)
    assert more.lean_deg == pytest.approx(F.lean_deg * 1.5)


def test_the_least_spin_is_437_turns_and_grows_as_the_speed():
    assert f"{F.needed_rpm:.0f}" == "437" and f"{engine.needed_rpm(20.0):.0f}" == "319"
    assert engine.needed_rpm(30.0) == pytest.approx(1.5 * engine.needed_rpm(20.0))
    assert engine.figures(replace(PAGE, spin_rpm=430.0)).slow_hz is None
    assert engine.figures(replace(PAGE, spin_rpm=440.0)).slow_hz is not None


def test_in_this_throw_360_turns_already_keep_the_nose_within_30_degrees():
    # The page calls the nose ahead up to 30 degrees; its slider goes in tens. The ball slows down, so less than the
    # launch's 437 is enough.
    greatest = {rpm: engine.figures(replace(PAGE, spin_rpm=float(rpm))).greatest_deg for rpm in range(300, 441, 10)}
    assert min(rpm for rpm, deg in greatest.items() if deg <= 30) == 360
    assert all(deg <= 30 for rpm, deg in greatest.items() if rpm >= 360)


def test_more_spin_wins_no_distance_and_very_little_is_worse_than_none():
    assert [f"{CURVE[rpm]:.1f}" for rpm in (0, 100, 450, 1000)] == ["42.8", "40.5", "50.8", "49.4"]
    assert max(CURVE, key=lambda rpm: CURVE[rpm]) == 450
    stiff = engine.figures(replace(PAGE, spin_rpm=1000.0))
    assert stiff.greatest_deg > 2 * F.greatest_deg


def test_without_air_the_nose_keeps_its_direction_and_arrives_pointing_up():
    bare = engine.figures(replace(PAGE, air=False))
    assert bare.landing_deg == pytest.approx(60.0, abs=1e-4)
    assert (bare.needed_rpm, bare.slow_hz, bare.lean_deg) == (None, None, None)
    flight = engine.fly(replace(PAGE, air=False))
    assert all(m.pitch_deg == pytest.approx(30.0, abs=1e-6) for m in flight.moments)


def test_the_drag_runs_from_nose_on_to_broadside_as_the_page_writes_it():
    assert _drag_coefficient(0) == pytest.approx(0.19) and _drag_coefficient(90) == pytest.approx(0.775)
    # Read off the wind tunnel's figure 7 by eye: about 0.34, 0.48 and 0.63.
    for off, read in ((30, 0.34), (45, 0.48), (60, 0.63)):
        assert _drag_coefficient(off) == pytest.approx(read, abs=0.01)


def test_the_torque_is_nought_nose_on_and_broadside_and_was_measured_to_50_degrees():
    for a in (0.0, math.pi / 2):
        y = (0.0, 0.0, 20.0, 0.0, 0.0, 0.0, 0.0, math.cos(a), math.sin(a), 0.0)
        assert engine._rates(y, True)[6] == pytest.approx(0.0, abs=1e-12)
    assert (engine.TORQUE, engine.TORQUE_TO_DEG) == (0.165, 50.0)


def test_half_the_torque_gives_the_other_papers_slow_circling():
    h = engine.SPIN_KG_M2 * PAGE.spin_rpm * math.pi / 30 / engine.CROSS_KG_M2
    # Price, Moss and Gay: 2.52 rad/s, the torque over the spin's angular momentum.
    assert engine._stiffness(PAGE.speed_m_s) / 2 / h == pytest.approx(2.52, rel=0.01)
    assert 2 * math.pi * F.slow_hz == pytest.approx(5.96, rel=0.01)


def test_the_nose_stays_one_long_and_the_spin_about_the_axis_is_kept():
    a = math.radians(30)
    spin = engine.SPIN_KG_M2 * 300 * math.pi / 30
    s = (math.cos(a), math.sin(a), 0.0)
    y = (0.0, 0.0, 27.4 * s[0], 27.4 * s[1], *(spin * c for c in s), *s)
    for _ in range(1000):
        y = engine.rk4(lambda _t, v: engine._rates(v, True), 0.0, y, engine.STEP_S)
    assert math.hypot(*y[7:]) == pytest.approx(1.0, abs=1e-6)
    assert sum(p * q for p, q in zip(y[4:7], y[7:], strict=True)) == pytest.approx(spin, rel=1e-5)


def test_a_finer_step_lands_at_the_same_place(monkeypatch):
    monkeypatch.setattr(engine, "STEP_S", 0.0005)
    assert engine.fly(PAGE).range_m == pytest.approx(F.range_m, abs=1e-3)
    assert engine.fly(replace(PAGE, spin_rpm=0.0)).range_m == pytest.approx(F.still_range_m, abs=1e-3)


@pytest.mark.parametrize(
    "bad", [{"speed_m_s": 9.0}, {"launch_deg": 61.0}, {"spin_rpm": 1001.0}, {"tilt_deg": -1.0}, {"spin_rpm": math.nan}]
)
def test_a_throw_out_of_bounds_is_refused(bad):
    with pytest.raises(ValueError):
        replace(PAGE, **bad)


def test_every_check_holds():
    assert [case.key for case in checks.CASES] == ["airless", "slow", "lean", "least", "broadside", "kept"]
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
