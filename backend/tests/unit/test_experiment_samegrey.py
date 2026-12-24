"""The same grey twice: the greys' lightness, the filter against a sum over a
raster, its match on two grounds and in stripes, and every figure the page says."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.experiments import simultaneous_contrast as e

START = e.Scene()
STRIPES = e.Scene(scene="stripes")


def _rastered(s: e.Scene, side: str) -> float:
    """The reading by brute force: the scene laid out in cells of a twentieth of a
    patch, the round Gaussian's weights on their middles."""
    cell, reach = 0.05, 6 * s.spread
    own, other = (s.dark, s.light) if side == "left" else (s.light, s.dark)
    grey = e.lightness(s.left if side == "left" else s.right)
    tall = 1.0 if s.scene == "grounds" else s.height
    n = math.ceil(reach / cell)
    middles = [(i + 0.5) * cell for i in range(-n, n)]
    total = weights = 0.0
    for x in middles:
        in_own = s.scene == "grounds" or math.floor(x + 0.5) % 2 == 0
        around = e.lightness(own if in_own else other)
        for y in middles:
            w = math.exp(-(x * x + y * y) / (2 * s.spread**2))
            weights += w
            total += w * (grey if abs(x) < 0.5 and abs(y) < tall / 2 else around)
    return grey - s.weight * total / weights


@pytest.mark.parametrize("scene", [START, STRIPES, replace(STRIPES, height=3.0, spread=0.6, left=90, right=170)])
@pytest.mark.parametrize("side", ["left", "right"])
def test_the_reading_is_the_filter_laid_over_the_scene(scene, side):
    assert e.reading(scene, side) == pytest.approx(_rastered(scene, side), abs=0.01)


@pytest.mark.parametrize(
    "scene", [START, STRIPES, replace(STRIPES, height=0.5, spread=0.3), replace(START, weight=0.4)]
)
def test_the_match_is_where_both_patches_read_alike(scene):
    target = e.lightness(scene.left) + e.shift(scene)
    low = e.level_near(target)
    assert low is not None
    matched = replace(scene, right=low)
    # Half a grey off at most, a grey some 0.4 of lightness.
    assert e.reading(matched, "right") == pytest.approx(e.reading(matched, "left"), abs=0.25)


def test_the_greys_run_from_black_to_white_in_growing_lightness():
    steps = [e.lightness(level) for level in range(256)]
    assert steps[0] == pytest.approx(0, abs=1e-9)
    assert steps[255] == pytest.approx(100)
    assert all(a < b for a, b in pairwise(steps))
    assert e.light_of(128) == pytest.approx(0.216, abs=0.0005)
    assert e.lightness(128) == pytest.approx(53.6, abs=0.05)
    assert all(e.level_near(step) == level for level, step in enumerate(steps[:-1]))
    assert e.level_near(100.1) is None
    assert e.level_near(-0.1) is None


def test_the_start_gives_gilchrists_contrast():
    f = e.figures(START)
    assert f.dark == pytest.approx(15.2, abs=0.05)
    assert f.light == pytest.approx(95.5, abs=0.05)
    assert e.contrast(START) == pytest.approx(80.3, abs=0.05)
    assert f.difference == 0
    assert f.shift == pytest.approx(e.LIGHTNESS_PER_MUNSELL * e.GILCHRIST_MUNSELL, abs=0.05)
    assert f.shift == pytest.approx(6.4, abs=0.05)
    assert f.match_level == 144
    assert f.own_part == pytest.approx(0.147, abs=0.0005)
    # The filter reads the patch in the dark as the lighter one: as people see it.
    assert f.reads_left > f.reads_right
    assert e.GILCHRIST_STUDENTS == 39


def test_in_the_stripes_the_filter_points_the_other_way():
    f = e.figures(STRIPES)
    assert f.shift == pytest.approx(-1.9, abs=0.05)
    assert f.match_level == 123
    assert f.pull == pytest.approx(-0.252, abs=0.0005)
    assert f.own_part == pytest.approx(0.261, abs=0.0005)
    assert e.own_stripes(1.0) == pytest.approx(0.505, abs=0.0005)
    # It reads the patch in the dark stripe as the darker one; people see it lighter.
    assert f.reads_left < f.reads_right


