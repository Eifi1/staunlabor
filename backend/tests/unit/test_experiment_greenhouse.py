"""Why the earth does not freeze: the engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: the sun's
1361 W/m², a quarter of it 340.25 W/m², 0.30 sent back, 238.2 W/m² kept;
254.6 K, −18.6 °C, without absorbing air; under the layer of 0.78 288.1 K,
14.9 °C, the layer 242.2 K, −30.9 °C, 33.5 K warmer, over 30; with a layer that
absorbs everything 302.7 K, 29.6 °C; the arrows 102.1, 390.5, 85.9, 304.6 and
152.3 W/m², 238.2 W/m² out; the greenhouse effect 152.3 W/m², 0.39 of the
ground's; twice the CO₂ 3.71 W/m², Δε 0.019, 16.0 °C, 1.13 K warmer, with the
water vapour 2.29 K, 17.2 °C; half 1.11 K cooler, four times as much as twice
with the water vapour; the young sun's 70 %, 953 W/m², −9.6 °C; the albedo 0 and
0.6, 41.8 °C and −22.7 °C; the layer full at 1, the CO₂ no longer counting;
C 2.10·10⁸ J/(m²·K), λ 3.31 W/(m²·K), τ 2.0 years, 63 % of the way after two
years, 15 years drawn; from the bare earth to the air, −6.9, 1.1, 11.6 and
14.6 °C after 1, 2, 5 and 10 years; the steps against a finer one and the
closed solution; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import greenhouse, greenhouse_figures

pytestmark = pytest.mark.unit

G = greenhouse
PAGE = G.Planet()
K = G.KELVIN


def one(value: float, digits: int = 1) -> str:
    return f"{value:.{digits}f}"


def at(run: G.Course, year: float) -> float:
    return run.surface_k[run.year.index(year)]


def test_the_page_s_earth_keeps_238_2_w_m2_of_its_sunlight():
    assert (PAGE.solar_w_m2, PAGE.albedo, PAGE.absorbed, PAGE.co2_ppm, PAGE.vapour) == (1361.0, 0.3, 0.78, 278.0, False)
    f = greenhouse_figures(PAGE)
    assert PAGE.solar_w_m2 / 4 == 340.25
    assert one(f.absorbed_w_m2) == "238.2"
    assert G.SIGMA_W_M2_K4 == 5.670374419e-8


def test_without_absorbing_air_the_earth_is_minus_18_6_c():
    f = greenhouse_figures(PAGE)
    assert one(f.bare_k) == "254.6" and one(f.bare_k - K) == "-18.6"
    bare = greenhouse_figures(G.Planet(absorbed=0.0))
    assert bare.surface_k == pytest.approx(f.bare_k, rel=1e-15)
    # Stefan and Boltzmann: the bare ground radiates what it keeps.
    assert G.SIGMA_W_M2_K4 * f.bare_k**4 == pytest.approx(f.absorbed_w_m2, rel=1e-14)


def test_under_wikipedia_s_layer_14_9_c_33_5_k_warmer():
    f = greenhouse_figures(PAGE)
    assert one(f.surface_k) == "288.1" and one(f.surface_k - K) == "14.9"
    assert one(f.air_k) == "242.2" and one(f.air_k - K) == "-30.9"
    assert one(f.greenhouse_k) == "33.5" and f.greenhouse_k > 30
    # The layer's own balance, 2εσTa⁴ = εσTs⁴, and the ground's, Q + εσTa⁴ = σTs⁴.
    s = G.SIGMA_W_M2_K4
    assert 2 * s * f.air_k**4 == pytest.approx(s * f.surface_k**4, rel=1e-14)
    assert f.absorbed_w_m2 + 0.78 * s * f.air_k**4 == pytest.approx(s * f.surface_k**4, rel=1e-14)
    full = greenhouse_figures(G.Planet(absorbed=1.0))
    assert one(full.surface_k) == "302.7" and one(full.surface_k - K) == "29.6"
    assert full.surface_k == pytest.approx(2**0.25 * f.bare_k, rel=1e-14)
    # The more the air absorbs, the warmer the ground.
    grounds = [G.surface_k(G.Planet(absorbed=e / 20)) for e in range(21)]
    assert grounds == sorted(grounds)


def test_the_arrows_balance_at_the_ground_the_layer_and_the_top():
    f = greenhouse_figures(PAGE)
    a = G.flows(PAGE, f.surface_k)
    assert one(a.reflected) == "102.1" and one(a.absorbed) == "238.2" and a.sun == 340.25
    assert one(a.ground) == "390.5" and one(a.window) == "85.9" and one(a.taken) == "304.6"
    assert one(a.air) == "152.3" and one(a.out) == "238.2"
    assert a.out == pytest.approx(a.absorbed, rel=1e-14), "as much to space as kept"
    assert a.absorbed + a.air == pytest.approx(a.ground, rel=1e-14), "the ground's income is what it radiates"
    assert 2 * a.air == pytest.approx(a.taken, rel=1e-14), "the layer sends both ways what it takes"
    assert a.sun == pytest.approx(a.reflected + a.absorbed, rel=1e-15)


def test_the_greenhouse_effect_152_3_w_m2_0_39_of_the_ground_s():
    f = greenhouse_figures(PAGE)
    assert one(f.effect_w_m2) == "152.3" and one(f.effect_share, 2) == "0.39"
    assert f.effect_share == pytest.approx(PAGE.absorbed / 2, rel=1e-14)
    # What the layer sends down is the greenhouse effect.
    assert f.effect_w_m2 == pytest.approx(G.flows(PAGE, f.surface_k).air, rel=1e-13)


def test_twice_the_co2_3_71_w_m2_0_019_1_13_k():
    doubled = G.Planet(co2_ppm=556.0)
    f = greenhouse_figures(doubled)
    assert one(f.forcing_w_m2, 2) == "3.71" and f.forcing_w_m2 == pytest.approx(5.35 * math.log(2), rel=1e-15)
    assert one(f.window_step, 3) == "0.019"
    assert one(f.surface_k - K) == "16.0" and one(f.warming_k, 2) == "1.13"
    # The step is Wikipedia's ΔF↑ = Δε(σTa⁴ − σTs⁴) at the earth before the CO₂.
    before = greenhouse_figures(PAGE)
    s = G.SIGMA_W_M2_K4
    assert f.window_step == pytest.approx(f.forcing_w_m2 / (s * before.surface_k**4 - s * before.air_k**4), rel=1e-14)
    wet = greenhouse_figures(G.Planet(co2_ppm=556.0, vapour=True))
    assert one(wet.warming_k, 2) == "2.29" and one(wet.surface_k - K) == "17.2"
    assert wet.window_step == pytest.approx(2 * f.window_step, rel=1e-15)
    # Half as much cools by nearly as much; four times as much is twice with the water vapour.
    assert one(greenhouse_figures(G.Planet(co2_ppm=139.0)).warming_k, 2) == "-1.11"
    assert G.surface_k(G.Planet(co2_ppm=1112.0)) == pytest.approx(wet.surface_k, rel=1e-14)


def test_the_young_sun_the_albedo_and_a_full_layer():
    assert one(0.7 * PAGE.solar_w_m2, 0) == "953"
    assert one(G.surface_k(G.Planet(solar_w_m2=953.0)) - K) == "-9.6"
    assert one(G.surface_k(G.Planet(albedo=0.0)) - K) == "41.8"
    assert one(G.surface_k(G.Planet(albedo=0.6)) - K) == "-22.7"
    full = G.Planet(absorbed=1.0, co2_ppm=556.0)
    assert G.capped(full) and G.emissivity(full) == 1.0
    assert G.surface_k(full) == G.surface_k(G.Planet(absorbed=1.0)), "the layer has nothing more to take"
    assert not G.capped(PAGE) and not G.capped(G.Planet(absorbed=0.95, co2_ppm=1120.0))
    assert G.capped(G.Planet(absorbed=0.0, co2_ppm=140.0)) and G.emissivity(G.Planet(absorbed=0.0, co2_ppm=140.0)) == 0


def test_the_ocean_takes_two_years():
    assert one(G.CAPACITY_J_M2_K / 1e8, 2) == "2.10"
    assert (G.OCEAN_SHARE, G.MIXED_M, G.SEAWATER_KG_M3, G.SEAWATER_J_KG_K) == (0.7, 70.0, 1025.0, 4186.0)
    assert G.STEP_Y == 0.05 and G.STEP_Y * G.SAMPLE_EVERY == 0.1 and G.SPAN_TAUS == 5.0
    f = greenhouse_figures(PAGE)
    assert one(f.planck_w_m2_k, 2) == "3.31" and one(f.time_constant_y) == "2.0"
    assert f.planck_w_m2_k == pytest.approx(4 * f.absorbed_w_m2 / f.surface_k, rel=1e-14)
    assert G.span_y(PAGE) == 15.0
    run = G.course(G.Planet(co2_ppm=556.0), f.surface_k)
    share = (at(run, 2.0) - run.surface_k[0]) / (run.target_k - run.surface_k[0])
    assert one(100 * share, 0) == "63"
    assert run.year[-1] == 15.0 and len(run.year) == 151 and run.year[1] == 0.1
    assert abs(run.surface_k[-1] - run.target_k) < 1e-3
    # The spans: ten years at the least, fifty at the most.
    assert G.span_y(G.Planet(albedo=0.0)) == 10.0 and G.span_y(G.Planet(albedo=0.6)) == 20.0
    assert G.span_y(G.Planet(solar_w_m2=500.0, albedo=0.9, absorbed=0.0)) == 50.0


def test_from_the_bare_earth_to_the_air():
    bare = G.surface_k(G.Planet(absorbed=0.0))
    run = G.course(PAGE, bare)
    assert [one(at(run, y) - K) for y in (1.0, 2.0, 5.0, 10.0)] == ["-6.9", "1.1", "11.6", "14.6"]
    # The preview's picture, three years a second, 1.5 s in: year 4.5.
    assert one(at(run, 4.5) - K) == "10.7"
    assert list(run.surface_k) == sorted(run.surface_k)
    back = G.course(G.Planet(absorbed=0.0), greenhouse_figures(PAGE).surface_k)
    assert list(back.surface_k) == sorted(back.surface_k, reverse=True)
    # In balance it stays.
    still = G.course(PAGE, G.surface_k(PAGE))
    assert max(abs(t - still.target_k) for t in still.surface_k) < 1e-9
    assert G.settled(PAGE, still.surface_k[-1]) and not G.settled(PAGE, at(run, 10.0))


def test_a_step_against_ten_finer_and_the_closed_solution():
    p = G.Planet(co2_ppm=556.0)
    coarse = fine = G.surface_k(PAGE)
    for _ in range(40):
        coarse = G.advance(p, coarse)
        for _ in range(10):
            fine = G.advance(p, fine, G.STEP_Y / 10)
    assert coarse == pytest.approx(fine, abs=1e-8)
    found = {r.key: r for r in results("greenhouse")}
    assert found["course"].deviation < 1e-10


def test_the_refusals():
    with pytest.raises(ValueError, match="500 to 3000 W/m²"):
        G.Planet(solar_w_m2=400.0)
    with pytest.raises(ValueError, match=r"naught to 0\.9"):
        G.Planet(albedo=0.95)
    with pytest.raises(ValueError, match="from naught to one"):
        G.Planet(absorbed=math.nan)
    with pytest.raises(ValueError, match="100 to 2000 ppm"):
        G.Planet(co2_ppm=2500.0)
    with pytest.raises(ValueError, match="doubles the CO₂'s step"):
        G.Planet(vapour=1)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="starts at 100 to 450 K"):
        G.course(PAGE, 50.0)
    with pytest.raises(ValueError, match="is 100 to 450 K"):
        G.flows(PAGE, 500.0)
    with pytest.raises(ValueError, match=r"at most 0\.05 years"):
        G.advance(PAGE, 288.0, 0.1)


def test_the_six_checks_hold():
    found = results("greenhouse")
    assert [r.key for r in found] == ["bare", "earth", "window", "vapour", "effect", "course"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("greenhouse")}
    assert one(found["bare"].measured, 2) == "254.81" and one(found["bare"].measured - K) == "-18.3"
    assert one(found["earth"].measured, 2) == "288.33"
    assert one(G.air_k(found["earth"].measured), 2) == "242.45"
    assert one(found["window"].measured, 5) == "0.01893" and one(2 * found["window"].measured, 4) == "0.0379"
    assert one(found["bare"].measured, 0) == "255"
    assert found["vapour"].expected == 2.4 and one(found["vapour"].measured, 2) == "2.28"
    assert one(100 * found["vapour"].deviation, 1) == "5.0" and found["vapour"].tolerance == 0.06
    assert one(100 * (0.04 / (2 * found["window"].measured) - 1), 1) == "5.7"
    assert found["effect"].expected == 159.0 and one(found["effect"].measured) == "152.3"
    assert one(100 * found["effect"].deviation, 1) == "4.2" and found["effect"].tolerance == 0.05
    assert one(found["course"].measured, 2) == "288.77" and found["course"].tolerance == 1e-9
    for r in found.values():
        assert r.setting["albedo"] == 0.3 and r.setting["solar_w_m2"] in (1361.0, 1366.0)
