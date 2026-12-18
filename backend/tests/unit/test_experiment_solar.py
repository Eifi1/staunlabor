"""Solar cells in a row: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: PVEducation's
commercial cell (35 mA/cm², 10⁻¹² A/cm², 1.3 and 1000 Ω·cm², 25.85 mV) on
10 cm²; the lamp's 50 W, 36° and 30 %, one sun at 22.1 cm and 542 W/m² at
30 cm; a lit cell's 0.611 V and 189 mA there; the row on the motor at 186 mA,
1.29 V and 1301 rpm, 67 % of the row's best 358 mW; a quarter of one cell
covered 942 rpm, half 530 rpm, nine tenths standing, covered whole 17.5 mA and
the cell at −1.75 V, the half-covered cell taking 114 mW; the row's 111.9 mA
short-circuited; bypass diodes never below 1152 rpm; two cells covered with
diodes 212 rpm; the sun's 2334 rpm at 96 % of the best, a cell's 0.627 V,
350 mA, 0.757 and 16.6 %, half of silicon's 32 %; the motor's 50 mA, 144 W/m²
and 58.1 cm; the motor's line, a resistance of 4 Ω standing and 8 Ω turning;
the cell's equation met by both closed forms, W against its definition; and
the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import Source, cases, results
from staunlabor.domain.experiments import dc_machine, solar_figures
from staunlabor.domain.experiments import solar_cell as solar

pytestmark = pytest.mark.unit

NONE = (0.0, 0.0, 0.0, 0.0)


def _lamp(covers: tuple[float, ...] = NONE, bypass: bool = False, distance_m: float = 0.3) -> solar.SolarFigures:
    return solar_figures("lamp", distance_m, covers, bypass)


def _sun(covers: tuple[float, ...] = NONE, bypass: bool = False) -> solar.SolarFigures:
    return solar_figures("sun", 0.3, covers, bypass)


def _residual(light: float, volts: float, current: float) -> float:
    """The single-diode equation as the source writes it, minus the current."""
    junction = volts + current * solar.SERIES_OHM
    diode = solar.DARK_A * (math.exp(junction / solar.THERMAL_V) - 1)
    return light - diode - junction / solar.SHUNT_OHM - current


def test_the_cell_is_pveducation_s_commercial_cell_on_10_square_centimetres():
    assert (solar.JSC_A_CM2, solar.J0_A_CM2, solar.RS_OHM_CM2, solar.RSH_OHM_CM2) == (0.035, 1e-12, 1.3, 1000.0)
    assert (solar.THERMAL_V, solar.IDEALITY, solar.CELL_CM2, solar.CELLS) == (0.02585, 1.0, 10.0, 4)
    assert math.isclose(solar.FULL_A, 0.35, rel_tol=1e-15)
    assert math.isclose(solar.DARK_A, 1e-11, rel_tol=1e-15)
    assert math.isclose(solar.SERIES_OHM, 0.13, rel_tol=1e-15)
    assert solar.SHUNT_OHM == 100.0
    assert (solar.BYPASS_V, solar.SILICON_LIMIT) == (0.4, 0.32)


def test_lambert_w_meets_its_definition_from_underflow_past_e_to_the_1354():
    for log_x in (-50.0, -1.0, 0.0, 0.5, 1.0, 1.5, 10.0, 100.0, 1354.2, 5000.0):
        w = solar.lambert_w_exp(log_x)
        assert w + math.log(w) == pytest.approx(log_x, abs=1e-12 * max(1.0, abs(log_x)))
    assert solar.lambert_w_exp(1.0) == 1.0
    assert solar.lambert_w_exp(0.0) == pytest.approx(0.5671432904097838, rel=1e-15)
    assert solar.lambert_w_exp(-800.0) == 0.0


def test_both_closed_forms_meet_the_cell_s_equation_and_each_other():
    for light in (0.0, 0.01705, 0.18969, 0.35):
        for current in (1e-6, 0.01, 0.15, 0.3, 0.6):
            volts = solar.cell_v(light, current)
            assert _residual(light, volts, current) == pytest.approx(0.0, abs=1e-12)
            assert solar.cell_i(light, volts) == pytest.approx(current, rel=1e-9, abs=1e-13)
    # A dark cell carrying nothing has no voltage, and at naught volts gives nothing.
    assert solar.cell_v(0.0, 0.0) == 0.0 and solar.cell_i(0.0, 0.0) == 0.0


def test_the_slope_of_the_row_s_curve_is_its_voltage_s_difference_quotient():
    lights = (0.18969, 0.18969, 0.18969, 0.0948)
    for current in (0.01, 0.05, 0.12):
        volts, slope = solar._row(lights, current, False)
        step = 1e-7
        ahead = solar.row_v(lights, current + step, False)
        behind = solar.row_v(lights, current - step, False)
        assert slope == pytest.approx((ahead - behind) / (2 * step), rel=1e-5)
        assert volts == pytest.approx(solar.row_v(lights, current, False), rel=1e-15)


def test_the_lamp_gives_one_sun_at_22_1_cm_and_542_w_m2_at_30_cm_a_quarter_at_twice_the_distance():
    assert (solar.LAMP_W, solar.BEAM_DEG, solar.USABLE) == (50.0, 36.0, 0.3)
    assert solar.beam_sr() == pytest.approx(2 * math.pi * (1 - math.cos(math.radians(18))), rel=1e-15)
    one_sun = math.sqrt(solar.USABLE * solar.LAMP_W / (solar.beam_sr() * solar.SUN_W_M2))
    assert f"{one_sun * 100:.1f}" == "22.1"
    assert f"{solar.lamp_w_m2(0.3):.0f}" == "542"
    assert solar.lamp_w_m2(0.5) == pytest.approx(solar.lamp_w_m2(1.0) * 4, rel=1e-15)
    assert solar.lamp_w_m2(0.25) == pytest.approx(2 * solar.lamp_w_m2(0.25 * math.sqrt(2)), rel=1e-15)
    assert solar.irradiance_w_m2("sun", 0.3) == 1000.0
    assert (solar.START_SOURCE, solar.START_DISTANCE_M) == ("lamp", 0.3)


def test_the_lamp_at_30_cm_turns_the_motor_at_1301_rpm_with_186_ma_at_1_29_v():
    f = _lamp()
    assert f"{f.cell_open_v:.3f}" == "0.611" and f"{f.cell_short_a * 1e3:.0f}" == "189"
    p = f.point
    assert p.turns and f"{p.speed_rpm:.0f}" == "1301"
    assert f"{p.current_a * 1e3:.0f}" == "186" and f"{p.volts:.2f}" == "1.29"
    assert f"{f.best.power_w * 1e3:.0f}" == "358" and f"{f.motor_share * 100:.0f}" == "67"
    assert f.weakest is None and f.heat_w == 0.0
    assert all(c.volts > 0 and c.bypass_a == 0 for c in p.cells)


def test_where_the_row_meets_the_motor_both_carry_one_current_at_one_voltage():
    for covers, bypass in ((NONE, False), ((0, 0, 0, 0.5), False), ((0, 1, 0, 1), True)):
        p = _lamp(covers, bypass).point
        assert p.volts == pytest.approx(solar.motor_line_v(p.current_a), rel=1e-9)
        assert sum(c.volts for c in p.cells) == pytest.approx(p.volts, rel=1e-12)
        assert all(c.current_a + c.bypass_a == pytest.approx(p.current_a, rel=1e-9) for c in p.cells)
        omega = p.speed_rpm * 2 * math.pi / 60
        torque = dc_machine.motor_shaft_nm(solar.MOTOR, p.current_a)
        assert torque == pytest.approx(solar.DRAG_NM_S * omega, rel=1e-9)


def test_covering_one_cell_slows_the_whole_row_and_nine_tenths_stop_it():
    speeds = {c: _lamp((0, 0, 0, c)).point.speed_rpm for c in (0.25, 0.5, 0.85, 0.9, 1.0)}
    assert f"{speeds[0.25]:.0f}" == "942" and f"{speeds[0.5]:.0f}" == "530"
    assert speeds[0.85] == speeds[0.9] == speeds[1.0] == 0.0
    whole = _lamp((0, 0, 0, 1.0))
    assert f"{whole.point.current_a * 1e3:.1f}" == "17.5" and f"{whole.point.cells[3].volts:.2f}" == "-1.75"
    assert whole.weakest == 3 and not whole.point.turns
    half = _lamp((0, 0, 0, 0.5))
    assert f"{half.point.cells[3].heat_w * 1e3:.0f}" == "114"
    assert f"{half.row_short_a * 1e3:.1f}" == "111.9"
    # The row's current at the motor is never more than the covered cell's light
    # plus what its shunt lets through the other way.
    assert half.point.current_a > half.lights_a[3]
    assert half.point.current_a < half.lights_a[3] + 3 * half.cell_open_v / solar.SHUNT_OHM


def test_the_covered_cell_takes_in_what_the_lit_ones_give_less_the_motor_s_share():
    p = _lamp((0, 0, 0, 1.0)).point
    given = sum(c.volts * c.current_a for c in p.cells[:3])
    assert p.cells[3].heat_w == pytest.approx(given - p.volts * p.current_a, rel=1e-6)


def _sweep(bypass: bool) -> list[float]:
    """The motor's speed with the fourth cell covered by 0, 2, … 100 %, as the trick draws it."""
    return [_lamp((0, 0, 0, k / 50), bypass).point.speed_rpm for k in range(51)]


