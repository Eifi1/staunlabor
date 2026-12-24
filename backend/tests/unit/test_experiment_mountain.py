"""Why it is colder on the mountain: the engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: clear air
cooling by 9.77 K a kilometre (the sources' 9.8), saturated air by 4.2 K/km at
20 °C at the sea, 6.5 at 0 °C and 1000 hPa, 9.3 at −40 °C and 500 hPa; the
pressure 11.3 % less a kilometre up, 746.7 hPa at the Säntis's 2501 m; the
page's air from Zürich, 9.8 °C and 76 %, its dew point 5.8 °C, 4.0 K below,
the cloud base at 1058 m, 502 m up (Espy 504 m), there 4.9 °C and 5.6 K/km,
the summit −3.8 °C at 6.4 K/km, 7.0 K/km on the way up, 21.3 % less pressure;
the standard atmosphere's −2.8 °C there; back in the valley 15.3 °C, 5.5 K
warmer, 2.21 g/kg of rain gone, 34 % humidity, the dew point −0.5 °C; the air's
energy kept within 1 %; dry air over the mountain no warmer; the profile and the
parcel agreeing, a step against ten finer ones; the refusals; and the checks'
figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lapse_rate, mountain_figures

pytestmark = pytest.mark.unit

M = lapse_rate
PAGE = M.Climb()


def one(value: float, digits: int = 1) -> str:
    return f"{value:.{digits}f}"


def test_the_page_climbs_from_zurich_over_the_saentis():
    assert (PAGE.valley_m, PAGE.crest_m, PAGE.temp_c, PAGE.humidity_pct) == (556.0, 2502.0, 9.8, 76.0)


def test_the_sources_constants():
    assert (M.G0, M.C_PD, M.L_V, M.R_SD, M.R_SW, M.EPSILON) == (9.80665, 1003.5, 2_501_000.0, 287.0, 461.5, 0.622)
    assert (M.MAGNUS_PA, M.MAGNUS_B, M.MAGNUS_C) == (610.94, 17.625, 243.04)
    assert (M.SEA_PA, M.SEA_K, M.STANDARD_LAPSE_K_M) == (101_325.0, 288.15, 0.0065)
    assert (M.MOLAR_KG_KMOL, M.GAS_J_KMOL_K, M.TOP_M, M.ESPY_M_K) == (28.9644, 8314.32, 11_000.0, 125.0)
    assert (M.STEP_M, M.HALVINGS) == (10.0, 60)
    # The stations: Zürich-Fluntern and the Säntis, 1945 m apart, 1.945 km.
    assert 2501 - 556 == 1945


def test_clear_air_cools_9_77_k_a_kilometre():
    assert one(1000 * M.dry_lapse_k_m(), 2) == "9.77" and one(1000 * M.dry_lapse_k_m()) == "9.8"
    clear = mountain_figures(M.Climb(valley_m=0.0, crest_m=1000.0, temp_c=20.0, humidity_pct=30.0))
    assert not clear.cloudy and one(clear.cloud_base_m, 0) == "2237"
    assert clear.climb_lapse_k_km == pytest.approx(1000 * M.G0 / M.C_PD, rel=1e-12)
    # No cloud, no rain: it comes down as warm as it went up.
    assert clear.foehn_k == pytest.approx(0.0, abs=1e-12) and clear.rain_g_kg == 0.0
    assert clear.lee_humidity_pct == pytest.approx(30.0, rel=1e-12)


def test_saturated_air_cools_more_slowly_and_the_warmer_the_slower():
    rate = lambda t, p: one(1000 * M.moist_lapse_k_m(t, p))  # noqa: E731
    assert rate(20.0, M.SEA_PA) == "4.2" and rate(0.0, 1e5) == "6.5" and rate(-40.0, 5e4) == "9.3"
    rates = [M.moist_lapse_k_m(t, 1e5) for t in (-40.0, -20.0, 0.0, 20.0, 40.0)]
    assert rates == sorted(rates, reverse=True) and rates[0] < M.dry_lapse_k_m()


def test_the_pressure_falls_11_3_percent_in_the_first_kilometre():
    assert one(100 * (1 - M.pressure_pa(1000.0) / M.SEA_PA)) == "11.3"
    assert one(M.pressure_pa(2501.0) / 100) == "746.7"
    assert M.pressure_pa(0.0) == M.SEA_PA
    # The standard's power, g·M/(R*·L).
    assert one(M.G0 * M.MOLAR_KG_KMOL / (M.GAS_J_KMOL_K * M.STANDARD_LAPSE_K_M), 5) == "5.25588"


def test_the_page_s_air_saturates_502_m_up():
    f = mountain_figures(PAGE)
    assert one(f.dew_c) == "5.8" and one(f.spread_k) == "4.0"
    assert one(f.cloud_base_m, 0) == "1058" and one(f.base_above_m, 0) == "502" and one(f.espy_m, 0) == "504"
    assert f.cloudy and one(f.base_c) == "4.9" and one(f.base_lapse_k_km) == "5.6"
    # At the base the kept vapour is all the air can hold.
    r = M.mixing_ratio(M.saturation_pa(f.base_c), M.pressure_pa(f.cloud_base_m))
    assert r == pytest.approx(M.start_ratio(PAGE), rel=1e-12)


def test_the_summit_minus_3_8_c_and_back_in_the_valley_15_3_c():
    f = mountain_figures(PAGE)
    assert one(f.crest_c) == "-3.8" and one(f.crest_lapse_k_km) == "6.4" and one(f.climb_lapse_k_km) == "7.0"
    assert one(100 * f.pressure_drop) == "21.3" and one(f.valley_pa / 100) == "948.2"
    assert one(f.standard_crest_c) == "-2.8"
    assert one(f.lee_c) == "15.3" and one(f.foehn_k) == "5.5" and one(f.rain_g_kg, 2) == "2.21"
    assert one(f.lee_humidity_pct, 0) == "34" and one(f.lee_dew_c) == "-0.5"


def test_the_foehn_is_the_heat_of_the_rain_within_one_percent():
    f = mountain_figures(PAGE)
    heat_k = M.L_V * f.rain_g_kg / 1000 / M.C_PD
    assert one(heat_k) == "5.5" and abs(f.foehn_k / heat_k - 1) < 0.01


def test_the_profile_and_the_parcel_agree():
    p = M.profile(PAGE)
    f = mountain_figures(PAGE)
    assert p.height_m[0] == PAGE.valley_m and p.height_m[-1] == pytest.approx(PAGE.crest_m, rel=1e-15)
    assert p.up_c[-1] == pytest.approx(f.crest_c, abs=1e-12) and p.down_c[0] == pytest.approx(f.lee_c, abs=1e-12)
    assert p.dew_down_c[-1] == pytest.approx(f.crest_c, abs=1e-9)
    for way, z in ((0.0, 556.0), (0.25, 1042.5), (0.5, 1529.0), (1.0, 2502.0), (1.5, 1529.0), (2.0, 556.0)):
        q = M.parcel_at(PAGE, way)
        assert q.height_m == pytest.approx(z, rel=1e-15)
    assert not M.parcel_at(PAGE, 0.25).cloudy and M.parcel_at(PAGE, 0.5).cloudy
    assert not M.parcel_at(PAGE, 1.5).cloudy
    assert M.parcel_at(PAGE, 2.0).temp_c == pytest.approx(f.lee_c, abs=1e-12)
    assert M.parcel_at(PAGE, 1.0).temp_c == pytest.approx(f.crest_c, abs=1e-12)
    i = p.height_m.index(min(p.height_m, key=lambda z: abs(z - 2000.0)))
    assert M.parcel_at(PAGE, (p.height_m[i] - 556.0) / 1946.0).temp_c == pytest.approx(p.up_c[i], abs=1e-9)
    # Saturated from the start: the cloud begins in the valley, no step of naught.
    wet = M.profile(M.Climb(humidity_pct=100.0))
    assert wet.height_m[1] > wet.height_m[0] == 556.0


def test_a_step_against_ten_finer():
    coarse = M.crest_c(PAGE)
    saved = M.STEP_M
    try:
        M.STEP_M = 1.0
        fine = M.crest_c(PAGE)
    finally:
        M.STEP_M = saved
    assert abs(coarse - fine) < 1e-9


def test_every_corner_finds_its_cloud_base_below_8_km():
    for valley, crest in ((0.0, 100.0), (2000.0, 5000.0)):
        for temp in M.TEMP_RANGE:
            for humidity in M.HUMIDITY_RANGE:
                c = M.Climb(valley_m=valley, crest_m=crest, temp_c=temp, humidity_pct=humidity)
                f = mountain_figures(c)
                assert c.valley_m <= f.cloud_base_m < 8000.0
                assert math.isfinite(f.lee_c) and f.foehn_k >= -1e-12 and 0 < f.lee_humidity_pct <= 100


def test_the_refusals():
    with pytest.raises(ValueError, match="from the sea to 2000 m"):
        M.Climb(valley_m=-1.0)
    with pytest.raises(ValueError, match="100 to 5000 m up"):
        M.Climb(crest_m=5001.0)
    with pytest.raises(ValueError, match="at least 100 m above the valley"):
        M.Climb(valley_m=1000.0, crest_m=1050.0)
    with pytest.raises(ValueError, match="−20 to 40 °C"):
        M.Climb(temp_c=math.nan)
    with pytest.raises(ValueError, match="5 to 100 %"):
        M.Climb(humidity_pct=101.0)
    with pytest.raises(ValueError, match="from the sea to 11000 m"):
        M.pressure_pa(12_000.0)
    with pytest.raises(ValueError, match="naught in the valley to two in the lee"):
        M.parcel_at(PAGE, 2.5)


def test_the_six_checks_hold():
    found = results("mountain")
    assert [r.key for r in found] == ["dry", "moist", "cloud_base", "foehn", "pressure", "alps"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("mountain")}
    assert one(found["dry"].expected, 4) == "9.7725" and one(found["dry"].measured, 4) == "9.7724"
    assert one(found["moist"].expected, 4) == "4.2465" and one(found["moist"].measured, 4) == "4.2464"
    assert one(found["moist"].measured, 2) == "4.25" and one(found["dry"].measured, 2) == "9.77"
    f = mountain_figures(PAGE)
    assert one(f.dew_c, 3) == "5.770" and one(f.spread_k, 3) == "4.030"
    assert one(1000 * M.mixing_ratio(M.saturation_pa(20.0), M.SEA_PA), 2) == "14.66"
    assert one(found["cloud_base"].expected) == "503.8" and one(found["cloud_base"].measured) == "501.7"
    assert one(100 * found["cloud_base"].deviation, 1) == "0.4"
    assert one(found["foehn"].expected, 3) == "5.483" and one(found["foehn"].measured, 3) == "5.455"
    assert one(100 * found["foehn"].deviation, 1) == "0.5"
    assert one(1000 * found["foehn"].expected * M.C_PD / M.L_V, 2) == "2.20" and found["foehn"].tolerance == 0.02
    assert found["pressure"].expected == 75090.0 and one(found["pressure"].measured / 100) == "746.7"
    assert one(100 * found["pressure"].deviation, 2) == "0.56" and one(100 * (1017.7 / 1013.25 - 1), 2) == "0.44"
    assert found["alps"].expected == 10.5 and one(found["alps"].measured, 2) == "12.64"
    assert one(1000 * 10.5 / (2501 - 556), 2) == "5.40" and one(100 * found["alps"].deviation) == "20.4"
    assert one(100 * (6.5 / 5.8 - 1), 0) == "12" and one(100 * (6.5 / 5.4 - 1), 0) == "20"
    for r in found.values():
        assert set(r.setting) == {"valley_m", "crest_m", "temp_c", "humidity_pct"}
