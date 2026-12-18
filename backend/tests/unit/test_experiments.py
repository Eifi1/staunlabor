"""The experiments engine against the physics its pages will state.

Each model was first checked independently with SciPy (``docs/experiments.md``
says how and what it found); these tests hold the engine to the same facts,
and where a fact needs a second computation to be believed — the 5/7 rule, the
dipole's closed form — the second computation is written here, not borrowed
from the engine.
"""

from __future__ import annotations

import dataclasses
import importlib
import itertools
import math
from typing import Any

import pytest

from staunlabor.domain import experiments as x
from staunlabor.domain.experiments import coil, perspective, sphere
from tests.unit.ode import rk4

pytestmark = pytest.mark.unit


# ── the ball in the sphere ───────────────────────────────────────────────────


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _rigid_body(s: x.Sphere, drive: x.Drive):
    """The full rolling ball: centre, velocity and angular velocity, the contact
    force solved from Newton–Euler and the rolling constraint at each instant.
    Nothing of the 5/7 reduction is in here."""
    rho, r, k = s.path_radius_m, s.ball_radius_m, s.inertia_factor
    g = (0.0, 0.0, -sphere.G)

    def f(t, y):
        p, pd, w = y[0:3], y[3:6], y[6:9]
        norm = math.sqrt(_dot(p, p))
        n = tuple(c / norm for c in p)
        radial = _dot(n, pd)
        nd = tuple((pd[i] - n[i] * radial) / rho for i in range(3))
        ax, ay = sphere.shell_acceleration(drive, t)
        shell = (ax, ay, 0.0)
        wxnd = _cross(w, nd)
        # a + ẇ × (r·n) + w × (r·ṅ) = A, with m·a = m·g + F and I·ẇ = r·n × F
        rhs = tuple(shell[i] - g[i] - r * wxnd[i] for i in range(3))
        rn = _dot(rhs, n)
        force = tuple(rn * n[i] + (rhs[i] - rn * n[i]) / (1 + 1 / k) for i in range(3))
        wd = tuple(c / (k * r) for c in _cross(n, force))
        pdd = tuple(g[i] + force[i] - shell[i] for i in range(3))
        return [*pd, *pdd, *wd]

    return f


def test_a_rolling_ball_s_centre_moves_like_a_pendulum_under_five_sevenths_of_gravity():
    """The reduction the whole page stands on, against the full rigid body,
    with the sphere being pushed round so the hand's term is in it too."""
    s = x.Sphere(rolling_resistance=0.0)
    drive = x.Drive(radius_m=0.01, end_hz=1.2, sweep_s=0.0, hold_s=3.0)
    reduced = x.run_sphere(s, drive, start_angle_deg=20.0)

    y0 = [*sphere.start_state(s, 20.0), 0.0, 0.0, 0.0]
    h = 2.5e-4
    full = rk4(_rigid_body(s, drive), y0, h, drive.duration_s, sample_every=round(0.02 / h))
    depths = [-z for z in full.states[2]]
    assert len(depths) == len(reduced.depth_below_equator_m)
    assert max(abs(a - b) for a, b in zip(depths, reduced.depth_below_equator_m, strict=True)) < 1e-9
    # The spin about the line to the contact point stays where it started.
    rho = s.path_radius_m
    spins = [sum(full.states[6 + i][j] * full.states[i][j] / rho for i in range(3)) for j in range(len(full.t))]
    assert max(abs(v) for v in spins) < 1e-9
    assert s.gravity_share == pytest.approx(5 / 7)


def test_a_circle_rides_below_the_equator_by_a_depth_its_rate_alone_sets():
    """ρ·cos θ = g'/Ω²: the size of the sphere does not enter."""
    for f in (1.5, 2.0, 3.0):
        small = x.orbit(x.Sphere(shell_radius_m=0.15), f)
        large = x.orbit(x.Sphere(shell_radius_m=0.40), f)
        expected = sphere.G * 5 / 7 / (2 * math.pi * f) ** 2
        assert small.depth_below_equator_m == pytest.approx(expected, rel=1e-12)
        assert large.depth_below_equator_m == pytest.approx(expected, rel=1e-12)
    # The page's numbers for the default sphere (Ø 40 cm, a 4 cm ball).
    s = x.Sphere()
    assert x.orbit(s, 2.0).depth_below_equator_m == pytest.approx(0.04436, abs=1e-5)
    assert x.orbit(s, 2.0).angle_deg == pytest.approx(75.73, abs=0.01)
    assert x.orbit(s, 3.0).angle_deg == pytest.approx(83.71, abs=0.01)


def test_below_the_lowest_rate_there_is_no_circle():
    s = x.Sphere()
    f0 = x.lowest_orbit_hz(s)
    assert f0 == pytest.approx(math.sqrt(sphere.G * 5 / 7 / 0.18) / (2 * math.pi))
    assert f0 == pytest.approx(0.9928, abs=1e-4)
    assert x.orbit(s, f0 * 0.99) is None
    assert x.orbit(s, f0 * 1.01) is not None


def test_a_hollow_ball_feels_three_fifths_of_gravity():
    s = x.Sphere(ball=x.BallKind.HOLLOW)
    assert s.gravity_share == pytest.approx(3 / 5)
    assert x.orbit(s, 2.0).depth_below_equator_m == pytest.approx(sphere.G * 3 / 5 / (4 * math.pi) ** 2)


def test_a_ball_started_on_its_orbit_stays_on_it():
    s = x.Sphere(rolling_resistance=0.0)
    o = x.orbit(s, 2.0)
    still = x.Drive(radius_m=0.0, sweep_s=0.0, hold_s=5.0)
    run = x.run_sphere(s, still, start_angle_deg=o.angle_deg, start_speed_m_s=o.speed_m_s)
    assert max(abs(a - o.angle_deg) for a in run.angle_deg) < 1e-6


def _period(ts, values):
    """The mean period of a signal, from its upward crossings of its mean."""
    mean = sum(values) / len(values)
    ups = []
    for i in range(1, len(values)):
        a, b = values[i - 1] - mean, values[i] - mean
        if a < 0 <= b:
            ups.append(ts[i - 1] + (ts[i] - ts[i - 1]) * (-a) / (b - a))
    return (ups[-1] - ups[0]) / (len(ups) - 1)


def test_a_tilted_orbit_wobbles_at_the_rate_the_orbit_figures_say():
    """Ω·√(1 + 3·cos²θ): near the equator, once a revolution — the orbit's
    plane tilted, the visitor's "not in the plane yet"."""
    s = x.Sphere(rolling_resistance=0.0)
    for f in (1.5, 2.0):
        o = x.orbit(s, f)
        run = x.run_sphere(
            s,
            x.Drive(radius_m=0.0, sweep_s=0.0, hold_s=20.0),
            start_angle_deg=o.angle_deg,
            start_speed_m_s=o.speed_m_s * 1.005,
        )
        assert 1 / _period(run.t, run.angle_deg) == pytest.approx(o.wobble_hz, rel=0.01)


def test_a_slow_sweep_carries_the_ball_to_its_final_rate_s_orbit_and_a_jump_does_not():
    """Autoresonance: the hand speeds up with the ball and the ball follows;
    the same final rate reached at once leaves it near the bottom."""
    s = x.Sphere()
    swept = x.run_sphere(s, x.Drive())  # 2 cm, 0.7 → 2.5 Hz over 30 s, then 10 s
    assert swept.final_angle_deg == pytest.approx(x.orbit(s, 2.5).angle_deg, abs=1.0)
    assert not swept.left_the_wall
    assert swept.friction_needed < 0.2, "it rolls on any wall a rubber or steel ball grips"
    jumped = x.run_sphere(s, x.Drive(sweep_s=0.0, hold_s=40.0))
    assert jumped.highest_angle_deg < 25


def test_the_sphere_s_step_is_fine_enough():
    s = x.Sphere()
    drive = x.Drive(sweep_s=20.0, hold_s=2.0)
    coarse = x.run_sphere(s, drive)
    fine = x.run_sphere(s, drive, step_s=sphere.STEP_S / 2)
    assert coarse.final_angle_deg == pytest.approx(fine.final_angle_deg, abs=0.05)


def test_a_swing_back_and_forth_slows_as_it_widens():
    """The opposite of the circle, and the pendulum's elliptic integral against
    a swing the engine actually runs."""
    s = x.Sphere(rolling_resistance=0.0)
    assert x.swing_hz(s, 0.0) == pytest.approx(x.lowest_orbit_hz(s))
    freqs = [x.swing_hz(s, a) for a in (10, 30, 60, 90)]
    assert freqs == sorted(freqs, reverse=True)
    run = x.run_sphere(s, x.Drive(radius_m=0.0, sweep_s=0.0, hold_s=12.0), start_angle_deg=60.0)
    assert 1 / _period(run.t, run.depth_below_equator_m) == pytest.approx(2 * x.swing_hz(s, 60.0), rel=0.005)


def test_the_chart_s_swings_keep_the_ball_on_the_wall_and_stop_at_ninety_degrees():
    """Past 90° the wall's push turns negative before the turning point, and the
    ball leaves it: no such swing exists, so the chart ends at 90°."""
    s = x.Sphere()
    swings = x.sphere_figures(s).swing
    assert swings[-1].amplitude_deg == 90
    g_share = s.gravity_share

    def push(theta: float, theta0: float) -> float:  # N/(m·g), rolling from rest at θ₀
        return math.cos(theta) + 2 * g_share * (math.cos(theta) - math.cos(theta0))

    for point in swings:
        theta0 = math.radians(point.amplitude_deg)
        assert min(push(theta0 * i / 200, theta0) for i in range(201)) >= -1e-12
    beyond = math.radians(95)
    assert push(beyond * 0.99, beyond) < 0


def test_holding_an_orbit_needs_a_circle_only_rolling_resistance_asks_for():
    o = x.orbit(x.Sphere(), 2.5)
    assert 0 < o.drive_radius_needed_m < 0.002
    assert x.orbit(x.Sphere(rolling_resistance=0.0), 2.5).drive_radius_needed_m == 0.0
    # Energy from rest: half of (1 + k)·v² plus the climb.
    assert o.energy_j_per_kg == pytest.approx(0.7 * o.speed_m_s**2 + sphere.G * o.height_above_bottom_m)


def test_the_sphere_refuses_what_is_not_an_exhibit():
    with pytest.raises(ValueError):
        x.Sphere(shell_radius_m=0.02, ball_radius_m=0.02)
    with pytest.raises(ValueError):
        x.orbit_at(x.Sphere(), 90.0)
    with pytest.raises(ValueError):
        x.Drive(sweep_s=100.0, hold_s=100.0)


# ── the magnet car and the coil ──────────────────────────────────────────────


def _flux_through_turns(ex: x.CoilExhibit, at: float) -> float:
    """The dipole's own field integrated over each turn's disc, summed over the
    turns — not the reciprocity shortcut the engine uses."""
    m = ex.magnet.moment_a_m2
    a = ex.coil.mean_diameter_m / 2
    length = ex.coil.length_m

    def through_loop(z):
        # Simpson over ln s: with the magnet in a turn's plane the disc's flux
        # is a large inward part near the axis less a larger outward one round
        # it, and an even grid in s cannot resolve the first.
        def integrand(u):
            s = math.exp(u)
            r = math.hypot(s, z)
            return coil.MU0 * m / (4 * math.pi * r**3) * (3 * (z / r) ** 2 - 1) * 2 * math.pi * s * s

        lo, hi, n = math.log(a * 1e-7), math.log(a), 2000
        h = (hi - lo) / n
        inner = sum((4 if i % 2 else 2) * integrand(lo + i * h) for i in range(1, n))
        return h / 3 * (integrand(lo) + integrand(hi) + inner)

    turns = 200
    hz = length / turns
    zs = [-length / 2 + hz * (i + 0.5) for i in range(turns)]
    return ex.coil.turns / turns * sum(through_loop(at - z) for z in zs)


def test_the_closed_form_flux_is_the_dipole_s_field_through_every_turn():
    ex = x.CoilExhibit()
    for at in (0.0, 0.02, 0.05, 0.1):
        assert x.flux_linkage(ex, at) == pytest.approx(_flux_through_turns(ex, at), rel=2e-4)


def test_the_coupling_is_the_flux_s_slope_and_changes_sign_in_the_middle():
    ex = x.CoilExhibit()
    for at in (-0.06, -0.027, -0.01, 0.01, 0.04):
        h = 1e-6
        slope = (x.flux_linkage(ex, at + h) - x.flux_linkage(ex, at - h)) / (2 * h)
        assert x.coupling(ex, at) == pytest.approx(slope, rel=1e-6)
    assert x.coupling(ex, 0.0) == pytest.approx(0.0, abs=1e-12)
    assert x.coupling(ex, -0.02) > 0 > x.coupling(ex, 0.02)


def test_the_coil_s_figures_for_the_default_build():
    fig = x.figures(x.CoilExhibit())
    assert fig.inductance_h == pytest.approx(0.1181, rel=1e-3)
    assert fig.time_constant_s == pytest.approx(1.257e-3, rel=1e-3)
    assert fig.full_current_a == pytest.approx(9.0 / 94.0)
    assert fig.peak_coupling_v_s_per_m == pytest.approx(1.8924, rel=1e-3)
    assert round(fig.top_speed_m_s, 1) == 7.2
    assert fig.ideal_gain_per_pass_j == pytest.approx(2 * fig.full_current_a * fig.peak_flux_wb)
    # What the page says about the game: the coil answers in a millisecond,
    # the hand has about fifty between the two buttons.
    assert fig.time_constant_s < 0.002
    assert 0.04 < fig.between_peaks_s < 0.07


def _coil_pass_gain(ex: x.CoilExhibit, v: float) -> float:
    """The work the coil does on a car crossing it at a steady ``v``, plus the
    whole way in and minus the whole way out, its current stepped with the
    coil's inductance (RK4 over 6000 steps, ±0.3 m), not the engine's run."""
    u_max, r, ind, far, n = ex.supply_v, ex.coil.resistance_ohm, ex.coil.inductance_h, 0.3, 6000
    dx = 2 * far / n
    ks = [x.coupling(ex, -far + j * dx / 2) for j in range(2 * n + 1)]
    dt, i, work = dx / v, 0.0, 0.0

    def di(k: float, u: float, now: float) -> float:
        return (u - k * v - r * now) / ind

    for j in range(n):
        u = u_max if j < n // 2 else -u_max
        k0, km, k1 = ks[2 * j : 2 * j + 3]
        a = di(k0, u, i)
        b = di(km, u, i + dt / 2 * a)
        c = di(km, u, i + dt / 2 * b)
        d = di(k1, u, i + dt * c)
        nxt = i + dt / 6 * (a + 2 * b + 2 * c + d)
        work += (k0 * i + k1 * nxt) / 2 * dx
        i = nxt
    return work


def test_past_the_top_speed_no_pass_gains_however_well_the_buttons_are_pressed():
    """``U·Ψ(0)/∫k² dx`` leaves the inductance out, which delays the current and
    weakens the car's own brake, so a stepped pass still gains a little there
    and nothing 7 % higher. ``U/k_max``, the figure once given, is far below:
    a pass still gains 40 % of what it does at 1 m/s."""
    ex = x.CoilExhibit()
    top = x.figures(ex).top_speed_m_s
    assert 0 < _coil_pass_gain(ex, top) < 0.1 * _coil_pass_gain(ex, 1.0)
    assert _coil_pass_gain(ex, 1.06 * top) > 0 > _coil_pass_gain(ex, 1.08 * top)
    peaks = ex.supply_v / x.figures(ex).peak_coupling_v_s_per_m
    assert _coil_pass_gain(ex, peaks) > 0.35 * _coil_pass_gain(ex, 1.0)
    # The rule's window of 6 cm presses over 86 % of the flux the whole way would.
    assert x.flux_linkage(ex, -x.PressRule().window_m) / x.flux_linkage(ex, 0.0) == pytest.approx(0.14, abs=0.01)


def test_the_default_build_reads_on_the_exhibit_s_meter():
    """A digital ±100 mA meter: a held button and a coasting car both on scale."""
    ex = x.CoilExhibit()
    assert x.figures(ex).full_current_a < coil.METER_RANGE_A
    pumped = x.run_coil(ex, x.PressRule(), 12.0)
    coasting = x.run_coil(ex, None, 6.0)
    assert max(abs(i) for i in pumped.current_a) < coil.METER_RANGE_A
    assert 0.005 < max(abs(i) for i in coasting.current_a) < 0.05
    # Coasting through from halfway up a ramp about 9 mA, from the top 19.
    assert round(max(abs(i) for i in coasting.current_a) * 1000) == 9
    top = -(ex.track.flat_length_m / 2 + ex.track.ramp_length_m) + 1e-6
    from_top = coil.run(ex, None, 3.0, start_x_m=top)
    assert round(max(abs(i) for i in from_top.current_a) * 1000) == 19


def test_plus_coming_in_and_minus_going_out_pumps_the_car_up_both_ramps():
    ex = x.CoilExhibit()
    run = x.run_coil(ex, x.PressRule(), 12.0)
    climbing = run.peaks_m[:4]
    assert climbing == tuple(sorted(climbing)), "every pass sends it higher"
    assert run.tops >= 2
    # Both tops, within the millimetre the car covers between two samples.
    assert max(run.x_m) == pytest.approx(ex.track.end_m, abs=1e-3)
    assert min(run.x_m) == pytest.approx(-ex.track.end_m, abs=1e-3)


def test_the_buttons_the_wrong_way_round_trap_the_car_at_the_coil():
    ex = x.CoilExhibit()
    run = x.run_coil(ex, x.PressRule(reversed=True), 12.0)
    assert run.tops == 0
    assert abs(run.x_m[-1]) < ex.track.flat_length_m / 2


def test_a_closed_coil_brakes_the_car_it_shows_on_the_meter():
    """Lenz: the induced current is the meter's swing and a brake too; an open
    coil carries none and the car coasts longer."""
    closed = x.run_coil(x.CoilExhibit(idle=x.Idle.CLOSED), None, 12.0)
    opened = x.run_coil(x.CoilExhibit(idle=x.Idle.OPEN), None, 12.0)
    assert max(abs(i) for i in opened.current_a) == 0.0
    assert max(abs(i) for i in closed.current_a) > 0.005
    assert sum(closed.peaks_m) < sum(opened.peaks_m)
    assert closed.energy.heat_j > 0


@pytest.mark.parametrize(
    ("idle", "visitor"),
    [
        (x.Idle.CLOSED, x.PressRule()),
        (x.Idle.CLOSED, x.PressRule(reversed=True)),
        (x.Idle.CLOSED, x.PressRule(late_s=0.03)),
        (x.Idle.OPEN, x.PressRule()),
        (x.Idle.CLOSED, None),
    ],
)
def test_the_energy_account_closes(idle, visitor):
    """Battery in = motion + height + heat + rolling + the field + sparks + end
    stops, to a part in a million at the engine's step."""
    run = x.run_coil(x.CoilExhibit(idle=idle), visitor, 12.0)
    scale = max(run.energy.battery_j, run.energy.heat_j + run.energy.rolling_j, 1e-3)
    assert abs(run.energy.unaccounted_j) < 1e-6 * scale


def test_switching_on_time_matters_by_tens_of_milliseconds_not_the_coil_s_one():
    ex = x.CoilExhibit()
    curve = x.timing_curve(ex, 1.0, (-0.04, -0.02, -0.01, 0.0, 0.01, 0.02, 0.04, 0.06))
    gains = {p.late_s: p.gain_j for p in curve}
    best = max(curve, key=lambda p: p.gain_j)
    assert abs(best.late_s) <= 0.01
    assert gains[0.06] < 0, "sixty milliseconds late, the pull that is left brakes the car"
    assert best.gain_j < x.figures(ex).ideal_gain_per_pass_j


def test_the_speed_for_the_top_is_the_one_that_just_gets_there():
    """The closed form against a car let go at the ramp's foot with that speed,
    the coil open so nothing but the track and rolling resistance acts — and
    without resistance it is √(2gh), as for any slope."""
    ex = x.CoilExhibit(idle=x.Idle.OPEN)
    track = ex.track
    speed = coil.speed_for_top(track)
    run = x.run_coil(ex, None, 3.0, start_x_m=track.flat_length_m / 2, start_speed_m_s=speed)
    assert run.tops == 1
    slower = x.run_coil(ex, None, 3.0, start_x_m=track.flat_length_m / 2, start_speed_m_s=speed * 0.99)
    assert slower.tops == 0
    assert slower.peaks_m[0] == pytest.approx(track.top_height_m, rel=0.03)
    frictionless = x.Track(rolling_resistance=0.0)
    assert coil.speed_for_top(frictionless) == pytest.approx(
        math.sqrt(2 * coil.G * frictionless.top_height_m), rel=1e-12
    )


def test_a_ramp_is_an_arc_that_starts_level():
    ex = x.CoilExhibit()
    t = ex.track
    foot = t.flat_length_m / 2
    assert coil.slope(ex, foot) == 0.0
    assert coil.slope(ex, foot + 1e-6) == pytest.approx(1e-6 / t.ramp_radius_m, rel=1e-6)
    assert coil.slope(ex, t.end_m) == pytest.approx(math.sin(t.ramp_length_m / t.ramp_radius_m))
    assert coil.height(ex, -t.end_m) == pytest.approx(t.top_height_m)
    with pytest.raises(ValueError):
        x.Track(ramp_length_m=0.6, ramp_radius_m=0.3)


def test_a_late_hand_never_reaches_the_top():
    run = x.run_coil(x.CoilExhibit(), x.PressRule(late_s=0.03), 12.0)
    assert run.tops == 0
    assert run.peaks_m[-1] < x.CoilExhibit().track.top_height_m


def test_a_recording_with_no_presses_is_no_visitor_at_all():
    ex = x.CoilExhibit()
    assert x.run_coil(ex, x.Scripted(), 2.0) == x.run_coil(ex, None, 2.0)


# ── the chair ────────────────────────────────────────────────────────────────


def test_the_three_boxes_show_one_picture():
    real, skewed, scattered = x.exhibit()
    for other in (skewed, scattered):
        for a, b in zip(real.segments, other.segments, strict=True):
            for p, q in ((a.a, b.a), (a.b, b.b)):
                ip, iq = x.image(x.EYE, p), x.image(x.EYE, q)
                assert ip[0] == pytest.approx(iq[0], abs=1e-12)
                assert ip[1] == pytest.approx(iq[1], abs=1e-12)
    # And they are three different objects.
    assert skewed.segments[0] != real.segments[0] != scattered.segments[1]


def test_the_skewed_chair_keeps_its_rods_straight_and_its_joints_joined():
    real, skewed, _ = x.exhibit()
    for seg in real.segments:
        mid = tuple((seg.a[i] + seg.b[i]) / 2 for i in range(3))
        pa, pb, pm = (perspective.skew_point(x.EYE, p) for p in (seg.a, seg.b, mid))
        ab = tuple(pb[i] - pa[i] for i in range(3))
        am = tuple(pm[i] - pa[i] for i in range(3))
        assert math.sqrt(_dot(_cross(ab, am), _cross(ab, am))) < 1e-15
    chair_joints = x.joints(real)
    assert len(chair_joints) == 20
    assert x.widest_gap(skewed, chair_joints, (0.01, 0.0, 0.0)) == pytest.approx(0.0, abs=1e-15)
    assert x.tolerance(skewed, chair_joints) == math.inf


def test_the_scattered_rods_meet_only_on_the_line_of_sight():
    real, _, scattered = x.exhibit()
    chair_joints = x.joints(real)
    assert x.widest_gap(scattered, chair_joints, x.EYE) == pytest.approx(0.0, abs=1e-12)
    assert x.widest_gap(scattered, chair_joints, (0.001, 0.0, 0.0)) > x.ACUITY_RAD


def test_a_joint_opens_by_the_offset_times_the_difference_of_inverse_distances():
    """The small-angle reading the page prints, against the exact angle."""
    p = (0.0, 0.0, 0.4)
    q = perspective.slide(x.EYE, p, 1.5)  # the same direction, 0.6 m away
    for delta in (1e-5, 1e-4, 1e-3):
        exact = perspective.angle_between((delta, 0.0, 0.0), p, q)
        assert exact == pytest.approx(delta * (1 / 0.4 - 1 / 0.6), rel=1e-4)


def test_the_hole_has_to_be_finer_than_the_eye_and_the_second_eye_sees_it_all():
    real, _, scattered = x.exhibit()
    chair_joints = x.joints(real)
    assert x.tolerance(scattered, chair_joints) == pytest.approx(1.62e-4, rel=0.01)
    assert math.degrees(x.binocular_gap(scattered, chair_joints)) == pytest.approx(6.56, abs=0.01)


def test_perspective_refuses_what_an_eye_cannot_do():
    with pytest.raises(ValueError):
        x.slide(x.EYE, (0.0, 0.0, 1.0), 0.0)
    with pytest.raises(ValueError):
        x.image(x.EYE, (0.0, 0.0, -1.0))


def test_every_line_of_sight_runs_through_a_chair_corner_and_the_rod_ends_on_it():
    """The side view's point: the scattered rods' ends lie on the real chair's
    lines of sight, only further along them or nearer."""
    analysis = x.chair_analysis()
    real, _, scattered = (b.figure for b in analysis.boxes)
    lines = analysis.boxes[2].sight_lines
    assert len(lines) == 12, "a chair of twelve rods has twelve corners"

    def on_a_line(p):
        return any(perspective.angle_between(x.EYE, p, line.b) < 1e-12 and line.b[2] >= p[2] for line in lines)

    assert all(on_a_line(p) for s in real.segments for p in (s.a, s.b))
    assert all(on_a_line(p) for s in scattered.segments for p in (s.a, s.b))


def test_each_box_stands_its_object_on_the_floor_and_holds_all_of_it():
    for peephole in x.chair_analysis().boxes:
        points = [p for s in peephole.figure.segments for p in (s.a, s.b)]
        b = peephole.box
        assert min(p[1] for p in points) == b.floor_m
        assert all(b.left_m < p[0] < b.right_m and p[1] < b.ceiling_m and 0 < p[2] < b.depth_m for p in points)
        assert b.depth_m < 0.8, "a table-top box"


# ── the spinning platform ────────────────────────────────────────────────────

from staunlabor.domain.experiments import platform as pl  # noqa: E402


def test_each_part_s_inertia_is_its_shape_s_integral():
    """The arm (a rod from the bar to the shoulder), the disc and the lean,
    each summed from small pieces here."""
    body, plat = x.Body(), x.Platform()
    lean = 0.27
    parts = x.inertia(body, plat, x.Posture(lean_m=lean))
    n = 20_000
    # An arm: n pieces from the hand at (0, s) to the shoulder at (d, s).
    arm = sum(body.arm_kg / n * ((lean * (j + 0.5) / n) ** 2 + body.shoulder_m**2) for j in range(n))
    assert parts.arms == pytest.approx(2 * arm, rel=1e-8)
    rings = sum(
        2 * plat.mass_kg / plat.radius_m**2 * ((j + 0.5) * plat.radius_m / n) ** 3 * plat.radius_m / n for j in range(n)
    )
    assert parts.platform == pytest.approx(rings, rel=1e-8)
    upright = x.inertia(body, plat, x.Posture()).trunk
    assert parts.trunk - upright == pytest.approx(body.trunk_kg * lean**2, rel=1e-12)
    # The feet do not move: the legs are the same whatever the lean.
    assert parts.legs == x.inertia(body, plat, x.Posture()).legs


def test_without_friction_the_momentum_is_kept_whatever_the_lean():
    body, plat = x.Body(), x.Platform(friction_n_m=0.0)
    moves = (x.Move(at_s=1.0, lean_m=0.0, over_s=2.0), x.Move(at_s=4.0, lean_m=0.3))
    run = x.run_platform(body, plat, x.Posture(lean_m=0.3), 20.0, moves, 6.0)
    assert set(run.momentum) == {20.0}
    for f, i in zip(run.rev_per_s, run.inertia_kg_m2, strict=True):
        assert 2 * math.pi * f * i == pytest.approx(20.0, rel=1e-12)
    assert max(run.rev_per_s) / min(run.rev_per_s) > 3


def test_the_spin_up_is_paid_for_by_the_arms():
    """E = L²/2I rises as the body comes upright, by exactly the work done
    against what holds it out: every piece of the trunk and the arms pulled in
    towards the axis against m·ω²·x, at the rate the lean has at each moment."""
    body, plat = x.Body(), x.Platform()
    momentum = 20.0
    pieces, steps = 200, 4000
    work = 0.0
    previous = None
    for k in range(steps + 1):
        d = 0.3 * (1 - k / steps)
        omega = momentum / x.inertia(body, plat, x.Posture(lean_m=d)).total
        # How far out each piece is: the trunk at d, the arms' pieces at t·d.
        xs = [(body.trunk_kg, d)] + [(2 * body.arm_kg / pieces, d * (j + 0.5) / pieces) for j in range(pieces)]
        if previous is not None:
            prev_xs, prev_omega = previous
            for (m, xx), (_, x0) in zip(xs, prev_xs, strict=True):
                work += m * 0.5 * (prev_omega**2 * x0 + omega**2 * xx) * (x0 - xx)
        previous = (xs, omega)
    gain = (
        x.spin(body, plat, x.Posture(), momentum).energy_j
        - x.spin(body, plat, x.Posture(lean_m=0.3), momentum).energy_j
    )
    assert gain > 0
    assert work == pytest.approx(gain, rel=1e-4)


