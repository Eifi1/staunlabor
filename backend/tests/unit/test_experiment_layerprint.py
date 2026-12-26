"""The hollow ball from a 3D printer (``layerprint``): the layers, how far each reaches past the one beneath, which of them need a
support, and the plastic and the time, held against the ball's own geometry.

Every figure the page and its cards state is asserted here, with the engine's refusals and the check cases' words.
"""

from __future__ import annotations

import json
import math
from itertools import pairwise, product
from pathlib import Path

import pytest

from staunlabor.domain.checks import layerprint as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import layer_printing as engine
from staunlabor.domain.experiments import layerprint_figures, layerprint_rims

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/layerprint"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: The slopes a printer manages by its maker's guide (Prusa Research, "Modeling with 3D printing in mind"), in degrees.
PRUSA_DEG = (45, 60, 75)


def _setup(**changed) -> engine.Setup:
    return engine.Setup(**changed)


def _area(rim: engine.Rim) -> float:
    return math.pi * (rim.outer_mm**2 - rim.inner_mm**2)


def test_a_ball_is_cut_into_layers_as_wide_as_the_ball_at_their_middle():
    layers = layerprint_rims(_setup())
    assert len(layers) == 200
    assert layers[0].z_mm == pytest.approx(-19.9)
    assert layers[-1].z_mm == pytest.approx(19.9)
    for rim in layers:
        assert math.hypot(rim.outer_mm, rim.z_mm) == pytest.approx(20)
        assert rim.inner_mm == 0 or math.hypot(rim.inner_mm, rim.z_mm) == pytest.approx(18)
    assert [rim.outer_mm for rim in layers] == pytest.approx([rim.outer_mm for rim in reversed(layers)])


def test_two_halves_are_the_ball_s_upper_and_lower_layers():
    whole = layerprint_rims(_setup())
    bowl = layerprint_rims(_setup(way="bowls"))
    dome = layerprint_rims(_setup(way="domes"))
    assert bowl == whole[:100]
    # The dome's lowest layer lies on the plate and reaches past nothing.
    assert dome[1:] == whole[101:]
    assert (dome[0].out_mm, dome[0].in_mm) == (0, 0)


def test_a_layer_reaches_out_by_its_height_times_the_slope_s_tangent():
    layers = layerprint_rims(_setup(layer_mm=0.05))
    for below, rim in pairwise(layers):
        z = (below.z_mm + rim.z_mm) / 2
        if -19 < z < -0.1:
            assert rim.out_mm == pytest.approx(0.05 * math.tan(math.asin(-z / 20)), rel=2e-3)
        if 0.1 < z < 17:
            assert rim.in_mm == pytest.approx(0.05 * math.tan(math.asin(z / 18)), rel=2e-3)


@pytest.mark.parametrize("layer", [0.05, 0.1, 0.2, 0.3])
@pytest.mark.parametrize("width", [0.4, 0.45, 0.8])
def test_layers_hang_where_the_ball_is_flatter_than_the_limit(layer, width):
    setup = _setup(diameter_mm=60.0, layer_mm=layer, width_mm=width)
    limit = math.radians(layerprint_figures(setup).limit_deg)
    assert math.tan(limit) == pytest.approx(width / 2 / layer)
    for rim in layerprint_rims(setup)[1:]:
        # The slope is taken at the joint between two layers, half a layer below the middle of the upper one.
        z = rim.z_mm - layer / 2
        # Near the limit one layer's width of doubt: the slope runs on within a layer.
        if abs(abs(z) - 30 * math.sin(limit)) > layer and z < 0:
            assert (rim.out_mm > width / 2) == (-z > 30 * math.sin(limit))
        if abs(abs(z) - 28 * math.sin(limit)) > layer and 0 < z < 28 - layer:
            assert (rim.in_mm > width / 2) == (z > 28 * math.sin(limit))


def test_some_layer_hangs_at_every_setting_and_a_whole_ball_always_keeps_a_support_inside():
    diameters = [20 + 0.7 * n for n in range(10)] + [33.0, 57.0, 100.0]
    grid = product(diameters, (1.0, 2.3, 5.0), (0.05, 0.06, 0.13, 0.2, 0.3), (0.4, 0.62, 0.8))
    for diameter, wall, layer, width in grid:
        ball = {"diameter_mm": diameter, "wall_mm": wall, "layer_mm": layer, "width_mm": width}
        whole = layerprint_figures(_setup(**ball))
        dome = layerprint_figures(_setup(way="domes", **ball))
        bowl = layerprint_figures(_setup(way="bowls", **ball))
        assert min(whole.inside_g, whole.outside_g, dome.hanging, bowl.hanging) > 0
        assert dome.hanging + bowl.hanging == whole.hanging
        assert (dome.outside_g, bowl.inside_g) == (0, 0)