def test_no_spread_and_no_height_from_a_square_on_turns_the_stripes_round():
    for tall in range(10, 61, 2):
        for wide in range(2, 101, 2):
            scene = replace(STRIPES, height=tall / 10, spread=wide / 20)
            assert e.pull(scene) < 1e-9, (tall, wide)
    # A patch flatter than wide has more of its own stripe about it: the sign turns.
    assert e.pull(replace(STRIPES, height=0.5, spread=0.3)) > 0.2


def test_on_two_grounds_the_filter_always_agrees_with_the_eye():
    assert all(e.pull(replace(START, spread=wide / 20)) > 0 for wide in range(3, 101))


def test_the_chart_keeps_its_two_lines_apart():
    path = [
        (spread, *(e.shift(replace(START, scene=scene, spread=spread)) for scene in ("grounds", "stripes")))
        for spread in e.SPREADS
    ]
    assert len(path) == 40
    assert [row[0] for row in (path[0], path[-1])] == [0.1, 4.0]
    assert all(grounds >= stripes for _, grounds, stripes in path)
    assert path[-1][1] == pytest.approx(7.3, abs=0.05)
    deepest = min(path, key=lambda row: row[2])
    assert deepest[0] == pytest.approx(0.7)
    assert deepest[2] == pytest.approx(-2.6, abs=0.06)


def test_a_surround_as_heavy_as_the_centre_leaves_only_the_difference_to_the_ground():
    for spread in (0.3, 1.0, 3.0):
        whole = replace(START, weight=1.0, spread=spread)
        assert e.shift(whole) == pytest.approx(e.contrast(whole))
    # At the start that asks for a grey beyond white.
    assert e.figures(replace(START, weight=1.0)).match_level is None
    # The weight the page starts with is less than a tenth.
    assert START.weight == pytest.approx(0.092)


def test_the_weight_that_explains_a_match_gives_that_match():
    mine = e.figures(replace(START, right=140))
    assert mine.difference == pytest.approx(4.7, abs=0.05)
    assert mine.weight_for == pytest.approx(0.067, abs=0.0005)
    assert e.shift(replace(START, weight=mine.weight_for)) == pytest.approx(mine.difference)
    # The same setting in the stripes, or the other way on the grounds: no weight gives it.
    assert e.figures(replace(STRIPES, right=140)).weight_for is None
    assert e.figures(replace(START, right=120)).weight_for is None
    assert e.figures(START).weight_for == 0
    # A patch as wide as all that is weighed leaves no surround to push.
    assert e.weight_for(replace(START, spread=0.1, light=39), -1e-3) is None


def test_two_patches_lighter_than_both_grounds_still_differ_for_the_filter():
    scene = replace(START, light=90, left=150, right=150)
    assert e.shift(scene) > 1.5
    assert e.GILCHRIST_LIGHTER_MUNSELL == 0


def test_the_rounds_start_away_from_the_answer():
    assert len(e.ROUNDS) == 6
    for left, right in e.ROUNDS:
        assert START.dark < left < START.light
        assert abs(right - left) >= 40
        assert 40 <= right <= 220


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"scene": "wall"}, "two grounds or in stripes"),
        ({"left": 256}, "whole number"),
        ({"right": -1}, "whole number"),
        ({"left": 12.5}, "whole number"),
        ({"left": True}, "whole number"),
        ({"dark": 242}, "darker than the light"),
        ({"weight": 1.1}, "weight is 0 to 1"),
        ({"weight": math.nan}, "weight is 0 to 1"),
        ({"spread": 0.05}, "patch widths"),
        ({"height": 7}, "as tall as wide"),
    ],
)
def test_it_refuses_what_is_no_scene(change, says):
    with pytest.raises(ValueError, match=says):
        e.Scene(**change)


def test_a_reading_is_of_the_left_or_the_right_patch():
    with pytest.raises(ValueError, match="left or the right"):
        e.reading(START, "middle")
