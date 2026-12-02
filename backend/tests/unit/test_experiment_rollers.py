"""Rollers of constant width: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import rollers as r

pytestmark = pytest.mark.unit

TRIANGLE = r.Roller()
PENTAGON = r.Roller(shape="pentagon")
CIRCLE = r.Roller(shape="circle")
OVAL = r.Roller(shape="oval")
CONSTANT = ("circle", "triangle", "pentagon")
#: Turns the rollers may lie at before the push: in step, half a corner on, and anyhow.
STARTS = (0.0, math.pi / 5, math.pi / 3, 1.234, -2.0)


def _pushes(roller: r.Roller, turns: float = 1.5, count: int = 1201) -> list[float]:
    """Pushes of the board either side of the start, over ``turns`` of the roller each way."""
    reach = turns * 2 * math.pi * roller.width_m
    return [-reach + 2 * reach * i / (count - 1) for i in range(count)]


def _cm(m: float) -> float:
    return round(m * 100, 1)


def test_the_page_s_triangle_has_its_figures():
    f = r.figures(TRIANGLE)
    # 20 cm wide; its corners 11.5 cm from the centre, w/√3.
    assert f.width_m == 0.20 and f.constant
    assert f.corner_m == pytest.approx(0.20 / math.sqrt(3), rel=1e-15)
    assert _cm(f.corner_m) == 11.5
    # Round it, π·w = 62.8 cm; 281.9 cm² inside, (π − √3)·w²/2.
    assert f.perimeter_m == pytest.approx(math.pi * 0.20, rel=1e-15)
    assert _cm(f.perimeter_m) == 62.8
    assert f.area_m2 == pytest.approx((math.pi - math.sqrt(3)) / 2 * 0.04, rel=1e-14)
    assert round(f.area_m2 * 1e4, 1) == 281.9
    # The centre between 8.5 and 11.5 cm: up and down by 3.1 cm, 15.5 % of the width.
    assert (_cm(f.centre_low_m), _cm(f.centre_high_m), _cm(f.centre_bob_m)) == (8.5, 11.5, 3.1)
    assert f.centre_bob_m == pytest.approx(2 * f.corner_m - f.width_m, rel=1e-14)
    assert round(f.centre_bob_share * 100, 1) == 15.5
    # The board stays at 20.0 cm; it goes 125.7 cm while the rollers turn once.
    assert (_cm(f.board_low_m), _cm(f.board_high_m), f.board_bob_m) == (20.0, 20.0, 0.0)
    assert _cm(f.board_per_turn_m) == 125.7


def test_the_pentagon_the_circle_and_the_oval_have_their_figures():
    pentagon, circle, oval = r.figures(PENTAGON), r.figures(CIRCLE), r.figures(OVAL)
    # The pentagon's centre goes up and down by 1.0 cm, 5.1 % of its width.
    assert (_cm(pentagon.centre_low_m), _cm(pentagon.centre_high_m), _cm(pentagon.centre_bob_m)) == (9.5, 10.5, 1.0)
    assert round(pentagon.centre_bob_share * 100, 1) == 5.1
    assert round(pentagon.area_m2 * 1e4, 1) == 303.4
    # The circle's stays at 10.0 cm; 314.2 cm² inside.
    assert (circle.centre_low_m, circle.centre_high_m, circle.centre_bob_m) == (0.10, 0.10, 0.0)
    assert circle.corner_m is None
    assert round(circle.area_m2 * 1e4, 1) == 314.2
    # The oval: 17.0 cm wide lying flat, 23.0 cm standing; the board goes up
    # and down by 6.0 cm on it, its centre by 3.0 cm.
    assert not oval.constant
    assert (_cm(oval.board_low_m), _cm(oval.board_high_m), _cm(oval.board_bob_m)) == (17.0, 23.0, 6.0)
    assert (_cm(oval.centre_low_m), _cm(oval.centre_high_m), _cm(oval.centre_bob_m)) == (8.5, 11.5, 3.0)
    assert round(oval.area_m2 * 1e4, 1) == 303.6
    # Every one of them, the oval too, is π·w round.
    for f in (pentagon, circle, oval):
        assert f.perimeter_m == pytest.approx(math.pi * 0.20, rel=1e-15)
        assert f.board_per_turn_m == pytest.approx(2 * math.pi * 0.20, rel=1e-15)


@pytest.mark.parametrize("shape", CONSTANT)
def test_a_constant_width_roller_is_as_wide_in_every_direction(shape: str):
    for width in (0.05, 0.2, 1.3):
        roller = r.Roller(shape=shape, width_m=width)
        for i in range(721):
            theta = -3 * math.pi + 6 * math.pi * i / 720
            assert r.width_m(roller, theta) == pytest.approx(width, rel=1e-14), (shape, width, theta)


def test_the_oval_is_not_17_cm_wide_one_way_and_23_cm_the_other():
    widths = [r.width_m(OVAL, 2 * math.pi * i / 720) for i in range(720)]
    assert round(min(widths) * 100, 9) == 17.0 and round(max(widths) * 100, 9) == 23.0


@pytest.mark.parametrize("shape", CONSTANT)
def test_on_constant_width_rollers_the_board_stays_at_the_width_however_they_lie(shape: str):
    for width in (0.05, 0.2, 1.3):
        roller = r.Roller(shape=shape, width_m=width)
        for start in STARTS:
            for push in _pushes(roller, count=241):
                p = r.pose(roller, push, start)
                assert p.board_m == pytest.approx(width, rel=1e-14), (shape, width, start, push)
                # The two touching points on one vertical, w apart.
                assert p.top_x_m == pytest.approx(p.contact_x_m, abs=1e-14 * width)


def test_on_the_oval_the_board_goes_up_and_down_and_its_touching_points_lie_askew():
    poses = [r.pose(OVAL, push) for push in _pushes(OVAL, turns=0.5)]
    heights = [p.board_m for p in poses]
    assert round(min(heights) * 100, 9) == 17.0 and round(max(heights) * 100, 9) == 23.0
    assert max(abs(p.top_x_m - p.contact_x_m) for p in poses) > 0.01
    # Lying flat, the narrow way, at the start; standing after a quarter turn.
    assert r.pose(OVAL, 0.0).board_m == pytest.approx(0.17, rel=1e-14)
    quarter = r.pose(OVAL, OVAL.width_m * math.pi / 2)
    assert quarter.turn_rad == pytest.approx(math.pi / 2, rel=1e-14)
    assert quarter.board_m == pytest.approx(0.23, rel=1e-14)


@pytest.mark.parametrize("shape", r.SHAPES)
def test_the_roller_stands_on_the_ground_and_the_board_lies_on_it(shape: str):
    roller = r.Roller(shape=shape)
    for start in STARTS:
        for push in _pushes(roller, count=61):
            p = r.pose(roller, push, start, place_m=0.4)
            (cx, cy), (tx, ty) = r.placed(
                p, (r.boundary(roller, -math.pi / 2 + p.turn_rad), r.boundary(roller, math.pi / 2 + p.turn_rad))
            )
            # The point whose normal points down is on the ground where the pose says; the one up under the board.
            assert cx == pytest.approx(p.contact_x_m, abs=1e-14) and abs(cy) < 1e-15
            assert tx == pytest.approx(p.top_x_m, abs=1e-14) and ty == pytest.approx(p.board_m, abs=1e-15)
            # Nothing of it below the ground or above the board.
            drawn = r.placed(p, r.outline(roller, 600))
            assert min(y for _, y in drawn) > -1e-15
            assert max(y for _, y in drawn) < p.board_m + 1e-15


@pytest.mark.parametrize("shape", r.SHAPES)
def test_it_rolls_without_slipping_on_the_ground_and_under_the_board(shape: str):
    """The contact moves along the ground by the outline rolled over it, and
    the board's contact moves back along the board by the outline rolled
    under it."""
    roller = r.Roller(shape=shape)
    for start in (0.0, 1.234):
        poses = [r.pose(roller, push, start) for push in _pushes(roller, count=601)]
        for a, b in itertools.pairwise(poses):
            down_a, down_b = -math.pi / 2 + a.turn_rad, -math.pi / 2 + b.turn_rad
            ground = r.rolled_m(roller, down_b) - r.rolled_m(roller, down_a)
            board = r.rolled_m(roller, down_b + math.pi) - r.rolled_m(roller, down_a + math.pi)
            assert b.contact_x_m - a.contact_x_m == pytest.approx(ground, abs=1e-15)
            on_board_a, on_board_b = a.top_x_m - a.push_m, b.top_x_m - b.push_m
            assert on_board_b - on_board_a == pytest.approx(-board, abs=1e-15)


@pytest.mark.parametrize("shape", r.SHAPES)
def test_one_turn_lays_the_perimeter_on_the_ground_and_takes_the_board_twice_as_far(shape: str):
    for width in (0.05, 0.2, 1.3):
        roller = r.Roller(shape=shape, width_m=width)
        for start in STARTS:
            full = 2 * math.pi * width
            a, b = r.pose(roller, 0.0, start), r.pose(roller, full, start)
            assert b.turn_rad - a.turn_rad == pytest.approx(2 * math.pi, rel=1e-14)
            assert b.centre_x_m - a.centre_x_m == pytest.approx(math.pi * width, rel=1e-13)
            assert b.centre_m == pytest.approx(a.centre_m, rel=1e-13)


@pytest.mark.parametrize(("shape", "tops"), [("triangle", 3), ("pentagon", 5), ("oval", 2)])
def test_the_centre_goes_up_and_down_as_often_as_the_roller_has_corners(shape: str, tops: int):
    """Wikipedia's "bounce up and down three times per revolution" for the triangle."""
    roller = r.Roller(shape=shape)
    count = 3600
    heights = [r.pose(roller, 2 * math.pi * roller.width_m * (i + 0.3) / count).centre_m for i in range(count)]
    peaks = sum(1 for i in range(count) if heights[i - 1] < heights[i] > heights[(i + 1) % count])
    assert peaks == tops