def test_the_start_s_figures_are_the_ones_the_page_states():
    start = layerprint_figures(_setup())
    assert (start.layers, start.printed, start.hanging) == (200, 0, 48)
    assert (start.step_mm, start.held, start.ridge_mm) == (None, None, None)
    assert round(start.limit_deg) == 48
    assert round(start.wall_g, 1) == 11.3
    assert round(start.wall_g, 2) == 11.26
    assert round(start.inside_g, 1) == 3.5
    assert round(start.filament_m, 1) == 5.1
    assert round(start.minutes) == 42
    assert round(engine.thread_mm2(0.2, 0.45), 3) == 0.081
    assert round(engine.thread_mm2(0.2, 0.45), 4) == 0.0814
    assert (engine.SPEED_MM_S, engine.FILL, engine.FILAMENT_MM) == (60, 0.2, 1.75)


def test_open_halves_need_less_support_and_most_of_it_can_be_reached():
    whole, domes, bowls = (layerprint_figures(_setup(way=way)) for way in engine.WAYS)
    assert whole.wall_g == pytest.approx(domes.wall_g) == pytest.approx(bowls.wall_g)
    # The two domes' supports are the whole ball's column cut in the middle.
    assert domes.inside_g == pytest.approx(whole.inside_g)
    assert bowls.outside_g == pytest.approx(2 * whole.outside_g)
    assert round(bowls.outside_g, 2) == 0.67
    assert bowls.outside_g < domes.inside_g


def test_thinner_layers_hold_flatter_slopes_and_take_longer():
    rows = [layerprint_figures(_setup(layer_mm=layer)) for layer in (0.1, 0.2, 0.3)]
    table = [(round(f.limit_deg), round(f.outside_g + f.inside_g, 1), round(f.minutes)) for f in rows]
    assert table == [(66, 1.5, 67), (48, 3.8, 42), (37, 5.6, 33)]


def test_a_ball_of_a_thousand_layers_takes_some_nine_hours():
    large = layerprint_figures(_setup(diameter_mm=100.0, layer_mm=0.1))
    assert large.layers == 1000
    assert round(large.minutes / 60) == 9


def test_the_layers_hold_the_ball_s_volume_and_a_little_more():
    layers = layerprint_rims(_setup())
    volume = 0.2 * sum(_area(rim) for rim in layers)
    shell = 4 / 3 * math.pi * (20**3 - 18**3)
    # The midpoint rule's error: π·h²/6 times the ball's radius, less the same for the hollow.
    assert volume - shell == pytest.approx(math.pi * 0.2**2 / 6 * (20 - 18))
    assert layerprint_figures(_setup()).wall_g == pytest.approx(volume * 1.24e-3)


def test_threads_side_by_side_fill_the_layer():
    # Slic3r's spacing times the layer's height is the thread's own cross-section.
    for layer, width in product((0.05, 0.2, 0.3), (0.4, 0.45, 0.8)):
        apart = width - layer * (1 - math.pi / 4)
        assert apart * layer == pytest.approx(engine.thread_mm2(layer, width))


def test_the_supports_fill_the_column_under_what_hangs():
    setup = _setup()
    layers, shown = layerprint_rims(setup), layerprint_figures(setup)
    under = [rim for rim in layers if rim.z_mm < 0 and rim.outer_mm < shown.outside_mm]
    outside = sum(math.pi * (shown.outside_mm**2 - rim.outer_mm**2) for rim in under) * 0.2
    inside = sum(math.pi * min(shown.inside_mm, rim.inner_mm) ** 2 for rim in layers) * 0.2
    assert shown.outside_g == pytest.approx(0.2 * outside * 1.24e-3)
    assert shown.inside_g == pytest.approx(0.2 * inside * 1.24e-3)
    limit = math.radians(shown.limit_deg)
    assert shown.outside_mm == pytest.approx(20 * math.cos(limit), rel=0.02)
    assert shown.inside_mm == pytest.approx(18 * math.cos(limit), rel=0.02)


def test_without_supports_none_are_printed_and_the_same_layers_hang():
    bare = layerprint_figures(_setup(support="off", done_pct=100.0))
    assert (bare.outside_g, bare.inside_g, bare.outside_mm, bare.inside_mm) == (0, 0, 0, 0)
    assert (bare.hanging, bare.hung) == (48, 48)
    assert bare.minutes < layerprint_figures(_setup()).minutes