def test_bypass_diodes_keep_the_motor_at_1152_rpm_however_much_of_one_cell_is_covered():
    within = _sweep(True)
    assert f"{min(within):.0f}" == "1152"
    assert within[-1] == pytest.approx(within[25], rel=1e-12)
    clamped = _lamp((0, 0, 0, 1.0), True).point.cells[3]
    assert clamped.volts == -solar.BYPASS_V and clamped.bypass_a > clamped.current_a > 0
    assert f"{_lamp((0, 1, 0, 1), True).point.speed_rpm:.0f}" == "212"
    # Without the diodes the same sweep falls to naught.
    assert _sweep(False)[-1] == 0.0


def test_in_the_sun_the_motor_turns_at_2334_rpm_near_the_row_s_best():
    f = _sun()
    assert f"{f.point.speed_rpm:.0f}" == "2334" and f"{f.motor_share * 100:.0f}" == "96"
    assert f"{f.cell_open_v:.3f}" == "0.627" and f"{f.cell_short_a * 1e3:.0f}" == "350"
    assert f"{f.fill_factor:.3f}" == "0.757" and f"{f.efficiency * 100:.1f}" == "16.6"
    assert 0.5 < f.efficiency / solar.SILICON_LIMIT < 0.55
    assert _sun((0, 0, 0, 1.0)).point.speed_rpm == 0.0