def test_the_bearing_stops_the_spin_and_never_turns_it_back():
    plat = x.Platform(friction_n_m=0.5)
    run = x.run_platform(x.Body(), plat, x.Posture(), 4.0, (), 12.0)
    assert run.momentum[0] == 4.0
    assert run.momentum[50] == pytest.approx(3.5, abs=1e-12)
    assert run.momentum[-1] == 0.0
    assert min(run.rev_per_s) == 0.0
    assert pl.friction_step(-1.0, 0.5, 1.0) == -0.5
    assert pl.friction_step(0.2, 0.5, 1.0) == 0.0


def test_a_push_adds_its_momentum_when_it_comes():
    run = x.run_platform(
        x.Body(), x.Platform(friction_n_m=0.0), x.Posture(), 0.0, (x.Move(at_s=1.0, lean_m=0.0, push=5.0),), 2.0
    )
    assert run.momentum[49] == 0.0
    assert run.momentum[50] == 5.0


def test_the_default_visitor_spins_three_times_faster_upright():
    fig = x.platform_figures(x.Body(), x.Platform())
    assert fig.leaning.rev_per_s == pytest.approx(pl.START_REV_PER_S, rel=1e-12)
    assert fig.speed_ratio == pytest.approx(3.21, abs=0.01)
    assert fig.upright.energy_j / fig.leaning.energy_j == pytest.approx(fig.speed_ratio, rel=1e-12)
    assert fig.work_to_stand_up_j == pytest.approx(58.1, abs=0.1)
    assert fig.upright.pull_n == 0.0, "upright, the hands hold nothing out"
    assert fig.leaning.pull_n == pytest.approx(124.4, abs=0.1)
    rates = [p.rev_per_s for p in fig.lean_curve]
    assert rates == sorted(rates, reverse=True), "every centimetre of lean slows the spin"


def test_a_lean_moves_from_where_the_last_left_off():
    moves = (x.Move(at_s=1.0, lean_m=0.0, over_s=2.0),)
    start = x.Posture(lean_m=0.2)
    assert pl.posture_at(start, moves, 0.5) == start
    assert pl.posture_at(start, moves, 2.0) == x.Posture(lean_m=0.1)
    assert pl.posture_at(start, moves, 5.0) == x.Posture(lean_m=0.0)


def test_the_platform_refuses_what_is_not_a_visitor():
    with pytest.raises(ValueError):
        x.Posture(lean_m=0.6)
    with pytest.raises(ValueError):
        x.Body(arm_share=0.3, trunk_share=0.5)
    with pytest.raises(ValueError):
        x.run_platform(x.Body(), x.Platform(), x.Posture(), 1.0, (), 0.0)


# ── the race ─────────────────────────────────────────────────────────────────

rc = importlib.import_module("staunlabor.domain.experiments.race")

#: Each track's time for the default race (0.5 m drop, 1.2 m run, a solid
#: ball), by SciPy's adaptive quadrature before the engine was written.
REFERENCE_S = {
    "line": 0.9823743807542578,
    "cycloid": 0.7472609884498822,
    "circle": 0.8027384918776789,
    "parabola": 0.8231682445294336,
    "hyperbola": 0.7562574441466263,
    "hump": 1.370621184511573,
}


def test_every_track_s_time_is_the_independent_quadrature_s():
    run = x.run_race(x.Race())
    for track in run.tracks:
        assert track.time_s == pytest.approx(REFERENCE_S[track.kind.value], rel=1e-5), track.kind


def test_the_line_and_the_cycloid_keep_their_closed_forms():
    for drop, run_m in ((0.5, 1.2), (0.4, 0.45), (0.3, 1.5)):
        spec = x.Race(drop_m=drop, run_m=run_m)
        g = rc.G * spec.gravity_share
        tracks = {t.kind: t for t in x.run_race(spec).tracks}
        line = math.sqrt(2 * (run_m**2 + drop**2) / (g * drop))
        assert tracks[x.CurveKind.LINE].time_s == pytest.approx(line, rel=1e-6)
        r, end = x.cycloid_through(drop, run_m)
        assert tracks[x.CurveKind.CYCLOID].time_s == pytest.approx(end * math.sqrt(r / g), rel=1e-6)


def test_the_cycloid_is_the_fastest_and_dips_below_a_far_finish():
    for drop, run_m in ((0.5, 1.2), (0.5, 0.6), (0.3, 1.5), (0.6, 0.7)):
        run = x.run_race(x.Race(drop_m=drop, run_m=run_m))
        fastest = min(run.tracks, key=lambda t: t.time_s)
        assert fastest.kind is x.CurveKind.CYCLOID, (drop, run_m)
        # Past run/drop = π/2 the cycloid's lowest point lies below the finish.
        assert run.cycloid_dips == (run_m / drop > math.pi / 2)
    far = x.run_race(x.Race(drop_m=0.5, run_m=1.2))
    assert far.cycloid_lowest_m == pytest.approx(0.5519, abs=1e-4)


def test_rolling_slows_every_track_by_the_same_factor():
    rolling = {t.kind: t.time_s for t in x.run_race(x.Race(ball=x.RaceBall.SOLID)).tracks}
    sliding = {t.kind: t.time_s for t in x.run_race(x.Race(ball=x.RaceBall.SLIDING)).tracks}
    for kind, t in rolling.items():
        assert t / sliding[kind] == pytest.approx(math.sqrt(7 / 5), rel=1e-9)


def test_every_ball_crosses_the_finish_equally_fast_whatever_its_track():
    spec = x.Race()
    run = x.run_race(spec)
    g = rc.G * spec.gravity_share
    assert run.finish_speed_m_s == pytest.approx(math.sqrt(2 * g * spec.drop_m), rel=1e-12)
    # Each track's own time table says the same: its last step's speed.
    for track in run.tracks:
        p = track.path
        step = math.hypot(p.x_m[-1] - p.x_m[-2], p.y_m[-1] - p.y_m[-2])
        assert step / (p.t_s[-1] - p.t_s[-2]) == pytest.approx(run.finish_speed_m_s, rel=0.01), track.kind


def test_each_ball_s_velocity_and_acceleration_are_its_time_table_s_slopes():
    # Independent of how the engine computes them: the time table's own
    # central differences, away from the start where the samples crowd.
    for track in x.run_race(x.Race()).tracks:
        p, m = track.path, track.motion
        top_a = max(math.hypot(a, b) for a, b in zip(m.ax_m_s2, m.ay_m_s2, strict=True))
        for j in range(20, len(p.t_s) - 1):
            dt = p.t_s[j + 1] - p.t_s[j - 1]
            vx = (p.x_m[j + 1] - p.x_m[j - 1]) / dt
            vy = (p.y_m[j + 1] - p.y_m[j - 1]) / dt
            assert math.hypot(vx - m.vx_m_s[j], vy - m.vy_m_s[j]) < 0.01 * track.top_speed_m_s, (track.kind, j)
            ax = (m.vx_m_s[j + 1] - m.vx_m_s[j - 1]) / dt
            ay = (m.vy_m_s[j + 1] - m.vy_m_s[j - 1]) / dt
            assert math.hypot(ax - m.ax_m_s2[j], ay - m.ay_m_s2[j]) < 0.02 * top_a, (track.kind, j)


def test_the_track_only_pushes_square_to_itself_and_a_ball_rolls_with_g_prime_along_it():
    for ball in x.RaceBall:
        spec = x.Race(ball=ball)
        g = rc.G * spec.gravity_share
        for track in x.run_race(spec).tracks:
            m = track.motion
            for j in range(1, len(m.vx_m_s)):
                speed = math.hypot(m.vx_m_s[j], m.vy_m_s[j])
                tx, ty = m.vx_m_s[j] / speed, m.vy_m_s[j] / speed
                # Along the track only gravity's share g' acts: for a block
                # that slides, that is all of g, and the track's push, a − g,
                # stands square to it.
                along = m.ax_m_s2[j] * tx + m.ay_m_s2[j] * ty
                assert along == pytest.approx(-g * ty, abs=1e-9), (ball, track.kind, j)
            # Let go, the ball has no speed yet and falls along the track.
            assert (m.vx_m_s[0], m.vy_m_s[0]) == (0.0, 0.0)
            assert math.hypot(m.ax_m_s2[0], m.ay_m_s2[0]) <= g + 1e-12


pt = importlib.import_module("staunlabor.domain.experiments.pit")


def _lies_in_the_pit(run: Any, settled: Any) -> None:
    """Every ball at rest inside the pit, below the rim, pressed into the
    lining and into the others by a sliver at most, and all of them in one
    heap: each touching another."""
    b, r = run.basin, run.ball_radius_m
    ends = [(ball.x_m[-1], ball.y_m[-1]) for ball in settled.balls]
    for x_, y_ in ends:
        assert b.left_x_m < x_ < b.right_x_m
        assert y_ < b.rim_y_m
        assert all(sink < 0.05 * r for sink, _nx, _ny in pt._touching(b, r, x_, y_))
    for k, (x1, y1) in enumerate(ends):
        others = [math.hypot(x1 - x2, y1 - y2) for m, (x2, y2) in enumerate(ends) if m != k]
        assert min(others) > 2 * r * 0.95
        assert min(others) < 2 * r * 1.05, "a ball apart from the heap"


def test_the_race_s_balls_jump_into_the_pit_and_come_to_lie_together_at_its_bottom():
    run = x.run_race(x.Race())
    settled = x.settle_race(run)
    assert settled.still
    _lies_in_the_pit(run, settled)
    # At the bottom: the lowest of them on it.
    b = run.basin
    lowest = min(settled.balls, key=lambda ball: ball.y_m[-1])
    floor = b.bottom_y_m - b.bottom_radius_m + run.ball_radius_m
    assert lowest.y_m[-1] == pytest.approx(floor, abs=0.2 * run.ball_radius_m)


def test_a_ball_flies_from_the_finish_under_g_alone_until_it_lands():
    run = x.run_race(x.Race())
    settled = x.settle_race(run)
    for track, ball, entry in zip(run.tracks, settled.balls, x.race_entries(run), strict=True):
        assert entry.time_s == track.time_s
        assert ball.start_s >= entry.time_s
        for k in range(4):
            # The throw, while it is in the air; semi-implicit Euler's step
            # leaves a tenth of a millimetre.
            t = ball.start_s + k * settled.sample_s - entry.time_s
            assert ball.x_m[k] == pytest.approx(entry.x_m + entry.vx_m_s * t, abs=1e-9), track.kind
            assert ball.y_m[k] == pytest.approx(entry.y_m + entry.vy_m_s * t - rc.G * t * t / 2, abs=2e-4)
            assert ball.vy_m_s[k] == pytest.approx(entry.vy_m_s - rc.G * t, abs=2e-3)


def test_in_the_pit_energy_only_ever_leaves():
    run = x.run_race(x.Race())
    settled = x.settle_race(run)
    k = run.inertia
    # What the balls bring: speed, the spin of rolling, and height.
    brought = sum((1 + k) * (e.vx_m_s**2 + e.vy_m_s**2) / 2 + rc.G * e.y_m for e in x.race_entries(run))
    last_in = max(ball.start_s for ball in settled.balls)
    totals = {}
    for ball in settled.balls:
        for j, (y_, vx_, vy_) in enumerate(zip(ball.y_m, ball.vx_m_s, ball.vy_m_s, strict=True)):
            t = round(ball.start_s + j * settled.sample_s, 6)
            if t >= last_in:
                totals[t] = totals.get(t, 0.0) + (vx_**2 + vy_**2) / 2 + rc.G * y_
    # Speed and height alone can only be less than all there is (the spin and
    # the springs hold the rest), and all there is only falls.
    assert max(totals.values()) <= brought + 1e-6
    lying = sum(rc.G * ball.y_m[-1] for ball in settled.balls)
    assert totals[max(totals)] == pytest.approx(lying, abs=1e-4)


def test_every_kind_of_ball_comes_to_rest_in_the_pit_over_the_whole_run_allowed():
    for ball in x.RaceBall:
        for share in (rc.SHORTEST_RUN, rc.LONGEST_RUN):
            run = x.run_race(x.Race(drop_m=0.5, run_m=0.5 * share, ball=ball))
            settled = x.settle_race(run)
            assert settled.still, (ball, share)
            _lies_in_the_pit(run, settled)
    # A block that slides does not turn: nothing to give a spin to.
    assert x.run_race(x.Race(ball=x.RaceBall.SLIDING)).inertia == 0


def test_the_pit_s_bowl_reaches_past_the_farthest_throw():
    run = x.run_race(x.Race())
    b = run.basin
    assert b.left_x_m < 1.2 - run.ball_radius_m
    assert b.rim_y_m < -0.5
    assert b.top_y_m > -0.5
    # The bottom touches both sides: its centre a radius from each.
    s, c = math.sin(b.slope_rad), math.cos(b.slope_rad)
    for sign, rim_x in ((1, b.left_x_m), (-1, b.right_x_m)):
        # The side's line through the rim, its inward normal (±sin, cos).
        gap = sign * s * (b.bottom_x_m - rim_x) + c * (b.bottom_y_m - b.rim_y_m)
        assert gap == pytest.approx(b.bottom_radius_m, rel=1e-9)
    assert pytest.approx(run.ball_radius_m) == pt.BALL_SHARE * 1.2


def test_every_track_runs_from_the_start_to_the_finish_and_never_above_the_start():
    for track in x.run_race(x.Race()).tracks:
        p = track.path
        assert (p.x_m[0], p.y_m[0]) == pytest.approx((0.0, 0.0), abs=1e-12)
        assert (p.x_m[-1], p.y_m[-1]) == pytest.approx((1.2, -0.5), abs=1e-9)
        assert max(p.y_m[1:]) < 0, track.kind
        assert list(p.t_s) == sorted(p.t_s)
        assert p.t_s[-1] == pytest.approx(track.time_s, rel=1e-12)


def test_on_the_cycloid_every_start_takes_the_same_time_and_on_a_bowl_it_does_not():
    v = x.race_valley()
    for start in v.starts:
        assert start.cycloid_time_s == pytest.approx(v.tautochrone_s, rel=1e-6)
    bowl = [s.circle_time_s for s in v.starts]
    assert bowl == sorted(bowl, reverse=True), "the higher on the bowl, the later"
    # The bowl is a pendulum: a quarter swing is √(R/g')·K(sin(φ₀/2)), by SciPy.
    assert bowl == pytest.approx(
        [0.6964836016778231, 0.6853672770891945, 0.6625263074746162, 0.6513295921363024], rel=1e-6
    )


def _least_push(kind: x.CurveKind, drop: float, run_m: float) -> float:
    """The least push of the track on a block sliding down it, per unit mass:
    ``g·cos α + v²·κ`` (``κ > 0`` where the track curves up). Below zero the
    track would have to pull, so the block leaves it. A sliding block is the
    worst case: it is the fastest at every height. A track that curls back
    (``dx < 0``) has the ball under an overhang, which counts as no push."""
    shape = rc._shape(kind, drop, run_m)
    least = math.inf
    e = 1e-6
    for j in range(1, 2000):
        p = j / 2000
        _, y, dx, dy = shape(p)
        _, _, dx1, dy1 = shape(p + e)
        _, _, dx0, dy0 = shape(p - e)
        ddx, ddy = (dx1 - dx0) / (2 * e), (dy1 - dy0) / (2 * e)
        speed = math.hypot(dx, dy)
        kappa = (dx * ddy - dy * ddx) / speed**3
        push = rc.G * dx / speed + 2 * rc.G * -y * kappa
        least = min(least, push if dx > 0 else -math.inf)
    return least


def test_every_track_holds_its_ball_over_the_whole_run_the_race_allows():
    # The push depends on run/drop alone, so one drop covers every race.
    for share in (rc.SHORTEST_RUN, 1.5, 2.4, rc.LONGEST_RUN):
        for kind in x.CurveKind:
            assert _least_push(kind, 0.5, 0.5 * share) >= 0, (kind, share)
    # Just shorter, the hump throws a sliding block off its crest, and the
    # circle curls back over its start: why the race stops at 1.1.
    assert _least_push(x.CurveKind.HUMP, 0.5, 0.5 * 1.0) < 0
    assert _least_push(x.CurveKind.CIRCLE, 0.5, 0.5 * 0.95) < 0


def test_the_race_refuses_a_finish_it_cannot_reach():
    with pytest.raises(ValueError):
        x.Race(drop_m=0.0)
    with pytest.raises(ValueError):
        x.Race(drop_m=0.1, run_m=2.0)
    with pytest.raises(ValueError):
        x.Race(drop_m=0.5, run_m=0.5)
    with pytest.raises(ValueError):
        x.Race(drop_m=0.5, run_m=0.5 * rc.LONGEST_RUN * 1.001)


def test_the_race_takes_a_run_the_page_clamped_to_a_bound_a_rounding_past_it():
    # The page's clamp, bound × drop in floats: 6 · 0.2 m and 1.1 · 0.95 m land
    # a rounding outside, and their refusal left the page without its sliders.
    for drop in (0.2, 0.36, 0.38, 0.4, 0.95, 0.97, 0.99):
        for share in (rc.SHORTEST_RUN, rc.LONGEST_RUN):
            assert x.Race(drop_m=drop, run_m=share * drop).run_m == share * drop


# ── the Bernoulli elephant ───────────────────────────────────────────────────

ELEPHANT = importlib.import_module("staunlabor.domain.experiments.elephant")


def test_the_jet_keeps_the_momentum_its_opening_put_in_at_every_height():
    # ∫ρu² dA over the whole plane, by a radial sum of its own, not the engine's rule.
    jet = x.Jet()
    put_in = x.Elephant().jet.speed_m_s ** 2 * ELEPHANT.RHO * math.pi * jet.opening_m**2 / 4
    assert ELEPHANT.momentum_flux_n(jet) == pytest.approx(put_in)
    for s in (0.01, 0.2, 0.5, 2.0):
        b, u_c = ELEPHANT.width(jet, s), ELEPHANT.centre_speed(jet, s)
        reach = 6 * b
        n = 4000

        def u(r: float, b: float = b, u_c: float = u_c) -> float:
            return u_c * math.exp(-(r * r) / (b * b))

        flux = sum(
            ELEPHANT.RHO * u((i + 0.5) * reach / n) ** 2 * 2 * math.pi * (i + 0.5) * reach / n for i in range(n)
        ) * (reach / n)
        assert flux == pytest.approx(put_in, rel=1e-4)


def test_the_centre_speed_slows_at_the_round_jet_s_rate_from_the_opening_s_own_speed():
    # The textbook law u_c = B·U₀·D/(s − s₀): 1/u_c grows by 1/(B·U₀·D) per metre.
    jet = x.Jet()
    assert ELEPHANT.centre_speed(jet, 0.0) == pytest.approx(jet.speed_m_s)
    for s in (0.1, 0.5, 3.0):
        slope = (1 / ELEPHANT.centre_speed(jet, s + 1e-3) - 1 / ELEPHANT.centre_speed(jet, s)) / 1e-3
        assert slope == pytest.approx(1 / (ELEPHANT.DECAY * jet.speed_m_s * jet.opening_m), rel=1e-6)
    # Its virtual origin lies B·D behind the opening.
    assert ELEPHANT.centre_speed(jet, 1.0) == pytest.approx(
        ELEPHANT.DECAY * jet.speed_m_s * jet.opening_m / (1.0 + ELEPHANT.DECAY * jet.opening_m)
    )


def test_the_rule_over_the_ball_agrees_with_the_closed_form_on_the_axis():
    # A centred disk under a Gaussian: ∫u² dA = u_c²·π·b²/2·(1 − e^(−2R²/b²)).
    el = x.Elephant()
    r = el.ball.radius_m
    for s in (0.06, 0.36, 1.0):
        b = ELEPHANT.width(el.jet, s)
        closed = ELEPHANT.centre_speed(el.jet, s) ** 2 * math.pi * b * b / 2 * (1 - math.exp(-2 * r * r / (b * b)))
        assert ELEPHANT.cover(el, s, 0.0).mean_square * math.pi * r * r == pytest.approx(closed, rel=2e-3)


def test_on_the_axis_nothing_pulls_sideways_and_off_it_the_air_pulls_the_ball_back():
    el = x.Elephant()
    h = ELEPHANT.float_height(el)
    assert ELEPHANT.side_n(el, h, 0.0) == pytest.approx(0.0, abs=1e-12)
    pulls = [-ELEPHANT.side_n(el, h, e) for e in (0.01, 0.03, 0.06, 0.12, 0.25)]
    assert all(p > 0 for p in pulls), "toward the axis, from either side"
    assert ELEPHANT.side_n(el, h, -0.03) == pytest.approx(-ELEPHANT.side_n(el, h, 0.03))
    assert pulls[0] < pulls[1] < pulls[2] and pulls[2] > pulls[4], "it grows, then fades out of the jet"
    assert ELEPHANT.side_n(x.Elephant(coanda=0.0), h, 0.03) == 0.0


def test_the_ball_floats_where_the_lift_is_its_weight_less_its_buoyancy_and_comes_back_to_it():
    el = x.Elephant()
    f = x.elephant_figures(el)
    net = f.weight_n - f.buoyancy_n
    assert ELEPHANT.lift_n(el, f.float_height_m) == pytest.approx(net, rel=1e-9)
    assert ELEPHANT.lift_n(el, f.float_height_m - 0.02) > net > ELEPHANT.lift_n(el, f.float_height_m + 0.02)
    # The displaced air: ρ·(4/3)·π·R³·g, about a fourteenth of the default ball's weight.
    assert f.buoyancy_n == pytest.approx(1.2 * 4 / 3 * math.pi * 0.075**3 * 9.80665)
    assert f.buoyancy_n / f.weight_n == pytest.approx(0.0707, abs=5e-4)


def test_the_default_build_floats_as_the_exhibit_does_and_states_its_figures():
    # As at the exhibit: a 10 cm opening, a 15 cm ball, floating 30 to 35 cm up.
    f = x.elephant_figures(x.Elephant())
    assert 0.30 < f.float_height_m < 0.40
    assert f.float_height_m == pytest.approx(0.357, abs=5e-4)
    assert f.float_height_m - 0.075 == pytest.approx(0.282, abs=5e-4)
    assert f.lift_off_m_s == pytest.approx(12.07, abs=0.005)
    assert f.air_m_s == pytest.approx(7.41, abs=0.005)
    assert f.flow_m3_s * 3600 == pytest.approx(410, abs=0.5)
    assert f.tilt_limit_deg == pytest.approx(31.7, abs=0.06)
    # Damped as the air damps them; undamped, 0.54 and 1.85.
    assert f.bob_hz == pytest.approx(0.50, abs=0.005)
    assert f.sway_hz == pytest.approx(1.84, abs=0.005)
    assert 5e4 < f.reynolds < 2e5, "below a smooth sphere's drag crisis, where C_d = 0.47 holds"


def test_the_air_lifts_the_ball_off_the_rim_only_from_the_lift_off_speed_on():
    el = x.Elephant()
    lift_off = x.elephant_figures(el).lift_off_m_s
    weak = x.Elephant(jet=x.Jet(speed_m_s=lift_off * 0.98))
    strong = x.Elephant(jet=x.Jet(speed_m_s=lift_off * 1.02))
    assert x.elephant_figures(weak).float_height_m is None
    assert x.elephant_figures(strong).float_height_m is not None
    resting = x.run_elephant(weak, (), 1.0)
    assert max(resting.y_m) == pytest.approx(ELEPHANT.rest_height(weak))
    assert ELEPHANT.rest_height(el) == pytest.approx(math.sqrt(0.075**2 - 0.05**2))


def test_a_ball_set_on_the_opening_rises_and_settles_at_the_stated_height():
    el = x.Elephant()
    r = x.run_elephant(el, (), 8.0)
    assert r.fell_at_s is None
    assert r.y_m[0] == pytest.approx(ELEPHANT.rest_height(el))
    assert max(r.y_m) > x.elephant_figures(el).float_height_m, "it overshoots once"
    assert r.y_m[-1] == pytest.approx(x.elephant_figures(el).float_height_m, abs=1e-3)
    assert r.x_m[-1] == pytest.approx(0.0, abs=1e-9)


def test_a_push_sideways_comes_back():
    el = x.Elephant()
    nudged = x.run_elephant(el, (x.ElephantMove(at_s=3.0, tilt_deg=0.0, over_s=0.0, nudge_m_s=0.8),), 8.0)
    assert nudged.fell_at_s is None
    assert max(abs(v) for v in nudged.x_m) > 0.05
    assert abs(nudged.x_m[-1]) < 0.02


def _held(el: x.Elephant, tilt_deg: float, duration_s: float) -> x.ElephantRun:
    """Risen straight up, the trunk turned at 3° a second to ``tilt_deg`` and
    held there, the ball nudged once it is still."""
    turned = 8.0 + tilt_deg / 3
    return x.run_elephant(
        el,
        (
            x.ElephantMove(at_s=8.0, tilt_deg=tilt_deg, over_s=tilt_deg / 3),
            x.ElephantMove(at_s=turned + 1.0, tilt_deg=tilt_deg, over_s=0.0, nudge_m_s=0.05),
        ),
        duration_s,
    )


def test_held_past_the_limit_the_ball_rocks_out_long_before_the_suction_gives_out():
    """The limit is where the linearised motion first lets a disturbance grow:
    held 1.5° below it the ball stays, 1.5° above it it rocks out. The jet
    alone (the lift falling with height and the suction pulling back, each
    taken by itself, the first version's test) would hold the ball to 43.7°."""
    el = x.Elephant()
    limit = x.elephant_figures(el).tilt_limit_deg
    assert _held(el, limit - 1.5, 35.0).fell_at_s is None
    assert _held(el, limit + 1.5, 40.0).fell_at_s is not None
    guess, tilt = (x.elephant_figures(el).float_height_m, 0.0), 0.0
    while True:
        found = ELEPHANT.balance(el, tilt + 0.1, guess)
        d = 1e-5 * el.ball.diameter_m
        if found is None:
            break
        s, e = found
        lift = ELEPHANT.lift_n(el, s + d, e) - ELEPHANT.lift_n(el, s - d, e)
        side = ELEPHANT.side_n(el, s, e + d) - ELEPHANT.side_n(el, s, e - d)
        if lift >= 0 or side >= 0:
            break
        guess, tilt = found, tilt + 0.1
    assert round(tilt, 1) == pytest.approx(43.7, abs=0.15)


def test_the_auto_mode_s_quick_tilt_gets_past_the_limit_before_the_ball_falls():
    """The page's auto mode: from the opening, 3° a second. The rocking takes
    its time to grow, so the ball falls well past the limit."""
    el = x.Elephant()
    limit = x.elephant_figures(el).tilt_limit_deg
    quick = x.run_elephant(el, (x.ElephantMove(at_s=0.0, tilt_deg=80.0, over_s=80 / 3),), 30.0)
    assert quick.fell_at_s is not None
    assert quick.tilt_deg[-1] > limit + 10


def test_a_tilted_jet_holds_its_ball_lower_and_to_the_low_side():
    f = x.elephant_figures(x.Elephant())
    tilts = f.tilt_curve
    assert tilts[0].offset_m == 0.0
    assert all(b.offset_m > a.offset_m for a, b in itertools.pairwise(tilts))
    assert tilts[-1].height_m < tilts[0].height_m
    assert f.side_curve[0].side_n == pytest.approx(0.0, abs=1e-12)
    assert max(p.side_n for p in f.side_curve) > (f.weight_n - f.buoyancy_n) * math.sin(math.radians(30))


def test_a_ball_sliding_down_beside_the_opening_counts_as_fallen_once_it_is_below_it():
    """A 4 cm trunk, an 8 cm ball of 30 g at 8 m/s, tilted 3° a second from the
    start: the ball slides off the rim and down at just the trunk's width from
    its axis, which "beside the opening" alone did not count until 4 s in.
    Wholly below the opening, it has fallen."""
    el = x.Elephant(jet=x.Jet(opening_m=0.04, speed_m_s=8.0), ball=x.FloatingBall(diameter_m=0.08, mass_kg=0.03))
    run = x.run_elephant(el, (x.ElephantMove(at_s=0.0, tilt_deg=20.0, over_s=20 / 3),), 6.0)
    assert run.fell_at_s is not None and run.fell_at_s < 2.0
    at = min(range(len(run.t)), key=lambda i: abs(run.t[i] - run.fell_at_s))
    assert run.y_m[at] > -2 * el.ball.radius_m


def test_the_elephant_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="wider than the opening"):
        x.Elephant(jet=x.Jet(opening_m=0.2))
    with pytest.raises(ValueError, match="rises on its own"):
        x.FloatingBall(mass_kg=0.001)
    with pytest.raises(ValueError, match="a run lasts"):
        x.run_elephant(x.Elephant(), (), 61.0)
    with pytest.raises(ValueError, match="tilts at most"):
        x.run_elephant(x.Elephant(), (x.ElephantMove(at_s=0.0, tilt_deg=85.0),), 1.0)


# ── the smoke ring ───────────────────────────────────────────────────────────

SMOKE = importlib.import_module("staunlabor.domain.experiments.smoke")