@pytest.mark.parametrize("shape", ("triangle", "pentagon"))
def test_the_centre_is_highest_on_a_corner_and_lowest_on_an_arc_s_middle(shape: str):
    roller = r.Roller(shape=shape)
    n = r.CORNERS[shape]
    f = r.figures(roller)
    heights = [r.pose(roller, 2 * math.pi * roller.width_m * i / 6000).centre_m for i in range(6001)]
    assert max(heights) == pytest.approx(f.centre_high_m, rel=1e-14)
    assert min(heights) == pytest.approx(f.centre_low_m, rel=1e-14)
    # Laid with an arc's middle on the ground, the centre is lowest; turned
    # by π/n, a corner points straight down and it is highest.
    assert r.pose(roller, 0.0).centre_m == pytest.approx(f.width_m - f.corner_m, rel=1e-14)
    assert r.pose(roller, 0.0, math.pi / n).centre_m == pytest.approx(f.corner_m, rel=1e-14)


def test_a_round_roller_keeps_its_centre_at_half_the_width():
    for push in _pushes(CIRCLE, count=121):
        assert r.pose(CIRCLE, push, 0.7).centre_m == 0.10


@pytest.mark.parametrize("shape", r.SHAPES)
def test_the_drawn_outline_is_pi_times_the_width_round_and_as_large_as_the_area(shape: str):
    roller = r.Roller(shape=shape)
    points = r.outline(roller, 30000)
    count = len(points)
    length = sum(math.dist(points[i], points[(i + 1) % count]) for i in range(count))
    area = sum(
        points[i][0] * points[(i + 1) % count][1] - points[(i + 1) % count][0] * points[i][1] for i in range(count)
    )
    assert length == pytest.approx(math.pi * roller.width_m, rel=3e-9)
    assert area / 2 == pytest.approx(r.area_m2(roller), rel=1e-8)


