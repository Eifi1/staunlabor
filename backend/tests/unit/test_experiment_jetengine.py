"""What a jet engine pushes against: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: the engine's air, push and power, with the fan and without, on the
ground and in cruise; the fuel for each push against the twenty other engines of the data file; and that nothing pushes
once the air leaves no faster than it came.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import jet_reaction as j
from staunlabor.domain.experiments import jetengine_figures

pytestmark = pytest.mark.unit

PAGE = j.Setup()
#: Grams for each kilonewton and second in a pound an hour for each pound-force.
UNIT = 1e6 / 3600 / j.G_M_S2
CRUISE_KM_H = 854.0
#: Jet A-1, Wikipedia's "Aviation fuel".
HEAT_J_KG = 43.15e6


def at(**values: float) -> j.JetFigures:
    return jetengine_figures(replace(PAGE, **values))


def test_on_the_ground_386_kg_of_air_a_second_leave_at_288_m_s_and_push_with_111_kn():
    f = at()
    assert f"{f.air_kg_s:.0f}" == "386" and f.in_m_s == 0 and f"{f.out_m_s:.0f}" == "288"
    assert f.thrust_n == pytest.approx(25_000 * 0.45359237 * 9.80665, rel=1e-12)
    assert f"{f.thrust_n / 1000:.0f}" == "111"
    # As much as 11.3 tonnes weigh.
    assert f"{f.thrust_n / j.G_M_S2 / 1000:.1f}" == "11.3"
    assert f"{f.jet_w / 1e6:.1f}" == "16.0" and f.push_w == 0 and f.share == 0
    assert f.wake_w == pytest.approx(f.jet_w, rel=1e-12)


def test_a_kilogram_of_kerosene_gives_the_air_15_4_mj_36_percent_of_its_heat():
    assert f"{j.JET_J_PER_KG / 1e6:.1f}" == "15.4" and f"{100 * j.JET_J_PER_KG / HEAT_J_KG:.0f}" == "36"
    assert f"{HEAT_J_KG / 1e6:.2f}" == "43.15"
    assert f"{PAGE.fuel_kg_s:.2f}" == "1.04" and f"{j.CORE_KG_S:.0f}" == "55" and PAGE.bypass == 6


def test_the_same_fuel_without_the_fan_pushes_2_6_times_less():
    bare = at(bypass=0.0)
    assert f"{bare.thrust_n / 1000:.0f}" == "42" and f"{bare.out_m_s:.0f}" == "761"
    assert at().thrust_n / bare.thrust_n == pytest.approx(math.sqrt(7), rel=1e-12)
    assert f"{math.sqrt(7):.1f}" == "2.6"
    assert at().bare_n == bare.thrust_n == bare.bare_n
    assert at().air_kg_s / bare.air_kg_s == pytest.approx(7, rel=1e-12)


def test_in_cruise_52_kn_are_left_and_the_fan_still_gives_1_7_times_the_push():
    fan, bare = at(speed_km_h=CRUISE_KM_H), at(speed_km_h=CRUISE_KM_H, bypass=0.0)
    # Mach 0.80 at 35 000 ft: 218.8 K in the standard atmosphere, sound at 296.5 m/s.
    sound = math.sqrt(1.4 * 287.055 * (288.15 - 6.5 * 10.668))
    assert f"{0.8 * sound * 3.6:.0f}" == "854"
    assert f"{fan.thrust_n / 1000:.0f}" == "52" and f"{bare.thrust_n / 1000:.0f}" == "31"
    assert f"{fan.thrust_n / bare.thrust_n:.1f}" == "1.7"
    assert f"{100 * fan.share:.0f}" == "78" and f"{100 * bare.share:.0f}" == "46"
    assert f"{fan.in_m_s:.0f}" == "237" and f"{fan.out_m_s:.0f}" == "373"
    # A bypass ratio of 11 instead of 6: 9 % more there, 31 % more on the ground.
    assert f"{100 * (at(speed_km_h=CRUISE_KM_H, bypass=11.0).thrust_n / fan.thrust_n - 1):.0f}" == "9"
    assert f"{100 * (at(bypass=11.0).thrust_n / at().thrust_n - 1):.0f}" == "31"


def test_push_and_power_are_what_the_air_gains():
    for bypass in (0.0, 1.77, 6.0, 15.0):
        for speed in (0.0, 300.0, 1000.0):
            for fuel in (0.2, PAGE.fuel_kg_s, 1.2):
                f = at(bypass=bypass, speed_km_h=speed, fuel_kg_s=fuel)
                assert f.thrust_n == pytest.approx(f.air_kg_s * (f.out_m_s - f.in_m_s), rel=1e-12)
                assert f.jet_w == pytest.approx(f.air_kg_s * (f.out_m_s**2 - f.in_m_s**2) / 2, rel=1e-9)
                assert f.push_w + f.wake_w == pytest.approx(f.jet_w, rel=1e-9)
                # The push for a power: the slower the jet, the more.
                assert f.thrust_n == pytest.approx(2 * f.jet_w / (f.in_m_s + f.out_m_s), rel=1e-9)
                if speed:
                    assert f.share == pytest.approx(2 / (1 + f.out_m_s / f.in_m_s), rel=1e-9)


def test_standing_still_a_quarter_of_the_fuel_gives_half_the_push():
    assert at(fuel_kg_s=0.3).thrust_n == pytest.approx(at(fuel_kg_s=1.2).thrust_n / 2, rel=1e-12)


def test_the_fuel_s_own_mass_is_small_beside_the_air():
    # At most 2.2 % of the air, with no fan and the most fuel; with the page's fan 0.3 %.
    assert f"{100 * 1.2 / j.CORE_KG_S:.1f}" == "2.2" and f"{100 * PAGE.fuel_kg_s / at().air_kg_s:.1f}" == "0.3"


def test_twenty_other_engines_burn_what_the_model_says_within_11_percent():
    assert len(j.ENGINES) == 21 and j.ENGINES[0] == ("CFM56-5A1", j.BYPASS, j.SFC_LB)
    off = [at(bypass=bypass).sfc_g_kn_s / (fuel * UNIT) - 1 for _, bypass, fuel in j.ENGINES]
    assert off[0] == pytest.approx(0, abs=1e-12)
    assert 0.09 < max(abs(x) for x in off) < 0.11
    # Left out, their take-off number being nearly their cruise number: the RB211-524H and -535E4, bypass 4.30.
    for take_off, cruise, below in ((0.563, 0.570, "33"), (0.607, 0.598, "38")):
        assert take_off / cruise == pytest.approx(1, abs=0.02)
        assert f"{100 * (1 - at(bypass=4.3).sfc_g_kn_s / (take_off * UNIT)):.0f}" == below
    # In cruise the model asks for 17 % too much.
    assert f"{100 * (at(speed_km_h=CRUISE_KM_H).sfc_g_kn_s / (0.596 * UNIT) - 1):.0f}" == "17"


def test_the_engine_refuses_what_the_page_cannot_set():
    for bad in ({"bypass": -0.1}, {"bypass": 15.1}, {"bypass": math.nan}):
        with pytest.raises(ValueError, match="bypass ratio is 0 to 15"):
            at(**bad)
    for bad in ({"speed_km_h": -1.0}, {"speed_km_h": 1001.0}, {"speed_km_h": math.nan}):
        with pytest.raises(ValueError, match="speed is 0 to 1000"):
            at(**bad)
    for bad in ({"fuel_kg_s": 0.1}, {"fuel_kg_s": 1.3}, {"fuel_kg_s": math.nan}):
        with pytest.raises(ValueError, match=r"fuel is 0\.2 to 1\.2"):
            at(**bad)


def test_the_six_checks_hold_and_state_their_figures():
    found = {r.key: r for r in results("jetengine")}
    assert list(found) == ["small_fan", "middle_fan", "cruise", "efficiency", "no_fan", "wake"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    shown = {
        "small_fan": ("14.70", "14.86", 1),
        "middle_fan": ("12.75", "12.26", 1),
        "cruise": ("16.88", "19.82", 1),
        "efficiency": ("0.78", "0.78", 1),
        "no_fan": ("42.03", "42.03", 1000),
        "wake": ("3.56", "3.56", 1e6),
    }
    for key, (expected, measured, per) in shown.items():
        r = found[key]
        assert (f"{r.expected / per:.2f}", f"{r.measured / per:.2f}") == (expected, measured), key
    assert f"{100 * found['small_fan'].deviation:.0f}" == "1" and f"{100 * found['middle_fan'].deviation:.0f}" == "4"
    # The steps' own numbers: 52.4 kN times 237.2 m/s are 12.4 MW.
    f = at(speed_km_h=CRUISE_KM_H)
    assert f"{f.thrust_n / 1000:.1f}" == "52.4" and f"{f.in_m_s:.1f}" == "237.2" and f"{f.push_w / 1e6:.2f}" == "12.44"
    assert f"{f.jet_w / 1e6:.2f}" == "16.00" and f"{f.out_m_s:.1f}" == "372.9"
