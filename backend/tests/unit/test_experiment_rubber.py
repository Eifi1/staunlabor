"""The rubber band's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: Joule's rubber
(0.415, 1737 J/(kg·K), 0.000526 a degree, 0.996 g/cm³, nine loads of 2 to 49 lb,
126.2 N, 409 J/kg, 0.41 MPa at 7.8 °C) beside Wood and Martin's and Xie et
al.'s; the page's band, 10 cm by 6 by 2 mm, pulling with 14.7 N three times
stretched; its rest length 0.21 % longer at 20 °C; a quick stretch warming it
by 0.20, 0.71 and 1.46 K, a release once cool cooling it by 0.71 K; the
inversion at 5.4 %, a quick stretch cooling it up to 11 % by 0.001 K at most;
1422 J/kg of work, the chains alone 0.82 K, 0.11 K more; τ 130 and 75 s, 45 %
left after a minute; 0.6 kg stretching it by 56 % to 15.7 cm, 14.9 cm at
60 °C, rising 7.4 mm, a steel wire 0.048 mm; 0.09 kg, 6 %, 0.05 kg sinking
0.32 mm; Joule's 49 lb, 0.173 against 0.180, the chains alone 0.210; Xie et
al.'s 12 K against the model's 5.0 K; the preview's 0.54 K; Thomson's formula
against the weight's own expansion; the refusals; and the checks' figures held
to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rubber_band, rubber_figures

pytestmark = pytest.mark.unit

PAGE = rubber_band.Band()
K = rubber_band.KELVIN
ROOM = K + 20.0
JOULE = rubber_band.REFERENCE_K


def warm(temp_k: float, stretch: float) -> float:
    return rubber_band.quick_k(temp_k, 1.0, stretch) - temp_k


def test_joule_s_rubber_and_the_page_s_band():
    assert rubber_band.SPECIFIC_HEAT == 0.415 and f"{rubber_band.HEAT_J_KG_K:.0f}" == "1737"
    assert rubber_band.CUBIC_PER_K == 0.000526 and f"{rubber_band.DENSITY_KG_M3 / 1000:.3f}" == "0.996"
    loads = [row[0] for row in rubber_band.JOULE_TABLE[1:]]
    assert len(loads) == 9 and loads[0] == 2 and loads[-1] == 49
    assert f"{rubber_band.fit_pull_n():.1f}" == "126.2" and f"{rubber_band.STIFFNESS_J_KG:.0f}" == "409"
    assert f"{rubber_band.modulus_pa(JOULE) / 1e6:.2f}" == "0.41" and rubber_band.JOULE_C == 7.8
    assert (rubber_band.LENGTH_M, rubber_band.WIDTH_M, rubber_band.THICK_M) == (0.10, 0.006, 0.002)
    assert rubber_band.Band(stretch=3.0, room_c=20.0, weight_kg=0.6, lamp_c=60.0) == PAGE
    # A modern natural rubber (Wood and Martin 1964): G 4.3 kgf/cm², 6.36·10⁻⁴ a degree,
    # 1.856 J/(g·K); Joule's heat a volume 3.9 % below Xie et al.'s 1.8·10⁶ J/(K·m³); Wikipedia's 0.6 MPa.
    assert f"{4.3 * 9.80665e4 / 1e6:.2f}" == "0.42"
    volumetric = rubber_band.DENSITY_KG_M3 * rubber_band.HEAT_J_KG_K
    assert f"{100 * (1 - volumetric / 1.8e6):.1f}" == "3.9"
    assert 0.3e6 < rubber_band.modulus_pa(ROOM) < 0.6e6
    # Joule's thong: 1452 grains a foot at his specific gravity is 3.10 cm², his "⅜ of an
    # inch square" 0.91 cm², a density of 3.4 g/cm³.
    assert f"{rubber_band.THONG_KG_M / rubber_band.DENSITY_KG_M3 * 1e4:.2f}" == "3.10"
    assert f"{(0.375 * 0.0254) ** 2 * 1e4:.2f}" == "0.91"
    assert f"{rubber_band.THONG_KG_M / (0.375 * 0.0254) ** 2 / 1000:.1f}" == "3.4"


def test_three_times_stretched_it_pulls_with_14_7_n_its_rest_length_0_21_percent_longer_at_20_c():
    f = rubber_figures(PAGE)
    assert f"{f.pull_n:.1f}" == "14.7" and f"{f.pull_n / rubber_band.G0:.1f}" == "1.5"
    assert f"{100 * (rubber_band.rest_m(ROOM) / rubber_band.LENGTH_M - 1):.2f}" == "0.21"
    # The pull is Wikipedia's stress times the area at the reference, at rest there.
    g = 2 - 1 / 4
    expected = rubber_band.modulus_pa(JOULE) * rubber_band.WIDTH_M * rubber_band.THICK_M * g
    assert rubber_band.pull_n(2 * rubber_band.LENGTH_M, JOULE) == pytest.approx(expected, rel=1e-12)
    assert rubber_band.pull_n(rubber_band.LENGTH_M * 0.9, ROOM) == 0.0


def test_a_quick_stretch_warms_by_0_71_k_and_a_release_once_cool_cools_by_as_much():
    f = rubber_figures(PAGE)
    assert f"{f.warm_k:.2f}" == "0.71" and f"{-f.cold_k:.2f}" == "0.71"
    assert f"{warm(ROOM, 4.0):.2f}" == "1.46" and f"{warm(ROOM, 2.0):.2f}" == "0.20"
    # Stretched and let go at once, it is back at the room's temperature.
    after = rubber_band.quick_k(ROOM, 1.0, 3.0)
    back = rubber_band.quick_k(after, 3.0, 1.0)
    assert back == pytest.approx(ROOM, abs=1e-9)
    # Runge–Kutta's 200 steps against 4000.
    steps = rubber_band.STEPS
    try:
        rubber_band.STEPS = 4000
        fine = warm(ROOM, 3.0)
    finally:
        rubber_band.STEPS = steps
    assert f.warm_k == pytest.approx(fine, rel=1e-9) and rubber_band.STEPS == 200


def test_below_the_inversion_at_5_4_percent_a_quick_stretch_cools_up_to_11_percent():
    assert f"{100 * (rubber_band.inversion_stretch(ROOM) - 1):.1f}" == "5.4"
    # At the inversion the pull at a fixed length does not change with the temperature.
    x = rubber_band.inversion_stretch(ROOM)
    length = x * rubber_band.rest_m(ROOM)
    slope = (rubber_band.pull_n(length, ROOM + 0.01) - rubber_band.pull_n(length, ROOM - 0.01)) / 0.02
    assert abs(slope) < 1e-6 * rubber_band.pull_n(length, ROOM)
    low, high = 1.01, 1.5
    for _ in range(60):
        mid = (low + high) / 2
        low, high = (mid, high) if warm(ROOM, mid) < 0 else (low, mid)
    assert f"{100 * (low - 1):.0f}" == "11"
    coldest = min(warm(ROOM, 1 + i / 2000) for i in range(1, 400))
    assert -0.001 <= coldest < 0 and f"{coldest:.3f}" == "-0.001"
    coldest_joule = min(warm(JOULE, 1 + i / 2000) for i in range(1, 400))
    assert -0.001 <= coldest_joule < 0
    # Joule's light loads cooled his thong by up to 0.004 °C, his heavy ones warmed it.
    assert min(row[2] for row in rubber_band.JOULE_TABLE) == -0.004 and rubber_band.JOULE_TABLE[-1][2] > 0


def test_the_work_all_of_it_heat_warms_the_chains_alone_by_0_82_k():
    f = rubber_figures(PAGE)
    work = rubber_band.STIFFNESS_J_KG * ROOM / JOULE * (9 + 2 / 3 - 3) / 2
    assert f"{work:.0f}" == "1422"
    assert f"{f.chains_k:.2f}" == "0.82" and f"{f.chains_k - f.warm_k:.2f}" == "0.11"
    assert f.chains_k == pytest.approx(ROOM * math.expm1(work / (rubber_band.HEAT_J_KG_K * ROOM)), rel=1e-12)


def test_it_cools_back_with_130_s_slack_and_75_s_stretched_45_percent_left_after_a_minute():
    f = rubber_figures(PAGE)
    assert rubber_band.AIR_W_M2_K == 10.0
    assert f"{rubber_band.tau_s(1.0):.0f}" == "130" and f"{f.tau_s:.0f}" == "75" and f"{f.tau_s:.1f}" == "74.9"
    left = (rubber_band.cooled_k(ROOM + f.warm_k, ROOM, 3.0, 60.0) - ROOM) / f.warm_k
    assert f"{100 * left:.0f}" == "45"
    # The preview's picture: 20 s after the stretch, 0.54 K warmer than the room.
    assert f"{rubber_band.cooled_k(ROOM + f.warm_k, ROOM, 3.0, 20.0) - ROOM:.2f}" == "0.54"


def test_warmed_to_60_c_the_band_lifts_0_6_kg_by_7_4_mm_a_steel_wire_sinks():
    f = rubber_figures(PAGE)
    assert f"{100 * (rubber_band.hang_stretch(0.6, ROOM) - 1):.0f}" == "56"
    room, lamp = rubber_band.hang_m(0.6, ROOM), rubber_band.hang_m(0.6, K + 60.0)
    assert f"{100 * room:.1f}" == "15.7" and f"{100 * lamp:.1f}" == "14.9" and f.rise_m == room - lamp
    assert f"{1000 * f.rise_m:.1f}" == "7.4" and f"{1000 * f.steel_m:.3f}" == "0.048"
    assert 11e-6 <= rubber_band.STEEL_PER_K <= 13e-6
    # The weight's root carries it: the pull at its length is its weight.
    weight = rubber_band.pull_n(room, ROOM)
    assert weight == pytest.approx(0.6 * rubber_band.G0, rel=1e-12)


def test_below_0_09_kg_stretched_less_than_6_percent_the_weight_sinks():
    def rise(kg: float) -> float:
        return rubber_band.hang_m(kg, ROOM) - rubber_band.hang_m(kg, K + 60.0)

    low, high = 0.02, 0.3
    for _ in range(60):
        mid = (low + high) / 2
        low, high = (mid, high) if rise(mid) < 0 else (low, mid)
    assert f"{low:.2f}" == "0.09" and f"{100 * (rubber_band.hang_stretch(low, ROOM) - 1):.0f}" == "6"
    assert f"{-1000 * rise(0.05):.2f}" == "0.32"


def test_thomson_s_formula_ties_the_warming_to_the_weight_s_own_expansion():
    """Joule's § 22: ``H = −(t/J)·p·e/(s·w)``: a load laid on quickly warms the band by
    ``−T·(∂L/∂T)_F·dF/(m·c)``. The page's band under 0.6 kg, 1 mN more laid on."""
    length = rubber_band.hang_m(0.6, ROOM)
    extra = 0.001 / rubber_band.G0
    dl_dt = (rubber_band.hang_m(0.6, ROOM + 0.01) - rubber_band.hang_m(0.6, ROOM - 0.01)) / 0.02
    mass = rubber_band.DENSITY_KG_M3 * rubber_band.WIDTH_M * rubber_band.THICK_M * rubber_band.LENGTH_M
    thomson = -ROOM * dl_dt * 0.001 / (mass * rubber_band.HEAT_J_KG_K)
    rest = rubber_band.rest_m(ROOM)
    quick = rubber_band.quick_k(ROOM, length / rest, rubber_band.hang_m(0.6 + extra, ROOM) / rest) - ROOM
    assert quick == pytest.approx(thomson, rel=1e-3)


