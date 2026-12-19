"""The heat pad's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the salt's
58 °C, 264 kJ/kg, 2.8 and 1.9 kJ/(kg·K); the page's pad of 150 g in 10 × 15 cm,
0.3 W/K; 40 % crystallised at the click from 20 °C, 16.0 kJ warming the pad
itself, 77 % from −15 °C; 11.4 W lost at 58 °C, 34.6 minutes there, the cooling's
15.8 minutes, 44.7 minutes above 40 °C, back at the room's temperature after an
hour and a half; 34.5 kJ, 230 kJ/kg in all, less than the latent heat; twice
the filling, twice as long; 5 mm of wool, 0.166 W/K, 62.3 and 80.6 minutes; the
recharge's 68.1 kJ, the liquid's 23.3 minutes, below 58 °C after 17.4 minutes;
a click at 40 °C, 19 %, 46.8 minutes, 42.9 kJ; the disc's −17 °C; the energy
balance and the course against Kong et al.'s heat loss stepped by hand; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import heat_pack, heatpack_figures

pytestmark = pytest.mark.unit

PAGE = heat_pack.Pad()
WOOL = heat_pack.Pad(wrap_mm=5.0)
#: Out of boiling water, and clicked once it has cooled to 40 °C.
HOT = heat_pack.Pad(start_c=heat_pack.BOIL_C)
LATE = heat_pack.Pad(start_c=40.0)
COLD = heat_pack.Pad(start_c=-15.0, air_c=-15.0)


def minutes(seconds: float, digits: int = 1) -> str:
    return f"{seconds / 60:.{digits}f}"


def test_the_salt_and_the_page_s_pad():
    assert heat_pack.MELT_C == 58.0 and heat_pack.LATENT_J_KG == 264_000.0
    assert heat_pack.LIQUID_J_KG_K == 2800.0 and heat_pack.SOLID_J_KG_K == 1900.0
    assert PAGE.mass_kg == 0.15 and PAGE.start_c == PAGE.air_c == 20.0 and PAGE.wrap_mm == 0.0
    assert math.isclose(heat_pack.AREA_M2, 0.03, rel_tol=1e-15)
    assert f"{heat_pack.loss_w_k(PAGE):.2f}" == "0.30"
    # Its latent heat is the low end of English Wikipedia's "about 264–289 kJ/kg".
    assert 264_000 <= heat_pack.LATENT_J_KG <= 289_000


def test_two_fifths_crystallise_at_the_click_their_heat_warming_the_pad_to_58_c():
    f = heatpack_figures(PAGE)
    assert f.crystallises and f.peak_c == 58.0
    assert f"{100 * f.share:.0f}" == "40" and f"{f.share:.4f}" == "0.4030"
    assert f"{f.at_click_j / 1000:.1f}" == "16.0"
    # The crystals' latent heat is what warms the whole pad, liquid and crystals.
    assert f.at_click_j == pytest.approx(f.share * PAGE.mass_kg * heat_pack.LATENT_J_KG, rel=1e-12)
    # The heat in the pad is the same just before and just after the click.
    before = heat_pack.enthalpy_j_kg(20.0, 0.0)
    after = heat_pack.enthalpy_j_kg(58.0, f.share)
    assert after == pytest.approx(before, rel=1e-12)
    # From the coldest start the engine takes, more than three quarters, never all.
    cold = heatpack_figures(COLD)
    assert f"{100 * cold.share:.0f}" == "77" and cold.share < 1 and cold.peak_c == 58.0


def test_the_pad_holds_58_c_for_34_6_minutes_then_cools_with_15_8():
    f = heatpack_figures(PAGE)
    assert f"{f.loss_w:.1f}" == "11.4"
    assert minutes(f.plateau_s) == "34.6"
    # The other 60 % crystallise on the plateau; 30 minutes in (the preview's
    # moment, at ten minutes a second) the pad is still at 58 °C, 92 % solid.
    assert f"{100 * (1 - f.share):.0f}" == "60" and f"{1 - f.share:.3f}" == "0.597"
    preview = heat_pack.moment(PAGE, 1800.0)
    assert preview.temp_c == 58.0 and f"{100 * preview.solid:.0f}" == "92"
    assert minutes(f.tau_s) == "15.8"
    assert minutes(f.warm_s) == "44.7"
    assert f"{f.settled_s / 3600:.1f}" == "1.5"
    # On the plateau the crystals grow at a steady rate, from 40 % to all of it.
    half = heat_pack.moment(PAGE, f.plateau_s / 2)
    assert half.temp_c == 58.0 and half.solid == pytest.approx((1 + f.share) / 2, rel=1e-12)
    assert heat_pack.moment(PAGE, f.plateau_s).solid == 1.0
    assert heat_pack.moment(PAGE, f.warm_s).temp_c == pytest.approx(40.0, rel=1e-12)
    assert heat_pack.moment(PAGE, f.settled_s).temp_c == pytest.approx(21.0, rel=1e-12)
    # Never above the melting point, every ten seconds from the click to the end.
    assert max(heat_pack.moment(PAGE, 10.0 * k).temp_c for k in range(600)) == 58.0


def test_the_course_follows_kong_s_heat_loss_stepped_by_hand():
    """``m·dH/dt = −UA·(T − T_a)`` by Euler's rule in steps of a tenth of a
    second, the temperature at 58 °C while any liquid is left."""
    ua, m, step = heat_pack.loss_w_k(PAGE), PAGE.mass_kg, 0.1
    heat = heat_pack.enthalpy_j_kg(20.0, 0.0)
    for k in range(1, 60_001):
        solid_at_58 = heat <= 0
        temp = 58.0 + heat / heat_pack.SOLID_J_KG_K if solid_at_58 else 58.0
        heat -= step * ua * (temp - PAGE.air_c) / m
        if k % 6000 == 0:
            exact = heat_pack.moment(PAGE, k * step).temp_c
            assert exact == pytest.approx(58.0 + min(0.0, heat) / heat_pack.SOLID_J_KG_K, abs=2e-3)


def test_it_gives_34_5_kj_230_kj_a_kilogram_less_than_the_latent_heat():
    f = heatpack_figures(PAGE)
    assert f"{f.heat_out_j / 1000:.1f}" == "34.5"
    assert f"{f.heat_out_j / PAGE.mass_kg / 1000:.0f}" == "230"
    assert f.heat_out_j < PAGE.mass_kg * heat_pack.LATENT_J_KG
    # The click's heat stays in the pad: all it gives is the plateau's and the cooling's.
    plateau = (1 - f.share) * PAGE.mass_kg * heat_pack.LATENT_J_KG
    cooling = PAGE.mass_kg * heat_pack.SOLID_J_KG_K * (58.0 - PAGE.air_c)
    assert f.heat_out_j == pytest.approx(plateau + cooling, rel=1e-12)


def test_twice_the_filling_stays_warm_twice_as_long():
    double = heatpack_figures(heat_pack.Pad(mass_kg=0.3))
    page = heatpack_figures(PAGE)
    assert double.share == page.share
    assert double.plateau_s == pytest.approx(2 * page.plateau_s, rel=1e-12)
    assert double.warm_s == pytest.approx(2 * page.warm_s, rel=1e-12)


def test_five_millimetres_of_wool_nearly_halve_the_loss():
    f = heatpack_figures(WOOL)
    assert f"{f.loss_w_k:.3f}" == "0.166"
    assert minutes(f.plateau_s) == "62.3" and minutes(f.warm_s) == "80.6"
    assert f.loss_w_k == pytest.approx(0.03 / (1 / 10 + 0.005 / 0.0623), rel=1e-12)


def test_recharged_in_boiling_water_it_cools_as_a_liquid_past_58_c():
    page = heatpack_figures(PAGE)
    assert f"{page.recharge_j / 1000:.1f}" == "68.1"
    hot = heatpack_figures(HOT)
    assert not hot.crystallises and hot.share == 0.0 and hot.peak_c == 100.0
    assert minutes(hot.tau_s) == "23.3"
    assert minutes(hot.below_melt_s) == "17.4"
    assert heat_pack.moment(HOT, hot.below_melt_s).temp_c == pytest.approx(58.0, rel=1e-12)
    # Liquid all the way: no crystal at any moment.
    assert {heat_pack.moment(HOT, 60.0 * k).solid for k in range(200)} == {0.0}
    # What boiling water gives is what the pad gives back, and its liquid's warmth.
    assert page.recharge_j == pytest.approx(page.heat_out_j + hot.heat_out_j, rel=1e-12)


def test_a_click_at_40_c_crystallises_less_at_once_and_keeps_warm_longer():
    f = heatpack_figures(LATE)
    assert f"{100 * f.share:.0f}" == "19"
    assert minutes(f.plateau_s) == "46.8"
    assert f"{f.heat_out_j / 1000:.1f}" == "42.9"
    assert f.plateau_s > heatpack_figures(PAGE).plateau_s


def test_the_disc_sets_the_pad_off_by_itself_below_minus_17_c():
    assert f"{heat_pack.SELF_START_C:.0f}" == "-17"
    assert heat_pack.START_C[0] > heat_pack.SELF_START_C and heat_pack.AIR_C[0] > heat_pack.SELF_START_C


def test_the_refusals():
    with pytest.raises(ValueError, match="20 g to 1 kg"):
        heat_pack.Pad(mass_kg=0.01)
    with pytest.raises(ValueError, match="−15 to 100 °C"):
        heat_pack.Pad(start_c=math.nan)
    with pytest.raises(ValueError, match="−15 to 35 °C"):
        heat_pack.Pad(air_c=40.0)
    with pytest.raises(ValueError, match="20 mm of wool"):
        heat_pack.Pad(wrap_mm=-1.0)
    with pytest.raises(ValueError, match="naught or more seconds"):
        heat_pack.moment(PAGE, -1.0)
    with pytest.raises(ValueError, match="naught to one"):
        heat_pack.enthalpy_j_kg(20.0, 1.5)


def test_the_six_checks_hold():
    found = results("heatpack")
    assert [r.key for r in found] == ["melting", "share", "plateau", "newton", "content", "surface"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, True, True, False, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("heatpack")}
    assert found["melting"].measured == 58.0
    assert f"{found['share'].expected:.4f}" == "0.4030"
    assert f"{found['plateau'].expected:.1f}" == "2073.7" and minutes(found["plateau"].expected) == "34.6"
    assert f"{found['newton'].expected:.1f}" == "38.9"
    assert f"{found['newton'].expected:.2f}" == "38.86"
    assert f"{found['content'].expected:.1f}" == "229.8"
    assert f"{100 * found['surface'].deviation:.1f}" == "3.2" and found["surface"].tolerance == 0.05
    assert found["surface"].expected == 56.2 and found["newton"].tolerance == 1e-9
    assert found["newton"].setting["wrap_mm"] == 5.0
    for r in found.values():
        assert r.setting["mass_kg"] == 0.15 and r.setting["start_c"] == r.setting["air_c"] == 20.0
