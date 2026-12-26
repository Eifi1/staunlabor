"""Cooking with sunlight against its sources and against the page's sentences: every figure the page states is asserted here."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import solar_cooker as engine

pytestmark = pytest.mark.unit

PAGE = engine.Cooker()
#: Gawande's appendix IV, °C: the water cooling in the shade and warming in the sun, a row every five minutes, the air at 30.8 °C.
COOLING = (
    *(96.3, 94.1, 91.4, 88.7, 84.1, 82.5, 79.2, 76.3, 74.7, 72.5, 70.3, 67.5, 66.2, 65.6, 63.5, 61.1, 60.4, 58.2, 57.3),
    *(56.5, 55.4, 54.2, 53.1, 52.6, 51.4, 50.5, 49.6, 49.1, 48.2, 47.4, 46.3, 45.2, 44.8, 43.4, 42.6, 41.7, 41.1),
)
HEATING = (31.1, 36.5, 42.7, 46.1, 52.5, 59.4, 63.2, 71.6, 79.9, 88.3, 96.3)
THESIS_AIR_C = 30.8


def shown(cooker: engine.Cooker, water_c: float | None = None, shaded: bool = False) -> engine.SunovenFigures:
    return engine.figures(cooker, cooker.air_c if water_c is None else water_c, shaded)


def test_the_page_s_litre_boils_after_31_minutes():
    f = shown(PAGE)
    assert (PAGE.dish_m, PAGE.sun_w_m2, PAGE.share, PAGE.water_kg, PAGE.air_c) == (1.0, 850.0, 0.42, 1.0, 20.0)
    assert f"{f.sunlight_w:.0f}" == "668" and f"{f.caught_w:.0f}" == "280"
    assert f.lost_w == 0 and f.steam_g_min == 0 and f.net_w == f.caught_w
    assert f.boil_min is not None and f"{f.boil_min:.0f}" == "31"
    # Hotter than the straight line may be trusted, so no number.
    assert f.hottest_c is None
    assert f"{f.least_dish_m:.2f}" == "0.51"


def test_at_the_boil_the_pot_loses_74_w_and_the_rest_makes_steam():
    f = shown(PAGE, 100.0)
    assert f"{f.lost_w:.0f}" == "74" and f"{f.net_w:.0f}" == "207" and f"{f.steam_g_min:.1f}" == "5.5"
    assert engine.after(PAGE, 100.0, 3600, False) == 100.0
    assert engine.after(PAGE, 20.0, 60 * 32, False) == 100.0 > engine.after(PAGE, 20.0, 60 * 30, False)


def test_more_water_takes_longer_but_changes_nothing_else():
    minutes = {kg: shown(replace(PAGE, water_kg=kg)).boil_min or 0 for kg in (0.5, 2.0, 4.0)}
    assert [f"{m:.0f}" for m in minutes.values()] == ["19", "54", "100"]
    assert shown(replace(PAGE, water_kg=4.0)).least_dish_m == shown(PAGE).least_dish_m
    small = replace(PAGE, dish_m=0.4)
    assert shown(replace(small, water_kg=0.5)).hottest_c == shown(replace(small, water_kg=4.0)).hottest_c


def test_a_dish_of_40_cm_never_gets_the_water_beyond_69_degrees():
    f = shown(replace(PAGE, dish_m=0.4))
    assert f.boil_min is None and f.hottest_c is not None and f"{f.hottest_c:.0f}" == "69"
    assert f"{f.caught_w:.0f}" == "45" and f"{f.caught_w:.1f}" == "44.9"
    assert f"{math.pi * 0.2**2:.3f}" == "0.126" and f"{f.sunlight_w:.0f}" == "107"
    assert f"{f.hottest_c - PAGE.air_c:.1f}" == "48.8"
    assert shown(replace(PAGE, dish_m=0.51)).boil_min is None and shown(replace(PAGE, dish_m=0.52)).boil_min is not None
    # Twice the dish, four times the heat.
    assert shown(replace(PAGE, dish_m=0.8)).caught_w == pytest.approx(4 * f.caught_w)


def test_the_loss_is_the_slope_of_the_thesis_s_cooling_table():
    logs = [math.log(t - THESIS_AIR_C) for t in COOLING]
    n = len(logs)
    assert n == 37
    mean_x, mean_y = (n - 1) / 2, sum(logs) / n
    slope = sum((i - mean_x) * (y - mean_y) for i, y in enumerate(logs)) / sum((i - mean_x) ** 2 for i in range(n))
    # The thesis prints this slope, a sample of five minutes, and takes it for one a minute: 20 min.
    assert f"{slope:.4f}" == "-0.0492" and f"{-1 / slope:.0f}" == "20"
    assert COOLING[0] == 96.3 and COOLING[20] == 55.4
    minutes = -5 / slope
    assert f"{minutes:.0f}" == "102"
    heat = engine.WATER_J_KGK + engine.POT_J_K
    assert f"{heat:.0f}" == "5621"
    assert f"{heat / (60 * minutes):.2f}" == "0.92" == f"{PAGE.loss_w_k:.2f}"
    # Its own 32.95 W/(m²·K) on 0.145 m² is that heat over 20 min, to 2 %.
    assert pytest.approx(heat, rel=0.025) == 32.95 * 0.145 * 1200


def test_the_cooling_pot_keeps_to_the_line_within_two_degrees_and_a_half():
    pot = replace(PAGE, air_c=THESIS_AIR_C)
    apart = [abs(engine.after(pot, COOLING[0], 300 * i, True) - t) for i, t in enumerate(COOLING)]
    assert max(apart) < 2.5


def test_the_thesis_s_own_dish_caught_0_23_and_took_50_minutes():
    """From 31.1 to 96.3 °C in 50 min on 1.4 m; the sun is taken as 435 W/m², 420 at the start and rising."""
    sk14 = replace(PAGE, dish_m=1.4, sun_w_m2=435.0, share=0.23, air_c=THESIS_AIR_C)
    ends = engine.after(sk14, HEATING[0], 3000, False)
    assert ends == pytest.approx(HEATING[-1], abs=0.5)
    # On the way the model runs ahead by up to 11 degrees: the real sun was still rising.
    apart = max(engine.after(sk14, HEATING[0], 300 * i, False) - t for i, t in enumerate(HEATING))
    assert f"{apart:.0f}" == "11"
    # The page's dish with that share: twice as long.
    slow = shown(replace(PAGE, share=0.23)).boil_min
    assert slow is not None and f"{slow:.0f}" == "66"


def test_the_line_would_have_the_empty_pot_at_224_degrees_where_the_air_in_it_got_to_160():
    """Why no temperature above 160 °C is given: the thesis's empty pot at 502 W/m² had 160.3 °C inside and 222.7 °C at its bottom."""
    caught = 0.23 * 502 * math.pi * 0.7**2
    assert f"{31.2 + caught / PAGE.loss_w_k:.0f}" == "224"
    assert engine.TRUSTED_C == 160.0


