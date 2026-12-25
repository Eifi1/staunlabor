"""Why a lake freezes from the top (``freezing_lake.py``): every figure the page, its checks and its catalogue text
state; the lake's heat against what it lost; the winter's parts joining without a jump; the refusals; the checks."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import freezing_lake as engine
from staunlabor.domain.experiments import lake_ice
from staunlabor.domain.experiments.freezing_lake import Lake, World, density_kg_m3, figures

pytestmark = pytest.mark.unit

PAGE = Lake()
PLAIN = replace(PAGE, world="plain")
SINKS = replace(PAGE, world="sinks")


def _day(value: float | None) -> float:
    assert value is not None
    return value


def test_the_page_starts_with_the_lake_its_text_names() -> None:
    assert (PAGE.air_c, PAGE.depth_m, PAGE.stir_m, PAGE.world) == (-10.0, 5.0, 1.0, "real")
    assert (engine.START_C, engine.LOSS_W_M2_K) == (10.0, 20.0)
    assert f"{engine.DENSEST_C:.2f}" == "3.98" and f"{engine.DENSEST_C:.1f}" == "4.0"


def test_water_is_heaviest_near_four_degrees_and_132_g_a_cubic_metre_lighter_at_naught() -> None:
    temps = [t / 100 for t in range(0, 4001)]
    assert max(temps, key=density_kg_m3) == 3.98
    assert f"{density_kg_m3(engine.DENSEST_C):.3f}" == "999.975"
    assert f"{1000 * (density_kg_m3(engine.DENSEST_C) - density_kg_m3(0)):.0f}" == "132"
    # Colder is heavier above the peak and lighter below it.
    assert density_kg_m3(9) > density_kg_m3(10) and density_kg_m3(1) < density_kg_m3(2)
    # Ice is 84 kg a cubic metre lighter than the water it floats on.
    assert f"{density_kg_m3(0) - lake_ice.ICE_DENSITY_KG_M3:.0f}" == "84"
    # The chart's axis, 999.65 to 1000 kg/m³ from 0 to 10 °C, holds the whole curve.
    assert all(999.65 < density_kg_m3(t / 10) < 1000 for t in range(101))


def test_the_page_s_lake_mixes_for_4_3_days_and_has_ice_on_day_5_1() -> None:
    f = figures(PAGE, 0)
    peak = _day(f.peak_d)
    assert f"{peak:.1f}" == "4.3" and f"{f.first_ice_d:.1f}" == "5.1"
    assert f"{f.first_ice_d - peak:.1f}" == "0.8"
    assert f"{100 * math.exp(-1):.0f}" == "37"
    skin = figures(PAGE, 4.7)
    assert skin.stage == "skin" and skin.top_c < skin.deep_c == engine.DENSEST_C
    # A deeper lake takes longer in proportion.
    assert _day(figures(replace(PAGE, depth_m=10), 0).peak_d) == pytest.approx(2 * peak)


def test_without_the_peak_the_ice_comes_on_day_8_4_over_water_at_naught_and_still_floats() -> None:
    f = figures(PLAIN, 100)
    assert f"{f.first_ice_d:.1f}" == "8.4" and f.peak_d is None and f.solid_d is None
    assert f.stage == "ice" and f.top_c == f.deep_c == 0 and f.frozen < 0.2
    assert figures(PAGE, 100).deep_c == engine.DENSEST_C


def test_floating_ice_is_99_cm_on_day_100_and_lets_a_tenth_of_the_heat_out() -> None:
    f = figures(PAGE, 100)
    assert f"{100 * f.ice_m:.0f}" == "99"
    assert f"{figures(PAGE, 106).ice_m:.1f}" == "1.0"
    open_water = engine.LOSS_W_M2_K
    through_ice = 1 / (1 / open_water + f.ice_m / lake_ice.ICE_CONDUCTIVITY_W_M_K)
    assert f"{through_ice / open_water:.1f}" == "0.1"
    # The thicker, the slower.
    grown = [figures(PAGE, d + 10).ice_m - figures(PAGE, d).ice_m for d in (10, 40, 70, 100)]
    assert grown == sorted(grown, reverse=True)


def test_if_ice_sank_the_lake_would_be_solid_on_day_106() -> None:
    f = figures(SINKS, 106)
    cold, solid = _day(f.cold_d), _day(f.solid_d)
    assert f"{cold - f.first_ice_d:.1f}" == "3.9" and f"{solid:.1f}" == "105.5" and 105 < solid < 106
    assert f.stage == "solid" and f.frozen == 1.0
    assert figures(SINKS, 105).stage == "filling"
    # Evenly in time.
    grown = [figures(SINKS, d + 10).ice_m - figures(SINKS, d).ice_m for d in (20, 50, 80)]
    assert grown == pytest.approx([grown[0]] * 3)
    # The rise as water becomes ice: 9 %.
    assert f.ice_m == pytest.approx(PAGE.depth_m * 1000 / 916.2)


def test_ice_in_water_at_the_peak_costs_5_percent_more_heat() -> None:
    assert f"{100 * engine.WATER_J_KG_K * engine.DENSEST_C / engine.FUSION_J_KG:.0f}" == "5"


def test_a_wind_that_stirs_to_the_bottom_cools_the_whole_lake() -> None:
    stirred = replace(PAGE, stir_m=PAGE.depth_m)
    skin = figures(stirred, 6)
    assert skin.stage == "skin" and skin.top_c == skin.deep_c
    assert figures(stirred, 30).deep_c == 0
    assert figures(stirred, 30).first_ice_d == pytest.approx(figures(PLAIN, 30).first_ice_d)
    # And ice that sinks finds no warm water left to melt in.
    sinks = figures(replace(stirred, world="sinks"), 30)
    assert sinks.cold_d == sinks.first_ice_d


def _heat(lake: Lake, days: float) -> float:
    """The lake's heat against water at 0 °C, J/m²."""
    f = figures(lake, days)
    deep = lake.stir_m if f.stage in ("skin", "chilling") else lake.depth_m
    water = engine.WATER_KG_M3 * engine.WATER_J_KG_K * (deep * f.top_c + (lake.depth_m - deep) * f.deep_c)
    return water - f.frozen * engine.WATER_KG_M3 * engine.FUSION_J_KG * lake.depth_m