def test_a_press_squeezes_out_the_volume_of_a_stretched_skin_and_its_ring():
    # The skin's shape w(r) = x·ln(R/r)/ln(R/a), integrated by a radial sum of its own.
    drum = x.Drum()
    big, a, h = drum.diameter_m / 2, drum.ring_m / 2, drum.hole_m / 2
    n = 20000
    step = (big - a) / n
    skin = sum(
        math.log(big / (a + (i + 0.5) * step)) / math.log(big / a) * 2 * math.pi * (a + (i + 0.5) * step) * step
        for i in range(n)
    )
    assert SMOKE.effective_area(drum) == pytest.approx(skin + math.pi * (a * a - h * h), rel=1e-6)
    assert SMOKE.effective_area(drum) == pytest.approx(0.799, abs=5e-4)
    assert SMOKE.effective_area(drum) / SMOKE.hole_area(drum) == pytest.approx(11.30, abs=0.005)


def test_the_ring_s_circulation_is_half_the_integral_of_the_jet_s_square_and_grows_with_the_pace():
    ex = x.SmokeExhibit()
    ratio = SMOKE.effective_area(ex.drum) / SMOKE.hole_area(ex.drum)
    for duration in (0.3, 0.6, 1.2):
        ring = x.ring_from_push(ex, x.Push(0.08, duration))
        # Half a cosine: ∫ẋ²dt = π²d²/(8T). Relative to the hole, which goes
        # down with the ring, the air leaves at (r + 1)·ẋ and the circulation
        # leaving its edge is ½·(u² − ẋ²) = ½·r·(r + 2)·ẋ²: (r + 2)/r, 18 %, more
        # than the room's frame gave.
        expected = 0.5 * ratio * (ratio + 2) * math.pi**2 * 0.08**2 / (8 * duration)
        assert ring.circulation_m2_s == pytest.approx(expected, rel=1e-4)
        assert round((ratio + 2) / ratio, 2) == 1.18
        assert ring.stroke_m == pytest.approx((ratio + 1) * 0.08, rel=1e-9)
        assert ring.reynolds == pytest.approx(ring.circulation_m2_s / SMOKE.NU)
    assert x.ring_from_push(ex, x.Push(0.08, 0.25)).circulation_m2_s == pytest.approx(
        2 * x.ring_from_push(ex, x.Push(0.08, 0.5)).circulation_m2_s, rel=1e-4
    )


def test_a_slug_longer_than_four_hole_diameters_leaves_the_rest_as_a_trailing_jet():
    narrow = x.SmokeExhibit(drum=x.Drum(hole_m=0.15, ring_m=0.3))
    ring = x.ring_from_push(narrow, x.Push(0.08, 0.5))
    assert ring.stroke_ratio > SMOKE.FORMATION and ring.trailing
    # The ring takes up the slug's first four diameters only, so less than
    # half the integral of the whole press's square: summed here at mid-steps.
    ratio = SMOKE.effective_area(narrow.drum) / SMOKE.hole_area(narrow.drum)
    pace = math.pi * 0.08 / (2 * 0.5)
    full = 0.5 * ratio * (ratio + 2) * sum((pace * math.sin(math.pi * (k + 0.5) / 500)) ** 2 for k in range(500)) * 1e-3
    assert ring.circulation_m2_s < full * 0.95
    assert not x.ring_from_push(x.SmokeExhibit(), x.Push(0.08, 0.5)).trailing


def test_the_ring_flies_at_saffman_s_speed_for_its_size():
    ex = x.SmokeExhibit()
    ring = x.ring_from_push(ex, x.Push(0.08, 0.5))
    assert ring.radius_m == pytest.approx(0.6 * 0.30)
    r, a = ring.radius_m, 0.35 * ring.radius_m
    assert ring.speed_m_s == pytest.approx(ring.circulation_m2_s / (4 * math.pi * r) * (math.log(8 * r / a) - 0.25))


def test_too_fast_smears_too_slow_drifts_and_about_half_a_second_makes_a_ring():
    # At the exhibit a press of about half a second is best; too fast is
    # too turbulent, a slow press does nothing. The two thresholds are set to it.
    ex = x.SmokeExhibit()
    verdicts = {d: x.ring_from_push(ex, x.Push(0.08, d)).verdict for d in (0.1, 0.5, 1.0, 2.0)}
    assert verdicts == {0.1: x.Verdict.TOO_FAST, 0.5: x.Verdict.RING, 1.0: x.Verdict.RING, 2.0: x.Verdict.TOO_SLOW}
    f = x.smoke_figures(ex)
    assert f.fastest_s == pytest.approx(0.208, abs=5e-4)
    assert f.slowest_s == pytest.approx(1.259, abs=5e-4)
    assert f.best_s == pytest.approx(0.512, abs=5e-4)
    assert f.best.verdict is x.Verdict.RING
    assert f.stroke_ratio == pytest.approx(3.28, abs=0.005), "under the formation number: all of it rolls up"
    ring = x.ring_from_push(ex, x.Push(0.08, 0.5))
    assert ring.reynolds == pytest.approx(79122, abs=1)
    assert ring.speed_m_s == pytest.approx(1.51, abs=0.005)
    assert not f.open_fast and not f.open_slow


def test_with_a_draught_of_a_few_cm_s_every_press_slower_than_a_jab_makes_a_ring():
    """No slow end: even a 20 s push outruns so little draught. The page said
    that no press makes a ring at all (the mathematics check, 2026-11-17); a
    threshold high enough leaves the fast end open the same way."""
    for draught in (0.0, 0.03):
        f = x.smoke_figures(dataclasses.replace(x.SmokeExhibit(), room=x.Room(draught_m_s=draught)))
        assert f.open_slow and not f.open_fast
        assert f.slowest_s is None and f.best_s is None
        assert f.fastest_s == pytest.approx(0.208, abs=5e-4)
    still = x.smoke_figures(dataclasses.replace(x.SmokeExhibit(), room=x.Room(turbulent_reynolds=1e9)))
    assert still.open_fast and not still.open_slow and still.slowest_s == pytest.approx(1.259, abs=5e-4)


def test_the_hand_feels_the_skin_and_an_air_pressure_that_grows_with_the_square_of_the_pace():
    ex = x.SmokeExhibit()
    spring = SMOKE.stiffness_n_m(ex.drum)
    assert spring == pytest.approx(2 * math.pi * 150 / math.log(1.9 / 0.4))
    slow = x.ring_from_push(ex, x.Push(0.08, 2.0))
    assert slow.peak_force_n == pytest.approx(spring * 0.08, rel=1e-3), "slowly, only the skin"
    fast = x.ring_from_push(ex, x.Push(0.08, 0.1))
    assert fast.peak_force_n > 2 * slow.peak_force_n
    assert fast.peak_force_n == pytest.approx(140, abs=0.5)


def test_only_air_going_out_makes_a_ring():
    ex = x.SmokeExhibit()
    up = SMOKE.ring_of(ex, (0.0, 0.25, 0.5), (0.08, 0.04, 0.0))
    assert up.verdict is x.Verdict.NONE and up.circulation_m2_s == 0
    held = SMOKE.ring_of(ex, (0.0, 1.0), (0.05, 0.05))
    assert held.verdict is x.Verdict.NONE


def test_a_laminar_ring_reaches_the_ceiling_and_a_turbulent_one_widens_keeping_its_impulse():
    ex = x.SmokeExhibit()
    calm = x.smoke_flight(ex, x.ring_from_push(ex, x.Push(0.08, 0.5)), 5.0)
    assert calm.z_m[-1] >= SMOKE.CEILING_M
    assert calm.radius_m[-1] == calm.radius_m[0]
    assert calm.speed_m_s[-1] < calm.speed_m_s[0], "its core thickens, and it slows a little"
    assert calm.x_m[-1] == pytest.approx(ex.room.draught_m_s * calm.t[-1]), "carried at the draught"
    rough = x.smoke_flight(ex, x.ring_from_push(ex, x.Push(0.08, 0.1)), 5.0)
    r0, r1 = rough.radius_m[0], rough.radius_m[-1]
    assert r1 > r0
    # Impulse ρπR²Γ kept and a/R fixed: the speed falls with the cube of the size.
    assert rough.speed_m_s[-1] / rough.speed_m_s[0] == pytest.approx((r0 / r1) ** 3, rel=1e-9)
    assert r1 - r0 == pytest.approx(SMOKE.TURBULENT_GROWTH * rough.z_m[-1], rel=1e-3)


def test_the_smoke_ring_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="inside the ring"):
        x.Drum(hole_m=0.5)
    with pytest.raises(ValueError, match="less than the drum is deep"):
        x.Drum(stroke_m=0.4)
    with pytest.raises(ValueError, match="at most"):
        x.ring_from_push(x.SmokeExhibit(), x.Push(0.1, 0.5))
    with pytest.raises(ValueError, match="flight lasts"):
        x.smoke_flight(x.SmokeExhibit(), x.ring_from_push(x.SmokeExhibit(), x.Push()), 30.0)


# ── the ball cannon ──────────────────────────────────────────────────────────

CANNON = importlib.import_module("staunlabor.domain.experiments.cannon")


def test_the_exhibit_s_balls_are_solid_elastomer_and_weigh_about_eight_to_three_to_one():
    masses = [ball.mass_kg for ball in x.BallStack().balls]
    assert masses[0] == pytest.approx(1100 * math.pi / 6 * 0.10**3)
    assert masses[0] / masses[2] == pytest.approx(8.0, abs=0.01)
    assert masses[1] / masses[2] == pytest.approx(2.74, abs=0.01)
    assert x.cannon_figures(x.BallStack()).masses_kg == pytest.approx(masses)


def test_a_contact_is_hertz_s_stiffness_of_the_two_radii_and_the_elastomer():
    stack = x.BallStack()
    e_star = 3e6 / (1 - 0.5**2)
    assert CANNON.stiffness(stack, 0) == pytest.approx(4 / 3 * e_star * math.sqrt(0.05)), "a rigid floor"
    reduced = 0.05 * 0.035 / (0.05 + 0.035)
    assert CANNON.stiffness(stack, 1) == pytest.approx(4 / 3 * e_star / 2 * math.sqrt(reduced)), "two balls"


def test_one_lossless_ball_on_the_floor_squashes_as_hertz_says_and_comes_back_as_fast():
    # Hertz in closed form: δ_max = (5mv²/4K)^(2/5), F_max = K·δ_max^(3/2), the
    # contact lasting 2.94·δ_max/v — gravity, which presses on during the
    # contact, adding a little to the first two.
    stack = x.BallStack(balls=(x.Ball(0.10),), drop_m=0.5, floor_restitution=1.0)
    contact = x.cannon_drop(stack, 1.0).contacts[0]
    m, k, v = stack.balls[0].mass_kg, CANNON.stiffness(stack, 0), contact.closing_m_s
    deepest = (5 * m * v * v / (4 * k)) ** 0.4
    assert contact.peak_overlap_m == pytest.approx(deepest, rel=0.01)
    assert contact.peak_force_n == pytest.approx(k * deepest**1.5, rel=0.015)
    assert contact.end_s - contact.start_s == pytest.approx(2.9432 * deepest / v, rel=0.01)
    assert contact.parting_m_s == pytest.approx(v, rel=1e-3), "no damping, no loss"
    # The impulse is the momentum turned round, and gravity's while it lasts.
    duration = contact.end_s - contact.start_s
    assert contact.impulse_n_s == pytest.approx(m * (v + contact.parting_m_s) + m * CANNON.G * duration, rel=1e-5)


def test_the_damping_gives_back_about_e_of_the_closing_speed():
    # Flores et al.'s damping is fitted to give e back; it does to 2 %, and one
    # ball climbs about e² of its fall.
    one = x.BallStack(balls=(x.Ball(0.10),), drop_m=0.2)
    contact = x.cannon_drop(one, 1.0).contacts[0]
    assert contact.parting_m_s / contact.closing_m_s == pytest.approx(0.85, rel=0.02)
    assert x.cannon_launch(one).times_drop == pytest.approx(0.85**2, rel=0.05)
    # Fitted near 1, it gives back less the lower e: a fifth less at the
    # slider's 0.3, which the slider's hint says.
    for e, short in ((0.85, 0.02), (0.95, 0.01)):
        c = x.cannon_drop(dataclasses.replace(one, floor_restitution=e), 1.0).contacts[0]
        assert 1 - c.parting_m_s / c.closing_m_s / e < short
    low = x.cannon_drop(dataclasses.replace(one, floor_restitution=0.3), 1.0).contacts[0]
    assert round(1 - low.parting_m_s / low.closing_m_s / 0.3, 1) == 0.2


def test_the_exhibit_s_bottom_ball_squashes_by_a_fifth_of_its_radius_far_past_hertz_s_small_dents():
    floor = next(c for c in x.cannon_figures(x.BallStack()).contacts if c.contact == 0)
    assert round(floor.peak_overlap_m / 0.05, 1) == 0.2


def test_the_exhibit_s_three_contacts_overlap_and_press_with_a_kilonewton_at_the_floor():
    f = x.cannon_figures(x.BallStack())
    first: dict[int, Any] = {}
    for contact in f.contacts:
        first.setdefault(contact.contact, contact)
    floor, lower, upper = first[0], first[1], first[2]
    assert floor.peak_force_n == pytest.approx(1237, abs=1) and floor.peak_overlap_m == pytest.approx(0.0101, abs=1e-4)
    assert lower.peak_force_n == pytest.approx(599, abs=1) and upper.peak_force_n == pytest.approx(323, abs=1)
    assert 0.011 < floor.end_s - floor.start_s < 0.012, "about eleven milliseconds"
    # Touching, they are all closed at once: the middle ball presses into the
    # bottom one while that one is still squashing into the floor.
    assert lower.start_s < floor.end_s and upper.start_s < floor.end_s
    assert len(f.impact.t_ms) == 301 and f.impact.t_ms[-1] == pytest.approx(30.0)
    assert max(f.impact.force_n[0]) == pytest.approx(floor.peak_force_n, rel=0.01)


def test_touching_balls_send_the_top_one_up_far_less_than_hits_one_after_another_would():
    f = x.cannon_figures(x.BallStack())
    assert f.impact_m_s == pytest.approx(4.4202, abs=1e-4), "a metre's fall, the air taking 1 cm/s"
    one, two, three = f.launches
    assert one.times_drop == pytest.approx(0.698, abs=1e-3), "e² of its fall, less the air"
    assert [launch.balls for launch in f.launches] == [1, 2, 3]
    assert three.launch_m_s == pytest.approx(8.851, abs=1e-3)
    assert three.apex_m == pytest.approx(4.047, abs=1e-3) and three.times_drop == pytest.approx(3.877, abs=1e-3)
    assert two.times_drop == pytest.approx(2.133, abs=1e-3)
    # The textbook's model, instantaneous hits one after another: 10.85 m/s;
    # without losses 14.88; with each ball far lighter 7v = 30.9.
    assert three.sequential_launch_m_s == pytest.approx(10.853, abs=1e-3)
    assert three.ideal_launch_m_s == pytest.approx(14.877, abs=1e-3)
    assert three.textbook_launch_m_s == pytest.approx(7 * f.impact_m_s)
    assert f.energy_share == pytest.approx(0.341, abs=1e-3)


def test_a_heavy_ball_settled_onto_a_small_one_in_the_fall_is_struck_without_blowing_up():
    """20, 2 and 20 cm at 100 MPa: the top ball, less braked by the air, settles
    onto the small one in the fall, closing their contact at a crawl; then the
    stack meets the floor and that contact is pressed at metres a second.
    Damped against the crawl, the steps blew up (an OverflowError, a 500 from
    the route). Every contact's damping is against its fastest strike, which
    a single hit's closing is: the one-ball restitution above holds."""
    stack = x.BallStack(balls=(x.Ball(0.20), x.Ball(0.02), x.Ball(0.20)), youngs_mpa=100.0)
    f = x.cannon_figures(stack)
    assert all(math.isfinite(launch.launch_m_s) and math.isfinite(launch.apex_m) for launch in f.launches)
    assert all(math.isfinite(contact.peak_force_n) for contact in f.contacts)
    steep = x.BallStack(balls=(x.Ball(0.07), x.Ball(0.02), x.Ball(0.20)), drop_m=3.0, youngs_mpa=200.0)
    assert math.isfinite(x.cannon_launch(steep).apex_m)


def test_a_contact_struck_after_it_closed_parts_again_within_the_impact():
    """The big ball on top from 3 m: in the fall each ball settles onto the one
    below, closing their contact at a crawl, and the floor then presses it at
    metres a second. Damped on the way back against the crawl, its force went
    to nothing, and the balls flew off 19 mm into each other, stuck, for the
    whole half second the launch is watched. Against the strike, they part."""
    upside_down = x.BallStack(balls=(x.Ball(0.05), x.Ball(0.07), x.Ball(0.10)), drop_m=3.0)
    contacts = x.cannon_drop(upside_down, 1.0).contacts
    floor = next(c for c in contacts if c.contact == 0)
    settled = [c for c in contacts if c.contact > 0 and c.start_s < floor.start_s]
    assert {c.contact for c in settled} == {1, 2}, "both closed in the fall"
    assert all(c.end_s is not None and c.end_s < floor.start_s + 0.05 for c in settled)