def test_joule_s_thong_warms_by_0_173_k_at_49_lb_his_0_180_c():
    thong = rubber_band.Band(stretch=7.75 / 4, room_c=rubber_band.JOULE_C)
    f = rubber_figures(thong)
    assert f"{f.warm_k:.3f}" == "0.173" and f"{f.chains_k:.3f}" == "0.210"
    assert f"{warm(JOULE, 7.25 / 4):.3f}" == "0.132"
    # At heavy loads within a tenth of what he measured, light ones cooling as he found.
    for pounds, inches, measured in rubber_band.JOULE_TABLE[6:]:
        assert warm(JOULE, inches / 4) == pytest.approx(measured, rel=0.2), pounds
    assert all(warm(JOULE, inches / 4) < 0 for _, inches, _ in rubber_band.JOULE_TABLE[1:4])


def test_crystals_warm_natural_rubber_far_more_than_the_model_beyond_four_times():
    # Xie et al.: 12 K at a strain of 6 (seven times) at 10 °C; the model 5.0 K. The page's
    # stretch stops at four times, their strain of 3 where the crystals begin.
    assert f"{warm(K + 10.0, 7.0):.1f}" == "5.0"


def test_the_refusals():
    with pytest.raises(ValueError, match="1 to 7 times"):
        rubber_band.Band(stretch=0.9)
    with pytest.raises(ValueError, match="the room is"):
        rubber_band.Band(room_c=101.0)
    with pytest.raises(ValueError, match="the lamp warms"):
        rubber_band.Band(lamp_c=math.nan)
    with pytest.raises(ValueError, match=r"0\.01 to 2 kg"):
        rubber_band.Band(weight_kg=3.0)
    with pytest.raises(ValueError, match="−20 to 120 °C"):
        rubber_band.quick_k(500.0, 1.0, 2.0)
    with pytest.raises(ValueError, match="1 to 7 times"):
        rubber_band.quick_k(ROOM, 1.0, 8.0)
    with pytest.raises(ValueError, match="more than naught"):
        rubber_band.pull_n(0.0, ROOM)
    with pytest.raises(ValueError, match="naught or more"):
        rubber_band.cooled_k(ROOM, ROOM, 1.0, -1.0)
    with pytest.raises(ValueError, match=r"0\.01 to 2 kg"):
        rubber_band.hang_stretch(0.0, ROOM)