def test_the_motor_needs_50_ma_which_the_row_gives_above_144_w_m2_with_the_lamp_within_58_1_cm():
    assert solar.need_a() == pytest.approx(0.05, rel=1e-15)
    assert f"{solar.start_w_m2():.0f}" == "144" and f"{solar.start_distance_m() * 100:.1f}" == "58.1"
    edge = solar.start_distance_m()
    assert _lamp(distance_m=edge * 0.999).point.turns
    assert not _lamp(distance_m=edge * 1.001).point.turns
    assert not _lamp(distance_m=1.0).point.turns


def test_the_motor_s_line_is_4_ohm_standing_and_8_ohm_turning():
    assert solar.motor_line_v(0.03) == pytest.approx(0.03 * 4.0, rel=1e-15)
    rise = (solar.motor_line_v(0.3) - solar.motor_line_v(0.1)) / 0.2
    assert rise == pytest.approx(solar.MOTOR.resistance_ohm + solar.MOTOR.k_v_s**2 / solar.DRAG_NM_S, rel=1e-12)
    assert f"{rise:.1f}" == "8.0"
    assert solar.motor_speed_rad_s(0.05) == 0.0 and solar.motor_speed_rad_s(0.0500001) > 0


def test_the_best_point_is_the_largest_power_along_the_curve():
    for covers, bypass in ((NONE, False), ((0, 0, 0, 0.5), True), ((0, 1, 0, 0), True)):
        lights = tuple(solar.light_a(solar.lamp_w_m2(0.3), c) for c in covers)
        best = solar.best_point(lights, bypass)
        short = solar.row_short_a(lights, bypass)
        sampled = max(i * solar.row_v(lights, i, bypass) for i in (short * k / 2000 for k in range(2001)))
        assert best.power_w >= sampled * (1 - 1e-9)
        assert best.power_w == pytest.approx(best.current_a * best.volts, rel=1e-15)


def test_the_shared_machine_runs_as_a_motor_its_current_its_voltage_and_its_shaft():
    m = solar.MOTOR
    assert (m.k_v_s, m.resistance_ohm, m.friction_nm, solar.DRAG_NM_S) == (0.004, 4.0, 2e-4, 4e-6)
    assert dc_machine.motor_current_a(m, dc_machine.motor_v(m, 340.6, 0.2), 340.6) == pytest.approx(0.2, rel=1e-12)
    assert dc_machine.motor_v(m, 0.0, 0.1) == pytest.approx(0.4, rel=1e-15)
    assert dc_machine.motor_current_a(m, 1.0, 1000.0) < 0
    assert dc_machine.motor_shaft_nm(m, 0.05) == pytest.approx(0.0, abs=1e-18)