def test_a_ball_resting_on_another_in_the_fall_costs_the_server_what_a_fall_does(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """A contact that rests is stepped large, as free flight is: in small steps,
    the big ball on top from 3 m took 243 000 of them, 11 s of the server, where
    the route's budget allows a couple of hundred milliseconds. Its figures are
    those of small steps throughout."""
    steps = 0
    rk4 = CANNON._rk4

    def counted(*args: Any) -> Any:
        nonlocal steps
        steps += 1
        return rk4(*args)

    monkeypatch.setattr(CANNON, "_rk4", counted)
    x.cannon_figures(x.BallStack())
    exhibit, steps = steps, 0
    upside_down = x.BallStack(balls=(x.Ball(0.05), x.Ball(0.07), x.Ball(0.10)), drop_m=3.0)
    rested = x.cannon_figures(upside_down)
    assert steps < 1.5 * exhibit
    # Every closed contact in small steps: struck however slow, at any overlap.
    monkeypatch.setattr(CANNON, "RESTING_M_S", -1.0)
    monkeypatch.setattr(CANNON, "SETTLING_SHARE", -1.0)
    small = x.cannon_figures(upside_down)
    for a, b in zip(rested.launches, small.launches, strict=True):
        assert a.launch_m_s == pytest.approx(b.launch_m_s, rel=1e-6)
        assert a.apex_m == pytest.approx(b.apex_m, rel=1e-6)


def test_a_gap_of_two_centimetres_parts_the_contacts_and_nearly_reaches_hits_one_after_another():
    touching = x.cannon_launch(x.BallStack())
    apart = x.cannon_launch(x.BallStack(gap_m=0.02))
    assert apart.launch_m_s > 1.15 * touching.launch_m_s
    assert apart.launch_m_s == pytest.approx(apart.sequential_launch_m_s, rel=0.04)
    # What the gap does: the balls' contact closes only once the bottom ball is
    # already springing back off the floor, past the middle of that contact —
    # touching, it closes in its first fifth.
    for gap, later in ((0.02, True), (0.0, False)):
        first: dict[int, Any] = {}
        for contact in x.cannon_drop(x.BallStack(gap_m=gap), 1.0).contacts:
            first.setdefault(contact.contact, contact)
        middle = (first[0].start_s + first[0].end_s) / 2
        assert (first[1].start_s > middle) is later, gap


def test_the_sequential_model_without_losses_is_the_closed_form():
    stack = x.BallStack(balls=(x.Ball(0.40), x.Ball(0.10), x.Ball(0.025)))
    second = (2 * 64 + 63) / 65
    third = (2 * 64 * second + 63) / 65
    assert CANNON.sequential_launch(stack, 1.0, lossless=True) == pytest.approx(third, rel=1e-12)
    # 2ⁿ − 1, and its square the height: 49 times for three, 961 for five.
    assert [CANNON.textbook_factor(n) for n in (1, 2, 3, 4, 5)] == [1, 3, 7, 15, 31]
    assert [CANNON.textbook_factor(n) ** 2 for n in (3, 5)] == [49, 961]


def test_the_big_ball_on_top_is_no_cannon_and_climbs_back_less_than_it_fell():
    """Turned over, the light balls below only cushion the big one. One hit
    after another would leave it still going down; touching, they press it up
    again. That it sent nothing up was the damping's fault: its contacts, closed
    in the fall, gave back nothing (fixed 2026-11-18)."""
    upside_down = x.BallStack(balls=(x.Ball(0.05), x.Ball(0.07), x.Ball(0.10)))
    top = x.cannon_figures(upside_down).launches[2]
    assert top.times_drop == pytest.approx(0.785, abs=1e-3)
    assert top.times_drop < 0.25 * x.cannon_launch(x.BallStack()).times_drop
    assert top.sequential_launch_m_s < 0 < top.launch_m_s


FIVE = (0.10, 0.07, 0.05, 0.035, 0.025)


def test_five_balls_climb_to_a_hundredth_of_the_textbook_s_961_times_the_drop():
    """The page's five, the exhibit's three and 3.5 and 2.5 cm on top: the
    figures its trick states, and what takes the rest — masses about a third
    of the one below, contacts that overlap and lose, and the air."""
    stack = x.BallStack(balls=tuple(x.Ball(d) for d in FIVE))
    masses = [ball.mass_kg for ball in stack.balls]
    assert all(0.33 < upper / lower < 0.37 for lower, upper in itertools.pairwise(masses))
    f = x.cannon_figures(stack)
    top = f.launches[-1]
    assert [launch.balls for launch in f.launches] == [1, 2, 3, 4, 5]
    assert round(top.apex_m, 1) == 9.5 and round(f.launches[2].apex_m, 1) == 4.0
    assert top.textbook_launch_m_s == pytest.approx(31 * f.impact_m_s)
    assert top.times_drop < 0.01 * 961, "nearly all of it gone"
    high = x.cannon_figures(dataclasses.replace(stack, drop_m=3.0))
    assert round(high.launches[-1].apex_m, 1) == 36.8 and round(high.launches[2].apex_m, 1) == 13.5
    lossless = x.cannon_figures(dataclasses.replace(stack, floor_restitution=1.0, ball_restitution=1.0))
    best = lossless.launches[-1]
    assert round(best.apex_m, 1) == 19.7
    # One hit after another, without loss, these masses give 8.5 times the
    # speed at the floor, not 31: 37.704 m/s, the check case's.
    assert best.ideal_launch_m_s == pytest.approx(37.704, abs=1e-3)
    assert round(best.ideal_launch_m_s / lossless.impact_m_s, 1) == 8.5
    # Touching, the contacts overlap: lossless, the top ball still leaves slower.
    assert best.launch_m_s < 0.65 * best.ideal_launch_m_s
    # The losses take a third of that speed again, and the air a quarter of the climb.
    assert top.launch_m_s < 0.65 * best.launch_m_s
    climb = best.apex_m - best.launch_height_m
    assert climb < 0.8 * best.launch_m_s**2 / (2 * CANNON.G)


def test_a_stiff_contact_resting_in_the_fall_is_stepped_in_a_few_cut_steps_not_fifty(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Five balls at 200 MPa, the heavy one on top, from 3 m: the contacts the
    top balls rest on in the fall swing 0.5 to 0.8 of a radian a large step,
    too much for one, and were stepped in fifty small ones — 8 s of the server.
    Cut in two, they cost a twentieth, with the figures of small steps."""
    steps = 0
    rk4 = CANNON._rk4

    def counted(*args: Any) -> Any:
        nonlocal steps
        steps += 1
        return rk4(*args)

    monkeypatch.setattr(CANNON, "_rk4", counted)
    heavy = x.BallStack(balls=tuple(x.Ball(d) for d in reversed(FIVE)), drop_m=3.0, youngs_mpa=200.0)
    cut = x.cannon_figures(heavy)
    cut_steps, steps = steps, 0
    monkeypatch.setattr(CANNON, "RESTING_M_S", -1.0)
    monkeypatch.setattr(CANNON, "SETTLING_SHARE", -1.0)
    small = x.cannon_figures(heavy)
    assert cut_steps < steps / 15
    for a, b in zip(cut.launches, small.launches, strict=True):
        assert a.launch_m_s == pytest.approx(b.launch_m_s, rel=1e-6)
        assert a.apex_m == pytest.approx(b.apex_m, rel=1e-6)


def test_a_soft_ball_ringing_down_on_the_floor_settles_in_large_steps(monkeypatch: pytest.MonkeyPatch) -> None:
    """A 20 cm ball at 0.5 MPa and e = 0.3, dropped 5 cm: it rings down on the
    floor at millimetres a second for the whole half second the launch is
    watched, faster than a resting contact moves. Its overlap, centimetres,
    changes by far less than a hundredth a large step: it settles, cut by its
    swing and its damping, at a fifth of the small steps and within 0.2 µm."""
    soft = x.BallStack(balls=(x.Ball(0.20),), drop_m=0.05, floor_restitution=0.3, youngs_mpa=0.5)
    steps = 0
    rk4 = CANNON._rk4

    def counted(*args: Any) -> Any:
        nonlocal steps
        steps += 1
        return rk4(*args)

    monkeypatch.setattr(CANNON, "_rk4", counted)
    settled = x.cannon_drop(soft, 0.6)
    settled_steps, steps = steps, 0
    monkeypatch.setattr(CANNON, "RESTING_M_S", -1.0)
    monkeypatch.setattr(CANNON, "SETTLING_SHARE", -1.0)
    small = x.cannon_drop(soft, 0.6)
    assert settled_steps < steps / 4
    assert max(abs(a - b) for a, b in zip(settled.y_m[0], small.y_m[0], strict=True)) < 2e-7


def test_a_launch_that_never_comes_is_read_once_its_work_is_spent(monkeypatch: pytest.MonkeyPatch) -> None:
    """2 cm balls pinched between 20 cm ones, soft and dull, from 5 cm: the small
    balls' damping is too stiff for anything but small steps, and the top ball
    never leaves, so each of the five launches watched half a second in small
    steps — eleven seconds of the server. Its launch is read once the work of
    12 500 small steps is spent, a quarter of that: a third of the steps."""
    pinched = x.BallStack(
        balls=tuple(x.Ball(d) for d in (0.20, 0.02, 0.20, 0.02, 0.20)),
        drop_m=0.05,
        floor_restitution=0.3,
        ball_restitution=0.3,
        youngs_mpa=0.5,
    )
    run, _speed, _height = CANNON._launched(dataclasses.replace(pinched, balls=pinched.balls[:3]))
    assert run.work > CANNON.LAUNCH_WORK and run.t - run.first < 0.13
    steps = 0
    rk4 = CANNON._rk4

    def counted(*args: Any) -> Any:
        nonlocal steps
        steps += 1
        return rk4(*args)

    monkeypatch.setattr(CANNON, "_rk4", counted)
    x.cannon_figures(pinched)
    bounded, steps = steps, 0
    monkeypatch.setattr(CANNON, "LAUNCH_WORK", 10**9)
    x.cannon_figures(pinched)
    assert bounded < 0.4 * steps


def test_the_ball_cannon_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="one to five"):
        x.BallStack(balls=())
    with pytest.raises(ValueError, match="one to five"):
        x.BallStack(balls=(x.Ball(0.05),) * 6)
    with pytest.raises(ValueError, match="between 1 and 40 cm"):
        x.Ball(0.5)
    with pytest.raises(ValueError, match="restitution"):
        x.BallStack(ball_restitution=0.1)
    with pytest.raises(ValueError, match="Young"):
        x.BallStack(youngs_mpa=1000)
    with pytest.raises(ValueError, match="dropped from"):
        x.BallStack(drop_m=5.0)
    with pytest.raises(ValueError, match="drop lasts"):
        x.cannon_drop(x.BallStack(), 30.0)


# ── the pendulum, the block the swinging exhibits stand on ───────────────────


def test_jacobi_s_functions_keep_their_identities_and_their_limits():
    for m in (0.1, 0.5, 0.9, 0.999):
        for u in (-2.2, 0.3, 1.7, 5.0):
            sn, cn, dn = x.jacobi(u, m)
            assert sn * sn + cn * cn == pytest.approx(1, abs=1e-14)
            assert dn * dn + m * sn * sn == pytest.approx(1, abs=1e-14)
    assert x.jacobi(0.7, 0.0) == pytest.approx((math.sin(0.7), math.cos(0.7), 1.0))
    sech = 1 / math.cosh(0.7)
    assert x.jacobi(0.7, 1.0) == pytest.approx((math.tanh(0.7), sech, sech))
    # sn reaches 1 at the quarter period K, and its slope is cn·dn.
    m, u, h = 0.7, 1.1, 1e-6
    assert x.jacobi(x.ellipk(m), m)[0] == pytest.approx(1, abs=1e-14)
    slope = (x.jacobi(u + h, m)[0] - x.jacobi(u - h, m)[0]) / (2 * h)
    sn, cn, dn = x.jacobi(u, m)
    assert slope == pytest.approx(cn * dn, rel=1e-8)


def test_a_wider_swing_takes_longer_by_the_elliptic_integral():
    # K(1/2) = 1.8540746773013719 (A&S table 17.1): a swing to the horizontal
    # takes 18 % longer than a small one.
    assert x.period_factor(90) == pytest.approx(2 * 1.8540746773013719 / math.pi, rel=1e-14)
    for degrees in (1, 5, 10, 16):
        a = math.radians(degrees)
        assert x.period_factor(degrees) == pytest.approx(1 + a**2 / 16 + 11 * a**4 / 3072, rel=2e-6)
    assert round(x.period_factor(16), 4) == 1.0049
    assert round(x.period_factor(30), 4) == 1.0174
    assert x.small_period_s(1.0) == pytest.approx(2.006, abs=1e-3)
    # A length tuned for a swing gives that swing its period exactly.
    assert x.period_s(x.length_for(1.5, 40.0), 40.0) == pytest.approx(1.5, rel=1e-14)


def test_the_exact_pendulum_is_the_stepped_one():
    for length, amplitude in ((0.5, 60.0), (0.2, 5.0), (2.0, 150.0)):
        run = x.swing(length, amplitude, 10.0)
        worst = max(abs(a - x.angle_deg(length, amplitude, t)) for t, a in zip(run.t, run.angle_deg, strict=True))
        assert worst < 1e-7


def test_the_exact_pendulum_is_as_exact_a_minute_in():
    length, amplitude = 0.34, 15.0
    period = x.period_s(length, amplitude)
    for t in (0.1, 0.7, 1.3):
        assert x.angle_deg(length, amplitude, t + 51 * period) == pytest.approx(
            x.angle_deg(length, amplitude, t), abs=1e-9
        )
    assert x.angle_deg(length, amplitude, period / 2) == pytest.approx(-amplitude, abs=1e-9)
    assert x.angle_deg(length, amplitude, period / 4) == pytest.approx(0, abs=1e-9)


def test_damping_lets_a_swing_die_away_as_its_exponential():
    # Small and lightly damped: the amplitude falls as e^(−c·t/2).
    run = x.swing(1.0, 2.0, 20.0, damping_per_s=0.1)
    tops = [
        abs(a)
        for i, a in enumerate(run.angle_deg[1:-1], 1)
        if abs(a) >= abs(run.angle_deg[i - 1]) and abs(a) >= abs(run.angle_deg[i + 1])
    ]
    assert tops[-1] == pytest.approx(2.0 * math.exp(-0.05 * 20.0), rel=0.05)


def test_the_pendulum_refuses_what_is_not_a_pendulum():
    with pytest.raises(ValueError, match="positive length"):
        x.small_period_s(0.0)
    with pytest.raises(ValueError, match="between 0° and 180°"):
        x.period_factor(180)
    with pytest.raises(ValueError, match="damping"):
        x.swing(1.0, 10.0, 1.0, damping_per_s=-1)
    with pytest.raises(ValueError, match="at most"):
        x.swing(1.0, 10.0, 1000.0)
    with pytest.raises(ValueError, match="between 0 and 1"):
        x.jacobi(1.0, 1.5)


# ── the pendulum wave ────────────────────────────────────────────────────────


def test_each_pendulum_of_the_wave_swings_its_own_whole_number_in_a_cycle():
    wave = x.PendulumWave()
    for swings, length in zip((51 + n for n in range(15)), x.lengths_m(wave), strict=True):
        assert swings * x.period_s(length, wave.tuned_deg) == pytest.approx(wave.cycle_s, rel=1e-13)
    figures = x.wave_figures(wave)
    assert round(figures.longest_m * 100) == 34
    assert round(figures.shortest_m * 100) == 21


def test_let_go_at_the_tuned_swing_the_row_is_together_again_after_a_cycle():
    wave = x.PendulumWave()
    for length in x.lengths_m(wave):
        assert x.angle_deg(length, 15.0, wave.cycle_s) == pytest.approx(15.0, abs=1e-6)
    assert x.wave_figures(wave).spread_deg < 1e-9


def test_half_a_cycle_in_the_row_stands_in_two_groups_a_third_in_three():
    wave = x.PendulumWave()
    for swings, length in zip((51 + n for n in range(15)), x.lengths_m(wave), strict=True):
        expected = 15.0 if swings % 2 == 0 else -15.0
        assert x.angle_deg(length, 15.0, wave.cycle_s / 2) == pytest.approx(expected, abs=1e-6)
    thirds = {round(x.angle_deg(length, 15.0, wave.cycle_s / 3), 6) for length in x.lengths_m(wave)}
    # Phases 0, 1/3 and 2/3 of a swing: the two thirds stand at the same angle,
    # going opposite ways — three groups, two angles.
    assert len(thirds) == 2
    assert [g.groups for g in x.wave_figures(wave).groups] == [2, 3, 4, 5]


def test_a_row_let_go_wider_or_narrower_than_its_tuning_comes_back_skewed():
    wave = x.PendulumWave()
    curve = {p.amplitude_deg: p.spread_deg for p in x.wave_figures(wave).spread_curve}
    assert curve[14.0] < curve[10.0] < curve[0.0]
    assert curve[16.0] < curve[20.0] < curve[30.0]
    assert round(curve[0.0]) == 22
    assert round(curve[30.0]) == 65
    # Tuned by the small swing's formula, as a textbook does, a row let go at
    # 15° comes back 22° apart.
    assert round(x.wave_figures(wave).textbook_spread_deg) == 22
    lags = x.lag_deg(wave, 30.0)
    assert all(b > a for a, b in itertools.pairwise(lags))  # the short ones fall behind the most


def test_the_pendulum_wave_refuses_what_is_not_a_row():
    with pytest.raises(ValueError, match="between 3 and 30"):
        x.PendulumWave(count=2)
    with pytest.raises(ValueError, match="outside"):
        x.PendulumWave(cycle_s=600.0, longest_swings=1)
    with pytest.raises(ValueError, match="between 0° and 90°"):
        x.PendulumWave(amplitude_deg=95)
    with pytest.raises(ValueError, match="at least once"):
        x.PendulumWave(longest_swings=0)
    with pytest.raises(ValueError, match="whole number"):
        x.groups_at(x.PendulumWave(), 0)


# ── the harmonograph ─────────────────────────────────────────────────────────


def _ending_on(duration: float) -> float:
    """A step that puts the last sample on the drawing's end: 25 steps a sample."""
    return duration / (25 * round(50 * duration))


def _closed(amplitudes=(12.0, 12.0)):
    """Two undamped pendulums tuned exactly 2:3 by the small swing's formula."""
    pen = x.HarmonographPendulum(length_m=0.8, amplitude_deg=amplitudes[0], damping_per_s=0.0)
    board = x.HarmonographPendulum(
        length_m=0.8 * (2 / 3) ** 2, amplitude_deg=amplitudes[1], phase_deg=90.0, damping_per_s=0.0
    )
    return x.Harmonograph(pen=pen, board=board)


def test_at_a_simple_ratio_the_undamped_figure_closes_on_itself():
    h = _closed()
    # Two of the pen's swings are three of the board's; both let go at 12°, so
    # both are slowed by the same 1 + θ₀²/16 and the ratio holds exactly.
    two = 2 * x.period_s(0.8, 12.0)
    run = x.harmonograph_draw(h, two, step_s=_ending_on(two))
    assert run.x_m[-1] == pytest.approx(run.x_m[0], abs=1e-9)
    assert run.y_m[-1] == pytest.approx(run.y_m[0], abs=1e-9)
    assert x.harmonograph_figures(h).turn_s is None


def test_let_go_at_different_widths_an_exact_ratio_drifts_open():
    # The wider swing is the slower one: the pen at 30° falls behind the board at 5°.
    h = _closed((30.0, 5.0))
    two = 2 * x.small_period_s(0.8)
    run = x.harmonograph_draw(h, two, step_s=_ending_on(two))
    assert abs(run.x_m[-1] - run.x_m[0]) > 1e-3
    assert x.harmonograph_figures(h).turn_s is not None, "so the figures say it turns"


def test_let_go_wide_and_narrow_the_default_figure_turns_in_26_s_not_90():
    """The beats are the let-go swings': by the small swing's formula a pen at
    30° over a board at 5° turned in 90 s, where it turns in 26."""
    h = x.Harmonograph()
    wide = dataclasses.replace(
        h,
        pen=dataclasses.replace(h.pen, amplitude_deg=30.0),
        board=dataclasses.replace(h.board, amplitude_deg=5.0),
    )
    assert round(x.harmonograph_figures(wide).turn_s) == 26


def test_a_damped_swing_draws_inward_and_fades_to_a_tenth_when_the_figures_say():
    h = x.Harmonograph()
    figures = x.harmonograph_figures(h)
    assert figures.pen_fades_s == pytest.approx(230.26, abs=0.01)
    run = x.harmonograph_draw(h, 60.0)
    first = max(abs(v) for v in run.x_m[:100])
    last = max(abs(v) for v in run.x_m[-100:])
    # A small swing dies away as e^(−c·t/2): 0.55 after 60 s at c = 0.02.
    assert last / first == pytest.approx(math.exp(-0.01 * 58), rel=0.02)


def test_the_default_drawing_is_near_two_to_three_and_turns_once_in_a_minute_and_a_half():
    figures = x.harmonograph_figures(x.Harmonograph())
    assert figures.ratio == (2, 3)
    assert figures.detune == pytest.approx(0.0067, abs=1e-4)
    assert round(figures.turn_s) == 90
    assert round(figures.pen_hz, 2) == 0.56


def test_the_nearest_simple_ratio_is_the_one_in_lowest_terms():
    assert x.nearest_ratio(1.0, 2.01) == (1, 2)
    assert x.nearest_ratio(1.0, 1.0) == (1, 1)
    assert x.nearest_ratio(3.0, 4.02) == (3, 4)
    assert x.nearest_ratio(1.0, 1.24) == (4, 5)


def test_the_harmonograph_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="between 5 cm and 5 m"):
        x.HarmonographPendulum(length_m=0.01)
    with pytest.raises(ValueError, match="at most 45°"):
        x.HarmonographPendulum(amplitude_deg=60)
    with pytest.raises(ValueError, match="damping"):
        x.HarmonographPendulum(damping_per_s=-0.1)
    with pytest.raises(ValueError, match="at most"):
        x.harmonograph_draw(x.Harmonograph(), 1000.0)


# ── the double cone ──────────────────────────────────────────────────────────


def _lowest_axis(ex, xc: float) -> float:
    """The axis's height found the long way: as low as it can sit with no point
    of either rail inside the solid cone, by scanning the rail. Nothing of the
    engine's contact formula is in here."""
    ta = math.tan(math.radians(ex.cone.cone_deg))
    tb = math.tan(math.radians(ex.rails.spread_deg))
    tg = math.tan(math.radians(ex.rails.slope_deg))
    best = -math.inf
    for i in range(40001):
        xr = xc - 0.05 + 0.1 * i / 40000
        r = ex.cone.radius_m - (ex.rails.start_half_gap_m + xr * tb) * ta
        if r > abs(xr - xc):
            best = max(best, xr * tg + math.sqrt(r * r - (xr - xc) ** 2))
    return best


def test_the_cone_sits_where_the_rails_just_graze_it():
    for ex in (x.ConeExhibit(), x.ConeExhibit(x.DoubleCone(0.08, 30.0), x.Rails(25.0, 9.0, 0.02, 0.15))):
        for xc in (0.05, 0.1, 0.14):
            assert x.axis_height_m(ex, xc) == pytest.approx(_lowest_axis(ex, xc), abs=1e-8)


def test_the_axis_falls_as_the_rails_rise_and_the_textbook_says_where_that_stops():
    ex = x.ConeExhibit()
    assert x.axis_slope(ex) < 0 < x.rail_height_m(ex, 0.3)
    assert round(x.rail_height_m(ex, 0.3) * 100, 1) == 2.1
    assert round((x.axis_height_m(ex, 0) - x.axis_height_m(ex, 0.3)) * 100, 1) == 1.9
    assert round(x.contact_factor(ex), 3) == 1.002
    # At the textbook's boundary the exact contact is right under the axis.
    gamma = x.threshold_deg(ex)
    assert round(gamma, 1) == 7.5
    at = x.ConeExhibit(rails=x.Rails(slope_deg=gamma))
    assert x.axis_slope(at) == pytest.approx(0, abs=1e-15)
    assert x.contact_factor(at) == pytest.approx(1, abs=1e-15)
    assert x.axis_slope(x.ConeExhibit(rails=x.Rails(slope_deg=gamma + 0.1))) > 0


def test_the_cone_rolls_up_to_the_top_without_slipping_and_without_losing_energy():
    ex = x.ConeExhibit()
    run = x.roll(ex, x.start_for(ex), 10.0)
    assert run.final_x_m == 0.3
    assert round(run.stopped_at_s, 1) == 1.5
    spin = 0.3 * ex.cone.radius_m**2
    laid = x.axis_height_m(ex, run.x_m[0])
    for xs, v in zip(run.x_m[:-1], run.speed_m_s[:-1], strict=True):
        rho = x.contact_radius_m(ex, xs)
        energy = 0.5 * (1 + spin / rho**2) * v * v + 9.80665 * (x.axis_height_m(ex, xs) - laid)
        assert energy == pytest.approx(0, abs=1e-10)
    # Near the top it spins fast on the thin part and moves slowly.
    assert round(run.speed_m_s[-2], 2) == 0.17
    assert round(run.spin_rev_s[-2], 1) == 2.8


def test_the_cone_is_laid_where_its_contact_first_lies_on_the_rails():
    """Rolling up, the contact lies behind the axis: laid at the very end, the
    cone would touch the rails before they begin. Its contact at x + s*·r₀(x),
    the first place on them is 3 mm up in the default build, 84 mm of a 10 cm
    rail at the sliders' corner; the run to the top barely changes by default."""
    from staunlabor.domain.experiments import cone

    def contact_at(ex: Any, place: float) -> float:
        along, _ = cone._offsets(ex)
        return place + along * cone.radius_under_m(ex, place)

    default = x.ConeExhibit()
    low, high = cone.on_rails_m(default)
    assert contact_at(default, low) == pytest.approx(0.0, abs=1e-12) and high == 0.3
    assert round(low * 1000, 1) == 3.1
    corner = x.ConeExhibit(
        cone=x.DoubleCone(radius_m=0.12, cone_deg=40.0),
        rails=x.Rails(slope_deg=0.0, spread_deg=40.0, length_m=0.10, start_half_gap_m=0.0),
    )
    assert round(cone.on_rails_m(corner)[0] * 1000, 1) == 84.5
    assert round(x.roll(default, x.start_for(default), 30.0).stopped_at_s, 2) == 1.49


def test_on_steeper_rails_the_cone_is_laid_at_the_top_and_rolls_down():
    steep = x.ConeExhibit(rails=x.Rails(slope_deg=10.0))
    # Each where its contact lies on the rails: 0.4 mm short of the top here.
    assert x.start_for(steep) == pytest.approx(0.2996, abs=1e-4)
    run = x.roll(steep, x.start_for(steep), 10.0)
    assert run.final_x_m == 0.0
    assert x.start_for(x.ConeExhibit()) == pytest.approx(0.0031, abs=1e-4)
    # Laid at the low end of steep rails, it stays.
    assert x.roll(steep, 0.0, 1.0).final_x_m == 0.0


def test_the_double_cone_refuses_what_would_not_roll():
    with pytest.raises(ValueError, match="fall through"):
        x.ConeExhibit(rails=x.Rails(length_m=0.5))
    with pytest.raises(ValueError, match="between 5° and 45°"):
        x.DoubleCone(cone_deg=60)
    with pytest.raises(ValueError, match="rise at"):
        x.Rails(slope_deg=30)
    with pytest.raises(ValueError, match="laid on the rails"):
        x.roll(x.ConeExhibit(), 0.5, 1.0)


# ── the water parabola ───────────────────────────────────────────────────────


def _volume(v, rate: float) -> float:
    """The water under the surface, by the midpoint rule over thin rings: nothing
    of the engine's volume argument in here."""
    s = x.surface(v, rate)
    n = 20000
    dr = v.radius_m / n
    return sum(2 * math.pi * (i + 0.5) * dr * x.height_at(s, (i + 0.5) * dr) * dr for i in range(n))


def test_the_water_keeps_its_volume_however_fast_it_turns():
    v = x.Vessel(height_m=1.0)
    for rate in (0.0, 5.0, 13.0, 20.0, 40.0):
        assert _volume(v, rate) == pytest.approx(math.pi * v.radius_m**2 * v.fill_m, rel=1e-7)


def test_the_middle_sinks_as_far_as_the_rim_rises_until_it_runs_dry():
    v = x.Vessel()
    s = x.surface(v, 10.0)
    assert v.fill_m - s.centre_m == pytest.approx(s.rim_m - v.fill_m, rel=1e-14)
    dry = x.dry_rate(v)
    assert dry == pytest.approx(2 * math.sqrt(9.80665 * 0.1) / 0.15)
    assert round(dry * 60 / (2 * math.pi)) == 126
    assert x.surface(v, dry).centre_m == pytest.approx(0, abs=1e-15)
    assert x.surface(v, dry * 0.999).dry_radius_m == 0
    assert x.surface(v, dry * 1.001).dry_radius_m > 0
    # The rim goes on smoothly past the moment the middle touches the bottom.
    assert x.surface(v, dry * (1 + 1e-9)).rim_m == pytest.approx(2 * v.fill_m, rel=1e-6)


def test_the_bowl_is_a_mirror_whose_focus_the_rate_sets():
    v = x.Vessel()
    s = x.surface(v, 10.0)
    # z = z₀ + r²/(4f): the paraboloid of a mirror with its focus at f.
    for r in (0.03, 0.09, 0.15):
        assert x.height_at(s, r) == pytest.approx(s.centre_m + r * r / (4 * s.focus_m), rel=1e-14)
    # One turn in 8.5 s puts the focus 9 m up.
    assert round(x.surface(v, 2 * math.pi / 8.5).focus_m) == 9


def test_the_water_spills_once_its_rim_reaches_the_top():
    v = x.Vessel()
    spill = x.spill_rate(v)
    assert x.surface(v, spill).rim_m == pytest.approx(v.height_m, rel=1e-12)
    assert not x.surface(v, spill * 0.99).spills
    assert x.surface(v, spill * 1.01).spills
    # A full vessel spills before its middle runs dry.
    full = x.Vessel(fill_m=0.25)
    assert x.spill_rate(full) < x.dry_rate(full)


def test_the_water_follows_the_vessel_over_ekman_s_spin_up_time():
    v = x.Vessel()
    tau = x.spin_up_time_s(v, 10.0)
    assert tau == pytest.approx(0.1 / math.sqrt(1e-6 * 10.0))
    run = x.water_spin(v, 10.0, 2 * tau, step_s=tau / 1000)
    at = min(range(len(run.t)), key=lambda i: abs(run.t[i] - tau))
    assert run.water_rate[at] / 10.0 == pytest.approx(1 - math.exp(-run.t[at] / tau), rel=1e-6)
    assert round(x.spin_up_time_s(v, x.dry_rate(v))) == 28
    assert x.spin_up_time_s(v, 0.0) is None


def test_the_water_parabola_refuses_what_is_not_a_vessel_of_water():
    with pytest.raises(ValueError, match="below the vessel's top"):
        x.Vessel(fill_m=0.4)
    with pytest.raises(ValueError, match="radius"):
        x.Vessel(radius_m=0.0)
    with pytest.raises(ValueError, match="positive number"):
        x.surface(x.Vessel(), -1.0)


# ── the coupled pendulums ────────────────────────────────────────────────────


def test_equal_pendulums_swing_together_at_their_own_rate_and_against_each_other_faster():
    cp = x.CoupledPendulums()
    slow, fast = x.mode_rates(cp)
    kappa = x.couplings(cp)[0]
    assert slow == pytest.approx(math.sqrt(9.80665 / 0.5), rel=1e-14)
    assert fast == pytest.approx(math.sqrt(9.80665 / 0.5 + 2 * kappa), rel=1e-14)
    assert round(x.beat_s(cp)) == 23
    # Let go together, the spring never stretches and nothing is exchanged.
    run = x.coupled_swing(cp, x.Start.TOGETHER, 10.0, 20.0)
    assert max(run.spring_j) == 0
    assert run.left_j == run.right_j


def test_a_push_to_one_has_wandered_to_the_other_after_half_a_beat():
    cp = x.CoupledPendulums()
    half = x.beat_s(cp) / 2
    run = x.coupled_swing(cp, x.Start.ONE, 3.0, half)
    total = run.left_j[0]
    assert run.left_j[-1] / total < 0.001
    assert max(run.right_j[-60:]) / total > 0.99
    assert x.exchange_share(cp) == 1.0


def test_unequal_pendulums_hand_over_only_the_share_rabi_s_formula_gives():
    cp = x.CoupledPendulums(right=x.Bob(length_m=0.55))
    share = x.exchange_share(cp)
    assert round(share, 2) == 0.56
    run = x.coupled_swing(cp, x.Start.ONE, 2.0, 120.0)
    assert max(run.right_j) / run.left_j[0] == pytest.approx(share, abs=0.015)
    # "About" on the page: its chart, from 10°, counts the shares of the whole
    # energy, the spring's 6 % at the start included, and peaks at 54.5 %;
    # of the pushed pendulum's own, 58 % reach the other.
    from staunlabor.domain.experiments import coupled

    wide = x.coupled_swing(cp, x.Start.ONE, 10.0, 2 * coupled.beat_s(cp), 0.002)
    whole = wide.left_j[0] + wide.right_j[0] + wide.spring_j[0]
    assert round(wide.spring_j[0] / whole, 2) == 0.06
    assert round(max(wide.right_j) / whole, 3) == 0.545
    assert round(max(wide.right_j) / wide.left_j[0], 2) == 0.58


def test_the_coupled_pair_keeps_its_energy_without_damping():
    cp = x.CoupledPendulums(spring_n_m=3.0)
    run = x.coupled_swing(cp, x.Start.ONE, 40.0, 20.0)
    totals = [a + b + s for a, b, s in zip(run.left_j, run.right_j, run.spring_j, strict=True)]
    assert max(totals) - min(totals) < 1e-9 * totals[0]


def test_the_coupled_pendulums_refuse_what_cannot_hang():
    with pytest.raises(ValueError, match="between the pivot and the bob"):
        x.CoupledPendulums(spring_at_m=0.6)
    with pytest.raises(ValueError, match="between 5 cm and 5 m"):
        x.Bob(length_m=10.0)
    with pytest.raises(ValueError, match="at most 60°"):
        x.coupled_swing(x.CoupledPendulums(), x.Start.ONE, 80.0, 1.0)


# ── Galileo's interrupted pendulum ───────────────────────────────────────────


def test_caught_by_the_peg_the_bob_rises_to_the_height_it_fell_from():
    p = x.PegPendulum()
    run = x.run_peg(p, 5.0)
    assert run.peg_side_top_m == pytest.approx(x.start_height_m(p), abs=1e-6)
    assert [e[1] for e in run.events[:2]] == ["caught", "released"]
    # Caught and released with the string straight down, at the bottom.
    assert all(abs(e[2]) < 1e-9 and e[3] == pytest.approx(-1.0, abs=1e-9) for e in run.events)
    assert x.outcome(p) == "same_height"


def test_the_bob_keeps_its_energy_until_the_string_jerks():
    p = x.PegPendulum(start_deg=90.0, peg_depth_m=0.58)
    run = x.run_peg(p, 4.0)
    h = x.start_height_m(p)
    taut = next(e[0] for e in run.events if e[1] == "taut")
    for t, xs, ys, mode in zip(run.t, run.x_m, run.y_m, run.mode, strict=True):
        if t >= taut:
            break
        # The speed from the energy: what the bob has if nothing was lost.
        assert ys + p.length_m <= h + 1e-9, (t, mode, xs)
    assert run.went_slack


def test_it_goes_over_the_peg_from_two_and_a_half_radii_and_slack_below():
    # Let go from the horizontal: h = L, so over the top when r ≤ 0.4·L.
    over = x.PegPendulum(start_deg=90.0, peg_depth_m=0.61)
    slack = x.PegPendulum(start_deg=90.0, peg_depth_m=0.59)
    assert x.outcome(over) == "over_the_top"
    assert x.outcome(slack) == "slack"
    assert x.run_peg(over, 3.0).over_the_top
    assert not x.run_peg(slack, 3.0).over_the_top


def test_on_the_loop_s_edge_itself_the_answer_is_over_the_top_as_the_run_goes():
    # The loop check's build: h = 2.5·r = 1 m, but 1 − cos 90° comes out a
    # last bit short of 1, which read "slack" beside a run going over.
    edge = x.PegPendulum(start_deg=90.0, peg_depth_m=0.60)
    assert x.start_height_m(edge) < 2.5 * edge.small_radius_m
    assert x.outcome(edge) == "over_the_top"
    assert x.slack_height_m(edge) is None
    assert x.run_peg(edge, 3.0).over_the_top


def test_the_string_goes_slack_at_a_third_of_r_plus_twice_the_height():
    p = x.PegPendulum(start_deg=90.0, peg_depth_m=0.58)
    run = x.run_peg(p, 4.0)
    slack = next(e for e in run.events if e[1] == "slack")
    assert slack[3] + p.length_m == pytest.approx(x.slack_height_m(p), abs=1e-9)
    assert round(x.slack_height_m(p), 3) == 0.807


def test_the_jerk_taut_costs_the_bob_its_speed_along_the_string():
    p = x.PegPendulum(start_deg=90.0, peg_depth_m=0.58)
    s = x.PegState(x.Mode.BIG, (math.radians(90.0), 0.0))
    t, before, after = 0.0, None, None
    while after is None:
        state, happened = x.peg_step(p, s, t, 1e-3)
        for _at, kind, *_ in happened:
            if kind == "taut":
                before = 0.5 * (s.y[2] ** 2 + s.y[3] ** 2) + 9.80665 * (s.y[1] + 1.0)
                after = 0.5 * (p.small_radius_m * state.y[1]) ** 2 + 9.80665 * (x.position(p, state)[1] + 1.0)
        s, t = state, t + 1e-3
    assert after < before - 0.1


def test_a_bob_flying_over_the_peg_winds_the_string_round_it_and_one_flying_under_it_comes_off():
    """The page's slack string (d = 0.55 L, from the horizontal): the bob flies
    over the peg to the other side, so the string, taut again, is wound round
    the peg and stays there; the bob never again swings at 1 m from the pivot.
    With the peg at 0.45 L the bob flies under the peg: the string comes off
    it in flight and jerks taut at L from the pivot."""
    over = x.PegPendulum(start_deg=90.0, peg_depth_m=0.55)
    run = x.run_peg(over, 6.0)
    kinds = [e[1] for e in run.events]
    assert kinds[:4] == ["caught", "slack", "taut", "wound"]
    assert "released" not in kinds
    wound_at = run.events[3][0]
    r = over.small_radius_m
    for t, xs, ys in zip(run.t, run.x_m, run.y_m, strict=True):
        if t > wound_at:
            assert math.hypot(xs, ys + over.peg_depth_m) <= r + 1e-9, t
    under = x.PegPendulum(start_deg=90.0, peg_depth_m=0.45)
    run = x.run_peg(under, 4.0)
    assert [e[1] for e in run.events[:5]] == ["caught", "slack", "released", "taut", "caught"]
    _, _, x_off, y_off = run.events[2]
    assert x_off == pytest.approx(0.0, abs=1e-9) and y_off < -under.peg_depth_m
    _, _, x_taut, y_taut = run.events[3]
    assert math.hypot(x_taut, y_taut) == pytest.approx(under.length_m, abs=1e-9)


def test_the_peg_pendulum_refuses_what_cannot_hang():
    with pytest.raises(ValueError, match="below the pivot and above the bob"):
        x.PegPendulum(peg_depth_m=1.2)
    with pytest.raises(ValueError, match="at most 90°"):
        x.PegPendulum(start_deg=120)
    with pytest.raises(ValueError, match="at most"):
        x.run_peg(x.PegPendulum(), 1000.0)


# ── Maxwell's wheel ──────────────────────────────────────────────────────────


def test_the_wheel_falls_slowly_because_nearly_all_its_energy_goes_into_its_spin():
    w = x.MaxwellWheel(loss=0.0)
    k = x.inertia_ratio(w)
    assert k == pytest.approx(0.5 * (0.065 / 0.005) ** 2)
    assert x.fall_acceleration(w) == pytest.approx(9.80665 / (1 + k))
    assert round(x.rotation_share(w) * 100, 1) == 98.8
    # Energy, from rest at the top: M·g·h = ½·(M + I/r²)·v².
    b = x.wheel_bounce(w, 0.6)
    assert 0.5 * (1 + k) * b.bottom_speed_m_s**2 == pytest.approx(9.80665 * 0.6, rel=1e-14)
    assert round(x.wheel_bounce(x.MaxwellWheel(), 0.6).fall_s, 1) == 3.3
    # The page's formula has the strings' rubbing c in it, as the engine does:
    # without it the default wheel would fall in 3.23 s, with it in 3.28.
    rubbing = x.MaxwellWheel()
    k = x.inertia_ratio(rubbing)
    assert x.fall_acceleration(rubbing) == pytest.approx(9.80665 / (1 + k / (1 - rubbing.loss)))
    assert round(math.sqrt(2 * 0.6 * (1 + k) / 9.80665), 2) == 3.23
    assert round(x.wheel_bounce(rubbing, 0.6).fall_s, 2) == 3.28


def test_without_losses_it_climbs_back_to_where_it_started():
    w = x.MaxwellWheel(loss=0.0)
    assert x.wheel_bounce(w, 0.6).to_m == pytest.approx(0.6, rel=1e-14)


def test_the_strings_rubbing_costs_each_climb_the_same_share():
    w = x.MaxwellWheel()
    k = x.inertia_ratio(w)
    share = (1 + k / 1.03) / (1 + k / 0.97)
    heights = [b.from_m for b in x.bounces(w, 4)]
    for a, b in itertools.pairwise(heights):
        assert b / a == pytest.approx(share, rel=1e-12)
    assert round(share * 100) == 94


MAXWELL = importlib.import_module("staunlabor.domain.experiments.maxwell")


def test_the_jerk_at_the_bottom_is_a_spring_s_and_pulls_six_times_the_weight():
    """The strings run out already stretched by the rolling pull, which carries
    all of the weight but ``M·a↓``: that is all the jerk has to catch, and their
    pull goes on into it without a break (it once fell to nothing)."""
    w = x.MaxwellWheel()
    b = x.wheel_bounce(w, 0.6)
    s, m, v = w.stiffness_n_m, w.mass_kg, b.bottom_speed_m_s
    rolling = MAXWELL.roll_tension_n(w)

    def spring(_t, y):
        pull = rolling - s * y[0]
        return [y[1], -9.80665 + pull / m]

    trace = rk4(spring, [0.0, -v], 1e-6, b.jerk_s)
    assert trace.states[0][-1] == pytest.approx(0, abs=1e-9)
    assert trace.states[1][-1] == pytest.approx(v, rel=1e-6)
    # Sampled every microsecond, the trace's peak is the closed form's to 1e-8.
    assert max(rolling - s * z for z in trace.states[0]) == pytest.approx(b.peak_tension_n, rel=1e-8)
    assert round(b.peak_tension_n / (m * 9.80665), 1) == 6.3
    assert round(b.jerk_s * 1000) == 22
    for edge in (b.fall_s, b.fall_s + b.jerk_s):
        before, after = x.state_at(w, edge - 1e-9), x.state_at(w, edge + 1e-9)
        assert after.tension_n == pytest.approx(before.tension_n, abs=0.01), "no break at the jerk's ends"


def test_a_thinner_axle_or_a_wheel_heavy_at_its_rim_falls_slower_and_meets_the_bottom_more_gently():
    """The page's hint: slower at the bottom, so a softer jerk (it once said harder)."""
    w = x.MaxwellWheel()
    default = x.wheel_bounce(w, 0.6)
    for slower in (dataclasses.replace(w, axle_radius_m=0.003), dataclasses.replace(w, shape=x.Shape.RING)):
        b = x.wheel_bounce(slower, 0.6)
        assert b.bottom_speed_m_s < default.bottom_speed_m_s
        assert b.peak_tension_n < default.peak_tension_n
    thicker = x.wheel_bounce(dataclasses.replace(w, axle_radius_m=0.008), 0.6)
    assert thicker.peak_tension_n > default.peak_tension_n


def test_the_wheel_is_where_its_closed_form_puts_it():
    w = x.MaxwellWheel()
    b = x.wheel_bounce(w, 0.6)
    assert x.state_at(w, 0).height_m == 0.6
    deepest = b.stretch_m - MAXWELL.roll_tension_n(w) / w.stiffness_n_m
    assert x.state_at(w, b.fall_s + b.jerk_s / 2).height_m == pytest.approx(-deepest, rel=1e-9)
    top = x.state_at(w, b.fall_s + b.jerk_s + b.climb_s - 1e-9)
    assert top.height_m == pytest.approx(b.to_m, rel=1e-6)


def test_maxwell_s_wheel_refuses_what_cannot_hang():
    with pytest.raises(ValueError, match="thinner than the wheel"):
        x.MaxwellWheel(axle_radius_m=0.1)
    with pytest.raises(ValueError, match="rubbing"):
        x.MaxwellWheel(loss=0.6)
    with pytest.raises(ValueError, match="let go at t = 0"):
        x.state_at(x.MaxwellWheel(), -1.0)


# ── the chaotic pendulum ─────────────────────────────────────────────────────


def test_a_gentle_double_pendulum_swings_in_its_two_modes():
    dp = x.DoublePendulum()
    slow, fast = x.double_mode_rates(dp)
    assert slow == pytest.approx(math.sqrt(9.80665 / 0.3 * (2 - math.sqrt(2))), rel=1e-14)
    assert fast == pytest.approx(math.sqrt(9.80665 / 0.3 * (2 + math.sqrt(2))), rel=1e-14)
    # Let go in the slow mode — the lower arm √2 times as far out — it is back
    # after one of its periods.
    period = 2 * math.pi / slow
    run = x.run_chaos(dp, 1.0, math.sqrt(2), period, step_s=period / round(period * 1000))
    assert run.theta1_deg[-1] == pytest.approx(1.0, abs=0.005)
    assert run.theta2_deg[-1] == pytest.approx(math.sqrt(2), abs=0.005)


def test_the_double_pendulum_keeps_its_energy_however_wildly_it_swings():
    run = x.run_chaos(x.DoublePendulum(), 120.0, 120.0, 20.0)
    assert run.energy_drift < 1e-7


def test_two_wild_pendulums_a_thousandth_of_a_degree_apart_part_company():
    wild = x.run_chaos(x.DoublePendulum(), 120.0, 120.0, 20.0)
    gentle = x.run_chaos(x.DoublePendulum(), 5.0, 7.0, 20.0)
    assert max(wild.separation) > 1
    assert max(gentle.separation) < 1e-4


def test_the_lyapunov_exponent_is_measured_whatever_the_twin_s_distance():
    dp = x.DoublePendulum()
    near = x.lyapunov(dp, 120.0, 120.0, 60.0, gap=1e-10)
    far = x.lyapunov(dp, 120.0, 120.0, 60.0, gap=1e-6)
    assert near == pytest.approx(far, abs=0.005)
    assert round(far, 1) == 2.8
    assert x.lyapunov(dp, 5.0, 7.0, 60.0) < 0.01


def test_half_a_minute_measures_the_exponent_to_a_few_tenths():
    """What the page measures, half a minute, is one stretch of one path: the
    step alone moves it from 2.4 to 3.1, where two minutes give 2.7. The page
    shows one decimal and says it is a few tenths either way."""
    dp = x.DoublePendulum()
    long = x.lyapunov(dp, 120.0, 120.0, 120.0)
    assert round(long, 1) == 2.7
    halves = [x.lyapunov(dp, 120.0, 120.0, 30.0, step_s=h) for h in (1e-3, 5e-4)]
    assert max(halves) - min(halves) > 0.5, "the step alone moves it"
    assert all(abs(half - long) < 0.5 for half in halves)


def test_a_light_upper_arm_under_a_heavy_lower_one_is_stepped_finely_enough_to_keep_its_energy():
    """The page's sharpest corner: 50 g over 2 kg on 10 cm rods, let go from
    120°. The arms whip round at 150 rad/s, and at the 1 ms step the energy
    lost most of itself in 10 s; the step is cut to a seventh, where it keeps
    to a thousandth. The bound it is cut by holds: no arm turns faster. The
    default build keeps its millisecond."""
    from staunlabor.domain.experiments import chaos

    sharp = x.DoublePendulum(length1_m=0.1, length2_m=0.1, mass1_kg=0.05, mass2_kg=2.0)
    assert chaos.STEP_S / chaos.step_for(sharp, 120.0, 120.0) == pytest.approx(7)
    assert chaos.run(sharp, 120.0, 120.0, 10.0, step_s=chaos.STEP_S).energy_drift > 0.5
    run = chaos.run(sharp, 120.0, 120.0, 10.0)
    assert run.energy_drift < 1e-3
    f, h = chaos.rhs(sharp), chaos.step_for(sharp, 120.0, 120.0)
    y, fastest = chaos.start_state(120.0, 120.0), 0.0
    for i in range(round(5.0 / h)):
        y = chaos.rk4(f, i * h, y, h)
        fastest = max(fastest, abs(y[2]), abs(y[3]))
    assert 100 < fastest < chaos.fastest_rate(sharp, 120.0, 120.0)
    for start in ((120.0, 120.0), (180.0, 180.0), (5.0, 7.0)):
        assert chaos.step_for(x.DoublePendulum(), *start) == chaos.STEP_S


def test_the_double_pendulum_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="5 cm and 3 m"):
        x.DoublePendulum(length1_m=5.0)
    with pytest.raises(ValueError, match="nudge"):
        x.run_chaos(x.DoublePendulum(), 10.0, 10.0, 1.0, nudge_deg=0.0)
    with pytest.raises(ValueError, match="−180° and 180°"):
        x.run_chaos(x.DoublePendulum(), 200.0, 10.0, 1.0)