def test_in_the_shade_the_pot_only_cools_towards_the_air():
    f = shown(PAGE, 80.0, True)
    assert f.sunlight_w == f.caught_w == 0 and f.net_w == -f.lost_w < 0
    assert engine.after(PAGE, 20.0, 1e6, True) == 20.0
    assert engine.after(PAGE, 80.0, 3600, True) < 80.0
    # A pot at the air's temperature gives nothing off.
    assert shown(PAGE, 20.0, True).net_w == 0


def test_the_way_there_is_the_same_in_one_stride_or_in_many():
    water = 20.0
    for _ in range(100):
        water = engine.after(PAGE, water, 12, False)
    assert water == pytest.approx(engine.after(PAGE, 20.0, 1200, False), rel=1e-12)
    boils = shown(PAGE).boil_min
    assert boils is not None
    assert engine.after(PAGE, 20.0, 60 * boils, False) == pytest.approx(100.0, rel=1e-12)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"dish_m": 0.05}, "0.1 to 5 m"),
        ({"sun_w_m2": 1500.0}, "50 to 1400"),
        ({"share": 0.0}, "0.01 to 1"),
        ({"water_kg": 0.0}, "0.1 to 50 kg"),
        ({"loss_w_k": math.nan}, "0.05 to 50 W/K"),
        ({"air_c": 60.0}, "-30 to 50"),
    ],
)
def test_the_engine_refuses_what_no_cooker_can_be(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_engine_refuses_water_colder_than_the_air_or_above_the_boil_and_time_backwards():
    for water in (19.0, 101.0, math.nan):
        with pytest.raises(ValueError, match="as warm as the air"):
            engine.figures(PAGE, water, False)
        with pytest.raises(ValueError, match="as warm as the air"):
            engine.after(PAGE, water, 1, False)
    for seconds in (-1.0, math.inf, math.nan):
        with pytest.raises(ValueError, match="naught or more"):
            engine.after(PAGE, 20.0, seconds, False)


def test_the_six_checks_hold_and_give_the_figures_their_words_state():
    found = {r.key: r for r in results("sunoven")}
    assert list(found) == ["cooling", "ninety", "line", "energy", "rest", "boil"]
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{found['cooling'].measured:.1f}" == "55.3" and f"{found['ninety'].measured:.0f}" == "94"
    assert f"{found['line'].measured:.2f}" == "57.96" and f"{found['line'].setting['dish_m']:.2f}" == "0.61"
    assert f"{found['energy'].measured:.1f}" == "272.1" and f"{found['energy'].setting['minutes']:.1f}" == "11.7"
    assert f"{found['rest'].measured:.1f}" == "68.8" and f"{found['boil'].measured:.2f}" == "31.01"
    belgium = replace(PAGE, dish_m=1.4, air_c=25.0)
    assert f"{engine.after(belgium, 25.0, 600, False):.0f}" == "81" and engine.after(belgium, 25.0, 900, False) == 100.0
    # The same make of dish with the thesis's share is far behind: the two sources do not agree.
    assert f"{engine.after(replace(belgium, share=0.23), 25.0, 750, False):.0f}" == "63"
