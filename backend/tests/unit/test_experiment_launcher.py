"""The ball launcher: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import ball_launcher as b
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

START = b.Launcher()
MPH = 0.44704
INCH = 0.0254


def _sub(a: b.Vec, c: b.Vec) -> b.Vec:
    return (a[0] - c[0], a[1] - c[1], a[2] - c[2])


def _contact_velocities(launcher: b.Launcher) -> tuple[b.Vec, b.Vec]:
    """The ball's surface at its two contacts, ``v·d + ω⃗ × (∓r·e)``."""
    d, e, w = b.heading(launcher), b.across(launcher), b.spin_vector(launcher)
    v = b.launch_speed_m_s(launcher)
    out = []
    for side in (-1.0, 1.0):
        arm = (side * b.BALL_RADIUS_M * e[0], side * b.BALL_RADIUS_M * e[1], side * b.BALL_RADIUS_M * e[2])
        turn = b.cross(w, arm)
        out.append((v * d[0] + turn[0], v * d[1] + turn[1], v * d[2] + turn[2]))
    return out[0], out[1]


def _pitch(mph: float, rpm: float, layout: b.Layout = "side") -> b.Launcher:
    """Nathan's pitch: ``v ± r·ω`` at the rims, level from 2 m, read at 55 ft."""
    v, rw = mph * MPH, b.BALL_RADIUS_M * rpm * 2 * math.pi / 60
    return b.Launcher(
        wheel1_m_s=v + rw, wheel2_m_s=v - rw, layout=layout, elevation_deg=0.0, height_m=2.0, distance_m=55 * 0.3048
    )


def test_the_page_starts_with_the_wheels_side_by_side_at_30_and_20_m_s_throwing_a_baseball_10_degrees_up_from_1_m():
    assert (START.wheel1_m_s, START.wheel2_m_s, START.layout) == (30.0, 20.0, "side")
    assert (START.elevation_deg, START.height_m, START.distance_m, START.air_kg_m3) == (10.0, 1.0, 15.0, 1.23)
    # Nathan's official ball and air, Kagan and Nathan's drag to two digits.
    assert (b.BALL_KG, b.BALL_RADIUS_M, b.AIR_KG_M3, b.DRAG) == (0.145, 0.0364, 1.23, 0.35)
    assert abs(b.DRAG - 0.346) < 0.005


def test_rolling_on_both_rims_the_ball_leaves_at_their_mean_and_spins_at_their_difference_over_its_diameter():
    f = b.figures(START)
    assert f.launch_m_s == 25.0 and f.launch_m_s * 3.6 == pytest.approx(90.0, rel=1e-12)
    assert f.spin_rad_s == pytest.approx(10 / (2 * 0.0364), rel=1e-14)
    assert f.turns_per_s == pytest.approx(21.86, abs=0.005)
    assert f.turns_per_s * 60 == pytest.approx(1312, abs=0.5)
    # At both contacts the ball's surface moves as the rim it touches, in every layout and angle.
    for rims in ((30.0, 20.0), (12.0, 38.0), (0.0, 50.0), (25.0, 25.0)):
        for layout in ("side", "stacked"):
            for elevation in (0.0, 10.0, 45.0):
                launcher = b.Launcher(wheel1_m_s=rims[0], wheel2_m_s=rims[1], layout=layout, elevation_deg=elevation)
                first, second = _contact_velocities(launcher)
                d = b.heading(launcher)
                for got, rim in ((first, rims[0]), (second, rims[1])):
                    assert max(map(abs, _sub(got, (rim * d[0], rim * d[1], rim * d[2])))) < 1e-12


def test_the_spin_factor_is_the_rims_difference_over_their_sum_whatever_the_ball():
    assert b.spin_factor(START) == pytest.approx(0.2, rel=1e-14)
    for rims in ((30.0, 20.0), (12.0, 38.0), (31.0, 29.0), (49.0, 1.0)):
        launcher = b.Launcher(wheel1_m_s=rims[0], wheel2_m_s=rims[1])
        assert b.spin_factor(launcher) == pytest.approx(abs(rims[0] - rims[1]) / sum(rims), rel=1e-14)
    assert b.spin_factor(b.Launcher(wheel1_m_s=25.0, wheel2_m_s=25.0)) == 0.0
    assert b.spin_factor(b.Launcher(wheel1_m_s=0.0, wheel2_m_s=50.0)) == pytest.approx(1.0, rel=1e-14)
    # Both rims twice as fast: the same spin factor.
    assert b.spin_factor(b.Launcher(wheel1_m_s=48.0, wheel2_m_s=32.0)) == pytest.approx(0.2, rel=1e-14)


