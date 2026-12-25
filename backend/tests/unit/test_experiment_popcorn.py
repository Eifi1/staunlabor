"""The kernel as a boiler's engine against the physics its page states.

Every figure in the page's sentences is asserted here: free water's steam at one bar at 100 °C, 4.8 at 150 and 10.0 at 180;
the activity's fit within 0.011 of the five values; the hull's 8.8 bar, and the five measured temperatures given back to within a third
of their scatter; the page's kernel popping at 183 °C after 103 s, with 15 mg of water, at 9.8 bar inside; the 200 °C that
leave a kernel under 6.7 % shut; steam alone growing 5.7 times, all the water filling 286 kernels, the flake 23; the sixtyfold flake's
200 atmospheres; the cracked hull; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import popping_corn as engine

pytestmark = pytest.mark.unit

PAGE = engine.Kernel()


def _wet(dry: float) -> float:
    return 100 * dry / (100 + dry)


def test_the_page_s_kernel_holds_13_5_percent_of_water_in_air_of_200_degrees():
    assert (PAGE.moisture_pct, PAGE.air_c, PAGE.hull_bar, PAGE.hull, PAGE.seconds) == (13.5, 200.0, 8.8, "whole", 0.0)
    cold = engine.figures(PAGE)
    assert cold.temp_c == engine.ROOM_C == 25.0
    assert not cold.popped and cold.inside_pa == engine.AIR_PA and cold.load_bar == 0.0


def test_free_water_s_steam_presses_with_one_bar_at_100_degrees_and_ten_at_180():
    bar = {t: engine.water_pa(t) / 1e5 for t in (100, 150, 180)}
    assert f"{bar[100]:.1f} {bar[150]:.1f} {bar[180]:.1f}" == "1.0 4.8 10.0"
    # Hoseney's 177 °C for pure water: 931 kPa.
    assert engine.water_pa(177.0) == pytest.approx(931e3, rel=0.006)


def test_the_activity_is_within_0_011_of_the_five_values_it_was_fitted_to():
    points = ((0.49, 0.06), (1.93, 0.25), (2.83, 0.36), (5.22, 0.60), (6.47, 0.67))
    assert max(abs(engine.activity(m) - a) for m, a in points) < 0.0115
    # Least squares of ln(−ln(1 − a)) over ln m gives the two numbers.
    xs, ys = [math.log(m) for m, _ in points], [math.log(-math.log(1 - a)) for _, a in points]
    mx, my = sum(xs) / 5, sum(ys) / 5
    power = sum((x - mx) * (y - my) for x, y in zip(xs, ys, strict=True)) / sum((x - mx) ** 2 for x in xs)
    assert f"{power:.3f} {math.exp(my - power * mx):.3f}" == "1.127 0.138"
    assert f"{engine.FIT_N} {engine.FIT_K}" == "1.127 0.138"
    # The page's kernel: the bound water presses with 91 % of free water's steam.
    assert f"{engine.figures(PAGE).activity:.2f}" == "0.91"


def test_81_percent_of_the_water_is_still_there_at_the_pop():
    table = ((7.61, 6.41), (13.77, 11.21), (16.69, 13.89), (21.89, 17.73), (28.17, 21.49))
    assert f"{sum(after / before for before, after in table) / 5:.3f}" == "0.812"
    assert engine.KEPT == 0.812
    # Its loss in the page's words; and all five moistures of the activity's fit are under 6.5 g.
    assert f"{100 * (1 - engine.KEPT):.0f}" == "19" and max(0.49, 1.93, 2.83, 5.22, 6.47) < 6.5


def test_one_hull_gives_back_all_five_measured_temperatures_within_a_third_of_their_scatter():
    assert engine.HULL_BAR == 8.8
    model = [engine.pops_c(_wet(m), 8.8) for m, _, _ in engine.POPPED]
    for at, (_, measured, scatter) in zip(model, engine.POPPED, strict=True):
        assert abs(at - measured) < scatter / 3
    # The drier the hotter; the driest at 188 °C, measured 188.8, the dampest at 181, measured 181.6.
    assert model == sorted(model, reverse=True)
    assert f"{model[0]:.0f} {model[-1]:.0f}" == "188 181"


def test_the_page_s_kernel_pops_at_183_degrees_after_103_seconds_with_9_8_bar_inside():
    f = engine.figures(PAGE)
    assert f.pops_s is not None
    assert f"{f.pops_c:.0f} {f.pops_s:.0f}" == "183 103"
    assert f"{f.water_mg:.0f} {engine.KERNEL_MG:.0f}" == "15 141"
    just = engine.figures(replace(PAGE, seconds=f.pops_s - 1e-6))
    assert not just.popped and f"{just.inside_pa / 1e5:.1f}" == "9.8"
    assert just.load_bar == pytest.approx(8.8, abs=1e-6)
    after = engine.figures(replace(PAGE, seconds=250.0))
    assert after.popped and after.inside_pa == engine.AIR_PA and after.load_bar == 0.0
    # Its temperature stays that of the pop.
    assert after.temp_c == pytest.approx(f.pops_c, abs=1e-9)


def test_the_heating_takes_104_seconds_to_183_5_degrees_in_air_of_200():
    assert engine.temperature_c(200.0, 104.0) == pytest.approx(183.5, abs=1e-9)
    assert f"{engine.TAU_S:.0f}" == "44"
    # Newton's law, stepped: dT/dt = (T_air − T)/τ.
    t, step = 25.0, 0.001
    for _ in range(60_000):
        t += step * (200.0 - t) / engine.TAU_S
    assert engine.temperature_c(200.0, 60.0) == pytest.approx(t, abs=2e-3)


def test_in_air_of_200_degrees_a_kernel_under_6_7_percent_of_water_stays_shut():
    assert engine.pops_s(replace(PAGE, moisture_pct=6.7)) is not None
    assert engine.pops_s(replace(PAGE, moisture_pct=6.6)) is None
    # With 5 % it would take some 211 °C.
    assert f"{engine.pops_c(5.0, 8.8):.0f}" == "211"
    shut = engine.figures(replace(PAGE, moisture_pct=5.0, seconds=300.0))
    assert not shut.popped and 0 < shut.load_bar < 8.8
    # Wu and Schwartzberg's driest, 7.61 g to 100 g dry, did pop in air of 211 °C.
    assert engine.pops_s(replace(PAGE, moisture_pct=_wet(7.61), air_c=211.0)) is not None
    # Air of 180 °C is not enough for the page's kernel either.
    assert engine.pops_s(replace(PAGE, air_c=180.0)) is None


def test_a_pop_later_than_five_minutes_is_none():
    at = engine.pops_c(13.5, 8.8)
    assert engine.pops_s(replace(PAGE, air_c=at + 0.1)) is None
    late = engine.pops_s(replace(PAGE, air_c=at + 0.3))
    assert late is not None and 250 < late <= engine.LONGEST_S


def test_a_cracked_hull_never_holds_any_pressure():
    for seconds in (0.0, 60.0, 300.0):
        f = engine.figures(replace(PAGE, hull="cracked", seconds=seconds))
        assert not f.popped and f.pops_s is None and f.inside_pa == engine.AIR_PA


def test_steam_alone_grows_5_7_times_the_water_fills_286_kernels_the_flake_is_23():
    f = engine.figures(PAGE)
    assert f"{f.steam_growth:.1f} {f.water_growth:.0f} {f.flake_growth:.0f}" == "5.7 286 23"
    # Between a twelfth and a thirteenth of the steam would do.
    assert 12 < f.water_growth / f.flake_growth < 13
    # The measured flakes: 10 to 25 times the kernel.
    assert min(v for _, v in engine.FLAKES) == 10.51 and max(v for _, v in engine.FLAKES) == 24.69
    volumes = (11.67, 18.03, 16.93, 16.97, 8.21)
    assert f"{sum(v / x for v, (_, x) in zip(volumes, engine.FLAKES, strict=True)) / 5:.3f}" == "0.752"


def test_the_measured_flakes_are_largest_at_12_percent_and_begin_at_7():
    wet = [_wet(m) for m, _ in engine.FLAKES]
    largest = max(engine.FLAKES, key=lambda point: point[1])[0]
    assert f"{_wet(largest):.0f} {wet[0]:.1f}" == "12 7.1"


def test_what_the_page_says_of_the_measured_kernels_is_in_the_paper_s_numbers():
    # The pressure over the outside at which Wu and Schwartzberg have the hull give way, 95 to 105 psi.
    psi_bar = 0.45359237 * 9.80665 / 0.0254**2 / 1e5
    assert f"{95 * psi_bar:.1f} {105 * psi_bar:.1f}" == "6.6 7.2"
    # Of kernels cut once 38.3 % stayed shut, and the rest gave 8.1 mL a gram against 35.5.
    assert 1 - 0.383 > 0.5 and f"{8.1 / 35.5:.2f}" == "0.23"
    # The thermometer fell by 5.4 to 6.2 °C at the pop.
    assert all(round(drop) in (5, 6) for drop in (6.0, 5.7, 6.0, 6.2, 5.4))


def test_steam_alone_would_need_200_atmospheres_for_a_sixtyfold_flake():
    assert pytest.approx(200, rel=0.03) == 60**engine.GAMMA


def test_the_flake_s_size_runs_through_the_measured_points_and_stays_beyond_them():
    for m, v in engine.FLAKES:
        assert engine.flake_growth(_wet(m)) == pytest.approx(v, abs=1e-9)
    assert engine.flake_growth(2.0) == 15.90 and engine.flake_growth(22.0) == 10.51


def test_every_kernel_the_page_can_ask_pops_between_100_and_370_degrees():
    for pct in (2.0, 10.0, 22.0):
        for bar in (4.0, 14.0):
            at = engine.pops_c(pct, bar)
            assert engine.STEAM_C + 1 < at < engine.HOTTEST_C - 1
            assert engine.kernel_pa(pct, at) == pytest.approx(engine.AIR_PA + bar * 1e5, rel=1e-9)


def test_the_engine_refuses_what_no_kernel_can_be():
    for change, words in (
        ({"moisture_pct": 1.0}, "2 to 22 %"),
        ({"moisture_pct": math.nan}, "2 to 22 %"),
        ({"air_c": 300.0}, "120 to 260 °C"),
        ({"hull_bar": 3.0}, "4 to 14 bar"),
        ({"hull": "peeled"}, "whole or cracked"),
        ({"seconds": 301.0}, "0 to 300 s"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_six_checks_hold_and_have_the_figures_their_words_state():
    found = {r.key: r for r in results("popcorn")}
    assert list(found) == ["free", "bound", "middle", "dry", "steam", "water"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False] * 5 + [True]
    assert f"{found['free'].measured / 1e5:.2f}" == "9.99"
    assert f"{180 - engine.temperature_c(180.0, 300.0):.2f}" == "0.17"
    assert f"{found['bound'].setting['moisture_pct']:.1f} {found['bound'].measured / 1e5:.2f}" == "3.4 3.59"
    assert f"{found['middle'].setting['moisture_pct']:.1f} {found['middle'].measured:.1f}" == "12.9 183.8"
    assert f"{found['dry'].setting['moisture_pct']:.1f} {found['dry'].measured:.1f}" == "10.2 188.0"
    assert f"{found['steam'].expected:.2f}" == "5.74" and f"{(101_325 + 880_000) / 101_325:.3f}" == "9.685"
    assert f"{found['water'].expected:.0f}" == "287"
    # The step: 13.5 g to 86.5 g dry, 81.2 % of it, 1.70 L of steam a gram, 0.752 mL of kernel.
    assert f"{0.135 / 0.865:.3f} {0.135 / 0.865 * 0.812:.3f}" == "0.156 0.127"
    assert f"{8.314462618 * 373.15 / (0.01801528 * 101_325):.2f}" == "1.70"
