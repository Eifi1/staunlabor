"""The coloured shadows: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import dataclasses
import itertools
import math
import random

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import colour
from staunlabor.domain.experiments import coloured_shadows as e

pytestmark = pytest.mark.unit

PAGE = e.Scene()
WHITE, CYAN, MAGENTA, YELLOW, RED, GREEN, BLUE, BLACK = e.REACHES


def _dim(scene: e.Scene, index: int, brightness: float) -> e.Scene:
    name = e.LAMPS[index]
    return dataclasses.replace(scene, **{name: dataclasses.replace(scene.lamps[index], brightness=brightness)})


def test_the_page_s_scene_is_three_lamps_2_m_before_the_wall_and_a_hand_35_cm():
    assert [(lamp.x_m, lamp.distance_m, lamp.brightness) for lamp in PAGE.lamps] == [
        (-0.2, 2.0, 1.0),
        (0.0, 2.0, 1.0),
        (0.2, 2.0, 1.0),
    ]
    assert (PAGE.shape, PAGE.object_x_m, PAGE.object_distance_m, PAGE.lamp_m) == ("hand", 0.0, 0.35, 0.02)


def test_the_lamps_are_the_screen_s_primaries_and_together_its_white():
    table = ((0.64, 0.33), (0.30, 0.60), (0.15, 0.06))
    for k, (x, y) in enumerate(table):
        rgb = tuple(1.0 if j == k else 0.0 for j in range(3))
        xy = e.chromaticity(rgb)
        assert xy is not None
        assert xy == pytest.approx((x, y), abs=1e-4)
    white = e.mixture(PAGE, WHITE)
    assert white.xy == pytest.approx((0.3127, 0.3290), abs=1e-4)
    assert white.luminance == pytest.approx(1.0, abs=1e-12)
    assert white.screen == pytest.approx((1.0, 1.0, 1.0), abs=1e-12)


def test_where_one_lamp_is_hidden_the_other_two_make_cyan_magenta_or_yellow_and_two_hidden_leave_one():
    shown = {m.reach: tuple(round(255 * c) for c in m.screen) for m in e.mixtures(PAGE)}
    assert shown == {
        WHITE: (255, 255, 255),
        CYAN: (0, 255, 255),
        MAGENTA: (255, 0, 255),
        YELLOW: (255, 255, 0),
        RED: (255, 0, 0),
        GREEN: (0, 255, 0),
        BLUE: (0, 0, 255),
        BLACK: (0, 0, 0),
    }
    assert e.mixture(PAGE, BLACK).xy is None


def test_the_yellow_shadow_keeps_93_percent_of_the_wall_s_brightness_the_blue_overlap_7():
    lum = {m.reach: round(100 * m.luminance) for m in e.mixtures(PAGE)}
    assert lum == {WHITE: 100, CYAN: 79, MAGENTA: 28, YELLOW: 93, RED: 21, GREEN: 72, BLUE: 7, BLACK: 0}
    # The table's luminances, added (Abney's law): 0.2126 + 0.7152.
    assert e.mixture(PAGE, YELLOW).luminance == pytest.approx(0.9278, abs=1e-12)


def test_the_six_colours_chromaticities_lie_in_the_lamps_triangle():
    xy = {m.reach: m.xy for m in e.mixtures(PAGE)}
    assert tuple(round(v, 3) for v in xy[YELLOW]) == (0.419, 0.505)  # type: ignore[union-attr]
    assert tuple(round(v, 3) for v in xy[CYAN]) == (0.225, 0.329)  # type: ignore[union-attr]
    assert tuple(round(v, 3) for v in xy[MAGENTA]) == (0.321, 0.154)  # type: ignore[union-attr]


def test_half_the_light_is_shown_as_188_of_255_not_128():
    assert round(255 * e.encode(0.5)) == 188
    assert e.encode(0.0) == 0.0
    assert e.encode(1.0) == pytest.approx(1.0, abs=1e-15)
    # The knee: the two pieces meet to the rounding the source names, ~10⁻⁸.
    below = e.SRGB_SLOPE * e.SRGB_KNEE
    above = e.SRGB_SCALE * e.SRGB_KNEE ** (1 / e.SRGB_GAMMA) - e.SRGB_OFFSET
    assert abs(below - above) < 1e-7
    assert e.encode(0.001) == pytest.approx(0.01292, abs=1e-15)


def test_dimming_the_green_lamp_to_a_quarter_turns_the_yellow_shadow_orange():
    quarter = e.mixture(_dim(PAGE, 1, 0.25), YELLOW)
    assert tuple(round(255 * c) for c in quarter.screen) == (255, 137, 0)
    assert quarter.xy is not None
    assert round(quarter.xy[0], 3) == 0.533
    assert round(e.mixture(PAGE, YELLOW).xy[0], 3) == 0.419  # type: ignore[index]
    # Half the green: 255, 188, 0.
    half = e.mixture(_dim(PAGE, 1, 0.5), YELLOW)
    assert tuple(round(255 * c) for c in half.screen) == (255, 188, 0)
    # The orange lies on the line from the red lamp's colour to the green's (Grassmann).
    (rx, ry), (gx, gy) = e.chromaticity((1, 0, 0)), e.chromaticity((0, 1, 0))  # type: ignore[misc]
    x, y = quarter.xy
    assert (x - rx) * (gy - ry) - (y - ry) * (gx - rx) == pytest.approx(0.0, abs=1e-12)


def test_every_mixture_lands_where_the_cie_mixing_formula_puts_it():
    rng = random.Random(1853)
    own = [e.chromaticity(tuple(1.0 if j == k else 0.0 for j in range(3))) for k in range(3)]
    lums = [e.TO_XYZ[1][k] for k in range(3)]
    for _ in range(50):
        b = [rng.random() for _ in range(3)]
        weights = [b[k] * lums[k] / own[k][1] for k in range(3)]  # type: ignore[index]
        x = sum(w * own[k][0] for k, w in enumerate(weights)) / sum(weights)  # type: ignore[index]
        y = sum(b[k] * lums[k] for k in range(3)) / sum(weights)
        assert e.chromaticity(tuple(b)) == pytest.approx((x, y), abs=1e-12)


def _barycentric(point: tuple[float, float], corners: list[tuple[float, float]]) -> list[float]:
    """``point``'s weights on the triangle's corners: all of them at least
    naught inside it, one naught on a side."""
    (x1, y1), (x2, y2), (x3, y3) = corners
    det = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3)
    a = ((y2 - y3) * (point[0] - x3) + (x3 - x2) * (point[1] - y3)) / det
    b = ((y3 - y1) * (point[0] - x3) + (x1 - x3) * (point[1] - y3)) / det
    return [a, b, 1 - a - b]


def test_every_mixture_lies_in_the_lamps_triangle_two_lamps_on_its_sides_white_inside():
    corners = [e.chromaticity(tuple(1.0 if j == k else 0.0 for j in range(3))) for k in range(3)]
    rng = random.Random(1931)
    for _ in range(200):
        xy = e.chromaticity(tuple(rng.random() for _ in range(3)))
        assert xy is not None
        assert min(_barycentric(xy, corners)) > -1e-12  # type: ignore[arg-type]
    for dark in range(3):
        two = tuple(0.0 if k == dark else rng.random() for k in range(3))
        weights = _barycentric(e.chromaticity(two), corners)  # type: ignore[arg-type]
        assert weights[dark] == pytest.approx(0.0, abs=1e-12)
    assert min(_barycentric(e.chromaticity((1.0, 1.0, 1.0)), corners)) > 0.1  # type: ignore[arg-type]


def test_spectral_green_at_530_nm_lies_outside_the_screen_s_triangle():
    x_bar, y_bar, z_bar = colour.matching(530.0)
    spectral = (x_bar / (x_bar + y_bar + z_bar), y_bar / (x_bar + y_bar + z_bar))
    corners = [e.chromaticity(tuple(1.0 if j == k else 0.0 for j in range(3))) for k in range(3)]
    assert min(_barycentric(spectral, corners)) < -0.1  # type: ignore[arg-type]


def test_the_nearer_the_wall_the_smaller_the_shadows_and_the_closer_together():
    shown = [e.figures(dataclasses.replace(PAGE, object_distance_m=d)) for d in (0.1, 0.35, 0.8, 1.4, 1.8)]
    assert all(a.scales[1] < b.scales[1] for a, b in itertools.pairwise(shown))
    assert all(a.red_to_blue_m < b.red_to_blue_m for a, b in itertools.pairwise(shown))


def test_a_shadow_is_the_object_cast_from_the_lamp_1_21_times_as_large():
    shown = e.figures(PAGE)
    assert [round(k, 2) for k in shown.scales] == [1.21, 1.21, 1.21]
    assert shown.scales[0] == pytest.approx(2.0 / 1.65, abs=1e-15)
    # The red and the blue lamp's shadows 8.5 cm apart, the red's to the right.
    assert round(100 * shown.red_to_blue_m, 1) == 8.5
    assert shown.centres_m[0] > shown.centres_m[1] > shown.centres_m[2]
    # A lamp 2 cm across blurs each edge over 4.2 mm.
    assert [round(1000 * p, 1) for p in shown.penumbrae_m] == [4.2, 4.2, 4.2]
    # The shadow's width: the outline's 17.3 cm, 1.21 times.
    u_min, _, u_max, _ = e.BOXES["hand"]
    assert round(100 * (u_max - u_min), 1) == 17.3
    assert shown.widths_m[1] == pytest.approx((u_max - u_min) * shown.scales[1], abs=1e-15)
    # Every point of the outline, cast from a lamp, moves along the ray from the lamp's foot.
    lamp = PAGE.blue
    x, z = e.cast(lamp, 0.35, 0.05, 1.3)
    assert (x - lamp.x_m) / (0.05 - lamp.x_m) == pytest.approx(shown.scales[2], abs=1e-12)
    assert (z - e.LAMP_HEIGHT_M) / 0.1 == pytest.approx(shown.scales[2], abs=1e-12)


def test_the_rod_a_metre_before_the_wall_throws_shadows_twice_its_width_20_cm_apart():
    rod = dataclasses.replace(PAGE, shape="rod", object_distance_m=1.0)
    shown = e.figures(rod)
    assert shown.scales == (2.0, 2.0, 2.0)
    assert shown.centres_m == pytest.approx((0.2, 0.0, -0.2), abs=1e-15)
    assert shown.widths_m == pytest.approx((0.08, 0.08, 0.08), abs=1e-15)
    assert e.light(rod, -0.2, e.LAMP_HEIGHT_M) == (1.0, 1.0, 0.0)
    assert e.light(rod, 0.0, e.LAMP_HEIGHT_M) == (1.0, 0.0, 1.0)
    assert e.light(rod, 0.2, e.LAMP_HEIGHT_M) == (0.0, 1.0, 1.0)


def _crossing(scene: e.Scene, index: int, hit: float, left: float, right: float) -> float:
    """Where along the wall the lamp's hidden share first reaches ``hit``
    (or first exceeds naught), going right from ``left``."""
    for _ in range(80):
        mid = (left + right) / 2
        b = e.blocked(scene, index, mid, e.LAMP_HEIGHT_M)
        if (b > 0) if hit == 0 else (b >= hit):
            right = mid
        else:
            left = mid
    return (left + right) / 2


def test_the_half_shadow_runs_from_lit_to_dark_over_d_times_the_lamp_over_l_minus_d():
    for lamp_m, d in ((0.05, 1.0), (0.1, 0.5), (0.02, 0.35)):
        rod = dataclasses.replace(PAGE, shape="rod", object_distance_m=d, lamp_m=lamp_m)
        lamp = rod.blue
        edge = lamp.x_m + (-0.02 - lamp.x_m) * lamp.distance_m / (lamp.distance_m - d)
        middle = lamp.x_m * (1 - lamp.distance_m / (lamp.distance_m - d))
        outer = _crossing(rod, 2, 0.0, edge - 0.2, middle)
        half = _crossing(rod, 2, 0.5, edge - 0.2, middle)
        inner = _crossing(rod, 2, 1.0, edge - 0.2, middle)
        assert half == pytest.approx(edge, abs=1e-12)
        assert inner - outer == pytest.approx(e.penumbra_m(rod, 2), abs=1e-10)
        assert half - outer == pytest.approx(inner - half, abs=1e-10)


def test_a_point_lamp_casts_a_sharp_shadow():
    sharp = dataclasses.replace(PAGE, lamp_m=0.0)
    values = {e.blocked(sharp, k, -0.35 + 0.7 * i / 200, 1.2) for k in range(3) for i in range(201)}
    assert values == {0.0, 1.0}
    assert e.penumbra_m(sharp, 0) == 0.0


def test_a_rod_narrower_than_the_lamp_s_picture_has_no_full_shadow():
    # A lamp 20 cm across a metre away, the rod halfway: its picture 10 cm across, the rod 4 cm.
    near = e.Scene(
        red=e.Lamp(-0.2, 1.0),
        green=e.Lamp(0.0, 1.0),
        blue=e.Lamp(0.2, 1.0),
        lamp_m=0.2,
        shape="rod",
        object_distance_m=0.5,
    )
    darkest = max(e.blocked(near, 1, -0.2 + 0.4 * i / 400, 1.2) for i in range(401))
    assert 0.4 < darkest < 0.6


def test_a_disc_against_an_outline_is_measured_exactly():
    square = ((0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0))
    r = 0.1
    assert e.disc_inside(square, 0.5, 0.5, r) == pytest.approx(math.pi * r * r, rel=1e-14)
    assert e.disc_inside(square, 0.5, 0.0, r) == pytest.approx(math.pi * r * r / 2, rel=1e-14)
    assert e.disc_inside(square, 0.0, 0.0, r) == pytest.approx(math.pi * r * r / 4, rel=1e-14)
    assert e.disc_inside(square, 2.0, 2.0, r) == pytest.approx(0.0, abs=1e-15)
    # A circular segment: the disc's middle h inside the edge.
    h = 0.04
    segment = r * r * math.acos(h / r) - h * math.sqrt(r * r - h * h)
    assert e.disc_inside(square, 0.5, h, r) == pytest.approx(math.pi * r * r - segment, rel=1e-13)
    # An edge that only touches the disc adds nothing: the rod's far side, the disc 3 cm off its middle.
    touch = 0.05**2 * math.acos(0.01 / 0.05) - 0.01 * math.sqrt(0.05**2 - 0.01**2)
    assert e.disc_inside(e.ROD, 0.03, 0.0, 0.05) == pytest.approx(touch, rel=1e-13)
    # Clockwise counts the same.
    assert e.disc_inside(square[::-1], 0.5, h, r) == pytest.approx(math.pi * r * r - segment, rel=1e-13)


def test_the_page_opens_with_all_six_colours_and_black_on_the_wall():
    points = {
        WHITE: (-0.231, 1.211),
        CYAN: (0.095, 1.147),
        MAGENTA: (-0.097, 1.243),
        YELLOW: (-0.095, 1.143),
        RED: (-0.035, 1.137),
        GREEN: (-0.065, 1.233),
        BLUE: (0.037, 1.139),
        BLACK: (0.015, 1.199),
    }
    for reach, (x, z) in points.items():
        assert e.light(PAGE, x, z) == tuple(1.0 if on else 0.0 for on in reach), reach


def test_the_light_on_the_wall_is_each_lamp_s_brightness_times_its_unhidden_share():
    dimmed = _dim(_dim(PAGE, 0, 0.6), 2, 0.3)
    for x, z in ((-0.1, 1.2), (0.0, 1.25), (0.05, 1.3), (0.3, 1.0)):
        shares = [1 - e.blocked(dimmed, k, x, z) for k in range(3)]
        assert e.light(dimmed, x, z) == pytest.approx((0.6 * shares[0], shares[1], 0.3 * shares[2]), abs=1e-15)


@pytest.mark.parametrize(
    ("kwargs", "message"),
    [
        ({"lamp_m": -0.01}, "across"),
        ({"lamp_m": 0.21}, "across"),
        ({"shape": "star"}, "hand or a rod"),
        ({"object_x_m": 0.6}, "middle"),
        ({"object_distance_m": 0.05}, "before every lamp"),
        ({"object_distance_m": 1.9}, "before every lamp"),
    ],
)
def test_the_engine_refuses_a_scene_it_cannot_set_up(kwargs: dict[str, object], message: str):
    with pytest.raises(ValueError, match=message):
        dataclasses.replace(PAGE, **kwargs)


@pytest.mark.parametrize(
    ("kwargs", "message"),
    [
        ({"x_m": 1.6}, "middle"),
        ({"distance_m": 0.4}, "before the wall"),
        ({"distance_m": 3.1}, "before the wall"),
        ({"brightness": 1.1}, "brightness"),
        ({"brightness": -0.1}, "brightness"),
    ],
)
def test_the_engine_refuses_a_lamp_it_cannot_place(kwargs: dict[str, float], message: str):
    with pytest.raises(ValueError, match=message):
        dataclasses.replace(PAGE.green, **kwargs)


def test_the_engine_refuses_light_beyond_the_screen_s_range():
    with pytest.raises(ValueError, match="0 to 1"):
        e.encode(1.5)


def test_every_check_case_holds():
    for result in checks.results("shadows"):
        assert result.deviation <= result.tolerance, result.key
    keys = [case.key for case in checks.cases("shadows")]
    assert keys == ["curve", "white", "luminance", "orange", "position", "penumbra"]
    assert [case.key for case in checks.cases("shadows") if case.derived] == ["position", "penumbra"]


def test_the_check_cases_words_state_their_figures():
    found = {result.key: result for result in checks.results("shadows")}
    assert round(found["curve"].expected, 4) == 0.7354
    assert round(found["white"].measured, 5) == 0.31272
    assert round(found["luminance"].expected, 4) == 0.9278
    assert round(found["orange"].expected, 4) == 0.5325
    assert round(found["orange"].measured, 4) == 0.5325
    assert round(found["position"].expected, 3) == -0.24
    assert round(found["penumbra"].expected, 3) == 0.05
    settings = {case.key: case.setting for case in checks.cases("shadows")}
    assert settings["orange"]["green"] == 0.25 and settings["curve"]["green"] == 0.5
    assert settings["penumbra"]["lamp_m"] == 0.05 and settings["luminance"]["object_distance_m"] == 1.0