def test_the_lift_coefficient_is_sawicki_hubbard_and_stronges_two_lines_meeting_at_the_knee():
    assert b.lift_coefficient(0.0) == 0.0
    assert b.lift_coefficient(0.05) == pytest.approx(0.075, rel=1e-14)
    assert b.lift_coefficient(0.1) == pytest.approx(0.15, rel=1e-14)
    assert b.lift_coefficient(0.1 - 1e-12) == pytest.approx(0.15, abs=1e-11)
    assert b.lift_coefficient(0.2) == pytest.approx(0.21, rel=1e-14)
    assert b.lift_coefficient(0.6) == pytest.approx(0.45, rel=1e-14)
    assert b.lift_coefficient(1.0) == pytest.approx(0.69, rel=1e-14)


def test_at_the_launch_the_lift_is_a_quarter_of_the_weight_and_four_times_as_much_with_both_rims_twice_as_fast():
    f = b.figures(START)
    area = math.pi * 0.0364**2
    assert f.lift_coefficient == pytest.approx(0.21, rel=1e-14)
    assert f.lift_m_s2 == pytest.approx(0.5 * 1.23 * 0.21 * area * 25.0**2 / 0.145, rel=1e-14)
    assert f.lift_m_s2 == pytest.approx(2.32, abs=0.005)
    assert f.lift_share == pytest.approx(0.24, abs=0.005)
    assert f.drag_m_s2 == pytest.approx(0.5 * 1.23 * 0.35 * area * 25.0**2 / 0.145, rel=1e-14)
    assert f.drag_m_s2 == pytest.approx(3.86, abs=0.005)
    faster = b.figures(b.Launcher(wheel1_m_s=60.0 / 1.25, wheel2_m_s=40.0 / 1.25))
    assert faster.lift_m_s2 == pytest.approx(1.6**2 * f.lift_m_s2, rel=1e-12)


def test_side_by_side_the_ball_bends_towards_the_slower_wheel_43_cm_at_15_m_and_the_mirror_throw_the_other_way():
    f = b.figures(START)
    assert f.bend_m == pytest.approx(0.431, abs=0.0005)
    assert f.landing_m == pytest.approx(24.2, abs=0.05)
    assert f.landing_side_m == pytest.approx(1.13, abs=0.005)
    assert f.flight_s == pytest.approx(1.06, abs=0.005)
    assert f.plain_landing_m == pytest.approx(24.26, abs=0.005)
    mirror = b.figures(replace(START, wheel1_m_s=20.0, wheel2_m_s=30.0))
    assert mirror.bend_m == pytest.approx(-f.bend_m, rel=1e-12)
    assert mirror.landing_side_m == pytest.approx(-f.landing_side_m, rel=1e-12)


def test_one_above_the_other_backspin_floats_the_ball_and_topspin_makes_it_dive():
    floats = b.figures(replace(START, layout="stacked"))
    assert floats.bend_m == pytest.approx(0.427, abs=0.0005)
    assert floats.landing_m == pytest.approx(29.1, abs=0.05)
    assert floats.landing_side_m == 0.0
    dives = b.figures(replace(START, wheel1_m_s=20.0, wheel2_m_s=30.0, layout="stacked"))
    assert dives.bend_m == pytest.approx(-0.426, abs=0.0005)
    assert dives.landing_m == pytest.approx(20.9, abs=0.05)
    assert floats.plain_landing_m == dives.plain_landing_m == pytest.approx(24.26, abs=0.005)


def test_equal_rims_throw_without_spin_straight_ahead_and_without_air_nothing_bends():
    straight = b.figures(replace(START, wheel1_m_s=25.0, wheel2_m_s=25.0))
    assert straight.bend_m == 0.0 and straight.landing_side_m == 0.0 and straight.turns_per_s == 0.0
    assert all(x == 0.0 for x in b.fly(replace(START, wheel1_m_s=25.0, wheel2_m_s=25.0)).x_m)
    airless = b.figures(replace(START, air_kg_m3=0.0))
    assert airless.turns_per_s == pytest.approx(21.86, abs=0.005)
    assert airless.bend_m == 0.0 and airless.lift_m_s2 == 0.0 and airless.drag_m_s2 == 0.0


def test_without_air_the_flight_lands_where_the_vacuum_range_says_and_keeps_its_energy():
    for rims, elevation, height in ((25.0, 30.0, 1.0), (50.0, 45.0, 2.0), (10.0, 0.0, 1.5), (40.0, 20.0, 0.0)):
        launcher = b.Launcher(wheel1_m_s=rims, wheel2_m_s=rims, elevation_deg=elevation, height_m=height, air_kg_m3=0.0)
        th = math.radians(elevation)
        up = rims * math.sin(th)
        expected = rims * math.cos(th) / G * (up + math.sqrt(up**2 + 2 * G * height))
        assert b.figures(launcher).landing_m == pytest.approx(expected, rel=1e-12)
        flight = b.fly(launcher)
        top = max(flight.z_m)
        assert top == pytest.approx(height + up**2 / (2 * G), abs=1e-3)
    assert b.figures(b.Launcher(wheel1_m_s=25.0, wheel2_m_s=25.0, elevation_deg=30.0, air_kg_m3=0.0)).landing_m == (
        pytest.approx(56.87, abs=0.005)
    )