# ── the chaotic waterwheel ───────────────────────────────────────────────────


def test_malkus_s_waterwheel_is_lorenz_s_equations():
    """The wheel's own equations — mass, rate, a leak and a tap — integrated in
    seconds, against the engine's Lorenz variables turned back into the wheel."""
    w = x.WaterWheel()
    g, r, nu, k = 9.80665, 0.5, 1.0, w.leak_per_s
    inertia = nu / (k * w.sigma)
    q = w.rho * nu * k * k / (math.pi * g * r)
    c = math.pi * g * r / (nu * k)

    def malkus(_t, s):
        a, b, om = s
        return [om * b - k * a, -om * a + q - k * b, (-nu * om + math.pi * g * r * a) / inertia]

    trace = rk4(malkus, [0.0, q / k, k * 1e-3], 0.01 / k, 5.0, sample_every=10)
    run = x.run_waterwheel(w, 5.0)
    for i, t in enumerate(trace.t):
        j = round(t * k * 20)
        assert run.x[j] == pytest.approx(trace.states[2][i] / k, abs=1e-9)
        assert run.y[j] == pytest.approx(c * trace.states[0][i], abs=1e-9)
        assert run.z[j] == pytest.approx(w.rho - c * trace.states[1][i], abs=1e-8)


def test_the_tap_decides_whether_the_wheel_stands_turns_or_wanders():
    still = x.WaterWheel(rho=0.5)
    steady = x.WaterWheel(rho=10.0)
    wild = x.WaterWheel()
    assert x.hopf_rho(wild) == pytest.approx(17.5)
    assert [x.regime(w) for w in (still, steady, wild)] == ["still", "steady", "chaotic"]
    assert abs(x.run_waterwheel(still, 200.0).x[-1]) < 1e-6
    assert abs(x.run_waterwheel(steady, 200.0).x[-1]) == pytest.approx(x.steady_x(steady), abs=1e-3)
    reversals = x.run_waterwheel(wild, 200.0).reversals_s
    assert len(reversals) > 10
    # Not to a beat: the gaps between reversals range widely.
    gaps = [b - a for a, b in itertools.pairwise(reversals)]
    assert max(gaps) > 3 * min(gaps)


def test_what_the_page_says_the_wheel_does_is_read_from_the_run_it_shows():
    """The page's 200 s from rest. Two taps that ρ_H alone got wrong: at
    σ = 10, ρ = 16, below its ρ_H of 17.5, the wheel keeps reversing, still
    after 250 of 300 s; at σ = 15, ρ = 32, above its ρ_H, the gaps
    between the reversals repeat to 1 %. Above ρ_H most taps stay chaotic."""

    def shown(**build: float) -> tuple[x.WaterWheel, x.WheelTurns]:
        w = x.WaterWheel(**build)
        return w, x.run_waterwheel(w, 200.0)

    assert [x.waterwheel_behaviour(*shown(rho=r)) for r in (0.5, 10.0, 28.0)] == ["still", "steady", "chaotic"]
    lingering, turns = shown(rho=16.0)
    assert x.regime(lingering) == "steady" and x.waterwheel_behaviour(lingering, turns) == "chaotic"
    assert any(r > 250 for r in x.run_waterwheel(lingering, 300.0).reversals_s)
    locked, turns = shown(sigma=15.0, rho=32.0)
    assert x.regime(locked) == "chaotic" and x.waterwheel_behaviour(locked, turns) == "pattern"
    late = [r for r in turns.reversals_s if r > 200 * 2 / 3]
    gaps = [b - a for a, b in itertools.pairwise(late)]
    assert len(gaps) >= 3 and max(gaps) < 1.01 * min(gaps)
    above = [x.waterwheel_behaviour(*shown(rho=float(r))) for r in range(20, 201, 10)]
    assert above.count("chaotic") > 0.6 * len(above)
    assert x.waterwheel_behaviour(*shown(leak_per_s=0.01)) == "starting"


def test_the_cups_are_full_at_the_top_while_the_wheel_stands():
    w = x.WaterWheel()
    assert x.cup_level(w, 0.0, 0.0, 0.0) == pytest.approx(0.95)
    assert x.cup_level(w, 0.0, 0.0, math.pi) == pytest.approx(0.05)


def test_the_waterwheel_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="σ"):
        x.WaterWheel(sigma=1.0)
    with pytest.raises(ValueError, match="at most"):
        x.run_waterwheel(x.WaterWheel(), 1000.0)


# ── Foucault's pendulum ──────────────────────────────────────────────────────


def test_the_closed_foucault_swing_is_the_stepped_one():
    p = x.FoucaultPendulum()
    wz = x.vertical_rate(p)
    w2 = 9.80665 / p.length_m

    def coriolis(_t, s):
        return [s[2], s[3], -w2 * s[0] + 2 * wz * s[3], -w2 * s[1] - 2 * wz * s[2]]

    trace = rk4(coriolis, [p.amplitude_m, 0.0, 0.0, 0.0], 1e-3, 600.0, sample_every=7000)
    for t, xs, ys in zip(trace.t, trace.states[0], trace.states[1], strict=True):
        cx, cy = x.foucault_position(p, t)
        assert cx == pytest.approx(xs, abs=1e-9)
        assert cy == pytest.approx(ys, abs=1e-9)


def test_in_winterthur_the_plane_turns_eleven_degrees_an_hour():
    p = x.FoucaultPendulum()
    assert round(x.degrees_per_hour(p), 1) == 11.1
    assert round(x.full_turn_h(p), 1) == 32.5
    # Clockwise seen from above in the north: the plane's angle falls.
    assert x.plane_deg(p, 3600) == pytest.approx(-x.degrees_per_hour(p))
    # A swing's turning points lie along the turning plane.
    half = x.foucault_period_s(p) * round(1800 / x.foucault_period_s(p))
    px, py = x.foucault_position(p, half)
    assert math.degrees(math.atan2(py, px)) == pytest.approx(x.plane_deg(p, half), abs=0.01)


def test_at_the_pole_once_a_sidereal_day_at_the_equator_never_in_the_south_the_other_way():
    pole = x.FoucaultPendulum(latitude_deg=90.0)
    assert round(x.full_turn_h(pole), 2) == 23.93
    assert x.full_turn_h(x.FoucaultPendulum(latitude_deg=0.0)) is None
    assert x.degrees_per_hour(x.FoucaultPendulum(latitude_deg=-33.9)) < 0
    curve = x.latitude_curve(x.FoucaultPendulum())
    assert len(curve) == 37
    assert curve[0].degrees_per_hour == pytest.approx(-curve[-1].degrees_per_hour)


def test_foucault_s_pendulum_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="latitude"):
        x.FoucaultPendulum(latitude_deg=100.0)
    with pytest.raises(ValueError, match="tenth"):
        x.FoucaultPendulum(amplitude_m=5.0)


# ── the Coriolis carousel ────────────────────────────────────────────────────


def test_a_rider_sees_the_puck_pushed_by_the_coriolis_and_the_centrifugal_force():
    c = x.Carousel()
    throw = x.Throw()
    w = c.rate
    ux, uy = -throw.speed_m_s, 0.0

    def turning_frame(_t, s):
        # a′ = −2Ω × v′ − Ω × (Ω × r′), Ω along z: (2Ω·vy + Ω²x, −2Ω·vx + Ω²y).
        return [s[2], s[3], 2 * w * s[3] + w * w * s[0], -2 * w * s[2] + w * w * s[1]]

    trace = rk4(turning_frame, [c.radius_m, 0.0, ux, uy], 1e-4, 1.0, sample_every=1000)
    for t, xs, ys in zip(trace.t, trace.states[0], trace.states[1], strict=True):
        px, py = x.turning(c, throw, t)
        assert px == pytest.approx(xs, abs=1e-9)
        assert py == pytest.approx(ys, abs=1e-9)


def test_seen_from_outside_the_puck_goes_straight_and_the_rolled_ball_in_a_circle():
    c = x.Carousel()
    puck = [x.outside(c, x.Throw(), t) for t in (0.0, 0.4, 0.8)]
    (ax, ay), (bx, by), (cx, cy) = puck
    assert (bx - ax) * (cy - ay) - (by - ay) * (cx - ax) == pytest.approx(0, abs=1e-12)
    ball = x.Throw(body=x.ThrownBody.BALL)
    h = 1e-5

    def velocity(t):
        (x1, y1), (x2, y2) = x.outside(c, ball, t - h), x.outside(c, ball, t + h)
        return (x2 - x1) / (2 * h), (y2 - y1) / (2 * h)

    v0, v1 = velocity(0.1), velocity(1.1)
    turned = math.atan2(v1[1], v1[0]) - math.atan2(v0[1], v0[0])
    assert turned == pytest.approx(2 / 7 * c.rate, rel=1e-6)
    assert math.hypot(*v1) == pytest.approx(math.hypot(*v0), rel=1e-8)


def test_to_hit_the_other_seat_a_rider_aims_well_ahead_of_it():
    c = x.Carousel()
    straight = x.miss_deg(c, x.Throw())
    # Clockwise, to the right as the riders see it: the platform turns anticlockwise.
    assert round(straight) == -86
    puck = x.lead_deg(c, 3.0, x.ThrownBody.PUCK)
    ball = x.lead_deg(c, 3.0, x.ThrownBody.BALL)
    assert round(puck) == 50
    assert round(ball) == 43
    assert x.miss_deg(c, x.Throw(3.0, puck)) == pytest.approx(0, abs=1e-6)
    assert x.lead_deg(x.Carousel(rpm=0), 3.0, x.ThrownBody.PUCK) == pytest.approx(0, abs=1e-9)
    # Too fast a platform for too slow a throw: no aim reaches the other seat.
    assert x.lead_deg(x.Carousel(rpm=20), 1.0, x.ThrownBody.PUCK) is None


def test_a_throw_that_cancels_its_seat_s_speed_creeps_through_and_spirals():
    # 20 turns a minute, 4.2 m/s aimed 83° ahead: across, u·sin α all but cancels
    # the seat's ΩR, so from outside the puck creeps through the middle (the
    # check case "spiral"); the page says 7.8 s, 2.6 turns and six crossings.
    c = x.Carousel(rpm=20.0)
    throw = x.Throw(4.2, 83.0, x.ThrownBody.PUCK)
    leaves = x.coriolis_leaves_s(c, throw)
    assert round(leaves, 1) == 7.8
    assert round(c.rate * leaves / (2 * math.pi), 1) == 2.6
    # The line between the seats, y′ = 0, crossed after the throw, sampled at 100 a second.
    ys = [x.turning(c, throw, n / 100)[1] for n in range(1, int(leaves * 100) + 1)]
    assert sum((a > 0) != (b > 0) for a, b in itertools.pairwise(ys)) == 6


def test_the_carousel_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="60 times a minute"):
        x.Carousel(rpm=100)
    with pytest.raises(ValueError, match="89°"):
        x.Throw(aim_deg=95)


# ── Newton's cradle ──────────────────────────────────────────────────────────


def test_with_a_hair_s_gap_one_ball_in_sends_exactly_one_out():
    cr = x.Cradle(gap_m=1e-4, restitution=1.0)
    im = x.cradle_impact(cr, x.Pull())
    assert im.after_m_s[-1] == pytest.approx(im.before_m_s[0], rel=1e-4)
    assert all(abs(v) < 1e-3 for v in im.after_m_s[:-1])
    two = x.cradle_impact(cr, x.Pull(balls=2))
    assert two.far_share == pytest.approx(1, abs=1e-4)


def test_touching_balls_keep_momentum_and_energy_but_send_out_not_quite_all():
    cr = x.Cradle(restitution=1.0)
    im = x.cradle_impact(cr, x.Pull())
    assert sum(im.after_m_s) == pytest.approx(im.before_m_s[0], rel=1e-4)
    assert sum(v * v for v in im.after_m_s) == pytest.approx(im.before_m_s[0] ** 2, rel=1e-3)
    assert round(im.far_share, 3) == 0.978
    assert min(im.after_m_s[:-1]) < -0.01


def test_a_lone_pair_s_peak_force_is_hertz_s():
    cr = x.Cradle(count=2, gap_m=1e-4, restitution=1.0)
    im = x.cradle_impact(cr, x.Pull())
    v, m, k = im.before_m_s[0], cr.mass_kg, cr.stiffness
    deepest = (5 * (m / 2) * v * v / (4 * k)) ** 0.4
    assert im.peak_n == pytest.approx(k * deepest**1.5, rel=0.01)


def _of_what_came_in(im: Any, far: int) -> tuple[float, float]:
    """The far balls' share of the energy brought in, and the share lost."""
    came_in = sum(v * v for v in im.before_m_s)
    left = sum(v * v for v in im.after_m_s)
    return sum(v * v for v in im.after_m_s[-far:]) / came_in, 1 - left / came_in


def test_the_exhibit_s_one_ball_sends_97_percent_out_and_a_hair_s_gap_99_9():
    """Of what the collision leaves. Of what came in, the last ball carries 89 %,
    8 % going into the dents; a hair's gap, every hit taking its share, leaves
    it only 87 %."""
    im = x.cradle_impact(x.Cradle(), x.Pull())
    assert round(im.far_share, 2) == 0.97
    assert [round(share, 2) for share in _of_what_came_in(im, 1)] == [0.89, 0.08]
    assert im.after_m_s[0] < 0
    apart = x.cradle_impact(x.Cradle(gap_m=1e-4), x.Pull())
    assert round(apart.far_share, 3) == 0.999
    assert round(_of_what_came_in(apart, 1)[0], 2) == 0.87


def test_a_steel_contact_lasts_0_2_ms_and_presses_with_nearly_900_n():
    cr = x.Cradle()
    im = x.cradle_impact(cr, x.Pull())
    assert round(cr.mass_kg, 3) == 0.064
    assert round(im.duration_s * 1e3, 1) == 0.2
    assert round(im.peak_n, -2) == 900
    assert im.peak_n < 900


def test_two_in_come_out_as_two_but_not_at_the_same_speed():
    im = x.cradle_impact(x.Cradle(), x.Pull(balls=2))
    assert round(im.before_m_s[0], 2) == 0.63
    assert round(im.after_m_s[-1], 2) == 0.70
    assert round(im.after_m_s[-2], 2) == 0.49
    assert round(im.far_share, 2) == 0.97
    assert round(_of_what_came_in(im, 2)[0], 2) == 0.92


def test_with_lossy_contacts_the_middle_ball_comes_to_swing_and_without_it_stays_nearly_still():
    # The fourth second's widest swing of the middle ball: what the page's chart
    # draws, and what its "after three seconds" says.
    def middle(cr: x.Cradle) -> float:
        run = x.run_cradle(cr, x.Pull(), 4.0)
        return max(abs(a) for a in run.angles_deg[2][300:])

    assert round(middle(x.Cradle()), 1) == 2.5
    assert middle(x.Cradle(restitution=1.0)) < 0.2


def test_the_cradle_refuses_what_cannot_hang():
    with pytest.raises(ValueError, match="between 2 and 9"):
        x.Cradle(count=12)
    with pytest.raises(ValueError, match="left hanging"):
        x.cradle_impact(x.Cradle(count=3), x.Pull(balls=3))


# ── the gravity well ─────────────────────────────────────────────────────────


def _well_ride(f: x.Funnel, launch: x.WellLaunch, seconds: float) -> list[tuple[float, float, float]]:
    """(r, φ, t) a millisecond apart, from the engine's own steps."""
    from staunlabor.domain.experiments import well

    ride = well.begin(f, launch)
    out = []
    for _ in range(round(seconds / well.STEP_S)):
        ride, _lap = well.advance(f, ride)
        out.append((ride.y[0], ride.y[2], ride.t))
    return out


def test_without_rolling_resistance_the_ball_keeps_its_energy_and_its_angular_momentum():
    from staunlabor.domain.experiments import well

    f = x.Funnel(rolling_resistance=0.0)
    ride = well.begin(f, x.WellLaunch(0.3, 10.0))
    e0, h0 = x.well_energy(f, ride.y), ride.y[0] ** 2 * ride.y[3]
    for _ in range(30_000):
        ride, _lap = well.advance(f, ride)
    assert ride.outcome == "rolling"
    assert x.well_energy(f, ride.y) == pytest.approx(e0, rel=1e-9)
    assert ride.y[0] ** 2 * ride.y[3] == pytest.approx(h0, rel=1e-9)


def test_a_ball_at_the_circular_speed_stays_on_its_circle_for_kepler_s_period():
    f = x.Funnel(rolling_resistance=0.0)
    r0 = f.start_m
    run = x.run_well(f, x.WellLaunch(x.well_circular_speed(f, r0), 0.0), 30.0)
    assert max(abs(r - r0) for r in run.r_m) < 1e-6
    assert all(lap.period_s == pytest.approx(x.well_circular_period(f, r0), abs=1e-3) for lap in run.laps)


def test_on_the_circles_the_funnel_keeps_kepler_s_third_law():
    f = x.Funnel()
    assert round(x.well_circular_speed(f, f.start_m), 2) == 0.44
    assert round(x.well_circular_period(f, f.start_m), 1) == 5.1
    assert round(x.well_circular_period(f, f.hole_m), 2) == 0.12
    # Twelve times nearer the hole, a lap 12^(3/2) times shorter: 42.
    assert round(f.start_m / f.hole_m) == 12
    assert round(x.well_circular_period(f, f.start_m) / x.well_circular_period(f, f.hole_m)) == 42


def test_off_the_circle_the_path_does_not_close_but_turns_40_degrees_a_round():
    ride = _well_ride(x.Funnel(rolling_resistance=0.0), x.WellLaunch(0.3, 0.0), 30.0)
    nearest = [b for a, b, c in zip(ride, ride[1:], ride[2:], strict=False) if b[0] < a[0] and b[0] < c[0]]
    turns = [math.degrees(q[1] - p[1]) - 360 for p, q in itertools.pairwise(nearest)]
    assert len(turns) >= 5
    assert all(round(turn) == 40 for turn in turns)


def test_rolling_resistance_spirals_the_ball_in_lap_by_lap_on_kepler_s_periods():
    f = x.Funnel()
    run = x.run_well(f, x.WellLaunch(x.well_circular_speed(f, f.start_m), 0.0), 120.0)
    assert run.outcome == "hole"
    assert round(run.end_s) == 46
    assert len(run.laps) == 75
    assert sum(1 for lap in run.laps if lap.end_s > run.end_s - 10) == 42
    assert all(lap.period_s == pytest.approx(x.well_circular_period(f, lap.radius_m), rel=0.03) for lap in run.laps)


def test_the_spiral_takes_as_long_as_the_circles_energy_drained_by_the_resistance():
    # An independent count: on circle r the ball has −g·k/(2r) a kilogram and
    # loses C·N·v a second, N the weight's share across the wall and the push
    # that holds it on the circle. Simpson's rule from the hole to the start.
    from staunlabor.domain.experiments.pendulum import G

    f = x.Funnel()
    k, c = f.k_m2, f.rolling_resistance

    def seconds_per_metre(r: float) -> float:
        slope = k / (r * r)
        normal = G / math.sqrt(1 + slope * slope) * (1 + 5 / 7 * slope * slope)
        return G * k / (2 * r * r) / (c * normal * x.well_circular_speed(f, r))

    n = 2000
    h = (f.start_m - f.hole_m) / n
    weights = [1 if i in (0, n) else 4 if i % 2 else 2 for i in range(n + 1)]
    expected = h / 3 * sum(w * seconds_per_metre(f.hole_m + i * h) for i, w in enumerate(weights))
    run = x.run_well(f, x.WellLaunch(x.well_circular_speed(f, f.start_m), 0.0), 120.0)
    assert run.end_s == pytest.approx(expected, rel=0.01)


def test_the_funnel_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="quarter of the rim"):
        x.Funnel(hole_m=0.2)
    with pytest.raises(ValueError, match="at most 90°"):
        x.WellLaunch(0.3, 120.0)
    with pytest.raises(ValueError, match="at most 300 s"):
        x.run_well(x.Funnel(), x.WellLaunch(), 400.0)


def test_the_resistance_brakes_the_ball_and_yet_it_runs_ever_faster():
    from staunlabor.domain.experiments import well

    f = x.Funnel()
    ride = well.begin(f, x.WellLaunch(x.well_circular_speed(f, f.start_m), 0.0))

    def speed(y: tuple[float, float, float, float]) -> float:
        slope = f.k_m2 / (y[0] * y[0])
        return math.sqrt((1 + slope * slope) * y[1] ** 2 + (y[0] * y[3]) ** 2)

    first = speed(ride.y)
    fastest_per_lap = []
    fastest = 0.0
    while ride.outcome == "rolling":
        ride, lap = well.advance(f, ride)
        fastest = max(fastest, speed(ride.y))
        if lap is not None:
            fastest_per_lap.append(fastest)
            fastest = 0.0
    # More than three times as fast in its last lap as at the start.
    assert fastest_per_lap[-1] > 3 * first
    # Lap by lap it wobbles a little (the start is not quite a circle with the
    # resistance on); ten laps apart, it is always faster.
    assert all(b > a for a, b in itertools.pairwise(fastest_per_lap[::10]))


# ── resonance ────────────────────────────────────────────────────────────────