def test_the_last_layer_tells_how_much_of_its_thread_rests():
    layers = layerprint_rims(_setup())
    for printed in (1, 2, 60, 101, 171, 190, 200):
        shown = layerprint_figures(_setup(done_pct=printed / 2))
        rim = layers[printed - 1]
        assert shown.printed == printed
        assert shown.step_mm == max(rim.out_mm, rim.in_mm)
        assert shown.held == pytest.approx(max(0, 1 - shown.step_mm / 0.45))
        assert shown.ridge_mm == pytest.approx(0.2 * abs(rim.z_mm) / 20)
        assert shown.hung == sum(max(r.out_mm, r.in_mm) > 0.225 for r in layers[:printed])
    # A step is hardly to be seen on the steep side and a whole layer high at the top.
    assert layerprint_figures(_setup(done_pct=50.5)).ridge_mm < 0.002
    assert layerprint_figures(_setup(done_pct=100.0)).ridge_mm > 0.198
    # Under the hollow's top the last ring before it closes lies almost wholly in the air.
    assert layerprint_figures(_setup(done_pct=95.0)).held < 0.05


def test_the_rule_of_45_degrees_comes_out_for_a_thread_twice_as_wide_as_high():
    assert layerprint_figures(_setup(layer_mm=0.25, width_mm=0.5)).limit_deg == pytest.approx(45)
    # The start lies within what the maker states; the finest layers go beyond even its best printers.
    assert PRUSA_DEG[0] < layerprint_figures(_setup()).limit_deg < PRUSA_DEG[1]
    finest = layerprint_figures(_setup(layer_mm=0.05)).limit_deg
    assert round(finest) == 77 and finest > PRUSA_DEG[2]


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"way": "cube"}, "whole, as two domes or as two bowls"),
        ({"diameter_mm": 19.0}, "20 to 100 mm across"),
        ({"diameter_mm": math.nan}, "20 to 100 mm across"),
        ({"wall_mm": 0.9}, "1 to 5 mm thick"),
        ({"wall_mm": 5.1}, "1 to 5 mm thick"),
        ({"layer_mm": 0.04}, "0.05 to 0.3 mm high"),
        ({"layer_mm": 0.31}, "0.05 to 0.3 mm high"),
        ({"width_mm": 0.39}, "0.4 to 0.8 mm wide"),
        ({"width_mm": 0.81}, "0.4 to 0.8 mm wide"),
        ({"support": "some"}, "on or off"),
        ({"done_pct": -1.0}, "0 to 100 percent"),
        ({"done_pct": 101.0}, "0 to 100 percent"),
    ],
)
def test_the_engine_refuses_what_the_page_cannot_set(change, message):
    with pytest.raises(ValueError, match=message):
        engine.Setup(**change)


def test_the_check_cases_hold(monkeypatch):
    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"layerprint": checks.CASES})
    found = {r.key: r for r in results("layerprint")}
    assert list(found) == ["slope", "thread", "wall", "spool", "ridge", "inside"]
    assert all(r.deviation <= case.tolerance for r, case in zip(found.values(), checks.CASES, strict=True))
    assert [r.expected for r in found.values()] == pytest.approx(
        [45, 0.0814159, 11.26081, 335.2806, 0.141, 3.528906], rel=1e-5
    )
    assert round(found["inside"].measured, 1) == 3.5
    for case in checks.CASES:
        engine.Setup(**case.setting)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_figures(code):
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]
    page, cases = words["layerprint"], words["checks"]["cases"]["layerprint"]

    def states(where: str, *values: str) -> None:
        for value in values:
            assert (value if code in ("de-CH", "en", "zh") else value.replace(".", ",")) in where

    states(page["model"]["reach"], "45")
    states(page["model"]["limit"], "0.45", "0.2", "48")
    states(page["computed"]["layers"], "200", "100", "1000", "0.1", "9")
    states(page["computed"]["thread"], "60", "20")
    states(page["computed"]["area"], "0.081")
    states(page["computed"]["time"], "42")
    states(page["computed"]["filament"], "1.75", "5.1")
    states(page["table"]["caption"], "40")
    states(page["sweet"]["answer"], "3.5", "11.3")
    states(page["sweet"]["ways"], "0.67")
    states(page["sweet"]["rule"], *(str(deg) for deg in PRUSA_DEG), "48", "77", "0.05")
    states(cases["slope"]["why"], "45")
    states(cases["thread"]["why"], "0.0814")
    states(cases["wall"]["why"], "11.26", "200")
    states(cases["spool"]["why"], "335")
    states(cases["ridge"]["setting"], "171", "200", "14.1")
    states(cases["ridge"]["why"], "0.141")
    states(cases["inside"]["why"], "3.5", "2")
    assert set(cases) == {case.key for case in checks.CASES}
    assert all(("step" in cases[case.key]) == case.derived for case in checks.CASES)
    assert set(page["play"]["ways"]) == set(engine.WAYS)
