"""The ground that never thaws against the physics and the sources its page states.

Every figure in the page's sentences is asserted here: 1.26 m of thaw and 135 m of frost with the page's climate; what snow, soil and
Prudhoe Bay's values make of it; the year's indices against a sum over small steps; the front against Stefan's equation stepped
through the year; the refusals; and the checks held to the sources' printed figures.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import permafrost as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import permafrost_day, permafrost_figures
from staunlabor.domain.experiments import thaw_depth as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
#: Garibaldi and others, The Cryosphere 20 (2026), table 4: the freezing n-factor's lower quartile and median, percent, and the
#: thawing n-factor's median.
QUARTER_PCT, MEDIAN_PCT = 15, 29
SUMMER_MEDIAN = 0.79
#: Lachenbruch and others, USGS OFR 82-535: "contrast in temperature gradient at ~600 m", the base of the permafrost.
BAY_M = 600
#: Wikipedia, "Permafrost": "continuously remains below 0 °C for two years or more"; "over half a million years was required to form
#: the deep permafrost underlying Prudhoe Bay", after V. J. Lunardini, CRREL Report 95-8.
LEAST_YEARS = 2
BAY_YEARS = 500_000


def words(key: str) -> str:
    """A text of the page in German, its hard spaces made plain."""
    path = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/permafrost/de-CH.json"
    part = json.loads(path.read_text(encoding="utf8"))["experiments"]["permafrost"]
    for step in key.split("."):
        part = part[step]
    return part.replace("\u00a0", " ")


def air_c(setup: e.Setup, at_d: float) -> float:
    return setup.mean_c + setup.swing_c * math.cos(2 * math.pi * (at_d - 195) / 365)


def test_the_page_s_meadow_thaws_1_26_m_deep_and_stays_frozen_to_135_m():
    f = permafrost_figures(PAGE)
    assert f"{f.thaw_index:.0f} {f.freeze_index / PAGE.through:.0f}" == "896 3086"
    assert f"{f.layer_m:.2f}" == "1.26" and f.for_good
    assert f"{f.top_c:.1f}" == "-2.2" and f.base_m is not None and f"{f.base_m:.0f}" == "135"
    assert "896 Gradtage Wärme zusammen und 3086 Gradtage Kälte" in words("model.warmth")
    assert "−2.2 °C und 135 m" in words("model.deep")
    assert "nach 1.26 m vorbei" in words("sweet.brake")
    assert LEAST_YEARS == 2 and "mindestens zwei Jahre" in words("model.what")
    # Ten days at 8 °C.
    assert 10 * 8 == 80 and "80 Gradtage" in words("model.warmth_intro")


def test_peat_thaws_less_deep_and_gravel_deeper():
    depths = [permafrost_figures(replace(PAGE, soil=soil)).layer_m for soil in ("peat", "silt", "gravel")]
    assert [f"{depth:.2f}" for depth in depths] == ["0.76", "1.26", "1.96"]
    assert "In Torf kommen beim Klima zu Beginn 0.76 m heraus, in Schluff 1.26 m, in Kies 1.96 m" in words("model.thaw")
    silt, peat = e.SOILS["silt"], e.SOILS["peat"]
    assert f"{silt.frozen_w_mk / silt.thawed_w_mk:.2f}" == "1.21"  # a fifth better
    assert (peat.thawed_w_mk, peat.frozen_w_mk) == (0.79, 1.38)


def test_the_same_air_leaves_no_permafrost_under_deep_snow():
    bare, median, deep = (
        permafrost_figures(replace(PAGE, through=share / 100)) for share in (100, MEDIAN_PCT, QUARTER_PCT)
    )
    assert bare.base_m is not None and f"{bare.base_m:.0f}" == "393"
    assert median.base_m is not None and f"{median.base_m:.0f}" == "27"
    assert deep.base_m is None and not deep.for_good and f"{deep.layer_m:.2f}" == "0.99"
    assert "ohne Schnee bis in 393 m Tiefe" in words("sweet.snow")
    assert "29 % der Kälte durch, sind es noch 27 m. Bei 15 %" in words("sweet.snow") and "0.99 m" in words(
        "sweet.snow"
    )
    least = permafrost_figures(PAGE).least_through
    assert least is not None and f"{100 * least:.0f}" == "24" and "weniger als 24 %" in words("snow.caption")
    # Whatever the snow, the summer's depth is the same.
    assert bare.thaw_m == median.thaw_m == deep.thaw_m
    assert "29 %, bei einem Viertel der Werte 15 % oder weniger" in words("play.snow_hint")
    assert "0.15 0.29 0.48" in next(s.quote for case in checks.CASES if case.key == "snow" for s in case.sources[1:])


def test_the_limit_the_page_states_parts_permafrost_from_none():
    for soil, mean, swing in itertools.product(e.SOILS, (-12.0, -6.0, -1.0), (13.0, 20.0)):
        least = permafrost_figures(e.Setup(soil, mean, swing, 1.0)).least_through
        assert least is not None
        for share in (least * 0.999, least * 1.001):
            if e.THROUGH[0] <= share <= e.THROUGH[1]:
                assert permafrost_figures(e.Setup(soil, mean, swing, share)).for_good == (share > least)


def test_twice_the_depth_takes_four_times_the_warmth():
    assert e.depth_m(1.55, 400.0, 0.455) == pytest.approx(2 * e.depth_m(1.55, 100.0, 0.455))
    assert "viermal so viel" in words("sweet.brake")
    # With the summer's measured median the thaw is about a tenth less deep.
    assert f"{1 - math.sqrt(SUMMER_MEDIAN):.2f}" == "0.11" and "79 %" in words("model.left_out")


def test_peat_keeps_the_ground_frozen_under_air_above_freezing_on_average():
    f = permafrost_figures(e.Setup("peat", 0.5, 15.0, 1.0))
    assert f.surface_c == pytest.approx(0.5) and f.for_good and f"{f.top_c:.1f}" == "-1.6"
    assert "0.5 °C hat (bei 15 K Abstand" in words("sweet.soil")
    assert not permafrost_figures(e.Setup("silt", 0.5, 15.0, 0.5)).for_good


def test_prudhoe_bay_s_values_make_666_m_where_the_boreholes_show_600():
    f = permafrost_figures(e.Setup("silt", -10.9, 10.0, 1.0))
    assert f.layer_m == 0 and f.top_c == pytest.approx(-10.9)
    assert f.base_m is not None and f"{f.base_m:.0f}" == "666" and f.base_m > BAY_M
    assert "in rund 600 m Tiefe" in words("model.bay") and "666 m" in words("model.bay")
    assert BAY_YEARS == 1_000_000 / 2 and "über eine halbe Million Jahre" in words("model.time")
    assert f"{e.DEEP_W_MK:.2f} {e.EARTH_W_M2:.3f}" == "3.37 0.055"
    assert "3.37 W/(m·K)" in words("symbols.K") and "0.055 W/m²" in words("symbols.q")


def test_the_indices_are_the_year_s_degrees_summed_day_by_day():
    for mean, swing in ((-6.0, 16.0), (-3.0, 15.0), (0.5, 15.0), (-14.0, 5.0), (5.0, 5.0)):
        setup = e.Setup("silt", mean, swing, 1.0)
        temperatures = [air_c(setup, (k + 0.5) / 20) for k in range(7300)]
        thaw, freeze = e.indices(setup)
        assert thaw == pytest.approx(sum(max(t, 0) for t in temperatures) / 20, abs=0.01)
        assert freeze == pytest.approx(sum(max(-t, 0) for t in temperatures) / 20, abs=0.01)


def test_the_front_follows_the_melting_at_its_edge_step_by_step():
    """``L·φ·ρ·dξ/dt = k_t·T/ξ`` through the summer, in small steps of ξ²."""
    soil, half = e.SOILS["silt"], e.half_summer_d(PAGE)
    squared, step = 0.0, 0.01
    start = 195 - half
    for k in range(int(2 * half / step)):
        warmth = air_c(PAGE, start + (k + 0.5) * step)
        squared += 2 * soil.thawed_w_mk * warmth * step * 86_400 / (334_000 * 455)
        if k % 2000 == 1999:
            now = permafrost_day(PAGE, start + (k + 1) * step)
            assert now.thawing and now.front_m == pytest.approx(math.sqrt(squared), rel=1e-5)
    assert math.sqrt(squared) == pytest.approx(permafrost_figures(PAGE).layer_m, rel=1e-5)


def test_the_layer_that_thaws_is_frozen_again_before_the_next_summer_and_the_other_way_round():
    for setup in (
        PAGE,
        replace(PAGE, through=0.15),
        e.Setup("peat", 0.5, 15.0, 1.0),
        e.Setup("gravel", 3.0, 20.0, 1.0),
    ):
        layer, half = permafrost_figures(setup).layer_m, e.half_summer_d(setup)
        assert permafrost_day(setup, 195 + half - 1e-6).front_m == pytest.approx(layer, rel=1e-6)
        assert permafrost_day(setup, 195 - half - 1e-6).front_m == pytest.approx(layer, rel=1e-6)
        assert permafrost_day(setup, 195 + half + 1e-6).front_m < 0.01
        assert permafrost_day(setup, 0.0).front_m == pytest.approx(permafrost_day(setup, 365.0).front_m)


def test_the_air_is_warmest_in_mid_july():
    assert max(range(366), key=lambda at: permafrost_day(PAGE, at).air_c) == 195
    assert permafrost_day(PAGE, 195.0).air_c == pytest.approx(10.0)


def test_the_page_s_drawings_hold_every_meadow():
    """Four metres at the left, a kilometre at the right."""
    for soil, mean, swing, share in itertools.product(e.SOILS, range(-15, 6), range(5, 26), (0.05, 0.3, 0.6, 1.0)):
        f = permafrost_figures(e.Setup(soil, float(mean), float(swing), share))
        assert f.layer_m < 4 and (f.base_m is None or f.layer_m <= f.base_m < 1000)


def test_what_the_page_cannot_set_is_refused():
    for bad, says in (
        ({"soil": "sand"}, "one of peat"),
        ({"mean_c": -15.1}, "-15 to 5"),
        ({"mean_c": math.nan}, "-15 to 5"),
        ({"swing_c": 25.1}, "5 to 25 K"),
        ({"through": 0.04}, "5 to 100 percent"),
    ):
        with pytest.raises(ValueError, match=says):
            replace(PAGE, **bad)
    for at in (-1.0, 366.0, math.nan):
        with pytest.raises(ValueError, match="0 to 365"):
            permafrost_day(PAGE, at)


def test_the_checks_meet_the_figures_their_words_state():
    found = {result.key: result for result in results("permafrost")}
    assert list(found) == ["warmth", "depth", "below", "prudhoe", "snow", "peat"]
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert f"{found['warmth'].measured:.0f}" == "1230"
    # The source counts whole days with a thaw, 160; the cosine is above freezing for 159.1.
    assert f"{2 * e.half_summer_d(e.Setup('silt', -3.0, 15.0, 1.0)):.1f}" == "159.1"
    assert f"{found['depth'].measured:.2f}" == "1.47" and f"{1.55 / 1.87:.3f}" == "0.829"
    assert f"{found['below'].measured:.1f}" == "-3.6"
    assert f"{found['prudhoe'].measured:.0f}" == "666"
    assert f"{found['snow'].measured:.2f}" == "24.07"
    assert f"{found['peat'].measured:.1f}" == "-1.6" and f"{0.79 / 1.38:.3f}" == "0.572"
    thaw, freeze = e.indices(e.Setup("peat", 0.5, 15.0, 1.0))
    assert f"{thaw:.0f} {freeze:.0f}" == "1835 1652"
    assert [key for key, result in found.items() if result.derived] == ["snow", "peat"]