def test_a_clamped_rod_s_first_mode_has_the_textbook_constants():
    # β₁² = 3.516 and, for the shape 1 at the tip, Γ = 1.566: any table of
    # cantilever modes.
    from staunlabor.domain.experiments import resonance

    assert round(resonance.BETA1, 4) == 1.8751
    assert round(resonance.BETA1**2, 3) == 3.516
    assert round(resonance.GAMMA, 3) == 1.566
    assert resonance.shape(0.0) == pytest.approx(0.0, abs=1e-12)
    assert resonance.shape(1.0) == pytest.approx(1.0)


def test_a_rod_s_second_mode_lies_6_27_times_higher_and_is_left_out():
    # The second root of cosh β·cos β = −1, found here independently.
    from staunlabor.domain.experiments import resonance

    def gap(b: float) -> float:
        return math.cosh(b) * math.cos(b) + 1

    lo, hi = 4.0, 5.0
    for _ in range(80):
        mid = (lo + hi) / 2
        lo, hi = (lo, mid) if gap(lo) * gap(mid) <= 0 else (mid, hi)
    assert round((lo / resonance.BETA1) ** 2, 2) == 6.27


def test_the_six_rods_ring_between_1_3_and_5_6_hz():
    rack = x.ResonanceRack()
    assert [round(x.rod_hz(rack, length), 2) for length in rack.lengths_m] == [1.27, 1.61, 2.09, 2.78, 3.84, 5.58]


def test_standing_upright_a_rod_s_own_weight_lowers_its_tone_and_buckles_it_at_greenhill_s_load():
    """``ω² = ω₀² − Λ·g/L``, Λ from the first mode's slope; here Λ is found
    again from the shape alone, by differences. Where ω² reaches nothing the
    rod buckles under its weight: at ``ρ·A·g·L³/(E·I) = β₁⁴/Λ``, which a one-term
    Rayleigh quotient puts within half a per cent of Greenhill's 7.837."""
    from staunlabor.domain.experiments import resonance

    n, eps = 2000, 1e-6
    over = squared = 0.0
    for i in range(n + 1):
        xi = i / n
        w = 1 if i in (0, n) else 4 if i % 2 else 2
        slope = (resonance.shape(min(xi + eps, 1.0)) - resonance.shape(max(xi - eps, 0.0))) / (
            min(xi + eps, 1.0) - max(xi - eps, 0.0)
        )
        over += w * (1 - xi) * slope**2
        squared += w * resonance.shape(xi) ** 2
    softening = resonance.LAMBDA
    assert softening == pytest.approx(over / squared, rel=1e-6)
    assert resonance.BETA1**4 / softening == pytest.approx(7.837, rel=0.005)
    # The metre rod rings a tenth lower for its weight, the 80 cm one a twentieth.
    rack = x.ResonanceRack()
    for length, lower in ((1.0, 0.103), (0.8, 0.051)):
        bending = resonance.BETA1**2 / (2 * math.pi * length**2) * math.sqrt(200e9 / 7850) * 0.002 / 4
        assert 1 - x.rod_hz(rack, length) / bending == pytest.approx(lower, abs=5e-4)
    with pytest.raises(ValueError, match="buckles under its own weight"):
        x.ResonanceRack(lengths_m=(2.0,), diameter_m=0.0005, youngs_gpa=1.0)


def test_in_step_one_rod_swings_78_mm_on_a_table_moving_1_mm_and_its_neighbours_at_most_4():
    rack = x.ResonanceRack()
    beat = x.rod_hz(rack, 0.8)
    swings = [x.rod_steady_m(rack, length, beat) * 1000 for length in rack.lengths_m]
    assert rack.table_m == 0.001
    assert round(swings[2]) == 78
    assert round(max(swings[:2] + swings[3:])) == 4
    # Three per cent off the beat: a third of it.
    assert round(x.rod_steady_m(rack, 0.8, beat * 1.03) * 1000) == 26


def test_stepped_from_rest_the_rods_settle_on_the_closed_form():
    rack = x.ResonanceRack()
    # Two minutes: the metre rod's start dies away in 1/(ζ·ω) = 12.5 s, and at
    # one minute it still showed by a per cent and a half.
    run = x.run_resonance(rack, 2.0, 120.0)
    for rod, length in enumerate(rack.lengths_m):
        late = max(abs(q) for q in run.tips_m[rod][-200:])
        assert late == pytest.approx(x.rod_steady_m(rack, length, 2.0), rel=0.01)


def test_in_step_a_swing_grows_to_two_thirds_in_one_over_zeta_omega():
    from staunlabor.domain.experiments import resonance

    rack = x.ResonanceRack()
    beat = x.rod_hz(rack, 0.8)
    tau = 1 / (rack.damping_ratio * 2 * math.pi * beat)
    assert round(tau, 1) == 7.6
    s = resonance.start(rack)
    for _ in range(round(tau / resonance.STEP_S)):
        s = resonance.step(rack, s, beat)
    grown = resonance.swing_m(s, 2, beat) / x.rod_steady_m(rack, 0.8, beat)
    assert grown == pytest.approx(1 - math.exp(-1), abs=0.02)


def test_swept_at_a_twentieth_of_a_hertz_a_second_the_rod_reaches_half_its_swing_and_late():
    from staunlabor.domain.experiments import resonance

    rack = x.ResonanceRack()
    s = resonance.start(rack)
    widest, at, tip = 0.0, 0.0, 0.0
    # The page's sweep: from 1 Hz, 0.05 Hz a second.
    for i in range(round(30 / resonance.STEP_S)):
        drive = 1.0 + 0.05 * i * resonance.STEP_S
        s = resonance.step(rack, s, drive)
        swing = resonance.swing_m(s, 2, drive)
        if swing > widest:
            widest, at = swing, drive
        tip = max(tip, abs(s.q[2]))
    assert round(widest * 1000) == 38 == round(tip * 1000)
    assert round(at, 1) == 2.3
    # Half the 78 mm in step.
    assert widest / x.rod_steady_m(rack, 0.8, x.rod_hz(rack, 0.8)) == pytest.approx(0.5, abs=0.02)


def test_a_rod_driven_far_above_its_tone_is_measured_as_wide_as_it_swings():
    """The measure takes the tip's place and speed at the drive's frequency: a
    steady swing at 6.3 Hz of the metre rod, whose tone is 1.27 Hz, is as wide
    as its tip goes. At the rod's own frequency it read 5.0 times that."""
    from staunlabor.domain.experiments import resonance

    rack = x.ResonanceRack(lengths_m=(1.0,))
    drive = 6.3
    s = resonance.start(rack)
    for _ in range(round(100 / resonance.STEP_S)):
        s = resonance.step(rack, s, drive)
    own = 2 * math.pi * x.rod_hz(rack, 1.0)
    tip = measured = at_own = 0.0
    for _ in range(round(1 / drive / resonance.STEP_S) + 1):
        s = resonance.step(rack, s, drive)
        tip = max(tip, abs(s.q[0]))
        measured = max(measured, resonance.swing_m(s, 0, drive))
        at_own = max(at_own, math.hypot(s.q[0], s.v[0] / own))
    assert measured == pytest.approx(tip, rel=0.005)
    assert tip == pytest.approx(x.rod_steady_m(rack, 1.0, drive), rel=0.01)
    assert round(at_own / tip, 1) == 5.0


def test_the_rack_refuses_what_it_cannot_hold():
    with pytest.raises(ValueError, match="between 10 cm and 2 m"):
        x.ResonanceRack(lengths_m=(3.0,))
    with pytest.raises(ValueError, match="between 0 and 50"):
        x.run_resonance(x.ResonanceRack(), 60.0, 1.0)


# ── the gyroscope wheel ──────────────────────────────────────────────────────


def test_a_still_wheel_drops_in_0_37_s_and_a_spun_one_stays_up():
    still = x.run_gyroscope(x.GyroWheel(rpm=0), x.GyroRelease(), 5.0)
    assert still.dropped_s is not None
    assert round(still.dropped_s, 2) == 0.37
    spun = x.run_gyroscope(x.GyroWheel(), x.GyroRelease(), 20.0)
    assert spun.dropped_s is None
    assert max(spun.tilt_deg) < 95


def test_the_wheel_keeps_its_energy_and_let_go_turning_steadily_keeps_its_tilt():
    from staunlabor.domain.experiments import gyroscope

    w = x.GyroWheel()
    y, m = gyroscope.start(w, x.GyroRelease(tilt_deg=70.0))
    e0 = gyroscope.energy_j(w, m, y)
    for _ in range(20_000):
        y = gyroscope.step(w, m, y)
    assert gyroscope.energy_j(w, m, y) == pytest.approx(e0, rel=1e-8)
    steady = x.run_gyroscope(w, x.GyroRelease(tilt_deg=70.0, steady=True), 20.0)
    assert max(abs(t - 70.0) for t in steady.tilt_deg) < 1e-6


def test_at_200_rpm_it_turns_round_the_string_in_8_1_s_and_twice_as_fast_spun_half_as_fast():
    w = x.GyroWheel()
    assert w.rpm == 200
    period = 2 * math.pi / x.gyro_precession(w)
    assert round(period, 1) == 8.1
    assert 2 * math.pi / x.gyro_precession(x.GyroWheel(rpm=400)) == pytest.approx(2 * period)
    # Let go from rest it keeps that pace on average, to half a per cent.
    run = x.run_gyroscope(w, x.GyroRelease(), 20.0)
    assert math.radians(run.turn_deg[-1]) / 20.0 == pytest.approx(x.gyro_precession(w), rel=0.005)


def test_let_go_from_rest_the_axle_dips_3_2_degrees_as_the_kept_momenta_say_and_nods_4_times_a_second():
    # The lowest tilt from energy and the two kept momenta alone: with u = cos θ
    # at the turning point, 2·I₁·m·g·d·u² − (I₃ω₃)²·u − 2·I₁·m·g·d = 0.
    w = x.GyroWheel()
    a = 2 * w.i1 * w.torque_n_m
    l3 = w.i3 * w.spin_rad_s
    u = (l3 * l3 - math.sqrt(l3**4 + 4 * a * a)) / (2 * a)
    lowest = math.degrees(math.acos(u))
    run = x.run_gyroscope(w, x.GyroRelease(), 5.0)
    dense = max(run.tilt_deg)
    assert dense == pytest.approx(lowest, abs=0.02)
    assert round(lowest - 90, 1) == 3.2
    assert round(x.gyro_nutation(w) / (2 * math.pi), 1) == 4.4


def test_turning_the_suitcase_a_quarter_turn_a_second_takes_5_9_n_m():
    w = x.GyroWheel()
    torque = x.gyro_suitcase_torque(w, 90.0)
    assert round(torque, 1) == 5.9
    # As much as 600 g at the end of a metre-long lever.
    assert round(torque / 9.80665, 1) == 0.6


def test_the_wheel_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="3000 times"):
        x.GyroWheel(rpm=5000)
    with pytest.raises(ValueError, match="it falls"):
        x.gyro_precession(x.GyroWheel(rpm=0))
    with pytest.raises(ValueError, match="between 30° and 150°"):
        x.GyroRelease(tilt_deg=10.0)


# ── the chain and the arch ───────────────────────────────────────────────────


def test_the_upside_down_chain_springs_from_the_ends_and_rises_as_high_as_the_arch():
    from staunlabor.domain.experiments import arch

    a = arch.catenary_a_for_rise(1.0, 1.0)
    assert a * (math.cosh(1.0 / a) - 1) == pytest.approx(1.0, rel=1e-12)
    ends = arch.joints(x.StoneArch(shape="catenary"))
    assert ends[0].centre[1] == pytest.approx(0.0, abs=1e-12)
    assert ends[len(ends) // 2].centre[1] == pytest.approx(1.0, rel=1e-12)


def test_a_catenary_arch_is_pressed_along_itself_its_thrust_line_at_its_middle():
    # Sixteen stones over 2 m, from 3 cm thick to the page's 50: within a
    # hundredth of half the thickness. At the page's thinnest, 2 cm, 0.014 — the
    # straight stones' own bend tells against so thin a line.
    for thickness in (0.03, 0.05, 0.1, 0.15, 0.25, 0.5):
        line = x.arch_thrust(x.StoneArch(shape="catenary", thickness_m=thickness))
        assert line.stands
        assert line.reach < 0.01
    assert round(x.arch_thrust(x.StoneArch(shape="catenary", thickness_m=0.02)).reach, 3) == 0.014


def test_a_semicircular_arch_needs_10_75_percent_of_its_radius_milankovitch_s_bound():
    # Milankovitch (1907) and Ochsendorf: t/R = 0.1075 for radial joints;
    # Heyman's 0.106 left out the blocks' true centroids.
    def least(blocks: int) -> float:
        lo, hi = 0.05, 0.2
        for _ in range(25):
            mid = (lo + hi) / 2
            lo, hi = (lo, mid) if x.arch_thrust(x.StoneArch(thickness_m=mid, blocks=blocks)).stands else (mid, hi)
        return hi

    assert round(least(100), 4) == 0.1075
    # The page's sixteen stones: 10.7 %.
    assert round(least(16), 3) == 0.107


def test_at_10_cm_on_a_metre_s_radius_the_semicircle_falls_and_the_pointed_arch_stands():
    assert not x.arch_thrust(x.StoneArch(thickness_m=0.1)).stands
    assert x.arch_thrust(x.StoneArch(shape="pointed", thickness_m=0.1)).stands


def test_a_load_at_the_quarter_breaks_the_semicircle_at_80_percent_of_its_weight_the_chain_s_arch_at_141():
    def breaking(shape: str) -> float:
        stone = x.StoneArch(shape=shape)
        weight = x.arch_thrust(stone).weight_n
        lo, hi = 0.0, 4.0
        for _ in range(16):
            mid = (lo + hi) / 2
            line = x.arch_thrust(stone, x.ArchLoad(0.5, mid * weight))
            lo, hi = (mid, hi) if line.stands else (lo, mid)
        return lo

    assert x.StoneArch().thickness_m == 0.25
    assert round(breaking("semicircle"), 2) == 0.80
    assert round(breaking("catenary"), 2) == 1.41


def test_the_arch_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="even number"):
        x.StoneArch(blocks=15)
    with pytest.raises(ValueError, match="between its ends"):
        x.ArchLoad(1.5, 10.0)


# ── Chladni figures ──────────────────────────────────────────────────────────


def test_the_free_square_plate_rings_at_leissa_s_tones():
    # Leissa, Vibration of Plates (1969), the free square plate at ν = 0.3:
    # λ = ω·a²·√(ρh/D) = 13.468, 19.596, 24.270, 34.801, 63.686 (and 61.093).
    from staunlabor.domain.experiments import chladni

    lowest = {
        (1, 1, 1): 13.468,
        (0, 0, -1): 19.596,
        (0, 0, 1): 24.270,
        (1, 0, 0): 34.801,
    }
    for kind, lam in lowest.items():
        assert round(chladni.modes(kind, 1)[0].lam, 3) == lam
    assert round(chladni.modes((0, 0, 1), 2)[1].lam, 3) == 63.686
    assert round(chladni.modes((1, 0, 0), 2)[1].lam, 3) == 61.093


def test_only_modes_that_move_the_middle_are_driven_there():
    from staunlabor.domain.experiments import chladni

    for mode in chladni.driven_modes():
        assert abs(chladni.value(mode, 0.0, 0.0)) > 0.05
    for kind in ((1, 1, 1), (0, 0, -1), (1, 0, 0), (1, 1, -1)):
        for mode in chladni.modes(kind, 3):
            assert abs(chladni.value(mode, 0.0, 0.0)) < 1e-12


def test_a_24_cm_steel_plate_shaken_at_its_middle_rings_at_102_269_and_517_hz_no_harmonics():
    from staunlabor.domain.experiments import chladni

    plate = x.ChladniPlate()
    tones = [chladni.frequency_hz(plate, mode.lam) for mode in chladni.driven_modes()]
    assert (plate.side_m, plate.thickness_m) == (0.24, 0.001)
    assert [round(f) for f in tones[:3]] == [102, 269, 517]
    # 2.62 and 5.05 times the lowest: no string's 2 and 3.
    assert round(tones[1] / tones[0], 2) == 2.62
    assert round(tones[2] / tones[0], 2) == 5.05


def test_the_sand_s_lines_are_where_the_driven_plate_stands_still():
    # Shaken at its lowest driven tone, the plate's swing on its nodal ring is
    # a small share of the swing at its middle and corners.
    from staunlabor.domain.experiments import chladni

    plate = x.ChladniPlate()
    ring = chladni.driven_modes()[0]
    f = chladni.frequency_hz(plate, ring.lam)
    middle = chladni.response(plate, chladni.driven_modes(), f, 0.0, 0.0)
    # Along the line y = 0 the ring mode changes sign once between the middle
    # and the edge: the node, found by bisection.
    lo, hi = 0.0, 1.0
    for _ in range(50):
        mid = (lo + hi) / 2
        if chladni.value(ring, mid, 0.0) > 0:
            lo = mid
        else:
            hi = mid
    assert chladni.response(plate, chladni.driven_modes(), f, lo, 0.0) < 0.02 * middle


def test_the_plate_s_answer_weighs_each_mode_by_its_mass_not_by_its_scale():
    """Each mode is scaled to 1 at its peak, so its mass ``∫φ²`` (here by a 2D
    Gauss grid, not the engine's ``Σ c²``) is not 1, and the answer divides by
    it: a mode scaled otherwise answers the same. At the fourth tone, 711 Hz,
    the middle then swings 4.7 % of what it swings at the lowest; left out, it
    was 2.0 %."""
    from staunlabor.domain.experiments import chladni

    plate = x.ChladniPlate()
    driven = chladni.driven_modes()
    nodes = chladni._gauss(30)
    for mode in driven[:3]:
        mass = sum(wa * wb * chladni.value(mode, a, b) ** 2 for a, wa in nodes for b, wb in nodes)
        assert chladni.modal_mass(mode) == pytest.approx(mass, rel=1e-9)
        assert 0.1 < mass < 0.9
    lowest = chladni.frequency_hz(plate, driven[0].lam)
    middle = chladni.response(plate, driven, 711.0, 0.0, 0.0) / chladni.response(plate, driven, lowest, 0.0, 0.0)
    assert middle == pytest.approx(0.047, abs=0.001)
    tripled = dataclasses.replace(driven[1], terms=tuple((m, n, 3 * c) for m, n, c in driven[1].terms))
    other = (driven[0], tripled, *driven[2:])
    for hz in (150.0, 711.0):
        assert chladni.response(plate, other, hz, 0.3, 0.1) == pytest.approx(
            chladni.response(plate, driven, hz, 0.3, 0.1)
        )


def test_the_plate_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="thin beside its side"):
        x.ChladniPlate(thickness_m=0.05)


# ── the floating top ─────────────────────────────────────────────────────────


def test_the_ring_s_field_on_its_axis_is_a_dipole_s_far_away_and_its_slopes_are_exact():
    from staunlabor.domain.experiments import levitation as lv

    base = x.LevitationBase()
    # Far up the axis, a dipole of the ring's moment M·π(r₂² − r₁²)·t at its middle.
    moment = base.magnetisation_a_m * math.pi * (base.outer_radius_m**2 - base.inner_radius_m**2) * base.height_m
    z = 3.0
    dipole = lv.MU0 * moment / (2 * math.pi * (z + base.height_m / 2) ** 3)
    assert lv.axis_field(base, z)[0] == pytest.approx(dipole, rel=1e-3)
    # The slope and the curvature are the field's own, by central differences.
    h = 1e-6
    for z in (0.01, 0.045, 0.1):
        _, b1, b2 = lv.axis_field(base, z)
        up, down = lv.axis_field(base, z + h), lv.axis_field(base, z - h)
        assert b1 == pytest.approx((up[0] - down[0]) / (2 * h), rel=1e-6)
        assert b2 == pytest.approx((up[1] - down[1]) / (2 * h), rel=1e-5)


def test_the_top_hovers_between_4_36_and_4_81_cm_weighing_23_11_to_23_81_g():
    hover = x.levitation_hover(x.LevitationBase(), x.LevitationTop())
    assert hover.state == "hovers"
    assert round(hover.foot_m * 100, 2) == 4.36
    assert round(hover.head_m * 100, 2) == 4.81
    assert round(hover.lightest_kg * 1000, 2) == 23.11
    assert round(hover.heaviest_kg * 1000, 2) == 23.81
    # A window of 3 % in weight, and the exhibit's top of 23.5 g floats at 4.6 cm,
    # bobbing at 1.5 Hz and drifting round at 0.6 Hz.
    assert round((hover.heaviest_kg - hover.lightest_kg) / hover.heaviest_kg * 100) == 3
    assert hover.height_m is not None and round(hover.height_m * 100, 1) == 4.6
    assert hover.bob_hz is not None and round(hover.bob_hz, 1) == 1.5
    assert hover.drift_hz is not None and round(hover.drift_hz, 1) == 0.6


def test_the_window_s_foot_is_where_the_lift_peaks():
    from staunlabor.domain.experiments import levitation as lv

    base, top = x.LevitationBase(), x.LevitationTop()
    foot, _ = lv.window(base)
    peak = lv.lift_kg(base, top, foot)
    for dz in (-2e-3, -5e-4, 5e-4, 2e-3):
        assert lv.lift_kg(base, top, foot + dz) < peak


def test_a_heavier_top_lands_and_a_lighter_one_slides_off():
    base = x.LevitationBase()
    assert x.levitation_hover(base, x.LevitationTop(mass_kg=0.02382)).state == "lands"
    slides = x.levitation_hover(base, x.LevitationTop(mass_kg=0.02311))
    # Held up and down above the window, but not sideways.
    assert slides.state == "slides" and slides.height_m is not None and slides.height_m > slides.head_m


def test_three_and_a_half_degrees_warmer_the_top_lands_four_and_a_half_colder_it_slides_off():
    base, top = x.LevitationBase(), x.LevitationTop()
    assert x.levitation_hover(base, top, 3.0).state == "hovers"
    assert x.levitation_hover(base, top, 3.5).state == "lands"
    assert x.levitation_hover(base, top, -4.0).state == "hovers"
    assert x.levitation_hover(base, top, -4.5).state == "slides"
    # Warmth moves the window's masses, never its heights.
    warm, cool = x.levitation_hover(base, top, 2.0), x.levitation_hover(base, top)
    assert warm.foot_m == cool.foot_m and warm.head_m == cool.head_m
    assert round((1 - warm.heaviest_kg / cool.heaviest_kg) * 100, 1) == 0.8


def test_held_still_against_the_field_no_height_holds_a_magnet_earnshaw():
    # A magnet that turned with the field (energy m·g·z − μ·|B|) would need
    # B″ < 0 up and down and B′² < 2·B·B″ sideways: never both, where B > 0.
    from staunlabor.domain.experiments import levitation as lv

    base = x.LevitationBase()
    for i in range(1, 300):
        b, b1, b2 = lv.axis_field(base, i * 1e-3)
        assert not (b > 0 and b2 < 0 and b1 * b1 < 2 * b * b2)


def test_the_floating_top_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="hole is smaller"):
        x.LevitationBase(inner_radius_m=0.06)
    with pytest.raises(ValueError, match="weighs more than nothing"):
        x.LevitationTop(mass_kg=0)
    with pytest.raises(ValueError, match="warming"):
        x.levitation_hover(x.LevitationBase(), x.LevitationTop(), 50)
    with pytest.raises(ValueError, match="holds no top"):
        # A ring a metre across with a hole of 60 cm bends right only far above it.
        x.levitation_hover(x.LevitationBase(inner_radius_m=0.3, outer_radius_m=0.5), x.LevitationTop())


def test_the_slow_circuit_swings_once_a_second_21_times_and_from_2530_ohm_no_more():
    figures = x.circuit_figures(x.Circuit())
    assert figures.regime == "swings"
    assert figures.period_s is not None and round(figures.period_s, 2) == 0.99
    # 21 swings before the needle's peaks fall under a tenth of the first, in about ten seconds.
    assert figures.swings == 21
    assert round((figures.swings - 1) * figures.period_s / 2 + figures.peak_s) == 10
    assert round(figures.peak_current_a * 1000, 1) == 7.5
    assert round(figures.peak_s, 2) == 0.24
    assert round(figures.critical_ohm) == 2530
    assert round(figures.quality) == 14
    assert round(figures.decay_s, 1) == 4.4
    assert figures.energy_j == pytest.approx(6.25e-3)
    # Its twin: 200 kg on a spring of 8000 N/m, with a friction of 90 N·s/m.
    circuit = x.Circuit()
    assert circuit.inductance_h == 200 and round(1 / circuit.capacitance_f) == 8000 and circuit.resistance_ohm == 90
    assert 2 * math.pi * math.sqrt(200 / 8000) == pytest.approx(figures.natural_period_s)


def _loop(circuit: Any) -> Any:
    """The loop's equations as they stand: ``q̇ = −i``, ``L·i̇ = q/C − R·i``."""
    return lambda _t, y: (-y[1], (y[0] / circuit.capacitance_f - circuit.resistance_ohm * y[1]) / circuit.inductance_h)


def test_the_exact_charge_and_current_are_the_loop_s_equations_stepped_swinging_creeping_or_between():
    from staunlabor.domain.experiments import circuit as lc

    # The exhibit's; critical exactly (ω₀ = γ = 5/s); and creeping back.
    for circuit, kind in (
        (x.Circuit(), "swings"),
        (x.Circuit(inductance_h=4, capacitance_f=0.01, resistance_ohm=40), "critical"),
        (x.Circuit(resistance_ohm=4000), "creeps"),
    ):
        assert lc.regime(circuit) == kind
        trace = rk4(_loop(circuit), (circuit.capacitance_f * circuit.voltage_v, 0.0), 1e-4, 5.0, sample_every=500)
        scale = circuit.capacitance_f * circuit.voltage_v
        for t, q, i in zip(trace.t, *trace.states, strict=True):
            exact_q, exact_i = x.circuit_state(circuit, t)
            assert exact_q == pytest.approx(q, abs=1e-9 * scale)
            assert exact_i == pytest.approx(i, abs=1e-9 * scale * lc.rates(circuit)[0])


def test_the_three_solutions_join_at_the_critical_resistance():
    critical = x.Circuit(inductance_h=4, capacitance_f=0.01, resistance_ohm=40)
    for t in (0.0, 0.1, 0.5, 2.0):
        at = x.circuit_state(critical, t)
        for r in (40 * (1 - 1e-9), 40 * (1 + 1e-9)):
            near = x.circuit_state(x.Circuit(inductance_h=4, capacitance_f=0.01, resistance_ohm=r), t)
            assert near[0] == pytest.approx(at[0], rel=1e-7, abs=1e-15)
            assert near[1] == pytest.approx(at[1], rel=1e-7, abs=1e-15)


def test_the_energy_goes_from_capacitor_to_coil_and_back_and_the_rest_is_heat():
    from staunlabor.domain.experiments import circuit as lc

    circuit = x.Circuit()
    figures = x.circuit_figures(circuit)
    assert figures.period_s is not None
    quarter, half = x.circuit_energies(circuit, figures.period_s / 4), x.circuit_energies(circuit, figures.period_s / 2)
    assert quarter[1] > 0.99 * sum(quarter) and half[0] > 0.999 * sum(half)
    assert x.circuit_state(circuit, figures.period_s / 2)[0] < 0, (
        "a swing later the capacitor is charged the other way round"
    )
    # What is missing is what the resistance turned into heat, ∫R·i² dt (Simpson).
    n, end = 4000, 3.0
    h = end / n
    heat = sum(
        (1 if k in (0, n) else 4 if k % 2 else 2) * circuit.resistance_ohm * x.circuit_state(circuit, k * h)[1] ** 2
        for k in range(n + 1)
    ) * (h / 3)
    assert sum(x.circuit_energies(circuit, end)) + heat == pytest.approx(figures.energy_j, rel=1e-9)
    # A swing there and back keeps 64 % of the energy; after ten seconds 1 % is left.
    assert round(sum(x.circuit_energies(circuit, figures.period_s)) / figures.energy_j * 100) == 64
    assert round(sum(x.circuit_energies(circuit, 10.0)) / figures.energy_j * 100) == 1
    # The current is strongest where it stops growing.
    peak = lc.first_peak_s(circuit)
    for dt in (-1e-3, 1e-3):
        assert x.circuit_state(circuit, peak + dt)[1] < figures.peak_current_a


def test_four_times_the_capacitor_doubles_the_swing_and_the_battery_changes_only_its_size():
    one, four = x.circuit_figures(x.Circuit()), x.circuit_figures(x.Circuit(capacitance_f=500e-6))
    assert four.natural_period_s == pytest.approx(2 * one.natural_period_s)
    assert four.swings == 11
    twice = x.circuit_figures(x.Circuit(voltage_v=20))
    assert twice.period_s == one.period_s and twice.swings == one.swings
    assert twice.peak_current_a == pytest.approx(2 * one.peak_current_a)


def test_more_resistance_fewer_swings_and_over_the_critical_one_it_creeps_back():
    from staunlabor.domain.experiments import circuit as lc

    assert [x.circuit_figures(x.Circuit(resistance_ohm=r)).swings for r in (90, 300, 1000, 2000)] == [21, 7, 2, 1]
    assert x.circuit_figures(x.Circuit(resistance_ohm=2529)).regime == "swings"
    creeps = x.circuit_figures(x.Circuit(resistance_ohm=2531))
    assert creeps.regime == "creeps" and creeps.period_s is None and creeps.swings == 1
    # Creeping back, the current never turns round, and the charge never crosses zero.
    circuit = x.Circuit(resistance_ohm=4000)
    assert all(x.circuit_state(circuit, k * 0.05)[1] >= 0 for k in range(200))
    assert all(x.circuit_state(circuit, k * 0.05)[0] > 0 for k in range(200))
    # Far out, it is still a number: cosh(βt) alone would overflow at βt = 5·10¹⁰.
    far = x.circuit_state(x.Circuit(inductance_h=0.001, resistance_ohm=1e5), 1e3)
    assert all(math.isfinite(v) and 0 <= v < 1e-30 for v in far)
    peak = lc.first_peak_s(circuit)
    for dt in (-1e-3, 1e-3):
        assert x.circuit_state(circuit, peak + dt)[1] < x.circuit_state(circuit, peak)[1]