def test_the_page_and_the_engine_refuse_what_cannot_be():
    with pytest.raises(ValueError, match="25 to 100 cm"):
        solar.lamp_w_m2(0.2)
    with pytest.raises(ValueError, match="lamp's or the sun's"):
        solar.irradiance_w_m2("moon", 0.3)
    with pytest.raises(ValueError, match="0 to 100 %"):
        solar.light_a(500.0, 1.5)
    with pytest.raises(ValueError, match="light is naught"):
        solar.light_a(-1.0, 0.0)
    with pytest.raises(ValueError, match="light current"):
        solar.cell_v(-0.1, 0.0)
    with pytest.raises(ValueError, match="forwards"):
        solar.cell_v(0.1, -0.1)
    with pytest.raises(ValueError, match="finite"):
        solar.cell_i(0.1, math.nan)
    with pytest.raises(ValueError, match="a cell or more"):
        solar.row_v((), 0.1, False)
    with pytest.raises(ValueError, match="4 cells"):
        solar_figures("lamp", 0.3, (0.0, 0.0), False)
    with pytest.raises(ValueError, match="finite logarithm"):
        solar.lambert_w_exp(math.inf)
    with pytest.raises(ValueError, match="finite"):
        dc_machine.motor_current_a(solar.MOTOR, math.nan, 1.0)
    with pytest.raises(ValueError, match="finite"):
        dc_machine.motor_shaft_nm(solar.MOTOR, math.inf)


def test_the_checks_hold_and_their_words_state_their_figures():
    assert all(isinstance(s, Source) and s.url.startswith("https://") for c in cases("solar") for s in c.sources)
    found = {r.key: r for r in results("solar")}
    assert set(found) == {"open_circuit", "doubling", "fill_factor", "weakest", "motor_point", "start"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['open_circuit'].expected:.5f}" == "0.62760"
    assert f"{found['open_circuit'].measured:.5f}" == "0.62713"
    sun = _sun()
    assert f"{sun.cell_open_v / solar.SHUNT_OHM * 1e3:.1f}" == "6.3"
    assert f"{(found['open_circuit'].expected - found['open_circuit'].measured) * 1e3:.2f}" == "0.47"
    assert f"{found['doubling'].expected:.2f}" == "17.92" and f"{found['doubling'].measured:.2f}" == "18.49"
    assert f"{found['doubling'].deviation * 100:.1f}" == "3.2"
    assert f"{0.25 * math.sqrt(2) * 100:.2f}" == "35.36"
    assert f"{found['fill_factor'].expected:.4f}" == "0.7568" and f"{found['fill_factor'].measured:.4f}" == "0.7573"
    voc = solar.THERMAL_V * math.log(solar.FULL_A / solar.DARK_A + 1)
    norm, characteristic = voc / solar.THERMAL_V, voc / solar.FULL_A
    ff0 = (norm - math.log(norm + 0.72)) / (norm + 1)
    rs, rsh = solar.SERIES_OHM / characteristic, solar.SHUNT_OHM / characteristic
    assert (f"{norm:.3f}", f"{ff0:.4f}", f"{rs:.4f}", f"{rsh:.2f}") == ("24.279", "0.8331", "0.0725", "55.77")
    assert f"{ff0 * (1 - 1.1 * rs) + rs**2 / 5.4:.4f}" == "0.7676"
    assert f"{found['weakest'].expected:.2f}" == "111.86"
    half = solar.lamp_w_m2(0.3) * solar.FULL_A / 1000 / 2
    assert f"{half * 1e3:.1f}" == "94.8" and f"{found['weakest'].expected - half * 1e3:.1f}" == "17.0"
    assert f"{found['motor_point'].expected:.1f}" == "2334.4"
    assert f"{sun.point.volts:.3f}" == "2.156" and f"{sun.point.current_a * 1e3:.1f}" == "294.5"
    assert f"{found['start'].expected:.2f}" == "58.11"
    assert f"{solar.lamp_w_m2(0.3) * solar.FULL_A / 1000 * 1e3:.1f}" == "189.7"
    assert f"{solar.start_w_m2():.1f}" == "144.5"
    assert f"{solar.start_w_m2() / 1000 * solar.FULL_A * 1e3:.1f}" == "50.6"
    assert solar.need_a() * solar.MOTOR.resistance_ohm == pytest.approx(0.2, rel=1e-12)
    assert solar.BEST_SAMPLES == 200 and (solar.NEAREST_M, solar.FARTHEST_M) == (0.25, 1.0)
    assert {r.key for r in found.values() if r.derived} == {"motor_point", "start"}