def test_nathans_table_of_pitches_after_55_ft_is_met_within_half_an_inch():
    for mph, rpm, inches in ((75, 1000, 16), (75, 1800, 21), (90, 1000, 14), (90, 1800, 19)):
        f = b.figures(_pitch(mph, rpm))
        assert f.bend_m is not None and abs(f.bend_m / INCH - inches) < 0.5, (mph, rpm)
        # Thrown level from 2 m it passes 55 ft before it lands.
        assert f.distance_height_m is not None and f.distance_height_m > 0.4
    pitch = _pitch(75, 1800)
    f = b.figures(pitch)
    assert f.bend_m == pytest.approx(0.540, abs=0.0005)
    assert f.bend_m / INCH == pytest.approx(21.3, abs=0.05)
    assert f.spin_factor == pytest.approx(0.20, abs=0.005)
    # 75 mph, 1800 turns a minute: the rims at 33.5 m/s ± r·ω, read at 55 ft.
    assert f.launch_m_s == pytest.approx(33.5, abs=0.05)
    assert (pitch.wheel1_m_s, pitch.wheel2_m_s) == (pytest.approx(40.39, abs=0.005), pytest.approx(26.67, abs=0.005))
    assert pitch.distance_m == pytest.approx(16.76, abs=0.005)


def test_the_flight_is_stepped_every_5_ms_its_landing_and_its_distance_found_by_forty_halvings():
    assert (b.STEP_S, b.CUT_HALVINGS) == (0.005, 40)
    assert b.spin_rad_s(START) == pytest.approx(137.4, abs=0.05)


def test_a_throw_that_lands_before_the_distance_has_no_bend_and_a_tenth_of_the_step_changes_nothing_a_page_shows(
    monkeypatch: pytest.MonkeyPatch,
):
    short = b.figures(b.Launcher(wheel1_m_s=8.0, wheel2_m_s=6.0, elevation_deg=0.0, distance_m=30.0))
    assert short.bend_m is None and short.distance_s is None
    throws = (START, replace(START, layout="stacked", wheel1_m_s=50.0, wheel2_m_s=10.0, elevation_deg=30.0))
    coarse = [b.fly(launcher) for launcher in throws]
    monkeypatch.setattr(b, "STEP_S", b.STEP_S / 10)
    for launcher, before in zip(throws, coarse, strict=True):
        fine = b.fly(launcher)
        assert abs(before.y_m[-1] - fine.y_m[-1]) < 1e-9
        assert abs(before.end_s - fine.end_s) < 1e-9


def test_every_throw_the_page_allows_comes_down_within_the_longest_flight():
    longest = 0.0
    for rims in ((0.0, 50.0), (50.0, 0.0), (50.0, 10.0), (50.0, 50.0), (1.0, 1.0)):
        for layout in ("side", "stacked"):
            for elevation in (0.0, 45.0):
                for air in (0.0, 1.5):
                    launcher = b.Launcher(
                        wheel1_m_s=rims[0],
                        wheel2_m_s=rims[1],
                        layout=layout,
                        elevation_deg=elevation,
                        height_m=2.0,
                        air_kg_m3=air,
                    )
                    flight = b.fly(launcher)
                    assert flight.landed
                    longest = max(longest, flight.end_s)
    assert longest == pytest.approx(7.27, abs=0.005)
    assert longest < b.MAX_DURATION_S


def test_the_launcher_refuses_what_it_cannot_be():
    for bad in (
        {"wheel1_m_s": -1.0},
        {"wheel2_m_s": 51.0},
        {"wheel1_m_s": 1.0, "wheel2_m_s": 0.5},
        {"layout": "crossed"},
        {"elevation_deg": 50.0},
        {"height_m": 2.5},
        {"distance_m": 0.5},
        {"air_kg_m3": 2.0},
    ):
        with pytest.raises(ValueError):
            b.Launcher(**bad)  # type: ignore[arg-type]
    with pytest.raises(ValueError):
        b.lift_coefficient(-0.1)


def test_the_launcher_checks_hold_within_their_tolerances_and_state_what_their_words_say():
    found = {r.key: r for r in checks.results("launcher")}
    assert set(found) == {"contact", "lift", "drag", "table", "vacuum"}
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert found["contact"].derived and not any(r.derived for k, r in found.items() if k != "contact")
    assert found["contact"].measured == pytest.approx(21.862, abs=0.0005)
    assert found["lift"].measured == pytest.approx(2.317, abs=0.0005)
    assert found["drag"].expected == pytest.approx(3.818, abs=0.0005)
    assert found["drag"].measured == pytest.approx(3.862, abs=0.0005)
    assert found["drag"].deviation == pytest.approx(0.012, abs=0.0005)
    assert found["table"].expected == pytest.approx(53.34, abs=0.005)
    assert found["table"].measured == pytest.approx(54.0, abs=0.05)
    assert found["table"].deviation == pytest.approx(0.013, abs=0.0005)
    assert found["vacuum"].measured == pytest.approx(56.87, abs=0.005)
