"""The drinking bird's engine against a second computation, and every figure
its page states.

Written again here: Stull's fit for the wet bulb, the psychrometric equation's
balance at the root the engine finds, Antoine's equation and its slope against
Güémez et al.'s Clausius–Clapeyron value, the head's first-order cooling (by
differences), and the far-from-saturation limit, their eq. 6.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import bird_measured_interval_s
from staunlabor.domain.experiments import drinking_bird as b

pytestmark = pytest.mark.unit

AIR = b.Air()
F = b.figures(AIR)


def _stull_fit(t: float, rh: float) -> float:
    return (
        t * math.atan(0.151977 * (rh + 8.313659) ** 0.5)
        + math.atan(t + rh)
        - math.atan(rh - 1.676331)
        + 0.00391838 * rh**1.5 * math.atan(0.023101 * rh)
        - 4.686035
    )


def test_the_page_s_air_is_guemez_et_al_s_room_22_5_c_at_50_percent():
    assert (AIR.air_c, AIR.humidity_pct) == (22.5, 50.0)
    assert (b.RATE_C, b.RATE_PCT) == (22.5, 50.0)


def test_the_wet_bulb_is_stull_s_example_13_7_c_at_20_c_and_50_percent():
    wet = b.wet_bulb_c(b.Air(20.0, 50.0))
    assert round(wet, 1) == 13.7 and round(_stull_fit(20.0, 50.0), 1) == 13.7
    assert round(wet, 2) == 13.71 and abs(wet - _stull_fit(20.0, 50.0)) < 0.02


def test_the_wet_bulb_balances_the_psychrometric_equation():
    for t in (10.0, 22.5, 35.0):
        for rh in (0.0, 30.0, 50.0, 90.0):
            air = b.Air(t, rh)
            wet = b.wet_bulb_c(air)
            left = b.mixing_ratio_g_kg(b.saturation_kpa(wet)) - b.BETA_G_KG_K * (t - wet)
            assert left == pytest.approx(b.mixing_ratio_g_kg(rh / 100 * b.saturation_kpa(t)), abs=1e-12)
            assert wet < t


def test_in_saturated_air_the_wet_bulb_is_the_air_s_own_temperature():
    for t in (10.0, 22.5, 35.0):
        assert b.wet_bulb_c(b.Air(t, 100.0)) == t


def test_the_wet_bulb_keeps_within_stull_s_error_of_his_fit_over_the_page_s_air():
    """His abstract: errors from −1 to +0.65 °C over 5 to 99 %. In the driest
    air the fit falls a little further below this equation's (−1.03 °C at
    22.5 °C and 5 %), from 20 % on it keeps within his bounds."""
    for t in (10.0, 15.0, 22.5, 30.0, 35.0):
        for rh in (20.0, 50.0, 80.0, 99.0):
            assert -1.0 <= _stull_fit(t, rh) - b.wet_bulb_c(b.Air(t, rh)) <= 0.65
    assert round(_stull_fit(22.5, 5.0) - b.wet_bulb_c(b.Air(22.5, 5.0)), 2) == -1.03


def test_at_22_5_c_and_50_percent_the_wet_bulb_is_15_8_c():
    assert round(F.wet_c, 1) == 15.8
    assert round(AIR.air_c - F.wet_c, 1) == 6.7


def test_dichloromethane_s_vapour_is_57_3_kpa_at_25_c_and_51_8_kpa_at_22_5_c():
    assert round(b.vapour_pa(25.0) / 1000, 1) == 57.3 and round(b.vapour_pa(25.0) / 1000, 2) == 57.27
    assert round(100 * (1 - b.vapour_pa(25.0) / 57.3e3), 2) == 0.06
    assert round(b.vapour_pa(22.5) / 1000, 1) == 51.8 and F.body_pa == b.vapour_pa(22.5)
    # Wikipedia's 79.99 kPa at 35 °C: Antoine's 83.95, 5 % over.
    assert round(b.vapour_pa(35.0) / 1000, 2) == 83.95 and round(100 * (b.vapour_pa(35.0) / 79.99e3 - 1)) == 5
    # It boils at 40.2 °C, Wikipedia 39.6 °C; Güémez et al. take 313.15 K.
    assert round(b.vapour_c(101_325), 1) == 40.2


def test_its_vapour_pressure_climbs_2_09_kpa_a_degree_at_22_5_c_as_guemez_et_al_s_2_07():
    h = 1e-4
    slope = (b.vapour_pa(22.5 + h) - b.vapour_pa(22.5 - h)) / (2 * h)
    assert round(slope / 1000, 2) == 2.09
    # Their B = Δh·P/(R·T²), Clausius–Clapeyron's, from their P = 0.535·10⁵ Pa.
    assert round(28094.50 * 0.535e5 / (8.3145 * 295.65**2)) == 2068
    assert abs(slope / 2070 - 1) < 0.015


def test_antoine_s_equation_turns_round():
    for t in (-40.0, 0.0, 15.0, 35.0, 40.0):
        assert b.vapour_c(b.vapour_pa(t)) == pytest.approx(t, abs=1e-10)
    with pytest.raises(ValueError, match="above nothing"):
        b.vapour_c(0.0)


def test_the_bird_starts_each_rise_at_3_34_cm_and_tips_at_7_4_cm_4_0_cm_on_against_the_measured_4_2():
    assert round(b.START_M * 100, 2) == 3.34 and round(b.TIP_M * 100, 1) == 7.4
    assert round((b.TIP_M - b.START_M) * 100, 1) == 4.0
    assert abs((b.TIP_M - b.START_M) / 0.042 - 1) < 0.04
    assert round(b.NECK_M * 100, 2) == 6.68 and round(b.HEAD_M * 100, 2) == 1.41


def test_the_head_is_0_21_c_colder_at_the_start_and_0_47_c_as_the_bird_tips():
    assert round(AIR.air_c - F.start_c, 2) == 0.21
    assert round(AIR.air_c - F.tip_c, 2) == 0.47 and round(AIR.air_c - F.tip_c, 1) == 0.5
    # A dip's cooling, 0.256 °C, where Güémez et al.'s measured 4.2 cm gave them 0.266.
    assert round(F.start_c - F.tip_c, 3) == 0.256
    # The pressures those hold: 438 and 968 Pa.
    assert round(b.LIQUID_KG_M3 * 9.80665 * b.START_M) == 438
    assert round(b.LIQUID_KG_M3 * 9.80665 * b.TIP_M) == 968
    assert b.vapour_pa(AIR.air_c) - b.vapour_pa(F.tip_c) == pytest.approx(967.559, abs=1e-3)


def test_the_coldest_head_would_hold_96_cm_the_bird_needs_7_4():
    assert round(F.most_m * 100) == 96 and round(F.most_m * 100, 1) == 96.3
    assert round(F.most_pa / 1000, 1) == 12.6 and round(F.wet_c, 2) == 15.76
    assert F.works and F.most_m > b.TIP_M


def test_at_22_5_c_and_50_percent_a_dip_takes_1_22_j_and_0_54_mg_of_water():
    assert round(F.heat_j, 2) == 1.22
    assert round(F.heat_j / b.LATENT_J_KG * 1e6, 2) == 0.54
    assert F.evaporation_kg_s == pytest.approx(b.RATE_KG_S, rel=1e-15)
    assert round(F.evaporation_kg_s * 1e6, 4) == 0.0644


def test_at_22_5_c_and_50_percent_the_head_s_time_constant_is_220_s_and_it_dips_every_9_8_s():
    assert F.cooling_s is not None and round(F.cooling_s) == 220
    assert F.rise_s is not None and round(F.rise_s, 1) == 8.8
    assert F.interval_s is not None and round(F.interval_s, 1) == 9.8 and round(F.interval_s) == 10
    assert round(F.dips_per_min, 1) == 6.1
    # Between their measured 9 and 10 s (Table 1).
    assert 9.0 < F.interval_s < 10.0


def test_the_carnot_limit_is_2_3_percent_the_working_bird_s_0_16():
    assert round(F.carnot * 100, 1) == 2.3 and round(F.carnot * 100, 2) == 2.28
    assert round(F.working_carnot * 100, 2) == 0.16
    assert F.carnot == pytest.approx((22.5 - F.wet_c) / 295.65, rel=1e-15)
    # Worked in Celsius, the mistake the check case names, it would be 30 %.
    assert round(100 * (1 - F.wet_c / 22.5)) == 30


def test_the_head_cools_towards_the_wet_bulb_as_a_first_order_system():
    assert F.cooling_s is not None and F.rise_s is not None
    tau = F.cooling_s
    h = 1e-3
    for t in (0.5, 3.0, 8.0):
        rate = (b.moment(AIR, t + h).head_c - b.moment(AIR, t - h).head_c) / (2 * h)
        assert rate == pytest.approx(-(b.moment(AIR, t).head_c - F.wet_c) / tau, rel=1e-6)
    assert b.moment(AIR, 0.0).head_c == F.start_c
    assert b.moment(AIR, 0.0).column_m == pytest.approx(b.START_M, rel=1e-12)
    # The rise ends where the head holds the tipping column.
    assert b.moment(AIR, F.rise_s - 1e-9).column_m == pytest.approx(b.TIP_M, rel=1e-6)
    assert b.moment(AIR, F.rise_s + 0.5).dipping and b.moment(AIR, F.rise_s + 0.5).column_m == b.TIP_M


def test_the_bird_goes_round_its_interval():
    assert F.interval_s is not None
    for t in (1.0, 2.0, 9.5):
        assert b.moment(AIR, t + 3 * F.interval_s).head_c == pytest.approx(b.moment(AIR, t).head_c, abs=1e-9)
    with pytest.raises(ValueError, match="from the rise on"):
        b.moment(AIR, -1.0)


def test_far_from_saturation_the_rise_is_guemez_et_al_s_eq_6_q_over_l_m_dot():
    dry = b.figures(b.Air(22.5, 0.0))
    assert dry.rise_s is not None
    eq6 = dry.heat_j / (b.LATENT_J_KG * dry.evaporation_kg_s)
    assert abs(dry.rise_s / eq6 - 1) < 0.03


def test_in_humid_air_the_model_dips_too_often_13_9_s_at_65_percent_against_the_measured_19_5():
    at65 = b.figures(b.Air(22.5, 65.0)).interval_s
    at85 = b.figures(b.Air(22.5, 85.0)).interval_s
    assert at65 is not None and at85 is not None and F.interval_s is not None
    assert round(at65, 1) == 13.9 and round(at85) == 35
    assert round(at65 / F.interval_s, 2) == 1.42
    assert round(bird_measured_interval_s(65.0) or 0, 1) == 19.5
    assert round(bird_measured_interval_s(85.0) or 0, 1) == 76.1
    assert round(100 * (1 - at65 / 19.5)) == 29
    # Between 60 and 90 % the measured interval is 1.25 to 2.17 times the model's.
    ratios = [
        (bird_measured_interval_s(h) or 0) / (b.figures(b.Air(22.5, h)).interval_s or 1)
        for h in [60 + 0.5 * k for k in range(61)]
    ]
    assert round(min(ratios), 2) == 1.25 and round(max(ratios), 2) == 2.17


def test_the_measured_fits_hold_from_52_to_96_percent_and_change_at_ln_100_minus_h_3_2():
    assert bird_measured_interval_s(51.9) is None and bird_measured_interval_s(96.1) is None
    assert bird_measured_interval_s(52.0) is not None and bird_measured_interval_s(96.0) is not None
    turn = 100 - math.exp(3.2)
    dry, humid = bird_measured_interval_s(turn - 0.01), bird_measured_interval_s(turn + 0.01)
    assert dry is not None and humid is not None and humid > dry
    assert round(bird_measured_interval_s(96.0) or 0) == 392


def test_at_22_5_c_it_stands_still_from_96_1_percent_and_in_saturated_air_nothing_evaporates():
    assert b.figures(b.Air(22.5, 96.0)).works
    still = b.figures(b.Air(22.5, 96.2))
    assert not still.works and still.interval_s is None and still.dips_per_min == 0.0
    assert still.most_m < b.TIP_M
    wet = b.figures(b.Air(22.5, 100.0))
    assert wet.most_m == 0.0 and wet.cooling_s is None and wet.carnot == 0.0
    assert b.moment(b.Air(22.5, 100.0), 5.0).column_m == 0.0


def test_warm_dry_air_makes_it_dip_fastest():
    assert round(b.figures(b.Air(35.0, 0.0)).dips_per_min, 1) == 24.7
    assert round(b.figures(b.Air(10.0, 0.0)).dips_per_min, 1) == 3.8
    for rh in (0.0, 50.0, 90.0):
        rates = [b.figures(b.Air(t, rh)).dips_per_min for t in (10.0, 20.0, 30.0)]
        assert rates == sorted(rates)
    rates = [b.figures(b.Air(22.5, rh)).dips_per_min for rh in (0.0, 30.0, 60.0, 90.0)]
    assert rates == sorted(rates, reverse=True)


def test_the_air_keeps_within_the_page_s_bounds():
    for air_c, rh in ((9.9, 50.0), (35.1, 50.0), (22.5, -1.0), (22.5, 100.1)):
        with pytest.raises(ValueError):
            b.Air(air_c, rh)


def test_the_check_cases_agree_with_the_page_within_their_tolerances():
    found = {r.key: r for r in checks.results("bird")}
    assert list(found) == ["wet_bulb", "vapour", "column", "carnot", "heat", "interval"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert round(found["heat"].deviation * 100, 1) == 3.4
    assert round(found["interval"].deviation * 100) == 29
    assert round(found["wet_bulb"].deviation * 100, 2) == 0.11