def test_the_circuit_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="coil"):
        x.Circuit(inductance_h=0)
    with pytest.raises(ValueError, match="capacitor"):
        x.Circuit(capacitance_f=1)
    with pytest.raises(ValueError, match="resistance"):
        x.Circuit(resistance_ohm=0)
    with pytest.raises(ValueError, match="battery"):
        x.Circuit(voltage_v=-1)
    with pytest.raises(ValueError, match="switch is thrown"):
        x.circuit_state(x.Circuit(), -1)


# ── the falling plates ──────────────────────────────────────────────────────


def test_copper_takes_six_seconds_aluminium_twelve_the_slotted_plate_under_two_and_plastic_falls():
    from staunlabor.domain.experiments import plates

    column = x.MagnetColumn()
    copper, aluminium, slotted, plastic = (x.plate_figures(column, p) for p in plates.EXHIBIT_PLATES)
    assert round(copper.fall_time_s, 1) == 5.9 and round(aluminium.fall_time_s, 1) == 12.3
    assert round(slotted.fall_time_s, 1) == 1.8 and round(plastic.fall_time_s, 2) == 0.43
    assert copper.terminal_m_s is not None and round(copper.terminal_m_s * 100) == 15
    assert aluminium.terminal_m_s is not None and round(aluminium.terminal_m_s * 100, 1) == 7.3
    assert slotted.terminal_m_s is not None and round(slotted.terminal_m_s * 100) == 53
    # Copper conducts 1.6 times as well and is 3.3 times as heavy: aluminium falls at half its speed.
    assert round(plates.MATERIALS["copper"][0] / plates.MATERIALS["aluminium"][0], 1) == 1.6
    assert round(plates.MATERIALS["copper"][1] / plates.MATERIALS["aluminium"][1], 1) == 3.3
    assert round(aluminium.terminal_m_s / copper.terminal_m_s, 2) == 0.48
    # The slots leave a seventh of the brake; the slotted plate falls seven times as fast.
    assert slotted.share is not None and aluminium.share is not None
    assert round(aluminium.share, 2) == 0.85 and round(slotted.share, 2) == 0.12
    assert round(aluminium.share / slotted.share) == 7 and round(slotted.terminal_m_s / aluminium.terminal_m_s) == 7
    # Each is at its speed within a few hundredths of a second; the currents' own field stays small.
    for f in (copper, aluminium, slotted):
        assert f.time_constant_s is not None and f.time_constant_s < 0.06
        assert f.reaction is not None and f.reaction < 0.04
        assert f.heat_w == pytest.approx(f.mass_kg * plates.G * f.terminal_m_s)
    assert plastic.terminal_m_s is None and plastic.brake_n_s_per_m == 0 and plastic.share is None
    assert plastic.fall_time_s == pytest.approx(math.sqrt(2 * 0.9 / plates.G))
    # Not quite half a watt of heat in the copper; the build the pages state.
    assert copper.heat_w is not None and round(copper.heat_w, 2) == 0.49
    assert (column.field_t, column.pitch_m / 2, column.drop_m) == (0.15, 0.02, 0.9)
    assert all((p.width_m, p.height_m, p.thickness_m) == (0.10, 0.12, 0.003) for p in plates.EXHIBIT_PLATES)


def test_the_brake_ripples_five_in_a_hundred_for_a_whole_plate_and_not_at_all_for_the_slotted_one():
    from staunlabor.domain.experiments import plates

    column = x.MagnetColumn()
    copper, _, slotted, _ = (x.plate_figures(column, p) for p in plates.EXHIBIT_PLATES)
    assert copper.ripple is not None and round(copper.ripple, 2) == 0.05
    # Its twelve teeth sit a quarter period apart: what one loses, the next gains.
    assert slotted.ripple is not None and slotted.ripple < 1e-9
    # The mean is the brake's over a period, sampled or exact.
    plate = x.Plate("copper")
    samples = [plates.brake_at(column, plate, column.pitch_m * j / 16) for j in range(16)]
    assert sum(samples) / 16 == pytest.approx(plates.brake(column, plate), rel=1e-12)


def test_the_brake_is_the_heat_the_currents_make():
    """The currents from the stream function, ``J = (∂ψ/∂y, −∂ψ/∂x)``, summed
    as heat over the plate on a grid: ``∫J²/σ·d dA = c·v²``."""
    from staunlabor.domain.experiments import plates

    column, plate = x.MagnetColumn(), x.Plate("copper")
    sigma = plates.MATERIALS["copper"][0]
    nx, ny, e = 60, 72, 1e-7
    dx, dy = plate.width_m / nx, plate.height_m / ny
    heat = 0.0
    for i in range(nx):
        cx = -plate.width_m / 2 + (i + 0.5) * dx
        for j in range(ny):
            cy = (j + 0.5) * dy

            def psi(px: float, py: float) -> float:
                return plates.stream(column, plate, 0.013, 1.0, px, py, 40)

            jx = (psi(cx, cy + e) - psi(cx, cy - e)) / (2 * e)
            jy = -(psi(cx + e, cy) - psi(cx - e, cy)) / (2 * e)
            heat += (jx * jx + jy * jy) / sigma * plate.thickness_m * dx * dy
    assert heat == pytest.approx(plates.brake_at(column, plate, 0.013), rel=2e-3)


def test_an_endless_strip_keeps_one_minus_sinc_squared_of_an_endless_sheet_s_brake():
    """Teeth ``h`` high, as wide as can be: the field's mean over each drives
    nothing, the rest drives currents, ``1 − (sin(kh/2)/(kh/2))²`` of it."""
    column = x.MagnetColumn()
    k = 2 * math.pi / column.pitch_m
    for h in (0.002, 0.008, 0.02, 0.04, 0.06):
        share = x.plate_figures(column, x.Plate("copper", width_m=0.5, tooth_m=h)).share
        endless = 1 - (math.sin(k * h / 2) / (k * h / 2)) ** 2
        # The teeth's ends are half a metre apart: they cost each about h/W of its brake.
        assert share is not None and share == pytest.approx(endless, rel=0.05) and share < endless


def test_the_fall_is_newton_s_law_stepped_and_the_ripple_hardly_changes_it():
    from staunlabor.domain.experiments import plates

    column = x.MagnetColumn()
    for plate in plates.EXHIBIT_PLATES:
        c, m = plates.brake(column, plate), plates.mass_kg(plate)
        trace = rk4(lambda _t, y, c=c, m=m: (y[1], plates.G - c * y[1] / m), (0.0, 0.0), 1e-4, 2.0, sample_every=500)
        for t, s, v in zip(trace.t, *trace.states, strict=True):
            exact = x.plate_motion(column, plate, t)
            assert exact[0] == pytest.approx(s, rel=1e-9, abs=1e-12)
            assert exact[1] == pytest.approx(v, rel=1e-9, abs=1e-12)
        assert x.plate_motion(column, plate, plates.fall_time_s(column, plate))[0] == pytest.approx(column.drop_m)
    # The copper plate with its brake as it is at each depth, rippling: the same fall time to a thousandth.
    copper = x.Plate("copper")
    m = plates.mass_kg(copper)
    trace = rk4(
        lambda _t, y: (y[1], plates.G - plates.brake_at(column, copper, y[0]) * y[1] / m), (0.0, 0.0), 1e-3, 6.5
    )
    ts, depths = trace.t, trace.states[0]
    k = next(i for i, s in enumerate(depths) if s >= column.drop_m)
    crossing = ts[k - 1] + (column.drop_m - depths[k - 1]) / (depths[k] - depths[k - 1]) * (ts[k] - ts[k - 1])
    assert crossing == pytest.approx(plates.fall_time_s(column, copper), rel=1e-3)


def test_thickness_does_not_matter_size_a_little_and_finer_slots_take_more_of_the_brake():
    from staunlabor.domain.experiments import plates

    column = x.MagnetColumn()
    speeds = [x.plate_figures(column, x.Plate("copper", thickness_m=d)).terminal_m_s for d in (0.001, 0.003, 0.01)]
    assert speeds[0] == pytest.approx(speeds[1], rel=1e-12) and speeds[2] == pytest.approx(speeds[1], rel=1e-12)
    # A plate twice as wide loses less to its edges and falls a little slower; half as wide, faster.
    whole = x.plate_figures(column, x.Plate("copper")).terminal_m_s
    wide = x.plate_figures(column, x.Plate("copper", width_m=0.2)).terminal_m_s
    narrow = x.plate_figures(column, x.Plate("copper", width_m=0.05)).terminal_m_s
    assert whole is not None and wide is not None and narrow is not None
    assert 0.9 < wide / whole < 1 < narrow / whole < 1.2
    shares = [x.plate_figures(column, x.Plate(tooth_m=t)).share for t in (0.002, 0.004, 0.008, 0.02)]
    assert all(s is not None for s in shares) and shares == sorted(shares)  # type: ignore[type-var]
    assert shares[0] is not None and shares[0] < 0.01
    # Brass conducts a quarter of copper's and weighs nearly as much: it falls 3.8 times as fast.
    brass = x.plate_figures(column, x.Plate("brass")).terminal_m_s
    assert brass is not None and round(brass / whole, 1) == 3.8
    assert round(plates.MATERIALS["brass"][0] / plates.MATERIALS["copper"][0], 2) == 0.25
    assert 0.9 < plates.MATERIALS["brass"][1] / plates.MATERIALS["copper"][1] < 1


def test_the_currents_turn_inside_each_tooth_and_never_cross_a_slot_or_an_edge():
    from staunlabor.domain.experiments import plates

    column, slotted = x.MagnetColumn(), plates.EXHIBIT_PLATES[2]
    for y in (0.0, 0.008, 0.009, 0.010, 0.1182, 0.12):
        assert plates.stream(column, slotted, 0.2, 0.5, 0.01, y, 16) == pytest.approx(0, abs=1e-12)
    for xs in (-0.05, 0.05):
        assert plates.stream(column, slotted, 0.2, 0.5, xs, 0.004, 16) == pytest.approx(0, abs=1e-9)
    inside = [plates.stream(column, x.Plate("copper"), 0.2, 0.15, 0.0, y / 100, 16) for y in range(1, 12)]
    assert min(inside) < 0 < max(inside), "loops both ways, one each side of a pole"
    assert plates.stream(column, x.Plate("plastic"), 0.2, 4.0, 0.0, 0.06, 16) == 0


def test_the_plates_refuse_what_they_cannot_be():
    with pytest.raises(ValueError, match="field"):
        x.MagnetColumn(field_t=0)
    with pytest.raises(ValueError, match="magnets"):
        x.MagnetColumn(pitch_m=1)
    with pytest.raises(ValueError, match="column"):
        x.MagnetColumn(drop_m=0)
    with pytest.raises(ValueError, match="copper"):
        x.Plate("iron")  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="thick"):
        x.Plate(thickness_m=0)
    with pytest.raises(ValueError, match="wide"):
        x.Plate(width_m=0.001)
    with pytest.raises(ValueError, match="slot"):
        x.Plate(slot_m=0)
    with pytest.raises(ValueError, match="tooth"):
        x.Plate(tooth_m=0.2)
    with pytest.raises(ValueError, match="let go"):
        x.plate_motion(x.MagnetColumn(), x.Plate(), -1)


# ── the bouncing ball ────────────────────────────────────────────────────────


def test_the_steel_ball_clicks_75_times_for_nine_and_a_half_seconds_the_table_tennis_ball_44_for_five():
    steel, tennis = x.bounce_figures(x.STEEL, 0.30), x.bounce_figures(x.TABLE_TENNIS, 0.30)
    assert round(steel.still_s, 1) == 9.6 and steel.counted == 75
    assert round(tennis.still_s, 1) == 5.2 and tennis.counted == 44
    assert round(steel.landing_s, 2) == 0.25 and round(steel.first_apex_m * 100) == 27
    assert round(tennis.first_apex_m * 100) == 24
    # The rules of table tennis (ITTF T3, B.7): from 305 mm onto steel a ball
    # must rise to between 240 and 265 mm; this one, 240, at the lower limit.
    rebound = x.bounce_figures(x.TABLE_TENNIS, 0.305).first_apex_m
    assert round(rebound * 1000) == 240 and 0.240 <= rebound <= 0.265
    # The air hardly touches the steel ball (60 m/s terminal) and holds the light one back (8.6 m/s).
    assert round(steel.terminal_m_s) == 60 and round(tennis.terminal_m_s, 1) == 8.6
    # The steel ball's rhythm is its restitution; the table-tennis ball's is less, the air taking its share.
    assert steel.rhythm == pytest.approx(0.95, abs=0.001)
    assert round(tennis.rhythm, 2) == 0.89
    assert (x.STEEL.diameter_m, round(x.STEEL.mass_kg * 1000)) == (0.020, 33)


def test_each_flight_is_the_weight_and_the_air_s_drag_stepped():
    from staunlabor.domain.experiments import bounce

    for ball in (x.STEEL, x.TABLE_TENNIS):
        run = x.ball_bounces(ball, 0.30)
        k = bounce.AIR_DENSITY * bounce.DRAG_COEFFICIENT * math.pi * ball.diameter_m**2 / 8 / ball.mass_kg
        # The drop, then the first three flights, each from the strike that starts it.
        starts = [(0.0, 0.30, 0.0)] + [(run.impacts_s[i], 0.0, ball.restitution * run.speeds_m_s[i]) for i in range(3)]
        for t0, y0, v0 in starts:
            span = (run.impacts_s[0] if t0 == 0 else run.impacts_s[run.impacts_s.index(t0) + 1]) - t0
            trace = rk4(
                lambda _t, y, k=k: (y[1], -bounce.G - k * y[1] * abs(y[1])),
                (y0, v0),
                1e-5,
                span * 0.999,
                sample_every=2000,
            )
            for t, y, v in zip(trace.t, *trace.states, strict=True):
                exact = x.ball_state(ball, 0.30, run, t0 + t)
                assert exact[0] == pytest.approx(y, abs=1e-9)
                assert exact[1] == pytest.approx(v, abs=1e-9)


def test_infinitely_many_bounces_add_up_to_a_finite_time():
    """A ball the air cannot touch: ``√(2h/g)·(1 + e)/(1 − e)``, the drop and
    then twice each rise, a geometric series."""
    heavy = x.BouncingBall(mass_kg=10, diameter_m=0.005, restitution=0.9)
    run = x.ball_bounces(heavy, 0.5)
    drop = math.sqrt(2 * 0.5 / 9.80665)
    assert run.still_s == pytest.approx(drop * 1.9 / 0.1, rel=1e-6)
    # Every flight is e times the one before; the strikes come ever closer and never pass the end.
    flights = [b - a for a, b in itertools.pairwise(run.impacts_s)]
    assert all(f2 / f1 == pytest.approx(0.9, rel=1e-6) for f1, f2 in itertools.pairwise(flights))
    assert run.impacts_s[-1] < run.still_s and len(run.impacts_s) > 50
    # Twice the restitution's distance from one, half the time.
    for e, factor in ((0.8, 9), (0.95, 39)):
        ball = x.BouncingBall(mass_kg=10, diameter_m=0.005, restitution=e)
        # The air's touch on this ball adds up over the flights to a few parts in a million.
        assert x.ball_bounces(ball, 0.5).still_s == pytest.approx(drop * factor, rel=1e-5)


def test_the_ball_turns_round_at_each_strike_keeping_its_restitution_and_then_lies_still():
    run = x.ball_bounces(x.STEEL, 0.30)
    for i in (0, 1, 10):
        t = run.impacts_s[i]
        before, after = x.ball_state(x.STEEL, 0.30, run, t - 1e-12), x.ball_state(x.STEEL, 0.30, run, t + 1e-12)
        assert abs(before[0]) < 1e-9 and abs(after[0]) < 1e-9
        assert before[1] < 0 < after[1] and after[1] == pytest.approx(-0.95 * before[1], rel=1e-6)
    samples = [x.ball_state(x.STEEL, 0.30, run, k * run.still_s / 997) for k in range(998)]
    assert all(y >= -1e-12 for y, _ in samples) and max(y for y, _ in samples) <= 0.30
    assert x.ball_state(x.STEEL, 0.30, run, run.still_s + 1) == (0.0, 0.0)


def test_the_bouncing_ball_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="weighs"):
        x.BouncingBall(mass_kg=0)
    with pytest.raises(ValueError, match="across"):
        x.BouncingBall(diameter_m=1)
    with pytest.raises(ValueError, match="gives back"):
        x.BouncingBall(restitution=1)
    with pytest.raises(ValueError, match="dropped"):
        x.ball_bounces(x.STEEL, 3)
    with pytest.raises(ValueError, match="let go"):
        x.ball_state(x.STEEL, 0.3, x.ball_bounces(x.STEEL, 0.3), -1)


# ── the overhang ─────────────────────────────────────────────────────────────


def test_nine_blocks_reach_a_length_and_two_fifths_and_four_already_more_than_one():
    from fractions import Fraction

    def half_harmonic(n: int) -> float:
        return float(sum(Fraction(1, k) for k in range(1, n + 1)) / 2)

    for n in range(1, 21):
        assert x.stack_overhang(x.harmonic_stack(n)) == pytest.approx(half_harmonic(n), rel=1e-12)
    assert round(x.stack_overhang(x.harmonic_stack(9)), 2) == 1.41
    assert x.stack_overhang(x.harmonic_stack(3)) < 1 < x.stack_overhang(x.harmonic_stack(4))
    # In 20 cm blocks: 28 cm past the edge with the exhibit's nine.
    assert round(x.stack_overhang(x.harmonic_stack(x.EXHIBIT_BLOCKS)) * x.BLOCK_LENGTH_M * 100) == 28


def test_even_steps_never_reach_a_whole_length():
    for n in range(1, 21):
        stack = x.even_stack(n)
        assert x.stack_holds(stack)
        assert x.stack_overhang(stack) == pytest.approx(n / (n + 1), rel=1e-12)
        # A step wider and the whole stack's centre passes the edge.
        wider = tuple(left + (i + 1) * 1e-6 for i, left in enumerate(stack))
        assert not x.stack_holds(wider)
    assert round(x.stack_overhang(x.even_stack(9)), 1) == 0.9
    # The 0.9 holds with the bottom block jutting as far as the rest. Set back
    # to 1/2 − (n − 1)/(2n), even steps of 1/n reach (2n − 1)/(2n), nine 0.94:
    # still never a whole length.
    for n in range(2, 21):
        step, bottom = 1 / n, 0.5 - (n - 1) / (2 * n)
        set_back = tuple(bottom + i * step - 1 for i in range(n))
        assert x.stack_holds(set_back)
        assert x.stack_overhang(set_back) == pytest.approx((2 * n - 1) / (2 * n), rel=1e-12)
        assert x.stack_overhang(set_back) < 1
        assert not x.stack_holds(tuple(left + i * 1e-6 for i, left in enumerate(set_back)))
    assert round(x.stack_overhang(tuple(1 / 18 + i / 9 - 1 for i in range(9))), 2) == 0.94


def test_one_length_takes_4_blocks_two_31_three_227_four_1674():
    assert [x.blocks_for_reach(d) for d in (1, 2, 3, 4)] == [4, 31, 227, 1674]
    assert x.blocks_for_reach(0.5) == 1 and x.blocks_for_reach(1.5) == 11


def test_the_harmonic_stack_stands_at_every_edge_at_once_and_a_nudge_tips_it():
    stack = x.harmonic_stack(9)
    assert all(abs(layer.margin) < 1e-12 for layer in x.stack_layers(stack))
    for i in range(9):
        nudged = tuple(left + (1e-6 if j == i else 0) for j, left in enumerate(stack))
        tipped = [k for k, layer in enumerate(x.stack_layers(nudged)) if layer.margin < -1e-12]
        # A block pushed further out tips at its own footing, and at every one below it.
        assert tipped == list(range(i + 1))


def test_no_stack_of_one_block_a_layer_that_holds_reaches_further_than_the_harmonic():
    """A blind search: random stacks of three and four, kept where they hold,
    and none reaches past half the harmonic number."""
    import random

    rng = random.Random(20261116)
    for n in (3, 4):
        best = 0.0
        for _ in range(20000):
            stack = tuple(rng.uniform(-1, 0.6) for _ in range(n))
            if x.stack_holds(stack):
                best = max(best, x.stack_overhang(stack))
        limit = x.stack_overhang(x.harmonic_stack(n))
        assert best <= limit + 1e-12 and best > 0.5 * limit


def test_the_overhang_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="1 to 20 blocks"):
        x.stack_layers(())
    with pytest.raises(ValueError, match="two lengths"):
        x.stack_layers((3.0,))
    with pytest.raises(ValueError, match="1 to 20 blocks"):
        x.harmonic_stack(21)
    with pytest.raises(ValueError, match="five lengths"):
        x.blocks_for_reach(6)


# ── the Cartesian diver ──────────────────────────────────────────────────────


def test_the_diver_floats_on_a_fifth_of_a_gram_and_sinks_from_eleven_kilopascals():
    figures = x.diver_figures(x.Diver(), x.Bottle())
    assert round(figures.reserve_kg * 1000, 2) == 0.19
    assert round(figures.hover_bubble_m3 * 1e6, 2) == 1.81
    assert round(figures.sinking_pa / 1000, 1) == 10.9
    # Under 7.9 kPa it rises even from the bottom of the 30 cm bottle.
    assert round(figures.bottom_pa / 1000, 1) == 7.9
    # Each kilopascal of squeeze lifts the hover depth by 10 cm: the water's own pressure, ρ·g, per metre.
    diver = x.Diver()
    shift = x.diver_hover_depth_m(diver, 9000) - x.diver_hover_depth_m(diver, 10000)
    assert round(shift * 100, 1) == 10.2
    assert (diver.glass_kg, diver.glass_m3, diver.air_m3, x.Bottle().depth_m) == (0.003, 1.2e-6, 2.0e-6, 0.30)


def test_the_bubble_keeps_its_pressure_times_volume_and_the_lift_vanishes_at_the_hover_depth():
    from staunlabor.domain.experiments import diver as d

    diver = x.Diver()
    for depth, squeeze in ((0.0, 0.0), (0.1, 5000), (0.3, 12000)):
        pressure = d.SURFACE_PA + squeeze + d.WATER_DENSITY * d.G * depth
        assert pressure * x.diver_bubble_m3(diver, depth, squeeze) == pytest.approx(d.SURFACE_PA * diver.air_m3)
    for squeeze in (8500, 9500, 10500):
        hover = x.diver_hover_depth_m(diver, squeeze)
        assert abs(x.diver_lift_n(diver, hover, squeeze)) < 1e-12
        # Above it the bubble is bigger and the diver rises; below, it sinks: unstable.
        assert x.diver_lift_n(diver, hover - 0.01, squeeze) > 0 > x.diver_lift_n(diver, hover + 0.01, squeeze)


def test_half_a_centimetre_off_the_hover_depth_it_goes_all_the_way_up_or_down():
    diver, bottle = x.Diver(), x.Bottle()
    for squeeze in (9000, 10000, 10500):
        hover = x.diver_hover_depth_m(diver, squeeze)
        above = x.diver_run(diver, bottle, hover - 0.005, squeeze, 5000)
        below = x.diver_run(diver, bottle, hover + 0.005, squeeze, 5000)
        assert above[-1] == (0.0, 0.0) and below[-1] == (bottle.depth_m, 0.0)
    # Without a squeeze it stays at the surface; squeezed hard, it lies on the bottom.
    assert x.diver_run(diver, bottle, 0.0, 0, 500)[-1] == (0.0, 0.0)
    assert x.diver_run(diver, bottle, 0.0, 20000, 5000)[-1] == (bottle.depth_m, 0.0)


def test_the_diver_s_steps_are_its_equation_stepped_finer():
    """Weight, buoyancy, drag and the water dragged along, written here, at a
    twentieth of the page's step."""
    from staunlabor.domain.experiments import diver as d

    diver, bottle, squeeze = x.Diver(), x.Bottle(), 10000

    def rhs(_t: float, y: list[float]) -> tuple[float, float]:
        bubble = diver.air_m3 * d.SURFACE_PA / (d.SURFACE_PA + squeeze + d.WATER_DENSITY * d.G * y[0])
        volume = diver.glass_m3 + bubble
        area = math.pi * diver.diameter_m**2 / 4
        drag = 0.5 * d.WATER_DENSITY * d.DRAG_COEFFICIENT * area * y[1] * abs(y[1])
        force = diver.glass_kg * d.G - d.WATER_DENSITY * d.G * volume - drag
        return y[1], force / (diver.glass_kg + 0.5 * d.WATER_DENSITY * volume)

    start = x.diver_hover_depth_m(diver, squeeze) + 0.01
    steps = x.diver_run(diver, bottle, start, squeeze, 1000)
    fine = rk4(rhs, (start, 0.0), d.STEP_S / 20, 2.0, sample_every=20)
    for (z, v), fz, fv in zip(steps, *fine.states, strict=True):
        assert z == pytest.approx(fz, abs=1e-9) and v == pytest.approx(fv, abs=1e-9)


def test_the_diver_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="glass weighs"):
        x.Diver(glass_kg=0)
    with pytest.raises(ValueError, match="never sinks"):
        x.Diver(glass_kg=0.001, glass_m3=2e-6)
    with pytest.raises(ValueError, match="across"):
        x.Diver(diameter_m=1)
    with pytest.raises(ValueError, match="bottle"):
        x.Bottle(depth_m=5)
    with pytest.raises(ValueError, match="squeezes"):
        x.diver_step(x.Diver(), x.Bottle(), 0.1, 0.0, -1)


# ── light: the colour of a spectrum ──────────────────────────────────────────


def _chromaticity(xyz: tuple[float, float, float]) -> tuple[float, float]:
    return xyz[0] / sum(xyz), xyz[1] / sum(xyz)


def test_the_eye_s_observer_peaks_at_555_nm_and_sums_as_the_standard_s_table():
    from staunlabor.domain.experiments import colour as c

    peak = max(range(380, 781), key=lambda nm: x.colour_matching(nm)[1])
    assert abs(peak - 555) <= 1 and x.colour_matching(peak)[1] == pytest.approx(1.0, abs=0.005)
    # The CIE's ȳ, summed nanometre by nanometre: 106.857.
    assert sum(x.colour_matching(nm)[1] for nm in range(360, 831)) == pytest.approx(106.857, rel=0.002)
    assert c.WAVELENGTHS_NM[0] == 380 and c.WAVELENGTHS_NM[-1] == 780 and len(c.WAVELENGTHS_NM) == 81


def test_deep_red_is_drawn_red_where_a_fit_of_the_eye_drew_it_orange():
    """The observer is the CIE's table, straight between its steps: its ``x̄``
    past 680 nm, which the fit it replaced halved, so that a laser at 700 nm
    came out orange. From 610 nm on a single wavelength is the screen's pure
    red, its green and blue below what a screen can show."""
    from staunlabor.domain.experiments import colour as c

    assert x.colour_matching(690) == (0.0227, 0.00821, 0.0)
    assert x.colour_matching(700) == (0.01135916, 0.004102, 0.0)
    between = [(a + b) / 2 for a, b in zip(x.colour_matching(695), x.colour_matching(700), strict=True)]
    assert x.colour_matching(697.5) == pytest.approx(between)
    assert x.colour_matching(359) == x.colour_matching(831) == (0.0, 0.0, 0.0)
    for nm in range(610, 781, 5):
        r, g, b = c.linear_rgb(x.colour_matching(nm))
        assert r > 0 > g and b < 0, nm


def test_white_lights_land_on_the_standard_s_white_points():
    """Equal energy at a third each; a lamp at 2856 K on the CIE's illuminant A
    (0.4476, 0.4074); a glowing body at 6500 K on its point of the Planckian
    locus (0.3135, 0.3236) — all within 0.002."""
    flat = x.colour_tristimulus([1.0] * len(x.WAVELENGTHS_NM))
    for got, want in (
        (_chromaticity(flat), (1 / 3, 1 / 3)),
        (_chromaticity(x.colour_tristimulus(x.colour_lamp(2856))), (0.4476, 0.4074)),
        (_chromaticity(x.colour_tristimulus(x.colour_lamp(6500))), (0.3135, 0.3236)),
    ):
        assert got == pytest.approx(want, abs=0.002)


def test_the_lamp_s_own_light_is_white_and_a_spectral_red_is_shown_as_red():
    source = x.colour_lamp(3000)
    assert x.colour_seen(source, [1.0] * 81) == pytest.approx((1.0, 1.0, 1.0))
    assert x.colour_seen(source, [0.25] * 81) == pytest.approx((0.25, 0.25, 0.25))
    assert x.colour_on_screen((1.0, 1.0, 1.0)) == pytest.approx((1.0, 1.0, 1.0))
    # sRGB's own curve: 18 % grey is written 0.4614.
    assert x.colour_on_screen((0.18, 0.18, 0.18))[0] == pytest.approx(0.46135, abs=1e-5)
    only_red = [1.0 if nm == 650 else 0.0 for nm in x.WAVELENGTHS_NM]
    r, g, b = x.colour_on_screen([10 * c for c in x.colour_seen(source, only_red)])
    assert r > 0.5 and g < 0.4 * r and b < 0.1 * r