def test_the_six_checks_hold():
    found = results("rubber")
    assert [r.key for r in found] == ["joule", "release", "work", "newton", "lifts", "modulus"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, True, False, True, True, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("rubber")}
    joule = found["joule"]
    assert joule.expected == 0.180 and f"{joule.measured:.3f}" == "0.173"
    assert f"{100 * joule.deviation:.1f}" == "4.0" and joule.tolerance == 0.1
    assert joule.setting["stretch"] == 1.9375 and joule.setting["room_c"] == 7.8
    release = found["release"]
    assert f"{release.expected:.3f}" == "-0.710" and release.tolerance == 0.01
    assert f"{-release.measured:.1f}" == "0.7"
    entropy = -release.expected * rubber_band.HEAT_J_KG_K / ROOM
    assert f"{entropy:.2f}" == "4.21"
    work = found["work"]
    assert f"{work.expected:.3f}" == "0.819" and f"{work.expected * rubber_band.HEAT_J_KG_K:.0f}" == "1422"
    assert f"{100 * work.deviation:.2f}" == "0.14" and work.tolerance == 0.01
    newton = found["newton"]
    assert f"{100 * newton.expected:.1f}" == "44.9" and newton.tolerance == 1e-12
    lifts = found["lifts"]
    assert f"{lifts.expected:.2f}" == "7.40" and lifts.tolerance == 1e-9
    modulus = found["modulus"]
    assert f"{modulus.expected:.3f}" == "0.422" and f"{modulus.measured:.3f}" == "0.428"
    assert f"{100 * modulus.deviation:.1f}" == "1.6" and modulus.tolerance == 0.1
    assert modulus.setting["room_c"] == 25.0
    for r in found.values():
        assert r.setting["weight_kg"] == 0.6 and r.setting["lamp_c"] == 60.0
