"""Fire from air's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
piston, 6.5 mm and 10 cm, 3.32 cm³; squeezed to a third from 20 °C, 181.8 °C
without loss and 128.2 °C in a tenth of a second, 4.16 bar, 10.4 N, 0.435 J of
which 0.125 J into the wall; to a 25th 789.2 °C and 91.8 bar without loss, 2.21
J against 1.08 J at the room's temperature, 634.1 °C and 257 N in a tenth of a
second, 1.95 J of which 0.19 J into the wall; Wikipedia's engine's 753.6 K;
cotton's 235 °C reached at 3.96:1 without loss, paper's 506 K at 3.91, char
cloth's 349 °C at 6.56; the least squeeze at pushes of 10 ms, 0.1 s, 1 s and
3 s, 4.1, 5.7, 15.7 and 29.4, none at 10 s; at 25:1 cotton up to a push of
2.3 s; the time constant 62 ms at the start, 0.30 s at the end of the 25:1
push; a 14 mm bore 4.4:1 but 4.6 times the force; the conductivity's table; a
slow push's Boyle; the hottest growing with the squeeze and falling with the
stroke's time; the steps converged; the refusals; and the checks' figures
held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import fire_piston, piston_figures

pytestmark = pytest.mark.unit

PAGE = fire_piston.Piston()
COTTON = fire_piston.ignition_k("cotton")


def _c(kelvin: float) -> float:
    return kelvin - fire_piston.ZERO_C_K


def test_the_page_s_piston_is_6_5_mm_across_10_cm_long_3_32_cubic_centimetres():
    assert PAGE.bore_m == 0.0065 and PAGE.length_m == 0.10 and PAGE.room_k == 293.15
    assert PAGE.ratio == 3.0 and PAGE.stroke_s == 0.1 and PAGE.wall == "cools"
    assert fire_piston.START_TINDER == "cotton"
    assert f"{fire_piston.volume_m3(PAGE) * 1e6:.2f}" == "3.32"


def test_squeezed_to_a_third_the_air_would_reach_181_8_c_and_reaches_128_2_c_in_a_tenth_of_a_second():
    f = piston_figures(PAGE, "cotton")
    assert f"{_c(f.adiabatic_k):.1f}" == "181.8" and f"{_c(f.peak_k):.1f}" == "128.2"
    assert f.peak_k == f.end_k and not f.lights
    assert f"{f.end_pa / 1e5:.2f}" == "4.16" and f"{f.force_n:.1f}" == "10.4"
    assert f"{f.work_j:.3f}" == "0.435" and f"{f.lost_j:.3f}" == "0.125"
    assert f.kept_j + f.lost_j == pytest.approx(f.work_j, rel=1e-15)
    assert f.slowest_s is None


def test_to_a_25th_789_2_c_and_91_8_bar_without_loss_2_21_j_against_1_08_j_at_room_temperature():
    still = replace(PAGE, ratio=25.0, wall="insulates")
    f = piston_figures(still, "cotton")
    assert f"{_c(f.peak_k):.1f}" == "789.2" and f"{f.end_pa / 1e5:.1f}" == "91.8"
    # 480 Runge–Kutta steps against the closed form: some billionths.
    assert f.peak_k == pytest.approx(293.15 * 25**0.4, rel=1e-8)
    assert f.end_pa == pytest.approx(f.adiabatic_pa, rel=1e-8)
    assert f"{f.work_j:.2f}" == "2.21" and f"{f.isothermal_work_j:.2f}" == "1.08"
    assert f.lost_j == pytest.approx(0.0, abs=1e-8)
    assert f.slowest_s == fire_piston.SLOWEST_S


def test_wikipedia_s_engine_squeezed_ten_to_one_from_300_k_reaches_753_6_k():
    f = piston_figures(replace(PAGE, ratio=10.0, room_k=300.0, wall="insulates"), "cotton")
    assert f"{f.peak_k:.1f}" == "753.6"


def test_in_a_tenth_of_a_second_to_a_25th_634_1_c_257_n_and_0_19_j_into_the_wall():
    f = piston_figures(replace(PAGE, ratio=25.0), "cotton")
    assert f"{_c(f.peak_k):.1f}" == "634.1" and f.lights
    assert f"{f.force_n:.0f}" == "257"
    assert f"{f.work_j:.2f}" == "1.95" and f"{f.kept_j:.2f}" == "1.76" and f"{f.lost_j:.2f}" == "0.19"
    assert f"{f.slowest_s:.1f}" == "2.3"


def test_cotton_needs_3_96_to_1_without_loss_paper_3_91_char_cloth_6_56():
    assert f"{_c(COTTON):.0f}" == "235"
    assert fire_piston.ignition_k("paper") == 506.0 and f"{_c(506.0):.0f}" == "233"
    assert f"{_c(fire_piston.ignition_k('charcloth')):.0f}" == "349"
    ratios = {name: piston_figures(PAGE, name).adiabatic_ratio for name, _ in fire_piston.TINDERS}
    assert {name: f"{r:.2f}" for name, r in ratios.items()} == {"cotton": "3.96", "paper": "3.91", "charcloth": "6.56"}
    # Some 25 times rather than 4: the least squeeze without loss rounds to four.
    assert round(ratios["cotton"]) == 4
    # Without loss the halving finds the closed form.
    still = piston_figures(replace(PAGE, wall="insulates"), "cotton")
    assert still.least_ratio == pytest.approx(ratios["cotton"], rel=1e-9)


def test_the_faster_the_push_the_less_squeeze_cotton_needs():
    least = {t: fire_piston.least_ratio(replace(PAGE, stroke_s=t), COTTON) for t in (0.01, 0.1, 1.0, 3.0, 10.0)}
    assert {t: None if r is None else f"{r:.1f}" for t, r in least.items()} == {
        0.01: "4.1",
        0.1: "5.7",
        1.0: "15.7",
        3.0: "29.4",
        10.0: None,
    }
    # At the least squeeze found the air just reaches cotton's temperature.
    at = fire_piston.peak_k(replace(PAGE, ratio=least[0.1] or 0.0))
    assert at >= COTTON and at - COTTON < 1e-6


def test_char_cloth_needs_9_6_to_1_in_a_tenth_of_a_second():
    assert f"{piston_figures(PAGE, 'charcloth').least_ratio:.1f}" == "9.6"


def test_the_wall_drains_the_air_in_62_ms_at_first_and_0_30_s_squeezed_to_a_25th():
    assert f"{piston_figures(PAGE, 'cotton').start_tau_s * 1000:.0f}" == "62"
    assert f"{piston_figures(replace(PAGE, ratio=25.0), 'cotton').end_tau_s:.2f}" == "0.30"
    # τ = ρ·c_v/(k·λ²) with ρ·c_v from the ideal gas: R and M cancel out of it.
    rho_cv = 1.2041 * 287.05 / 0.4 * (101_325.0 / (1.2041 * 287.05 * 293.15))
    a, b = (fire_piston.J01 / 0.00325) ** 2, (math.pi / 0.1) ** 2
    tau = rho_cv / (fire_piston.conductivity(293.15) * (a + b))
    assert fire_piston.time_constant_s(PAGE, 1.0, 293.15) == pytest.approx(tau, rel=1e-12)


def test_a_14_mm_bore_needs_only_4_4_to_1_but_4_6_times_the_force():
    wide = replace(PAGE, bore_m=0.014)
    assert f"{piston_figures(wide, 'cotton').least_ratio:.1f}" == "4.4"
    assert f"{(0.014 / 0.0065) ** 2:.1f}" == "4.6"
    ratio = fire_piston.area_m2(wide) / fire_piston.area_m2(PAGE)
    assert ratio == pytest.approx((0.014 / 0.0065) ** 2, rel=1e-12)


def test_the_conductivity_is_the_tprc_table_read_linearly():
    assert fire_piston.conductivity(300.0) == 0.02614 and fire_piston.conductivity(1500.0) == 0.0870
    assert fire_piston.conductivity(550.0) == pytest.approx((0.03951 + 0.0456) / 2, rel=1e-12)
    assert f"{fire_piston.conductivity(293.15):.5f}" == "0.02561"
    temps, ks = zip(*fire_piston.AIR_W_M_K, strict=True)
    assert list(temps) == sorted(temps) and list(ks) == sorted(ks)


def test_a_push_of_twenty_seconds_follows_boyle_s_law_to_a_quarter_of_a_percent():
    f = piston_figures(replace(PAGE, ratio=2.0, stroke_s=20.0), "cotton")
    assert f.end_pa / f.isothermal_pa - 1 == pytest.approx(0.0024, abs=5e-5)
    assert f"{f.end_k - PAGE.room_k:.1f}" == "0.7"


def test_the_hottest_grows_with_the_squeeze_and_falls_with_the_push_s_time():
    for bore in (0.004, 0.0065, 0.02):
        p = replace(PAGE, bore_m=bore)
        by_ratio = [fire_piston.peak_k(replace(p, ratio=r)) for r in (1.0, 1.5, 2, 4, 8, 16, 30, 40)]
        assert by_ratio == sorted(by_ratio)
        by_time = [fire_piston.peak_k(replace(p, ratio=25.0, stroke_s=t)) for t in (0.001, 0.01, 0.1, 1.0, 10.0, 20.0)]
        assert by_time == sorted(by_time, reverse=True)


def test_the_steps_are_fine_enough_four_times_as_many_change_the_hottest_by_a_ten_thousandth_of_a_kelvin():
    assert fire_piston.LEAST_STEPS == 480 and fire_piston.HALVINGS == 40
    for p in (
        replace(PAGE, ratio=25.0),
        replace(PAGE, ratio=25.0, stroke_s=10.0),
        replace(PAGE, bore_m=0.003, length_m=0.05, ratio=40.0, stroke_s=20.0),
        replace(PAGE, bore_m=0.03, length_m=0.5, ratio=40.0, stroke_s=0.001),
    ):
        n = fire_piston.steps(p)
        assert n % fire_piston.SAMPLES == 0 and n >= fire_piston.LEAST_STEPS
        coarse = fire_piston._stroke(p, n)[2]
        fine = fire_piston._stroke(p, 4 * n)[2]
        assert abs(coarse - fine) < 1e-4


def test_the_run_keeps_the_push_and_the_hold_the_hold_only_cools():
    r = fire_piston.run(replace(PAGE, ratio=25.0))
    assert len(r.t_s) == 2 * fire_piston.SAMPLES + 1
    assert r.t_s[0] == 0.0 and r.t_s[fire_piston.SAMPLES] == pytest.approx(0.1, rel=1e-12)
    assert r.t_s[-1] == pytest.approx(0.2, rel=1e-12)
    assert r.temp_k[fire_piston.SAMPLES] == r.end_k == r.peak_k
    hold = r.temp_k[fire_piston.SAMPLES :]
    assert hold == sorted(hold, reverse=True) and hold[-1] > PAGE.room_k
    assert r.work_j[-1] == r.end_work_j
    insulated = fire_piston.run(replace(PAGE, ratio=25.0, wall="insulates"))
    assert insulated.temp_k[-1] == insulated.end_k


def test_the_engine_refuses_what_no_exhibit_can_be():
    for bad, words in (
        ({"bore_m": 0.002}, "3 to 30 mm"),
        ({"length_m": 1.0}, "5 to 50 cm"),
        ({"ratio": 0.5}, "1 to 40 times"),
        ({"stroke_s": 0.0}, "0.001 to 20 s"),
        ({"room_k": 400.0}, "−50 to 60 °C"),
        ({"wall": "glass"}, "cools or insulates"),
        ({"ratio": math.nan}, "1 to 40 times"),
    ):
        with pytest.raises(ValueError, match=words):
            fire_piston.Piston(**bad)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="no tinder"):
        fire_piston.ignition_k("straw")
    with pytest.raises(ValueError, match="100 to 1500 K"):
        fire_piston.conductivity(2000.0)
    with pytest.raises(ValueError, match="at most one"):
        fire_piston.time_constant_s(PAGE, 0.0, 300.0)
    with pytest.raises(ValueError, match="above naught kelvin"):
        fire_piston.least_ratio(PAGE, -1.0)
    with pytest.raises(ValueError, match="above naught kelvin"):
        fire_piston.slowest_s(PAGE, math.inf)


def test_a_room_as_hot_as_the_tinder_needs_no_squeeze():
    assert fire_piston.least_ratio(PAGE, 290.0) == 1.0


def test_the_five_checks_hold():
    found = results("piston")
    assert [r.key for r in found] == ["engine", "ucsb", "cotton", "work", "slow"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("piston")}
    assert f"{found['engine'].expected:.1f}" == "753.6"
    assert f"{found['ucsb'].expected:.1f}" == "44.3"
    assert f"{found['cotton'].expected:.3f}" == "3.956"
    assert f"{found['work'].expected:.3f}" == "2.206"
    assert f"{found['slow'].expected:.0f}" == "202650"
    assert f"{100 * found['slow'].deviation:.2f}" == "0.24"
    assert f"{fire_piston.volume_m3(PAGE) * 1e6:.3f}" == "3.318"
    assert f"{(fire_piston.fahrenheit_k(455.0)):.2f}" == "508.15"
    assert f"{found['ucsb'].measured:.2f}" == "44.31" and found["ucsb"].setting["ratio"] == 15.0
    assert found["work"].setting["ratio"] == 25.0 and found["engine"].setting["room_k"] == 300.0
    assert f"{300.0 - fire_piston.ZERO_C_K:.2f}" == "26.85"