@pytest.mark.parametrize("world", engine.WORLDS)
@pytest.mark.parametrize(("air", "depth", "stir"), [(-10.0, 5.0, 1.0), (-30.0, 3.0, 0.5), (-3.0, 8.0, 8.0)])
def test_the_heat_the_lake_misses_is_the_heat_that_left_it(world: World, air: float, depth: float, stir: float) -> None:
    """Newton's loss from the surface, added up in small steps, against the lake's heat, up to the ice; under floating ice
    the loss is through the ice (its law is checked by the page ``ice``)."""
    lake = Lake(air, depth, stir, world)
    first = figures(lake, 0).first_ice_d
    end = min(120.0, first * 0.999 if world != "sinks" else 119.0)
    steps = 4000
    lost = 0.0
    for i in range(steps):
        f = figures(lake, end * (i + 0.5) / steps)
        if f.stage != "solid":
            lost += engine.LOSS_W_M2_K * (f.top_c - air) * engine.DAY_S * end / steps
    # The layer below the skin keeps its peak's heat, which `_heat` counts from 0 °C.
    assert _heat(lake, 0) - _heat(lake, end) == pytest.approx(lost, rel=2e-3)


@pytest.mark.parametrize("world", engine.WORLDS)
def test_one_part_of_the_winter_passes_into_the_next_without_a_jump(world: World) -> None:
    lake = replace(PAGE, world=world)
    f = figures(lake, 0)
    for day in (f.peak_d, f.first_ice_d, f.cold_d, f.solid_d):
        if day is not None:
            before, after = figures(lake, day - 1e-7), figures(lake, day + 1e-7)
            for name in ("top_c", "ice_m", "frozen"):
                assert getattr(before, name) == pytest.approx(getattr(after, name), abs=1e-5)


def test_no_real_lake_of_the_page_s_freezes_through() -> None:
    coldest = figures(Lake(air_c=-30, depth_m=3, stir_m=0.5), 120)
    assert coldest.frozen < 0.7
    assert figures(Lake(air_c=-30, depth_m=3, stir_m=0.5, world="plain"), 120).frozen < 0.7


def test_the_engine_refuses_what_is_no_lake() -> None:
    for change, words in (
        ({"air_c": 0.0}, "-30 to -1"),
        ({"air_c": math.nan}, "-30 to -1"),
        ({"depth_m": 2.0}, "3 to 20 m"),
        ({"stir_m": 0.0}, "half a metre"),
        ({"stir_m": 6.0}, "half a metre"),
        ({"world": "salt"}, "real, plain, sinks"),
    ):
        with pytest.raises(ValueError, match=words):
            Lake(**change)  # type: ignore[arg-type]
    for days in (-1.0, 121.0, math.nan):
        with pytest.raises(ValueError, match="0 to 120"):
            figures(PAGE, days)
    with pytest.raises(ValueError, match="0 to 40"):
        density_kg_m3(-1.0)


def test_the_six_checks_hold_with_the_figures_their_words_state() -> None:
    found = {r.key: r for r in results("lakefreeze")}
    assert list(found) == ["light", "peak", "plain", "first", "floating", "solid"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in found.items() if r.derived] == ["first", "floating", "solid"]
    said = {"light": "999.843", "peak": "4.333", "plain": "8.392", "first": "5.145", "floating": "0.986"}
    assert {k: f"{found[k].expected:.3f}" for k in said} == said
    assert f"{found['first'].expected:.2f}" == "5.14" and f"{found['solid'].expected:.1f}" == "105.5"
    whole, metre = (1000 * 4184 * deep / 20 / 86400 for deep in (5, 1))
    assert f"{whole:.2f}" == "12.11" and f"{metre:.2f}" == "2.42"
    f = figures(SINKS, 0)
    assert f"{_day(f.cold_d) - f.first_ice_d:.2f}" == "3.86" and f"{_day(f.solid_d) - _day(f.cold_d):.2f}" == "96.51"
    theta = 10 * (100 - found["first"].expected) * 86400
    assert f"{2 * 2.22 / (916.2 * 333550) * theta:.3f}" == "1.191" and f"{2.22 / 20:.3f}" == "0.111"