@pytest.mark.parametrize("shape", ("triangle", "pentagon"))
def test_a_reuleaux_polygon_has_its_corners_at_r_and_its_arcs_about_the_opposite_corner(shape: str):
    roller = r.Roller(shape=shape)
    n = r.CORNERS[shape]
    big_r = r.corner_m(roller)
    points = r.outline(roller, 600 * n)
    corners = [points[k * 600] for k in range(n)]
    for k, (x, y) in enumerate(corners):
        assert math.hypot(x, y) == pytest.approx(big_r, rel=1e-14)
        # Each arc, from corner k to corner k + 1, lies w from the corner half the polygon on.
        opposite = corners[(k + (n + 1) // 2) % n]
        for x2, y2 in points[k * 600 : (k + 1) * 600]:
            assert math.hypot(x2 - opposite[0], y2 - opposite[1]) == pytest.approx(roller.width_m, rel=1e-14)
    # The longest diagonal is the width: w = 2R·cos(π/(2n)).
    assert math.dist(corners[0], corners[(n + 1) // 2]) == pytest.approx(roller.width_m, rel=1e-14)


def test_of_the_three_the_triangle_has_the_least_area_and_the_circle_the_most():
    """The Blaschke–Lebesgue theorem: the triangle's 0.705·w², the circle's 0.785·w²."""
    areas = [r.area_m2(r.Roller(shape=shape)) / 0.04 for shape in ("triangle", "pentagon", "circle")]
    assert areas == sorted(areas)
    assert (round(areas[0], 3), round(areas[2], 3)) == (0.705, 0.785)


def test_the_oval_is_turned_exactly_as_far_as_the_push_asks():
    d = r.OVAL_SPREAD * OVAL.width_m / 2
    for start in STARTS:
        before = OVAL.width_m * start - d * math.sin(2 * start)
        last = -math.inf
        for push in _pushes(OVAL, count=301):
            psi = r.turn_rad(OVAL, start, push)
            assert OVAL.width_m * psi - d * math.sin(2 * psi) - before == pytest.approx(push, abs=1e-15)
            assert psi > last
            last = psi


def test_the_engine_refuses_what_no_roller_is():
    for bad in ({"shape": "square"}, {"width_m": 0.01}, {"width_m": 2.5}):
        with pytest.raises(ValueError):
            r.Roller(**bad)  # type: ignore[arg-type]
    with pytest.raises(ValueError):
        r.corner_m(CIRCLE)
    with pytest.raises(ValueError):
        r.outline(TRIANGLE, 7)


def test_the_six_check_cases_hold_with_the_numbers_their_words_give():
    found = checks.results("rollers")
    assert [c.key for c in found] == ["perimeter", "area", "level", "turn", "centre", "pentagon"]
    for c in found:
        assert c.deviation <= c.tolerance, c.key
    by_key = {c.key: c for c in found}
    triangle = {"shape": "triangle", "width_m": 0.2}
    for key in ("perimeter", "area", "level", "centre"):
        assert by_key[key].setting == triangle
    for key in ("turn", "pentagon"):
        assert by_key[key].setting == {**triangle, "shape": "pentagon"}
    # π · 20 cm = 62.83 cm, round the triangle and along the ground in a turn of the pentagon.
    assert round(by_key["perimeter"].expected, 2) == 62.83
    assert round(by_key["turn"].expected, 2) == 62.83
    # (π − √3)/2 · (20 cm)² = 281.91 cm².
    assert round(by_key["area"].expected, 2) == 281.91
    assert by_key["level"].expected == 20.0
    # (2/√3 − 1) · 20 cm = 3.09 cm; (1/cos 18° − 1) · 20 cm = 1.03 cm.
    assert round(by_key["centre"].expected, 2) == 3.09
    assert by_key["centre"].expected == pytest.approx((2 / math.sqrt(3) - 1) * 20, rel=1e-13)
    assert round(by_key["pentagon"].expected, 2) == 1.03
    assert by_key["pentagon"].expected == pytest.approx((1 / math.cos(math.pi / 10) - 1) * 20, rel=1e-13)
