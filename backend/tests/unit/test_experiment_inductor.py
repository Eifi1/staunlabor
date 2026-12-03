"""Current from the Earth's field: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the field at
Winterthur and its parts, the assumed coil and meter, the part of the field
each axle's coil cuts and the peak voltage it gives, the current, the needle's
swing and its lag, the speed with the widest swing and the two speeds that
swing alike, the field's brake on the crank and the power the hand gives, the
inductance left out, the axle along the field and the dip, and the checks'
figures. Besides: the voltage is the flux's change, the brake pays for the
heat, the stepped needle settles on the steady swing, and the refusals.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import inductor as inductor_checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import inductor

pytestmark = pytest.mark.unit

COIL = inductor.Coil()
METER = inductor.Meter()
UPRIGHT = inductor.preset("vertical")
NORTH_SOUTH = inductor.preset("north_south")
EAST_WEST = inductor.preset("east_west")
ALONG = inductor.preset("field")


def _figures(axle: inductor.Axle, turns_per_s: float = 1.0) -> inductor.InductorFigures:
    return inductor.figures(COIL, METER, axle, turns_per_s)


def test_the_field_at_winterthur_is_the_world_magnetic_model_s_for_2026_12_03():
    nt = (inductor.FIELD_NORTH_T * 1e9, inductor.FIELD_EAST_T * 1e9, inductor.FIELD_DOWN_T * 1e9)
    assert nt == pytest.approx((21464, 1390, 43412), abs=1e-9)
    # 48.4 µT in all, 21.5 µT of it level, 43.4 µT down, 1.4 µT east.
    assert round(inductor.total_t() * 1e6, 1) == 48.4
    assert round(inductor.horizontal_t() * 1e6, 1) == 21.5
    assert round(inductor.FIELD_DOWN_T * 1e6, 1) == 43.4
    assert round(inductor.FIELD_EAST_T * 1e6, 1) == 1.4
    # The calculator's own rounded figures, from the rounded parts.
    assert inductor.total_t() * 1e9 == pytest.approx(48449, abs=1)
    assert inductor.horizontal_t() * 1e9 == pytest.approx(21509, abs=0.5)


def test_the_field_dips_63_6_degrees_below_the_horizontal_and_a_compass_points_3_7_degrees_east():
    assert round(inductor.inclination_deg(), 1) == 63.6
    assert round(inductor.declination_deg(), 1) == 3.7
    assert inductor.inclination_deg() == pytest.approx(63.644, abs=1e-3)
    assert inductor.declination_deg() == pytest.approx(3.706, abs=1e-3)


def test_the_page_s_coil_has_300_turns_of_1_mm_wire_a_metre_across_236_square_metres_of_turns():
    assert (COIL.turns, COIL.diameter_m, COIL.wire_diameter_m) == (300, 1.0, 0.001)
    assert round(inductor.area_m2(COIL), 3) == 0.785
    assert round(COIL.turns * inductor.area_m2(COIL)) == 236


def test_its_wire_is_20_2_ohm_with_the_meter_s_40_the_loop_is_60_2():
    assert inductor.COPPER_OHM_M == 1.68e-8
    assert inductor.coil_resistance_ohm(COIL) == pytest.approx(20.16, rel=1e-12)
    assert round(inductor.coil_resistance_ohm(COIL), 1) == 20.2
    assert METER.resistance_ohm == 40.0
    assert round(inductor.resistance_ohm(COIL, METER), 1) == 60.2


def test_the_meter_reads_1_ma_either_side_its_needle_swings_once_a_second_damped_at_0_7():
    assert (METER.full_scale_a, METER.period_s, METER.damping) == (1e-3, 1.0, 0.7)


def test_the_axle_s_frame_is_three_right_angles_and_its_quarter_turn_is_the_axle_times_the_level_across():
    for axle in (UPRIGHT, NORTH_SOUTH, EAST_WEST, ALONG, inductor.Axle(azimuth_deg=-133.0, dip_deg=-21.0)):
        u, a, b = inductor.frame(axle)
        vectors = (u, a, b)
        for i, p in enumerate(vectors):
            assert sum(c * c for c in p) == pytest.approx(1.0, abs=1e-15)
            for q in vectors[i + 1 :]:
                assert sum(x * y for x, y in zip(p, q, strict=True)) == pytest.approx(0.0, abs=1e-15)
        assert a[2] == 0.0, "â lies level"
        along, ba, bb = inductor.parts_t(axle)
        assert math.sqrt(along**2 + ba**2 + bb**2) == pytest.approx(inductor.total_t(), rel=1e-14)


def test_an_upright_axle_cuts_the_level_21_5_ut_north_south_the_43_4_down_east_west_48_4_nearly_all():
    assert inductor.across_t(UPRIGHT) == pytest.approx(inductor.horizontal_t(), rel=1e-14)
    assert inductor.across_t(NORTH_SOUTH) == pytest.approx(math.hypot(inductor.FIELD_EAST_T, inductor.FIELD_DOWN_T))
    assert inductor.across_t(EAST_WEST) == pytest.approx(math.hypot(inductor.FIELD_NORTH_T, inductor.FIELD_DOWN_T))
    assert [round(inductor.across_t(a) * 1e6, 1) for a in (UPRIGHT, NORTH_SOUTH, EAST_WEST)] == [21.5, 43.4, 48.4]
    # East–west leaves out only the 1.4 µT east: 99.96 % of the field.
    assert round(inductor.across_t(EAST_WEST) / inductor.total_t() * 100, 2) == 99.96


def test_at_a_turn_a_second_the_peak_voltage_is_31_8_mv_upright_64_3_north_south_71_7_east_west():
    peaks = [_figures(a).peak_voltage_v * 1000 for a in (UPRIGHT, NORTH_SOUTH, EAST_WEST)]
    assert [round(p, 1) for p in peaks] == [31.8, 64.3, 71.7]
    for axle in (UPRIGHT, NORTH_SOUTH, EAST_WEST):
        f = _figures(axle)
        assert f.peak_voltage_v == pytest.approx(COIL.turns * f.area_m2 * f.across_t * 2 * math.pi, rel=1e-14)


def test_east_west_at_a_turn_a_second_drives_1_19_ma_through_the_meter():
    assert round(_figures(EAST_WEST).peak_current_a * 1000, 2) == 1.19


def test_along_the_field_the_coil_cuts_nothing_and_the_needle_stays_still():
    assert (ALONG.azimuth_deg, ALONG.dip_deg) == (inductor.declination_deg(), inductor.inclination_deg())
    assert inductor.across_t(ALONG) < 1e-20
    f = _figures(ALONG, 2.0)
    assert f.peak_voltage_v < 1e-15
    assert max(abs(s) for s in inductor.run(COIL, METER, ALONG, 2.0, 3.0).needle) < 1e-12


def test_the_voltage_is_the_flux_s_change_at_any_angle_and_any_rate():
    for axle in (UPRIGHT, NORTH_SOUTH, EAST_WEST, inductor.Axle(azimuth_deg=40.0, dip_deg=-30.0)):
        for theta in (0.0, 0.7, 2.0, 4.4, -1.3):
            h = 1e-6
            change = (inductor.flux_wb(COIL, axle, theta + h) - inductor.flux_wb(COIL, axle, theta - h)) / (2 * h)
            for rate in (2 * math.pi, -3.0):
                assert inductor.voltage_v(COIL, axle, theta, rate) == pytest.approx(-change * rate, rel=1e-8, abs=1e-10)


def test_a_steady_turn_gives_the_generator_s_sine_peaking_at_n_a_b_omega():
    rate = 2 * math.pi * 1.5
    f = _figures(EAST_WEST, 1.5)
    _, ba, bb = inductor.parts_t(EAST_WEST)
    phase = math.atan2(-bb, ba)
    for t in (0.0, 0.1, 0.37, 0.5):
        u = inductor.voltage_v(COIL, EAST_WEST, rate * t, rate)
        assert u == pytest.approx(f.peak_voltage_v * math.sin(rate * t + phase), rel=1e-12, abs=1e-15)


def test_the_needle_swings_85_percent_at_a_turn_a_second_east_west_a_quarter_turn_behind_the_current():
    f = _figures(EAST_WEST)
    assert round(f.swing * 100) == 85
    assert f.needle_lag_deg == pytest.approx(90.0, abs=1e-12)
    # Upright 38 %, north–south 76 %.
    assert [round(_figures(a).swing * 100) for a in (UPRIGHT, NORTH_SOUTH)] == [38, 76]


def test_the_widest_swing_is_at_the_needle_s_own_rate_once_a_second_half_and_twice_that_swing_alike_at_58_percent():
    best = _figures(EAST_WEST)
    assert best.best_turns_per_s == 1.0
    assert best.best_swing == pytest.approx(best.swing, rel=1e-14)
    assert best.best_swing == pytest.approx(best.peak_current_a / METER.full_scale_a / (2 * METER.damping), rel=1e-14)
    for f in (0.3, 0.6, 0.95, 1.05, 1.7, 3.0, 4.0):
        assert _figures(EAST_WEST, f).swing < best.swing
    half, double = _figures(EAST_WEST, 0.5), _figures(EAST_WEST, 2.0)
    assert half.swing == pytest.approx(double.swing, rel=1e-14)
    assert round(half.swing * 100) == 58
    # Four turns a second: four times the voltage, and the needle swings 30 %.
    four = _figures(EAST_WEST, 4.0)
    assert four.peak_voltage_v == pytest.approx(4 * best.peak_voltage_v, rel=1e-14)
    assert round(four.swing * 100) == 30


def test_stepped_frame_by_frame_the_needle_settles_on_the_steady_swing_and_its_lag():
    for turns_per_s in (0.5, 1.0, 2.0):
        r = inductor.run(COIL, METER, EAST_WEST, turns_per_s, 20.0)
        s, v = r.last
        omega = 2 * math.pi * turns_per_s
        assert math.hypot(s, v / omega) == pytest.approx(_figures(EAST_WEST, turns_per_s).swing, rel=1e-9)
    # At the needle's own rate it lags the current by a quarter turn: when the
    # current peaks, the needle passes zero.
    r = inductor.run(COIL, METER, EAST_WEST, 1.0, 20.0)
    peak = max(range(len(r.voltage_v) - 60, len(r.voltage_v)), key=lambda k: r.voltage_v[k])
    assert abs(r.needle[peak]) < 0.06


def test_a_hand_s_uneven_frames_and_a_steady_turn_are_the_same_arithmetic():
    steady = inductor.run(COIL, METER, UPRIGHT, 1.0, 1.0)
    needle = inductor.AT_REST
    rate = 2 * math.pi
    for k in range(60):
        needle = inductor.step(
            COIL,
            METER,
            UPRIGHT,
            needle,
            rate * (k * inductor.FRAME_S),
            rate * ((k + 1) * inductor.FRAME_S),
            inductor.FRAME_S,
        )
    assert needle == steady.last
    # A frame of no time leaves the needle as it was.
    assert inductor.step(COIL, METER, UPRIGHT, (0.3, -1.0), 1.0, 2.0, 0.0) == (0.3, -1.0)


def test_held_still_the_needle_comes_back_to_zero_and_turned_backwards_it_swings_as_wide():
    needle = (0.5, 0.0)
    for _ in range(600):
        needle = inductor.step(COIL, METER, EAST_WEST, needle, 1.0, 1.0, inductor.FRAME_S)
    assert abs(needle[0]) < 1e-6
    # Backwards, each angle gives the voltage the other way round, and the
    # needle swings as wide.
    backwards = inductor.run(COIL, METER, EAST_WEST, 1.0, 20.0, backwards=True)
    for k in (30, 70, 115):
        theta = backwards.theta_rad[k]
        assert backwards.voltage_v[k] == pytest.approx(-inductor.voltage_v(COIL, EAST_WEST, theta, 2 * math.pi))
    s, v = backwards.last
    assert math.hypot(s, v / (2 * math.pi)) == pytest.approx(_figures(EAST_WEST).swing, rel=1e-9)


def test_the_field_brakes_the_crank_with_13_6_micro_newton_metres_and_the_hand_gives_43_microwatts():
    f = _figures(EAST_WEST)
    assert round(f.brake_n_m * 1e6, 1) == 13.6
    assert round(f.power_w * 1e6) == 43
    # The brake always opposes the turn and takes exactly the wire's heat.
    rate = 2 * math.pi
    for theta in (0.2, 1.0, 2.5, 4.0, 5.9):
        brake = inductor.brake_n_m(COIL, METER, EAST_WEST, theta, rate)
        i = inductor.current_a(COIL, METER, EAST_WEST, theta, rate)
        assert brake * rate == pytest.approx(-(i**2) * inductor.resistance_ohm(COIL, METER), rel=1e-12)
        assert brake <= 0
    peak = max(-inductor.brake_n_m(COIL, METER, EAST_WEST, k * 2 * math.pi / 3600, rate) for k in range(3600))
    assert peak == pytest.approx(f.brake_n_m, rel=1e-5)


def test_left_out_the_coil_s_own_0_24_h_would_hold_the_current_back_1_4_degrees_at_a_turn_a_second():
    f = _figures(EAST_WEST)
    assert round(f.inductance_h, 2) == 0.24
    assert round(f.lag_deg, 1) == 1.4
    bundle = 0.001 * math.sqrt(300 / math.pi)
    assert f.inductance_h == pytest.approx(300**2 * 4e-7 * math.pi * 0.5 * (math.log(4 / bundle) - 1.75), rel=1e-14)


def test_in_the_compass_s_plane_the_axle_cuts_the_whole_field_tilted_26_4_degrees_up_and_nothing_at_the_dip():
    north = ALONG.azimuth_deg
    level = inductor.Axle(azimuth_deg=north, dip_deg=0.0)
    # Level in the compass's plane, only the down part crosses it.
    assert inductor.across_t(level) == pytest.approx(inductor.FIELD_DOWN_T, rel=1e-12)
    most = inductor.Axle(azimuth_deg=north, dip_deg=inductor.inclination_deg() - 90)
    assert round(most.dip_deg, 1) == -26.4
    assert inductor.across_t(most) == pytest.approx(inductor.total_t(), rel=1e-14)
    assert round(_figures(most).peak_voltage_v * 1000, 1) == 71.7
    for dip in (-80.0, -40.0, 0.0, 30.0, 60.0, 63.0, 64.0, 89.0):
        a = inductor.Axle(azimuth_deg=north, dip_deg=dip)
        expected = inductor.total_t() * abs(math.sin(math.radians(dip - inductor.inclination_deg())))
        assert inductor.across_t(a) == pytest.approx(expected, rel=1e-12, abs=1e-22)


def test_the_presets_are_the_page_s_four_axles():
    assert inductor.AXLES == ("vertical", "north_south", "east_west", "field")
    assert (UPRIGHT.azimuth_deg, UPRIGHT.dip_deg) == (0.0, 90.0)
    assert (NORTH_SOUTH.azimuth_deg, NORTH_SOUTH.dip_deg) == (0.0, 0.0)
    assert (EAST_WEST.azimuth_deg, EAST_WEST.dip_deg) == (90.0, 0.0)
    assert inductor.Axle() == UPRIGHT
    assert inductor.START_TURNS_PER_S == 1.0
    with pytest.raises(ValueError, match="no axle"):
        inductor.preset("sideways")  # type: ignore[arg-type]


def test_the_engine_refuses_what_no_coil_meter_axle_or_crank_can_be():
    for bad in (
        lambda: inductor.Coil(turns=0),
        lambda: inductor.Coil(diameter_m=0.01),
        lambda: inductor.Coil(wire_diameter_m=0.1),
        lambda: inductor.Meter(resistance_ohm=-1.0),
        lambda: inductor.Meter(full_scale_a=0.0),
        lambda: inductor.Meter(period_s=0.0),
        lambda: inductor.Meter(damping=0.0),
        lambda: inductor.Axle(azimuth_deg=400.0),
        lambda: inductor.Axle(dip_deg=91.0),
        lambda: inductor.figures(COIL, METER, UPRIGHT, -1.0),
        lambda: inductor.figures(COIL, METER, UPRIGHT, 21.0),
        lambda: inductor.run(COIL, METER, UPRIGHT, 1.0, 0.0),
        lambda: inductor.run(COIL, METER, UPRIGHT, 1.0, 61.0),
        lambda: inductor.run(COIL, METER, UPRIGHT, 25.0, 1.0),
        lambda: inductor.step(COIL, METER, UPRIGHT, inductor.AT_REST, 0.0, 1.0, -0.1),
    ):
        with pytest.raises(ValueError):
            bad()


def test_the_checks_figures_are_the_ones_their_words_state():
    by_key = {r.key: r for r in results("inductor")}
    assert list(by_key) == ["peak", "east_west", "dip", "needle", "energy"]
    for r in by_key.values():
        assert r.deviation <= r.tolerance, r.key
    # The upright axle: 31.84 mV by hand from the calculator's 21 509 nT, the
    # page 1.8·10⁻⁶ under it.
    assert round(by_key["peak"].expected, 2) == 31.84
    assert round(by_key["peak"].deviation * 1e6, 1) == 1.8
    assert round(by_key["east_west"].expected, 2) == 71.70
    # The dip: 63.644° by the calculator, 63.6434° where the page's needle stays still.
    assert round(by_key["dip"].measured, 4) == 63.6434
    assert round(by_key["needle"].expected, 4) == 0.8512
    assert by_key["needle"].deviation < 1e-10
    assert round(by_key["needle"].deviation * 1e11) == 2
    assert by_key["dip"].deviation < 1e-5
    # Ten turns at two a second: 0.854 mJ of heat, the hand's work the same.
    assert round(by_key["energy"].expected, 3) == 0.854
    assert by_key["energy"].deviation < 1e-15
    assert inductor_checks._loop_hand_ohm() == pytest.approx(inductor.resistance_ohm(COIL, METER), rel=1e-14)


def test_every_check_quotes_its_sources_and_the_needle_s_names_the_meter_and_the_oscillator():
    for case in inductor_checks.CASES:
        for source in case.sources:
            assert source.url.startswith("https://") and source.cite and source.quote
    needle = {c.key: c for c in inductor_checks.CASES}["needle"]
    assert [s.cite.split("“")[1].split("”")[0] for s in needle.sources] == [
        "Harmonic oscillator",
        "Galvanometer",
        "Electrical resistivity and conductivity",
    ]
