"""When does the spark jump?: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: a centimetre
of air at 101.3 kPa breaks down at 35.6 kV, 3.56 MV/m, with E/p at 35 V/(Pa·m)
below the constants' 75; 5.1 kV/mm over a millimetre and 2.75 over 10 cm, where
Kelvin's thunderstorm takes 3 for every gap; ln 101 = 4.6 ionizations; the least
voltage 313.7 V at 1.146 Pa·m, 115 Pa, 12.5 free paths of 25.0 V; Naidu's 327 V
at 0.756 Pa·m, 7.5 µm at one atmosphere, 4 % higher at two thirds of the
product; the wall at 4.6 free paths, 0.42 Pa·m, 42 Pa; helium 142 against 156 V,
argon 217 against 137 V; the formula within 4 % of Paschen's air from P·δ = 5
to 10, 41 % under it at 0.2 and 14 % over it at 45; 1 kV lights a centimetre from
1.23 kPa down to 48 Pa, nothing under 314 V; 11,095 free paths of 3.2 V at
normal pressure; the pump to 0.1 Pa in 13.8 s; twice the gap at half the
pressure, the same voltage; the refusals; and the checks' figures held to their
words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import kelvin, paschen, spark_figures

pytestmark = pytest.mark.unit

PAGE = paschen.Tube()
AIR = "air"
GAMMA = 0.01
CM = 0.01


def test_the_page_s_tube_is_a_centimetre_of_air_at_normal_pressure_and_1_kv():
    assert PAGE.gas == AIR and PAGE.gap_m == CM and PAGE.gamma == GAMMA and PAGE.supply_v == 1000.0
    assert PAGE.pressure_pa == paschen.ATM_PA == 101_325.0 and f"{PAGE.pressure_pa / 1000:.1f}" == "101.3"
    g = paschen.GASES[AIR]
    assert (g.a_per_pa_m, g.b_v_per_pa_m, g.fit_low_v_per_pa_m, g.fit_high_v_per_pa_m) == (10.95, 273.8, 75.0, 600.0)
    # The supply's marks: 1 kV, and 3 kV a millimetre over a centimetre.
    assert paschen.AIR_FIELD_V_M * CM == 30_000.0
    assert paschen.ULTIMATE_PA == 0.1


def test_a_centimetre_at_normal_pressure_breaks_down_at_35_6_kv_beyond_the_constants_range():
    f = spark_figures(PAGE)
    assert f.breakdown_v is not None and f"{f.breakdown_v / 1000:.1f}" == "35.6"
    assert f.field_v_m is not None and f"{f.field_v_m / 1e6:.2f}" == "3.56"
    assert f.e_over_p is not None and round(f.e_over_p) == 35 and f.e_over_p < 75 and not f.fitted
    # Measured is about 3 MV/m: the formula 19 % high.
    assert f"{100 * (f.field_v_m / paschen.AIR_FIELD_V_M - 1):.0f}" == "19"
    assert not f.lit and 10_000 < f.breakdown_v < 100_000, "tens of thousands of volts"


def test_at_normal_pressure_the_field_falls_with_the_gap_where_kelvin_takes_3_kv_mm():
    field = {d: paschen.breakdown_v(AIR, GAMMA, paschen.ATM_PA * d) / d for d in (0.001, 0.01, 0.1)}  # type: ignore[operator]
    assert f"{field[0.001] / 1e6:.1f}" == "5.1" and f"{field[0.1] / 1e6:.2f}" == "2.75"
    assert field[0.001] > field[0.01] > field[0.1]
    assert kelvin.BREAKDOWN_V_M == paschen.AIR_FIELD_V_M == 3e6


def test_an_electron_must_make_ln_101_ionizations_and_the_law_is_that_condition():
    k = paschen.needed(GAMMA)
    assert k == math.log(101) and f"{k:.1f}" == "4.6"
    for pd in (0.6, 1.146, 12.33, 100.0, 1013.25):
        v = paschen.breakdown_v(AIR, GAMMA, pd)
        assert v is not None and paschen.ionizations(AIR, pd, v) == pytest.approx(k, rel=1e-12)


def test_only_pressure_times_gap_counts():
    one = spark_figures(paschen.Tube(pressure_pa=1000.0))
    two = spark_figures(paschen.Tube(gap_m=0.02, pressure_pa=500.0))
    assert one.breakdown_v == pytest.approx(two.breakdown_v, rel=1e-15)


def test_the_least_voltage_is_313_7_v_at_115_pa_where_an_electron_has_12_5_free_paths_of_25_v():
    f = spark_figures(paschen.Tube(pressure_pa=paschen.least_pd(AIR, GAMMA) / CM))
    assert f"{f.least_v:.1f}" == "313.7" and round(f.least_v) == 314
    assert f"{paschen.least_pd(AIR, GAMMA):.3f}" == "1.146" and round(f.least_pa) == 115
    assert f"{f.free_paths:.1f}" == "12.5" and f.volts_per_path is not None and f"{f.volts_per_path:.1f}" == "25.0"
    assert f.breakdown_v == pytest.approx(f.least_v, rel=1e-12) and f.fitted
    assert 300 < f.least_v < 330, "just over 300 V, a few hundred volts"
    # The minimum is where the law is lowest: a hair either side is higher.
    for pd in (1.14, 1.15):
        v = paschen.breakdown_v(AIR, GAMMA, pd)
        assert v is not None and v > f.least_v


def test_naidu_s_327_v_lie_at_0_756_pa_m_4_percent_over_the_formula_s_minimum():
    pd = paschen.measured_least_pd(AIR)
    assert f"{pd:.3f}" == "0.756" and f"{pd / paschen.ATM_PA * 1e6:.1f}" == "7.5"
    least = paschen.least_v(AIR, GAMMA)
    assert f"{100 * (1 - least / 327):.0f}" == "4"
    assert f"{paschen.least_pd(AIR, GAMMA) / pd:.1f}" == "1.5"
    assert paschen.GASES[AIR].least_v == 327.0 and paschen.GASES[AIR].least_torr_cm == 0.567


def test_below_42_pa_no_voltage_breaks_a_centimetre_down_the_gap_holds_4_6_free_paths():
    wall = paschen.wall_pd(AIR, GAMMA)
    assert f"{wall:.2f}" == "0.42" and round(wall / CM) == 42
    assert paschen.free_paths(AIR, wall) == pytest.approx(paschen.needed(GAMMA), rel=1e-15)
    assert paschen.breakdown_v(AIR, GAMMA, wall * 0.999) is None
    assert paschen.breakdown_v(AIR, GAMMA, wall * 1.001) is not None
    left = spark_figures(paschen.Tube(pressure_pa=40.0))
    assert left.breakdown_v is None and not left.lit and left.e_over_p is None and left.volts_per_path is None


def test_the_formula_s_minimum_is_near_the_measured_for_helium_but_not_for_argon():
    found = {g: (round(paschen.least_v(g, GAMMA)), paschen.GASES[g].least_v) for g in paschen.GASES}
    assert found == {
        "air": (314, 327.0),
        "helium": (142, 156.0),
        "argon": (217, 137.0),
        "nitrogen": (358, 251.0),
        "hydrogen": (341, 273.0),
        "co2": (292, 420.0),
    }


def test_paschen_s_air_lies_within_4_percent_from_5_to_10_and_strays_at_his_ends():
    points = paschen.paschen_1889()
    assert len(points) == 30 and paschen.PASCHEN_1889[0][0] == 0.2 and paschen.PASCHEN_1889[-1][0] == 45.0
    off = {
        product: paschen.breakdown_v(AIR, GAMMA, pd) / v - 1  # type: ignore[operator]
        for (product, _), (pd, v) in zip(paschen.PASCHEN_1889, points, strict=True)
    }
    assert max(abs(x) for p, x in off.items() if 5 <= p <= 10) < 0.04
    assert f"{-100 * off[0.2]:.0f}" == "41" and f"{100 * off[45.0]:.0f}" == "14"
    # P·δ = 7.5: Paschen's 16.65 statvolts, 4991.5 V at 99.99 Pa·m.
    pd, v = points[18]
    assert f"{pd:.2f}" == "99.99" and f"{v:.1f}" == "4991.5"


def test_1_kv_lights_a_centimetre_from_1_23_kpa_down_to_48_pa_and_nothing_under_314_v():
    f = spark_figures(PAGE)
    assert f.high_pa is not None and f.low_pa is not None
    assert f"{f.high_pa / 1000:.2f}" == "1.23" and round(f.low_pa) == 48
    for p in (f.high_pa, f.low_pa):
        assert paschen.breakdown_v(AIR, GAMMA, p * CM) == pytest.approx(1000.0, rel=1e-12)
    assert spark_figures(paschen.Tube(pressure_pa=1200.0)).lit
    assert not spark_figures(paschen.Tube(pressure_pa=1300.0)).lit
    assert paschen.window_pd(AIR, GAMMA, 313.0) is None
    assert paschen.window_pd(AIR, GAMMA, 314.0) is not None
    # α·d peaks at p·d = V/B: the window's two edges lie either side of it.
    low, high = paschen.window_pd(AIR, GAMMA, 1000.0) or (0.0, 0.0)
    assert low < 1000.0 / 273.8 < high


def test_at_normal_pressure_an_electron_has_11095_free_paths_of_3_2_v():
    f = spark_figures(PAGE)
    assert round(f.free_paths) == 11_095 and f.volts_per_path is not None and f"{f.volts_per_path:.1f}" == "3.2"
    assert f"{f.free_path_m * 1e6:.2f}" == "0.90"


def test_the_pump_draws_101_3_kpa_down_to_0_1_pa_in_13_8_s_and_stops_there():
    assert paschen.PUMP_S == 1.0
    t_end = paschen.PUMP_S * math.log(paschen.ATM_PA / paschen.ULTIMATE_PA)
    assert f"{t_end:.1f}" == "13.8"
    assert paschen.pumped_pa(paschen.ATM_PA, t_end * 0.999) > paschen.ULTIMATE_PA
    assert paschen.pumped_pa(paschen.ATM_PA, t_end * 1.001) == paschen.ULTIMATE_PA
    # Frame by frame or at once: the same pressure.
    stepped = paschen.ATM_PA
    for _ in range(100):
        stepped = paschen.pumped_pa(stepped, 0.05)
    assert stepped == pytest.approx(paschen.pumped_pa(paschen.ATM_PA, 5.0), rel=1e-12)
    assert paschen.pumped_pa(0.05, 3.0) == 0.05, "a start below the limit stays"
    # The preview: the page's 1 kV lights a centimetre 4.4 s into the pumping and puts it out at 7.7 s.
    f = spark_figures(PAGE)
    assert f.high_pa is not None and f.low_pa is not None
    lights, out = (paschen.PUMP_S * math.log(paschen.ATM_PA / p) for p in (f.high_pa, f.low_pa))
    assert f"{lights:.1f}" == "4.4" and f"{out:.1f}" == "7.7"


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="air, nitrogen, argon"):
        paschen.Tube(gas="neon")
    with pytest.raises(ValueError, match="10 µm to 1 m"):
        paschen.Tube(gap_m=2.0)
    with pytest.raises(ValueError, match=r"0\.01 Pa to 10 bar"):
        paschen.Tube(pressure_pa=math.nan)
    with pytest.raises(ValueError, match="10⁻⁶ to 1 electron"):
        paschen.Tube(gamma=0.0)
    with pytest.raises(ValueError, match="1 V to 10 MV"):
        paschen.Tube(supply_v=2e7)
    with pytest.raises(ValueError, match="positive product"):
        paschen.breakdown_v(AIR, GAMMA, 0.0)
    with pytest.raises(ValueError, match="naught or more seconds"):
        paschen.pumped_pa(paschen.ATM_PA, -1.0)
    with pytest.raises(ValueError, match=r"0\.01 Pa to 10 bar"):
        paschen.pumped_pa(2e6, 1.0)


def test_the_six_checks_hold():
    found = results("spark")
    assert [r.key for r in found] == ["least", "measured_least", "paschen", "centimetre", "wall", "glow"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("spark")}
    assert f"{found['least'].expected:.2f}" == "313.69" and f"{found['least'].setting['pressure_pa']:.1f}" == "114.6"
    assert f"{paschen.least_pd(AIR, GAMMA):.4f}" == "1.1457"
    m = found["measured_least"]
    assert m.expected == 327.0 and f"{m.measured:.1f}" == "354.3" and f"{100 * m.deviation:.1f}" == "8.3"
    assert f"{m.setting['pressure_pa']:.1f}" == "75.6" and f"{100 * (340 / 327 - 1):.0f}" == "4" and m.tolerance == 0.1
    p = found["paschen"]
    assert f"{p.expected:.1f}" == "4991.5" and f"{p.measured:.1f}" == "5005.9" and f"{100 * p.deviation:.2f}" == "0.29"
    assert f"{100 * p.tolerance:.1f}" == "2.5" and f"{p.setting['pressure_pa'] / 1000:.2f}" == "13.33"
    assert p.setting["gap_m"] == 0.0075
    c = found["centimetre"]
    assert (
        round(c.expected) == 35_637 and f"{c.expected / 1000:.3f}" == "35.637" and c.setting["pressure_pa"] == 101_325.0
    )
    w = found["wall"]
    assert f"{w.expected:.2f}" == "42.15" and f"{w.expected * CM:.4f}" == "0.4215" and w.setting["pressure_pa"] == 40.0
    assert f"{w.expected * CM / paschen.ATM_PA * 1e6:.1f}" == "4.2"
    g = found["glow"]
    assert round(g.expected) == 1233 and f"{g.expected * CM:.2f}" == "12.33" and g.setting["pressure_pa"] == 1200.0
    for r in found.values():
        assert r.setting["gas"] == AIR and r.setting["gamma"] == GAMMA and r.setting["supply_v"] == 1000.0