def test_a_colour_the_screen_cannot_show_loses_its_negative_channel_and_a_bright_one_is_dimmed():
    def decode(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    shown = [decode(c) for c in x.colour_on_screen((-0.1, 0.5, 0.2))]
    assert shown == pytest.approx([0.0, 0.5, 0.2])
    # Brighter than white: dimmed as a whole, its proportions kept.
    shown = [decode(c) for c in x.colour_on_screen((2.0, -1.0, 0.5))]
    assert shown == pytest.approx([1.0, 0.0, 0.25])
    assert x.colour_on_screen((-0.2, 0.0, -0.1)) == (0.0, 0.0, 0.0)


def test_the_colour_refuses_what_it_cannot_take():
    with pytest.raises(ValueError, match="glows"):
        x.colour_lamp(500)
    with pytest.raises(ValueError, match="one power per wavelength"):
        x.colour_tristimulus([1.0, 2.0])
    with pytest.raises(ValueError, match="one factor"):
        x.colour_seen([1.0] * 81, [1.0])


# ── the glass-bead rainbow ───────────────────────────────────────────────────


def test_glass_beads_ring_at_21_degrees_half_the_sky_s_42():
    glass, water = x.rainbow_figures(x.GLASS_BEAD), x.rainbow_figures(x.WATER_DROP)
    assert round(glass.angle_deg, 1) == 21.1 and round(water.angle_deg, 1) == 42.1
    assert 0.49 < glass.angle_deg / water.angle_deg < 0.51
    # Red outside, violet inside, a ring a degree and a half wide.
    assert (round(glass.violet_deg, 1), round(glass.red_deg, 1), round(glass.width_deg, 1)) == (19.9, 21.4, 1.5)
    assert round(water.width_deg, 1) == 1.9
    # The rainbow ray meets the bead three quarters out; one reflection inside
    # sends back 5.5 % of the light, and a quarter of that leaves within a
    # degree of the rainbow angle.
    assert round(glass.impact, 2) == 0.75
    assert round(glass.reflected * 100, 1) == 5.5 and round(glass.near * 100) == 24
    assert (x.GLASS_BEAD.index, x.WATER_DROP.index) == (1.52, 1.333)


def test_the_ring_shrinks_to_nothing_as_the_index_reaches_two():
    angles = [math.degrees(x.rainbow_angle(n)) for n in (1.33, 1.5, 1.7, 1.9, 1.99)]
    assert angles == sorted(angles, reverse=True)
    assert round(angles[0], 1) == 42.5 and angles[-1] < 0.1
    # Near the centre θ ≈ (4/n − 2)·b, and at n = 2 that vanishes: the ray comes
    # straight back, off by only a term in b³.
    assert math.degrees(x.rainbow_exit_angle(1.9, 0.01)) == pytest.approx(math.degrees((4 / 1.9 - 2) * 0.01), rel=1e-3)
    assert abs(math.degrees(x.rainbow_exit_angle(2.0, 0.01))) < 1e-4


def test_the_rainbow_angle_is_the_largest_any_ray_leaves_at():
    """Searched over the bead's face, not taken from ``cos² i = (n² − 1)/3``."""
    for n in (1.333, 1.52, 1.8):
        bs = [k / 20000 for k in range(20000)]
        best = max(bs, key=lambda b: x.rainbow_exit_angle(n, b))
        assert best == pytest.approx(x.rainbow_impact(n), abs=1e-4)
        # The grid's points lie up to 2.5e-5 off the top; the curve is flat there.
        assert x.rainbow_exit_angle(n, best) == pytest.approx(x.rainbow_angle(n), abs=1e-8)
        assert x.rainbow_exit_angle(n, best) <= x.rainbow_angle(n)


def test_the_traced_ray_obeys_snell_and_reflection_and_leaves_at_four_r_minus_two_i():
    for n, b in ((1.333, 0.3), (1.52, 0.75), (1.52, 0.98), (1.9, 0.5), (1.5, 0.0)):
        path = x.rainbow_trace(n, b)
        for point in (path.entry, path.back, path.exit):
            assert math.hypot(*point) == pytest.approx(1.0)
        inside = (path.back[0] - path.entry[0], path.back[1] - path.entry[1])
        length = math.hypot(*inside) or 1.0
        # Snell at the entry: sin i = n·sin r, the sines from the cross products with the normal.
        sin_r = abs(path.entry[0] * inside[1] - path.entry[1] * inside[0]) / length
        assert b == pytest.approx(n * sin_r, abs=1e-12)
        # The way out, measured from the way back to the lamp.
        leaves = math.atan2(-path.out[1], -path.out[0])
        assert leaves == pytest.approx(x.rainbow_exit_angle(n, b), abs=1e-12)
        assert math.hypot(*path.out) == pytest.approx(1.0)


def test_one_reflection_keeps_what_fresnel_lets_through_and_reflects():
    # Straight on, glass reflects ((n − 1)/(n + 1))² = 4 %: 0.96 · 0.04 · 0.96.
    assert x.rainbow_ray_share(1.5, 0.0) == pytest.approx(0.96**2 * 0.04)
    assert x.rainbow_ray_share(1.5, 1 - 1e-12) == pytest.approx(0.0, abs=1e-5)


def test_the_profile_keeps_the_light_and_is_dark_outside_the_ring():
    from staunlabor.domain.experiments import rainbow as r

    step = math.radians(r.PROFILE_STEP_DEG)
    for bead in (x.GLASS_BEAD, x.WATER_DROP):
        for nm in (400.0, 589.3, 700.0):
            n = x.rainbow_index_at(bead, nm)
            prof = x.rainbow_profile(bead, nm)
            light = sum(p * 2 * math.pi * (math.cos(j * step) - math.cos((j + 1) * step)) for j, p in enumerate(prof))
            # All the light that leaves after one reflection, by Simpson's rule over the face.
            m = 20000
            simpson = sum(
                (1 if k in (0, m) else 4 if k % 2 else 2) * x.rainbow_ray_share(n, min(k / m, 1 - 1e-15)) * 2 * k / m
                for k in range(m + 1)
            ) / (3 * m)
            assert light == pytest.approx(simpson, rel=1e-3)
            edge = math.degrees(x.rainbow_angle(n)) + r.LAMP_RADIUS_DEG + r.PROFILE_STEP_DEG
            assert all(p == 0 for p in prof[int(edge / r.PROFILE_STEP_DEG) + 1 :])
            # The brightest bin past the head's shadow lies at the rainbow angle.
            j = max(range(50, len(prof)), key=prof.__getitem__)
            assert abs(j * r.PROFILE_STEP_DEG - math.degrees(x.rainbow_angle(n))) < 0.3


def test_the_ring_is_red_outside_blue_inside_and_whitish_within():
    from staunlabor.domain.experiments import rainbow as r

    colours = x.rainbow_ring(x.GLASS_BEAD)
    figures = x.rainbow_figures(x.GLASS_BEAD)

    def at(deg: float) -> tuple[float, float, float]:
        return colours[int(deg / r.PROFILE_STEP_DEG)]

    red, blue, inside, outside = at(figures.red_deg - 0.2), at(figures.violet_deg + 0.2), at(10), at(25)
    assert red[0] > 0.8 and red[2] == 0
    assert blue[2] == pytest.approx(1.0) and blue[0] < 0.75
    assert max(inside) - min(inside) < 0.05 and 0.4 < inside[1] < 0.7
    assert outside == (0.0, 0.0, 0.0)


def test_the_bead_refuses_what_it_cannot_be():
    with pytest.raises(ValueError, match="index"):
        x.Bead(index=2.4)
    with pytest.raises(ValueError, match="dispersion"):
        x.Bead(dispersion_nm2=-1)
    with pytest.raises(ValueError, match="above 1 and below 2"):
        x.rainbow_impact(2.4)
    with pytest.raises(ValueError, match="rim"):
        x.rainbow_trace(1.5, 1.0)


# ── why the sky is blue ──────────────────────────────────────────────────────


def test_blue_scatters_four_times_as_strongly_and_is_gone_first():
    figures = x.sky_figures(x.SkyTube())
    # (650/450)⁴: Rayleigh's 1/λ⁴ between red and blue.
    assert figures.blue_over_red == pytest.approx((650 / 450) ** 4) and round(figures.blue_over_red, 1) == 4.4
    # Half the blue gone after 21 cm; past 54 cm the side light holds more red than blue.
    assert round(figures.blue_half_m * 100) == 21 and round(figures.red_wins_m * 100) == 54
    # At the end of the 1 m tube: 28 % as bright, 3.5 % of the blue, 46 % of the red.
    assert round(figures.end_brightness * 100) == 28
    assert round(figures.end_blue * 100, 1) == 3.5 and round(figures.end_red * 100) == 46
    tube = x.SkyTube()
    assert (tube.length_m, tube.radius_m, tube.cloudiness_per_m) == (1.0, 0.03, 1.5)


def test_what_leaves_by_the_side_and_at_the_end_is_all_the_lamp_s_light():
    """Beer–Lambert, checked by Simpson's rule: the light scattered out along
    the tube (before it crosses the radius to the wall) and the light at its
    end add up to all of it, at every wavelength."""
    tube = x.SkyTube(length_m=2.0, cloudiness_per_m=2.5)
    for k, nm in enumerate(x.WAVELENGTHS_NM):
        if k % 10:
            continue
        undo = math.exp(x.sky_scattering(tube.cloudiness_per_m, nm) * tube.radius_m)
        m = 2000
        h = tube.length_m / m
        out = sum(
            (1 if j in (0, m) else 4 if j % 2 else 2) * x.sky_side_at(tube, j * h, nm) * tube.cloudiness_per_m * undo
            for j in range(m + 1)
        ) * (h / 3)
        assert out + x.sky_end_light(tube)[k] == pytest.approx(1.0, rel=1e-9)


def test_the_tube_is_blue_by_the_lamp_and_orange_at_its_end():
    from staunlabor.domain.experiments import sky as s

    lamp = x.colour_lamp(s.LAMP_K)
    tube = x.SkyTube()
    near = x.sky_hue(lamp, x.sky_side_light(tube, 0.0))
    far = x.sky_hue(lamp, x.sky_side_light(tube, tube.length_m))
    end = x.sky_hue(lamp, x.sky_end_light(tube))
    assert near[2] == pytest.approx(1.0) and near[0] < near[1] < near[2]
    assert far[0] == pytest.approx(1.0) and far[2] < far[1]
    assert end[0] == pytest.approx(1.0) and end[2] == 0 and end[1] < far[1]
    # Cloudier, the end goes redder; the side by the lamp stays blue.
    cloudier = x.SkyTube(cloudiness_per_m=3.0)
    assert x.sky_hue(lamp, x.sky_end_light(cloudier))[1] < end[1]
    assert x.sky_hue(lamp, x.sky_side_light(cloudier, 0.0))[2] == pytest.approx(1.0)
    # The side light fades along the tube.
    shine = [x.sky_brightness(lamp, x.sky_side_light(tube, d / 4)) for d in range(5)]
    assert shine == sorted(shine, reverse=True)
    assert x.sky_hue(lamp, [0.0] * 81) == (0.0, 0.0, 0.0)


def test_the_sun_shines_through_38_airs_at_the_horizon_and_sets_red():
    from staunlabor.domain.experiments import sky as s

    assert round(x.sky_air_mass(0), 1) == 37.9 and abs(x.sky_air_mass(90) - 1) < 1e-3
    # High up, the air is a flat layer: 1/sin h.
    assert x.sky_air_mass(60) == pytest.approx(1 / math.sin(math.radians(60)), abs=2e-3)
    sun = x.colour_lamp(s.SUN_K)
    noon, setting = x.sky_hue(sun, x.sky_sun_light(90)), x.sky_hue(sun, x.sky_sun_light(0))
    assert min(noon) > 0.9
    assert setting[0] == pytest.approx(1.0) and setting[1] < 0.5 and setting[2] == 0
    # At the horizon 3 % of the sunlight is left, 4 % of it without the ozone (no haze).
    assert round(x.sky_brightness(sun, x.sky_sun_light(0)) * 100) == 3
    assert round(x.sky_brightness(sun, x.sky_sun_light(0, ozone=False)) * 100) == 4


def test_the_sky_overhead_is_light_scattered_once_on_its_way_down():
    """``∫₀^τ e^{−m·t}·e^{−(τ − t)} dt``, by Simpson's rule, at m = 1 too."""
    for tau in (0.05, 0.2, 1.0):
        for m in (1.0, 1.0 + 1e-9, 1.5, 10.0, 38.0):
            n = 2000
            h = tau / n
            simpson = sum(
                (1 if j in (0, n) else 4 if j % 2 else 2) * math.exp(-m * j * h - (tau - j * h)) for j in range(n + 1)
            ) * (h / 3)
            assert x.sky_scattered_down(tau, m) == pytest.approx(simpson, rel=1e-8)
    from staunlabor.domain.experiments import sky as s

    sun = x.colour_lamp(s.SUN_K)
    noon = x.sky_hue(sun, x.sky_overhead_light(60))
    # Sky blue, not violet: more green in it than red (the sun's spectrum and the eye's).
    assert noon[2] == pytest.approx(1.0) and noon[0] < 0.6 and noon[1] > noon[0]
    # Without ozone, the sky overhead at sunset is almost white.
    assert min(x.sky_hue(sun, x.sky_overhead_light(0, ozone=False))) > 0.9
    assert s.AIR_DEPTH == 0.097


def test_ozone_takes_the_orange_and_keeps_the_sky_overhead_blue_at_sunset():
    from staunlabor.domain.experiments import sky as s

    orange = s.WAVELENGTHS_NM.index(600.0)
    # The measured band is strongest at 600 nm: 0.041 straight up through 300 Dobson units.
    assert max(range(81), key=lambda k: s.OZONE_CROSS_SECTION_E21_CM2[k]) == orange
    assert s.OZONE_COLUMN_DU == 300 and s.OZONE_HEIGHT_KM == 22
    assert round(x.sky_ozone_depth()[orange], 3) == 0.041
    # A thin shell: once straight up, 1/sin h while the sun is high, 12 times at the horizon.
    assert x.sky_ozone_air_mass(90) == 1.0 and round(x.sky_ozone_air_mass(0)) == 12
    assert x.sky_ozone_air_mass(60) == pytest.approx(1 / math.sin(math.radians(60)), rel=2e-3)
    # At the horizon it takes 39 % of the orange.
    assert round((1 - x.sky_ozone_light(0)[orange]) * 100) == 39
    # The sun's light and the sky's both carry it.
    for h in (0.0, 10.0, 90.0):
        through = x.sky_ozone_light(h)
        for with_it, without in (
            (x.sky_sun_light(h), x.sky_sun_light(h, ozone=False)),
            (x.sky_overhead_light(h), x.sky_overhead_light(h, ozone=False)),
        ):
            assert with_it == pytest.approx([a * o for a, o in zip(without, through, strict=True)], rel=1e-12)
    # With the sun on the horizon the sky overhead stays blue: more blue than red, by far.
    sun = x.colour_lamp(s.SUN_K)
    sunset = x.sky_hue(sun, x.sky_overhead_light(0))
    assert sunset[2] == pytest.approx(1.0) and sunset[0] < 0.85
    with pytest.raises(ValueError, match="horizon"):
        x.sky_ozone_air_mass(91)


def test_the_sky_overhead_is_scattered_through_ninety_degrees_less_the_sun_s_height():
    """Rayleigh's 1 + cos²Θ, Θ = 90° − h: with the sun overhead the light goes
    on as it came, with it on the horizon it turns a right angle and is half as
    bright. Left out, the evening sky was drawn up to twice as bright against
    noon's; the colour does not change."""
    from staunlabor.domain.experiments import sky

    for h, weight in ((90.0, 1.0), (30.0, 0.625), (0.0, 0.5)):
        m = sky.air_mass(h)
        bare = [sky.scattered_down(sky.scattering(sky.AIR_DEPTH, nm), m) for nm in sky.WAVELENGTHS_NM]
        assert x.sky_overhead_light(h, ozone=False) == pytest.approx([weight * b for b in bare], rel=1e-12)
    sun = x.colour_lamp(sky.SUN_K)
    assert x.sky_hue(sun, x.sky_overhead_light(0)) == pytest.approx(
        x.sky_hue(sun, [2 * v for v in x.sky_overhead_light(0)]), abs=1e-9
    )


def test_the_tube_and_the_sun_refuse_what_they_cannot_be():
    with pytest.raises(ValueError, match="long"):
        x.SkyTube(length_m=10)
    with pytest.raises(ValueError, match="wide"):
        x.SkyTube(radius_m=1)
    with pytest.raises(ValueError, match="cloudiness"):
        x.SkyTube(cloudiness_per_m=0)
    with pytest.raises(ValueError, match="between its ends"):
        x.sky_side_at(x.SkyTube(), 2.0, 550)
    with pytest.raises(ValueError, match="horizon"):
        x.sky_air_mass(-1)


# ── the double slit ──────────────────────────────────────────────────────────


def test_a_red_laser_makes_stripes_five_millimetres_apart_and_nine_in_the_middle_band():
    figures = x.slits_figures(x.Slits(), x.LASER_NM)
    # λ·L/d: 650 nm, 2 m, 0.25 mm.
    assert round(figures.spacing_m * 1000, 1) == 5.2 and round(figures.first_dark_m * 1000, 1) == 2.6
    # One slit's middle band reaches λ·L/a = 26 mm; nine of the pair's stripes lie within it.
    assert round(figures.envelope_m * 1000) == 26 and figures.stripes == 9
    # Where the two make the first dark stripe, one slit alone gives 97 % of its own middle.
    assert round(figures.one_slit_there * 100) == 97
    assert (x.Slits().spacing_m, x.Slits().width_m, x.Slits().distance_m, x.LASER_NM) == (0.25e-3, 0.05e-3, 2.0, 650.0)
    # One slit alone lights the middle a quarter as brightly as two.
    assert x.slits_intensity(x.Slits(), 650, 0.0, both=False) == 0.25
    # Fraunhofer's wall is far enough from 35·a²/λ on: here 13 cm.
    assert round(x.slits_figures(x.Slits(), x.LASER_NM).near_m, 2) == 0.13


def test_the_far_field_formula_holds_to_a_per_cent_from_thirty_five_times_a_squared_over_lambda():
    """Huygens with each strip's own path to the wall, the near field and all:
    the formula is off by about 10·(a²/λL)² of the middle, so from 35·a²/λ on
    under a per cent (0.8 %; at 30, 1.1 %). The slit's width sets it, not the spacing: the spacing's
    own term is the same for both slits and drops out — at the sliders' corner
    of 1 mm and 0.5 m, with 0.05 mm slits, the formula is off by 0.3 %."""
    import cmath

    def worst(slits: Any, nm: float) -> float:
        k = 2 * math.pi / (nm * 1e-9)

        def field(y: float) -> complex:
            out = 0j
            for c in (-slits.spacing_m / 2, slits.spacing_m / 2):
                for j in range(200):
                    xs = c - slits.width_m / 2 + (j + 0.5) * slits.width_m / 200
                    r = math.hypot(slits.distance_m, y - xs)
                    out += cmath.exp(1j * k * r) / r
            return out

        middle = abs(field(0.0)) ** 2
        stripe = nm * 1e-9 * slits.distance_m / slits.spacing_m
        ys = [-2.5 * stripe + 5 * stripe * i / 100 for i in range(101)]
        return max(abs(abs(field(y)) ** 2 / middle - x.slits_intensity(slits, nm, y)) for y in ys)

    wide = x.Slits(spacing_m=1e-3, width_m=0.2e-3, distance_m=5.0)
    near = x.slits_figures(wide, 400.0).near_m
    assert near == pytest.approx(35 * 0.2e-3**2 / 400e-9)
    assert worst(dataclasses.replace(wide, distance_m=near), 400.0) < 0.01
    assert worst(dataclasses.replace(wide, distance_m=near / 2), 400.0) > 0.01
    corner = x.Slits(spacing_m=1e-3, width_m=0.05e-3, distance_m=0.5)
    assert corner.distance_m > x.slits_figures(corner, 400.0).near_m
    assert round(worst(corner, 400.0), 3) == 0.003


def test_the_pattern_is_the_two_slits_waves_added_point_by_point():
    """Huygens, summed here: each slit cut into 400 strips, each a wave with
    its own path to the point on the wall, added as phasors and squared."""
    import cmath

    slits = x.Slits(spacing_m=0.3e-3, width_m=0.08e-3, distance_m=1.5)
    nm = 532.0

    def summed(y: float, both: bool) -> float:
        s = y / math.hypot(y, slits.distance_m)
        k = 2 * math.pi / (nm * 1e-9)
        centres = (-slits.spacing_m / 2, slits.spacing_m / 2) if both else (-slits.spacing_m / 2,)
        n = 400
        field = sum(
            cmath.exp(1j * k * s * (c - slits.width_m / 2 + (j + 0.5) * slits.width_m / n))
            for c in centres
            for j in range(n)
        )
        return abs(field) ** 2 / (2 * n) ** 2

    for y in (0.0, 0.7e-3, 1.33e-3, 2.66e-3, 4.1e-3, 9.9e-3, 15e-3):
        assert x.slits_intensity(slits, nm, y) == pytest.approx(summed(y, True), abs=1e-5)
        assert x.slits_intensity(slits, nm, y, both=False) == pytest.approx(summed(y, False), abs=1e-5)


def test_light_plus_light_gives_dark_where_one_slit_alone_lights_the_wall():
    slits = x.Slits()
    for k in range(3):
        dark = x.slits_dark_m(slits, 650, k)
        assert x.slits_intensity(slits, 650, dark) < 1e-20
        # One slit alone lights each of them with at least 40 % of its own middle.
        assert 4 * x.slits_intensity(slits, 650, dark, both=False) > 0.4
        bright = x.slits_bright_m(slits, 650, k)
        # On a bright stripe the two add in step: four times one slit's light.
        assert x.slits_intensity(slits, 650, bright) == pytest.approx(4 * x.slits_intensity(slits, 650, bright, False))
    # The stripes λ·L/d apart, near the middle.
    assert x.slits_bright_m(slits, 650, 1) == pytest.approx(650e-9 * 2.0 / 0.25e-3, rel=1e-5)


def test_a_stripe_that_falls_on_one_slit_s_dark_goes_missing():
    for spacing, stripes in ((0.25e-3, 9), (0.225e-3, 9), (0.15e-3, 5)):
        slits = x.Slits(spacing_m=spacing)
        assert x.slits_figures(slits, 650).stripes == stripes
    slits = x.Slits()
    # d = 5·a: the fifth bright stripe lies on the single slit's first dark.
    assert x.slits_intensity(slits, 650, x.slits_bright_m(slits, 650, 5)) < 1e-20


def test_the_laser_is_its_colour_and_white_light_makes_a_white_middle_and_coloured_stripes():
    assert x.laser_colour(650)[0] == 1.0 and max(x.laser_colour(650)[1:]) <= 0
    assert x.laser_colour(532)[1] == 1.0 and x.laser_colour(532)[0] < 0
    slits = x.Slits()
    middle, red_dark = x.white_pattern(slits, [0.0, x.slits_dark_m(slits, 650, 0)])
    assert middle == pytest.approx((1.0, 1.0, 1.0))
    # Where red cancels, blue still shines: the first dark of red is blue.
    assert red_dark[0] == 0 and red_dark[2] > red_dark[1] > 0
    laser = x.laser_pattern(slits, 650, [0.0, x.slits_dark_m(slits, 650, 0)])
    assert laser[0] == pytest.approx((1.0, 0.0, 0.0)) and laser[1] == pytest.approx((0.0, 0.0, 0.0), abs=1e-12)
    assert max(x.laser_pattern(slits, 650, [0.0], both=False)[0]) < 0.6


def test_the_slits_refuse_what_they_cannot_be():
    with pytest.raises(ValueError, match="wide"):
        x.Slits(width_m=1e-3)
    with pytest.raises(ValueError, match="further apart"):
        x.Slits(spacing_m=0.04e-3)
    with pytest.raises(ValueError, match="wall"):
        x.Slits(distance_m=50)
    with pytest.raises(ValueError, match="visible"):
        x.slits_intensity(x.Slits(), 1000, 0.0)


# ── beats ────────────────────────────────────────────────────────────────────


def test_a_gram_on_the_prong_a_third_up_makes_a_beat_every_one_and_a_quarter_seconds():
    figures = x.beats_figures(x.Fork(), x.Rider())
    assert round(figures.detuned_hz, 2) == 439.18 and round(figures.beat_hz, 2) == 0.82
    assert figures.beat_s is not None and round(figures.beat_s, 2) == 1.22
    assert round(figures.cents, 1) == 3.2
    # While the sound falls to a hundredth (6 s · ln 100 = 27.6 s): 23 beats.
    assert round(figures.beats_heard) == 23
    assert (x.Fork().frequency_hz, x.Fork().prong_kg, x.Fork().decay_s) == (440.0, 0.020, 6.0)
    assert (x.Rider().mass_kg, x.Rider().position) == (0.001, 0.3)
    # The same gram at the tip: 38 Hz down.
    assert round(x.Fork().frequency_hz - x.fork_frequency_hz(x.Fork(), x.Rider(position=1.0))) == 38


def test_the_prong_swings_in_a_clamped_beam_s_first_mode_and_weighs_a_quarter_at_its_tip():
    assert abs(1 + math.cos(x.MODE_ROOT) * math.cosh(x.MODE_ROOT)) < 1e-12
    assert round(x.MODE_ROOT, 3) == 1.875
    assert x.prong_mode_shape(0.0) == 0 and x.prong_mode_shape(1.0) == pytest.approx(1.0)
    n = 4000
    quarter = sum((1 if k in (0, n) else 4 if k % 2 else 2) * x.prong_mode_shape(k / n) ** 2 for k in range(n + 1)) / (
        3 * n
    )
    assert quarter == pytest.approx(0.25, abs=1e-12)


def test_rayleigh_s_rider_is_a_hair_above_the_exact_beam_with_a_mass_at_its_tip():
    """The exact frequency equation of a clamped beam with a mass ``μ·m_prong``
    at its end, ``1 + cos x·cosh x + μ·x·(cos x·sinh x − sin x·cosh x) = 0``,
    solved here by bisection."""
    fork = x.Fork()

    def exact(mu: float) -> float:
        def g(z: float) -> float:
            return 1 + math.cos(z) * math.cosh(z) + mu * z * (math.cos(z) * math.sinh(z) - math.sin(z) * math.cosh(z))

        lo, hi = 1.0, x.MODE_ROOT
        for _ in range(200):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if g(lo) * g(mid) > 0 else (lo, mid)
        return fork.frequency_hz * (lo / x.MODE_ROOT) ** 2

    for grams, bound in ((1, 0.001), (5, 0.004)):
        rayleigh = x.fork_frequency_hz(fork, x.Rider(mass_kg=grams / 1000, position=1.0))
        assert 0 < rayleigh / exact(grams / 1000 / fork.prong_kg) - 1 < bound


def test_the_sum_is_the_mean_tone_swelling_and_fading_at_the_difference():
    f1, f2, tau = 440.0, 437.5, 6.0
    for k in range(200):
        t = k * 0.0137
        mean = math.sin(math.pi * (f1 + f2) * t)
        assert x.beats_sound(f1, f2, tau, t) == pytest.approx(
            math.exp(-t / tau) * math.cos(math.pi * (f1 - f2) * t) * mean, abs=1e-12
        )
        assert abs(x.beats_sound(f1, f2, tau, t)) <= x.beats_loudness(f1, f2, tau, t) + 1e-15
    # The loudness peaks once a beat: 2.5 beats a second, over 4 s ten silences.
    ts = [k * 1e-3 for k in range(4001)]
    quiet = [t for a, t, b in zip(ts, ts[1:], ts[2:], strict=False) if x.beats_loudness(f1, f2, tau, t) < 1e-3]
    assert len({round(t * 2.5 - 0.5) for t in quiet}) == 10


def test_a_rider_at_the_root_or_of_no_mass_leaves_the_fork_in_tune():
    fork = x.Fork()
    assert x.fork_frequency_hz(fork, x.Rider(position=0.0)) == fork.frequency_hz
    tuned = x.beats_figures(fork, x.Rider(mass_kg=0.0))
    assert tuned.beat_hz == 0 and tuned.beat_s is None and tuned.beats_heard == 0
    # Further out, more: the pitch falls all the way along the prong.
    pitches = [x.fork_frequency_hz(fork, x.Rider(position=p / 10)) for p in range(11)]
    assert pitches == sorted(pitches, reverse=True)


def test_the_forks_refuse_what_they_cannot_be():
    with pytest.raises(ValueError, match="sounds"):
        x.Fork(frequency_hz=50)
    with pytest.raises(ValueError, match="prong"):
        x.Fork(prong_kg=5)
    with pytest.raises(ValueError, match="rings"):
        x.Fork(decay_s=0.1)
    with pytest.raises(ValueError, match="rider weighs"):
        x.Rider(mass_kg=0.01)
    with pytest.raises(ValueError, match="root to its tip"):
        x.Rider(position=1.5)
