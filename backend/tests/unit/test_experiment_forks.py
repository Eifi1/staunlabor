"""The balancing forks: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import balance_forks as f
from staunlabor.domain.experiments import forks_swing_rad
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

BUILD = f.ForkBalance()
BURNT = f.ForkBalance(burnt=True)
DOWN = f.ForkBalance(angle_deg=90.0)
UP = f.ForkBalance(angle_deg=-20.0)


def test_the_fork_is_20_5_cm_and_38_g_with_a_6_cm_head_and_the_toothpick_6_5_cm_and_0_13_g():
    assert (BUILD.fork.length_m, BUILD.fork.mass_kg, BUILD.fork.head_m, BUILD.fork.head_height_m) == (
        0.205,
        0.038,
        0.06,
        0.01,
    )
    assert (BUILD.toothpick.length_m, BUILD.toothpick.mass_kg) == (0.065, 0.00013)
    # The toothpick: birch at about 650 kg/m³, 2 mm thick.
    assert 650 * math.pi * 0.001**2 * 0.065 == pytest.approx(BUILD.toothpick.mass_kg, rel=0.03)
    # The page's build: the joint 5 cm out from the rim, the forks 60° below the toothpick.
    assert (BUILD.crossing_m, BUILD.angle_deg, BUILD.burnt) == (0.05, 60.0, False)
    assert round(f.mass_kg(BUILD) * 1000, 1) == 76.1


def test_the_centre_of_mass_is_the_weighted_average_of_two_even_forks_and_the_toothpick():
    a = math.radians(BUILD.angle_deg)
    half = BUILD.fork.length_m / 2
    forks_x, forks_z = BUILD.crossing_m - half * math.cos(a), -half * math.sin(a)
    stick_x = BUILD.crossing_m - BUILD.toothpick.length_m / 2
    m = 2 * BUILD.fork.mass_kg + BUILD.toothpick.mass_kg
    x, z = f.centre_m(BUILD)
    assert x == pytest.approx((2 * BUILD.fork.mass_kg * forks_x + BUILD.toothpick.mass_kg * stick_x) / m, rel=1e-12)
    assert z == pytest.approx(2 * BUILD.fork.mass_kg * forks_z / m, rel=1e-12)
    # A fork's head and handle at one weight per length: its centre at its middle.
    head, handle, *_ = f.parts(BUILD)
    middle = (head.mass_kg * head.x_m + handle.mass_kg * handle.x_m) / (head.mass_kg + handle.mass_kg)
    assert middle == pytest.approx(forks_x, rel=1e-13)


def test_at_rest_the_centre_hangs_8_9_cm_straight_below_the_rim_and_the_toothpick_lies_almost_level():
    fig = f.figures(BUILD)
    assert fig.hangs
    rest = math.radians(fig.tilt_deg)
    x, z = f.placed(f.centre_m(BUILD), rest)
    assert x == pytest.approx(0.0, abs=1e-15)
    assert -z == pytest.approx(fig.distance_m, rel=1e-14)
    assert round(fig.distance_m * 100, 1) == 8.9
    # 0.12 cm behind the rim along the toothpick, 8.86 cm across it; 76.13 g.
    assert (round(fig.centre_x_m * 100, 2), round(fig.centre_z_m * 100, 2)) == (-0.12, -8.86)
    assert round(fig.mass_kg * 1000, 2) == 76.13
    # Its outer end 0.8° up: almost level.
    assert round(fig.tilt_deg, 1) == -0.8
    assert round(fig.friction, 2) == 0.01
    assert round(fig.friction, 3) == 0.014


def test_the_forks_reach_5_cm_out_past_the_rim_and_their_handles_5_cm_back_behind_it():
    fig = f.figures(BUILD)
    assert round(fig.reach_m * 100, 1) == 5.0
    assert round(fig.back_m * 100, 1) == 5.0
    # The handles' ends hang 17.8 cm below the rim.
    rest = math.radians(fig.tilt_deg)
    assert round(-f.placed(f.handle_end(BUILD), rest)[1] * 100, 1) == 17.8
    assert round(fig.inside_m * 100, 1) == 1.5


def test_the_rest_is_the_lowest_the_centre_can_hang_and_anywhere_else_it_is_higher():
    rest = f.rest_tilt_rad(BUILD)
    assert rest is not None
    low = f.centre_height_m(BUILD, rest)
    for step_deg in (-90, -10, -0.1, 0.1, 10, 90):
        assert f.centre_height_m(BUILD, rest + math.radians(step_deg)) > low
    # Turned about the rim the centre keeps its distance: h = −d·cos(θ − θ₀).
    d = f.figures(BUILD).distance_m
    for tilt_deg in (-60.0, -5.0, 20.0, 75.0):
        t = math.radians(tilt_deg)
        assert f.centre_height_m(BUILD, t) == pytest.approx(-d * math.cos(t - rest), rel=1e-12)


def test_with_its_centre_above_the_toothpick_it_cannot_hang_and_on_the_line_neither():
    for b in (UP, f.ForkBalance(angle_deg=-30.0), f.ForkBalance(angle_deg=0.0)):
        fig = f.figures(b)
        assert fig.centre_z_m >= 0
        assert not fig.hangs and not f.hangs(b)
        assert (fig.tilt_deg, fig.period_s, fig.reach_m, fig.back_m, fig.friction) == (None,) * 5
    # Handles 20° up: the centre 3.5 cm above the toothpick.
    assert round(f.figures(UP).centre_z_m * 100, 1) == 3.5
    assert f.hangs(f.ForkBalance(angle_deg=0.5))


def test_the_moment_of_inertia_about_the_rim_is_each_part_s_own_moved_there_by_steiner():
    # Each fork an even rod about its end, m·ℓ²/3, moved to its centre and on to the rim.
    fork = BUILD.fork
    a = math.radians(BUILD.angle_deg)
    half = fork.length_m / 2
    cx, cz = BUILD.crossing_m - half * math.cos(a), -half * math.sin(a)
    rod = fork.mass_kg * fork.length_m**2 / 3 - fork.mass_kg * half**2 + fork.mass_kg * (cx**2 + cz**2)
    plate = fork.mass_kg * fork.head_m / fork.length_m * fork.head_height_m**2 / 12
    pick = BUILD.toothpick
    stick = pick.mass_kg * pick.length_m**2 / 12 + pick.mass_kg * (BUILD.crossing_m - pick.length_m / 2) ** 2
    assert f.inertia_kg_m2(BUILD) == pytest.approx(2 * (rod + plate) + stick, rel=1e-13)


def _stepped_period_s(b: f.ForkBalance, amplitude_rad: float) -> float:
    """The swing stepped, sharing nothing with the closed form: I·θ'' = the
    weight's torque about the rim, m·g times the centre's place along the
    level, by classical Runge–Kutta at 0.1 ms; the period from the first and
    third upward crossings of the rest, each placed by a straight line."""
    rest = f.rest_tilt_rad(b)
    assert rest is not None
    inertia, m = f.inertia_kg_m2(b), f.mass_kg(b)

    def accel(theta: float) -> float:
        # The weight pulls the side its centre lies on down: outer end down
        # (θ growing) while the centre lies out past the rim.
        return m * G * f.placed(f.centre_m(b), theta)[0] / inertia

    dt = 1e-4
    theta, rate, t = rest - amplitude_rad, 0.0, 0.0
    crossings: list[float] = []
    while len(crossings) < 3:
        k1v, k1x = accel(theta), rate
        k2v, k2x = accel(theta + dt / 2 * k1x), rate + dt / 2 * k1v
        k3v, k3x = accel(theta + dt / 2 * k2x), rate + dt / 2 * k2v
        k4v, k4x = accel(theta + dt * k3x), rate + dt * k3v
        new_theta = theta + dt / 6 * (k1x + 2 * k2x + 2 * k3x + k4x)
        rate += dt / 6 * (k1v + 2 * k2v + 2 * k3v + k4v)
        if theta < rest <= new_theta:
            crossings.append(t + dt * (rest - theta) / (new_theta - theta))
        theta, t = new_theta, t + dt
    return (crossings[2] - crossings[0]) / 2


def test_a_small_swing_takes_0_72_s_the_compound_pendulum_s_period_which_a_stepped_swing_confirms():
    period = f.period_s(BUILD)
    assert period is not None and round(period, 2) == 0.72
    d = f.figures(BUILD).distance_m
    assert period == pytest.approx(2 * math.pi * math.sqrt(f.inertia_kg_m2(BUILD) / (f.mass_kg(BUILD) * G * d)))
    # Half a degree either side: the stepped swing's period within 10⁻⁵.
    assert _stepped_period_s(BUILD, math.radians(0.5)) == pytest.approx(period, rel=1e-5)
    # 5°, the page's nudge: longer by (A²/16), 0.05 %, which the closed form leaves out.
    assert _stepped_period_s(BUILD, math.radians(5)) / period - 1 == pytest.approx(math.radians(5) ** 2 / 16, rel=0.02)


def test_a_nudge_swings_it_as_a_cosine_about_the_rest_with_the_period():
    rest = f.rest_tilt_rad(BUILD)
    period = f.period_s(BUILD)
    assert rest is not None and period is not None
    a = math.radians(5)
    assert forks_swing_rad(BUILD, a, 0.0) == pytest.approx(rest + a, rel=1e-15)
    assert forks_swing_rad(BUILD, a, period / 2) == pytest.approx(rest - a, rel=1e-13)
    assert forks_swing_rad(BUILD, a, period / 4) == pytest.approx(rest, abs=1e-15)
    assert forks_swing_rad(BUILD, 0.0, 1.3) == rest


def test_burnt_back_to_the_rim_the_toothpick_loses_30_mg_and_the_centre_moves_35_um():
    assert f.figures(BURNT).inside_m == 0.0
    lost = f.mass_kg(BUILD) - f.mass_kg(BURNT)
    assert round(lost * 1e6) == 30
    shift = math.dist(f.centre_m(BUILD), f.centre_m(BURNT))
    assert round(shift * 1e6) == 35
    # Mostly down, away from the toothpick, whose line the burnt part lay on.
    (dx, dz) = (b - a for a, b in zip(f.centre_m(BUILD), f.centre_m(BURNT), strict=True))
    assert dz < 0 and abs(dx) < abs(dz) / 10
    tilt = f.figures(BURNT).tilt_deg - f.figures(BUILD).tilt_deg
    assert round(tilt, 3) == 0.002
    # Nothing one could see: the period and the reach change by less than 10⁻⁴.
    assert f.figures(BURNT).period_s == pytest.approx(f.figures(BUILD).period_s, rel=1e-4)
    assert f.figures(BURNT).reach_m == pytest.approx(f.figures(BUILD).reach_m, rel=1e-4)


def test_hung_straight_down_the_forks_tilt_the_toothpick_26_degrees_and_the_rim_needs_friction_0_49():
    fig = f.figures(DOWN)
    assert round(fig.tilt_deg) == 26
    assert round(fig.friction, 2) == 0.49
    assert fig.friction == pytest.approx(math.tan(math.radians(fig.tilt_deg)), rel=1e-14)


def test_the_further_out_the_joint_the_more_the_toothpick_tilts_outer_end_down():
    tilts = [f.figures(f.ForkBalance(crossing_m=c)).tilt_deg for c in (0.01, 0.03, 0.05, 0.065)]
    assert tilts == sorted(tilts)
    # At its very end nothing of the toothpick lies over the glass.
    assert f.figures(f.ForkBalance(crossing_m=0.065)).inside_m == 0.0


def test_the_handles_reach_back_behind_the_rim_as_far_as_the_tines_reach_out_past_it():
    """The forks' own centre, the middle of each, hangs under the rim with the
    common one: the tines and the handles' ends lie either side of it, the
    toothpick's 0.13 g moving the two apart by at most two tenths of a
    millimetre."""
    for crossing in (0.01, 0.03, 0.05, 0.065):
        for angle in (5.0, 30.0, 60.0, 90.0, 100.0):
            fig = f.figures(f.ForkBalance(crossing_m=crossing, angle_deg=angle))
            assert fig.reach_m > 0 and fig.back_m > 0
            assert abs(fig.back_m - fig.reach_m) < 2e-4


def test_the_forks_refuse_what_they_cannot_be():
    with pytest.raises(ValueError, match="fork is"):
        f.TableFork(length_m=0.6)
    with pytest.raises(ValueError, match="head"):
        f.TableFork(head_m=0.3)
    with pytest.raises(ValueError, match="toothpick"):
        f.Toothpick(mass_kg=0.02)
    with pytest.raises(ValueError, match="out from the rim"):
        f.ForkBalance(crossing_m=0.07)
    with pytest.raises(ValueError, match="out from the rim"):
        f.ForkBalance(crossing_m=0.005)
    with pytest.raises(ValueError, match="below it"):
        f.ForkBalance(angle_deg=120.0)
    with pytest.raises(ValueError, match="small swing"):
        forks_swing_rad(BUILD, 0.5, 0.0)
    with pytest.raises(ValueError, match="hang"):
        forks_swing_rad(UP, 0.05, 0.0)


@pytest.mark.parametrize("case", checks.cases("forks"), ids=lambda c: c.key)
def test_each_check_holds_within_its_tolerance(case: checks.Case):
    expected, measured = case.expected(), case.measured()
    assert abs(measured - expected) <= case.tolerance * abs(expected)


def test_the_checks_state_the_page_s_figures():
    found = {r.key: r for r in checks.results("forks")}
    assert set(found) == {"centre", "rest_tilt", "stable", "period", "burnt"}
    assert round(found["centre"].expected, 2) == 8.86
    assert round(found["rest_tilt"].expected, 3) == -0.787
    assert round(found["period"].expected, 4) == 0.7186
    assert round(found["burnt"].expected, 1) == 35.0
    # Straight down: m·g·d, the curvature of the potential at the rest.
    assert round(found["stable"].expected, 4) == 0.0850
    assert found["centre"].derived is False and all(r.derived for k, r in found.items() if k != "centre")
