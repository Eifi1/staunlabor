"""The bent electron beam's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the assumed
tube and coils, the electrons' speed and how little relativity changes, the
field per ampere and how it falls along the axis, the circle at the page's
setting and at the slider's ends, the largest circle that closes, the time once
round, the turned gun's helix, the magnet and which way it bends the beam, the
path's steps and where it ends, the speed kept, and the checks' figures.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import beam as beam_checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import beam

pytestmark = pytest.mark.unit

TUBE = beam.Tube()
MAGNET = beam.Magnet()
#: The page's sliders: the voltage and the current at their ends.
VOLTS = (100.0, 300.0)
AMPS = (0.0, 2.5)


def test_the_page_s_tube_has_two_coils_of_130_turns_15_cm_round_a_bulb_16_cm_across_its_gun_5_cm_low():
    assert (TUBE.voltage_v, TUBE.current_a, TUBE.tilt_deg) == (200.0, 1.5, 0.0)
    assert (TUBE.turns, TUBE.coil_radius_m, TUBE.bulb_radius_m, TUBE.gun_drop_m) == (130, 0.15, 0.08, 0.05)
    assert (MAGNET.x_m, MAGNET.y_m, MAGNET.gap_m, MAGNET.moment_a_m2, MAGNET.length_m) == (0.02, -0.05, 0.01, 6.0, 0.06)
    assert MAGNET.north_in


def test_the_constants_are_codata_2022_s_and_their_quotient_is_its_e_over_m():
    assert (beam.ELEMENTARY_CHARGE_C, beam.ELECTRON_MASS_KG) == (1.602176634e-19, 9.1093837139e-31)
    assert (beam.MU0, beam.LIGHT_M_S) == (1.25663706127e-6, 299792458.0)
    assert pytest.approx(1.75882000838e11, rel=1e-11) == beam.CHARGE_TO_MASS
    # 4π·10⁻⁷ is no longer μ₀ exactly: 1.3·10⁻¹⁰ apart.
    assert round(abs(beam.MU0 / (4 * math.pi * 1e-7) - 1) * 1e10, 1) == 1.3


def test_at_200_v_the_electrons_fly_8388_km_s_2_8_percent_of_light_s_speed():
    assert round(beam.speed_m_s(200.0) / 1000) == 8388
    assert round(beam.light_share(200.0) * 100, 1) == 2.8
    assert beam.speed_m_s(200.0) == pytest.approx(math.sqrt(2 * beam.CHARGE_TO_MASS * 200.0), rel=1e-15)


def test_relativity_would_make_the_circle_0_01_percent_larger_at_200_v_and_0_015_at_300():
    assert round(beam.relativistic_excess(200.0) * 100, 2) == 0.01
    assert round(beam.relativistic_excess(300.0) * 100, 3) == 0.015
    # The momentum's own ratio, worked out the long way.
    e = 300.0 * beam.ELEMENTARY_CHARGE_C
    mc2 = beam.ELECTRON_MASS_KG * beam.LIGHT_M_S**2
    assert beam.relativistic_excess(300.0) == pytest.approx(math.sqrt(1 + e / (2 * mc2)) - 1, rel=1e-9)


def test_the_coils_make_0_779_mt_an_ampere_1_169_mt_at_the_page_s_1_5_a():
    f = beam.figures(TUBE)
    assert round(f.field_per_a_t * 1000, 3) == 0.779
    assert round(f.field_t * 1000, 3) == 1.169
    assert beam.coil_field_t(replace(TUBE, current_a=0.0)) == 0.0
    # The two loops added up are Helmholtz's closed form.
    closed = (4 / 5) ** 1.5 * beam.MU0 * 130 * 1.5 / 0.15
    assert f.field_t == pytest.approx(closed, rel=1e-14)


def test_along_the_axis_the_field_is_2_5_percent_weaker_6_cm_out_and_5_4_at_the_coils_planes():
    middle = beam.coil_field_t(TUBE)
    assert round((1 - beam.axis_field_t(TUBE, 0.06) / middle) * 100, 1) == 2.5
    assert round((1 - beam.axis_field_t(TUBE, 0.075) / middle) * 100, 1) == 5.4
    # Wikipedia's "about 7 %" is the x⁴ term alone, 144/125·(1/2)⁴ = 7.2 %.
    assert round(144 / 125 / 16 * 100, 1) == 7.2
    # Symmetric, and flat to the fourth order: x² has no term.
    assert beam.axis_field_t(TUBE, -0.03) == pytest.approx(beam.axis_field_t(TUBE, 0.03), rel=1e-15)
    small = 1 - beam.axis_field_t(TUBE, 0.0015) / middle
    assert 0 < small < 1e-7


def test_at_200_v_and_1_5_a_the_circle_is_4_08_cm_round_8_2_cm_across():
    f = beam.figures(TUBE)
    assert f.radius_m is not None
    assert round(f.radius_m * 100, 2) == 4.08
    assert round(f.radius_m * 200, 1) == 8.2
    assert f.closes


def test_at_100_v_the_circle_is_5_8_cm_across_at_300_v_10_0_cm_four_times_the_voltage_twice_the_circle():
    field = beam.coil_field_t(TUBE)
    assert round(beam.radius_m(100.0, field) * 200, 1) == 5.8
    assert round(beam.radius_m(300.0, field) * 200, 1) == 10.0
    assert beam.radius_m(400.0, field) == pytest.approx(2 * beam.radius_m(100.0, field), rel=1e-14)
    assert beam.radius_m(200.0, 2 * field) == pytest.approx(beam.radius_m(200.0, field) / 2, rel=1e-14)


def test_once_round_takes_30_6_ns_at_1_5_a_whatever_the_voltage():
    for volts in VOLTS:
        f = beam.figures(replace(TUBE, voltage_v=volts))
        assert f.period_s is not None
        assert round(f.period_s * 1e9, 1) == 30.6
    # The circumference over the speed is the same time.
    field = beam.coil_field_t(TUBE)
    for volts in VOLTS:
        assert 2 * math.pi * beam.radius_m(volts, field) / beam.speed_m_s(volts) == pytest.approx(
            beam.period_s(field), rel=1e-14
        )


def test_the_largest_circle_that_closes_is_13_cm_across_at_1_a_it_strikes_the_glass_from_230_v():
    # The circle's middle r above the gun, 5 cm below the bulb's middle:
    # its top reaches the glass, 8 cm up, at 2r − 5 cm = 8 cm.
    assert round((TUBE.bulb_radius_m + TUBE.gun_drop_m) * 100) == 13
    one_amp = replace(TUBE, current_a=1.0)
    assert beam.closes(replace(one_amp, voltage_v=225.0))
    assert not beam.closes(replace(one_amp, voltage_v=230.0))
    # Every voltage the slider has closes at 1.5 A; none at half an ampere.
    for volts in VOLTS:
        assert beam.closes(replace(TUBE, voltage_v=volts))
        assert not beam.closes(replace(TUBE, voltage_v=volts, current_a=0.5))
    assert not beam.closes(replace(TUBE, current_a=0.0))


def test_the_gun_turned_10_degrees_makes_a_helix_4_02_cm_round_advancing_4_45_cm_a_turn():
    h = beam.helix(replace(TUBE, tilt_deg=10.0))
    assert round(h.radius_m * 100, 2) == 4.02
    assert round(h.pitch_m * 100, 2) == 4.45
    flat = beam.helix(TUBE)
    assert flat.pitch_m == 0.0
    assert flat.radius_m == pytest.approx(beam.figures(TUBE).radius_m, rel=1e-15)


def test_with_the_coils_off_there_is_no_circle_and_the_beam_flies_straight_to_the_glass():
    off = replace(TUBE, current_a=0.0)
    f = beam.figures(off)
    assert (f.radius_m, f.period_s, f.helix_radius_m, f.pitch_m, f.closes) == (None, None, None, None, False)
    path = beam.trace(off)
    assert path.end == "glass"
    assert set(path.y_m) == {-0.05} and set(path.z_m) == {0.0}
    # It meets the glass where the straight line through the gun's hole does.
    assert path.x_m[-1] == pytest.approx(math.sqrt(0.08**2 - 0.05**2), rel=1e-12)
    assert math.hypot(path.x_m[-1], path.y_m[-1]) == pytest.approx(0.08, rel=1e-12)
    # 2 mm steps where there is no field to turn it.
    assert len(path.x_m) == math.ceil(path.x_m[-1] / beam.STEP_M) + 1


def test_the_page_s_circle_takes_240_steps_a_turn_and_runs_into_the_gun_s_back_after_220():
    path = beam.trace(TUBE)
    assert path.end == "gun"
    assert len(path.x_m) - 1 == 220
    # Its top is the 120th step, the radius's double above the gun's hole.
    top = max(range(len(path.y_m)), key=lambda i: path.y_m[i])
    assert top == 120
    r = beam.figures(TUBE).radius_m
    assert r is not None
    assert path.y_m[top] - path.y_m[0] == pytest.approx(2 * r, rel=1e-9)
    assert path.x_m[60] == pytest.approx(r, rel=1e-9)
    # A flat circle stays in the coils' plane.
    assert set(path.z_m) == {0.0}


def test_a_beam_whose_circle_would_not_fit_ends_at_the_glass_on_the_glass():
    wide = replace(TUBE, voltage_v=300.0, current_a=1.0)
    path = beam.trace(wide)
    assert path.end == "glass"
    end = (path.x_m[-1], path.y_m[-1], path.z_m[-1])
    assert math.sqrt(sum(c * c for c in end)) == pytest.approx(0.08, rel=1e-12)
    # Inside the bulb all the way.
    assert all(math.hypot(x, y) < 0.08 for x, y in zip(path.x_m[:-1], path.y_m[:-1], strict=True))


def test_the_turned_beam_runs_out_along_the_coils_axis_one_pitch_a_turn_to_the_glass():
    turned = replace(TUBE, tilt_deg=10.0)
    path = beam.trace(turned)
    assert path.end == "glass"
    h = beam.helix(turned)
    assert path.z_m[240] - path.z_m[0] == pytest.approx(h.pitch_m, rel=1e-9)
    # Barely turned, the helix is too tight to pass the gun: it runs into it.
    assert beam.trace(replace(TUBE, tilt_deg=1.0)).end == "gun"
    # Turned all the way, the beam flies along the field, straight to the glass.
    along = beam.trace(replace(TUBE, tilt_deg=90.0))
    assert along.end == "glass"
    assert max(abs(x) for x in along.x_m) < 1e-15
    assert along.z_m[-1] == pytest.approx(math.sqrt(0.08**2 - 0.05**2), rel=1e-12)


def test_the_magnet_s_north_pole_to_the_glass_bends_the_beam_down_its_south_pole_up():
    off = replace(TUBE, current_a=0.0)
    north = beam.trace(off, MAGNET)
    south = beam.trace(off, replace(MAGNET, north_in=False))
    assert north.end == south.end == "glass"
    assert north.y_m[-1] < -0.05 - 0.01
    assert south.y_m[-1] > -0.05 + 0.05
    # Far off, it hardly bends it at all.
    far = beam.trace(off, replace(MAGNET, gap_m=0.3))
    assert abs(far.y_m[-1] + 0.05) < 1e-3


def test_under_the_magnet_in_the_beam_s_plane_its_field_is_1_49_mt_into_the_glass():
    at = beam.poles(TUBE, MAGNET)
    bx, by, bz = beam.magnet_field_t(at, MAGNET.x_m, MAGNET.y_m, 0.0)
    assert round(-bz * 1000, 2) == 1.49
    # More than the coils' 1.169 mT.
    assert -bz > beam.coil_field_t(TUBE)
    assert abs(bx) < 1e-18 and abs(by) < 1e-18
    # Turned round, the same the other way.
    flipped = beam.poles(TUBE, replace(MAGNET, north_in=False))
    assert beam.magnet_field_t(flipped, MAGNET.x_m, MAGNET.y_m, 0.0)[2] == pytest.approx(-bz, rel=1e-15)
    # Its near pole is the gap in front of the glass, its far one 6 cm beyond.
    glass = math.sqrt(0.08**2 - 0.02**2 - 0.05**2)
    assert at.near[2] == pytest.approx(glass + 0.01, rel=1e-15)
    assert at.far[2] - at.near[2] == pytest.approx(0.06, rel=1e-12)
    assert at.strength_a_m == pytest.approx(100.0, rel=1e-15)


def test_with_the_coils_on_the_north_pole_works_against_them_the_south_pole_with_them():
    with_north = beam.trace(TUBE, MAGNET)
    with_south = beam.trace(TUBE, replace(MAGNET, north_in=False))
    alone = beam.trace(TUBE)
    # The north pole's field cancels the coils' under it: the beam runs nearly
    # straight to the glass; the south pole's adds: it curls tighter.
    assert with_north.length_m < alone.length_m
    assert with_north.end == "glass" and with_south.end == "glass"
    assert max(with_south.y_m) < max(alone.y_m)


def test_two_poles_30_cm_off_the_glass_are_the_dipole_to_1_2_percent():
    far = replace(MAGNET, gap_m=0.3)
    at = beam.poles(TUBE, far)
    middle = (at.near[0], at.near[1], (at.near[2] + at.far[2]) / 2)
    hole = (0.0, -0.05, 0.0)
    poles_b = beam.magnet_field_t(at, *hole)
    dipole_b = beam.dipole_field_t((0.0, 0.0, -6.0), *(h - m for h, m in zip(hole, middle, strict=True)))
    ratio = math.hypot(*poles_b) / math.hypot(*dipole_b)
    assert round((ratio - 1) * 100, 1) == 1.2
    # Farther still, closer still.
    at_far = beam.poles(TUBE, replace(far, length_m=0.01))
    near_b = beam.magnet_field_t(at_far, *hole)
    mid = (at_far.near[0], at_far.near[1], (at_far.near[2] + at_far.far[2]) / 2)
    exact = beam.dipole_field_t((0.0, 0.0, -6.0), *(h - m for h, m in zip(hole, mid, strict=True)))
    assert math.hypot(*near_b) / math.hypot(*exact) - 1 < 1e-3


def test_the_magnetic_force_does_no_work_every_path_the_page_draws_keeps_its_speed_to_1e_8():
    tubes = [
        TUBE,
        replace(TUBE, tilt_deg=3.0),
        replace(TUBE, voltage_v=300.0, current_a=2.5),
        replace(TUBE, current_a=0.0),
    ]
    magnets = [None, MAGNET, replace(MAGNET, north_in=False), replace(MAGNET, x_m=-0.03, y_m=0.02, gap_m=0.002)]
    for tube in tubes:
        for magnet in magnets:
            assert abs(beam.trace(tube, magnet).speed_share - 1) < 1e-8


def test_a_beam_caught_by_the_magnet_ends_after_the_most_steps():
    # A magnet far stronger than the page's, 2 mm off the glass over the
    # beam's far end: the electron spirals in its field and never reaches
    # the glass.
    strong = beam.Magnet(x_m=0.05, y_m=-0.05, gap_m=0.002, moment_a_m2=50.0)
    caught = beam.trace(replace(TUBE, voltage_v=100.0), strong)
    assert caught.end == "steps"
    assert len(caught.x_m) == beam.MOST_STEPS + 1
    assert all(math.hypot(x, y) < 0.08 for x, y in zip(caught.x_m, caught.y_m, strict=True))
    assert set(beam.ENDS) == {"glass", "gun", "steps"}


def test_the_gun_shoots_right_from_5_cm_below_the_middle_turned_towards_the_reader():
    hole, way = beam.gun(replace(TUBE, tilt_deg=30.0))
    assert hole == (0.0, -0.05, 0.0)
    assert way == pytest.approx((math.cos(math.radians(30)), 0.0, 0.5), rel=1e-15)


def test_the_engine_refuses_what_no_tube_and_no_magnet_can_be():
    bad = [
        {"voltage_v": 5.0},
        {"voltage_v": 2000.0},
        {"current_a": -0.1},
        {"current_a": 3.1},
        {"tilt_deg": -1.0},
        {"tilt_deg": 91.0},
        {"turns": 0},
        {"turns": 1.5},
        {"coil_radius_m": 0.01},
        {"bulb_radius_m": 0.2},
        {"gun_drop_m": 0.07},
    ]
    for change in bad:
        with pytest.raises(ValueError):
            beam.Tube(**change)  # type: ignore[arg-type]
    for change in ({"gap_m": 0.001}, {"gap_m": 0.5}, {"moment_a_m2": 0.0}, {"length_m": 0.5}):
        with pytest.raises(ValueError):
            beam.Magnet(**change)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="in front of the bulb"):
        beam.poles(TUBE, beam.Magnet(x_m=0.08, y_m=0.01))
    with pytest.raises(ValueError, match="needs a field"):
        beam.radius_m(200.0, 0.0)
    with pytest.raises(ValueError, match="needs a field"):
        beam.period_s(-1e-3)
    with pytest.raises(ValueError, match="more than nothing"):
        beam.speed_m_s(0.0)
    with pytest.raises(ValueError, match="more than nothing"):
        beam.relativistic_excess(-1.0)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("beam")}
    assert set(found) == {c.key for c in beam_checks.CASES}
    assert len(found) == 6
    assert all(r.deviation <= r.tolerance for r in found.values())
    # The traced circle gives back CODATA's 1.758 820 01·10¹¹ C/kg.
    assert round(found["charge_to_mass"].measured / 1e11, 8) == 1.75882001
    assert round(found["helmholtz"].measured, 4) == 1.5586
    assert round(found["radius"].measured, 2) == 4.33
    assert round(found["pitch"].measured, 2) == 4.45
    assert round(found["dipole"].measured, 1) == 20.5 and round(found["dipole"].expected, 1) == 20.3
    assert round(found["dipole"].deviation * 100, 1) == 1.2
    # The far magnet's middle is 39 cm from the gun's hole.
    at = beam.poles(TUBE, replace(MAGNET, gap_m=0.3))
    middle = (at.near[2] + at.far[2]) / 2
    assert round(math.hypot(at.near[0], at.near[1] + 0.05, middle) * 100) == 39
    assert found["charge_to_mass"].expected == 1.75882000838e11
    assert round(found["charge_to_mass"].deviation * 1e10, 1) == 2.7
    assert round(found["no_work"].deviation * 1e9, 1) == 1.5
    assert round(found["helmholtz"].deviation * 1e10, 1) == 1.3
    assert round(beam.coil_field_t(replace(TUBE, current_a=1.0)) * 1000, 3) == 0.779
    assert found["no_work"].deviation < 1e-8
    assert {r.derived for r in found.values() if r.key in ("radius", "pitch")} == {True}
