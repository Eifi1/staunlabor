"""Square wheels: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import wheels as w

pytestmark = pytest.mark.unit

SQUARE = w.Wheel()
#: The wheels the page offers, and more.
SIDES = range(w.FEWEST_SIDES, w.MOST_SIDES + 1)


def _places(wheel: w.Wheel, road: str, bumps: float = 3.0, count: int = 1201) -> list[float]:
    """Places along the road, either side of the start, through some valleys exactly."""
    bump = w.bump_m(wheel, road)
    return [-bumps * bump + 2 * bumps * bump * i / (count - 1) for i in range(count)]


def test_the_page_s_square_has_its_figures():
    f = w.figures(SQUARE)
    # A square of side 40 cm, its axle 20 cm from each side and 28.3 cm from each corner.
    assert f.side_m == pytest.approx(0.40, abs=1e-15)
    assert round(f.corner_m * 100, 1) == 28.3
    # One bump: 35.3 cm long, 8.3 cm high, its arc 40 cm, as long as a side.
    assert round(f.bump_length_m * 100, 1) == 35.3
    assert round(f.bump_height_m * 100, 1) == 8.3
    assert f.arc_m == pytest.approx(f.side_m, rel=1e-15)
    # On flat ground the axle goes up and down by 8.3 cm, every 40 cm.
    assert round(f.flat_bob_m * 100, 1) == 8.3
    assert f.flat_length_m == pytest.approx(0.40, abs=1e-15)
    # The valleys are right angles, as the square's corners are; it never cuts in.
    assert f.valley_deg == pytest.approx(90.0, abs=1e-12)
    assert f.corner_deg == 90.0
    assert f.cut_m == 0.0 and f.cut_at_m is None


@pytest.mark.parametrize("sides", SIDES)
def test_on_its_bumps_the_axle_stays_at_the_corner_s_height(sides: int):
    for inradius in (0.05, 0.2, 1.3):
        wheel = w.Wheel(sides=sides, inradius_m=inradius)
        for x in _places(wheel, "catenary"):
            p = w.pose(wheel, "catenary", x)
            assert p.axle_m == pytest.approx(w.corner_m(wheel), rel=1e-14, abs=0), (sides, inradius, x)
            # It touches straight under the axle.
            assert p.contact_x_m == x


def test_any_other_road_would_let_the_axle_wander():
    """The constant height is the catenary's: the same reach of the side on a
    parabola through the same top and valleys gives an axle that wanders."""
    a = SQUARE.inradius_m
    half = w.half_bump_m(SQUARE)
    top = w.corner_m(SQUARE) - a
    heights = []
    for i in range(101):
        u = half * i / 100
        road = top - top * (u / half) ** 2
        slope = -2 * top * u / half**2
        # The side lies along the road and touches it straight under the axle.
        heights.append(road + a / math.cos(math.atan(slope)))
    assert max(heights) - min(heights) > 0.003


@pytest.mark.parametrize("sides", SIDES)
def test_the_wheel_touches_straight_under_its_axle_and_its_side_lies_along_the_road(sides: int):
    wheel = w.Wheel(sides=sides)
    a = wheel.inradius_m
    for x in _places(wheel, "catenary", count=301):
        p = w.pose(wheel, "catenary", x)
        # The side's middle and the contact: the side lies along the road.
        tilt = math.atan(w.road_slope(wheel, "catenary", x))
        k, u = w._arc(wheel, x)
        rolled = a * math.sinh(u / a)
        assert a * math.sin(tilt) + rolled * math.cos(tilt) == pytest.approx(0.0, abs=1e-15)
        # The side rolled off from its middle (side k on bump k) is the road
        # rolled over from the bump's top.
        local = p.turn_rad - k * 2 * math.pi / sides
        assert a * math.tan(local) == pytest.approx(rolled, rel=1e-12, abs=1e-15)


@pytest.mark.parametrize("road", w.ROADS)
@pytest.mark.parametrize("sides", SIDES)
def test_the_wheel_turns_on_steadily_across_the_valleys_and_a_side_a_bump(sides: int, road: str):
    wheel = w.Wheel(sides=sides)
    turns = [w.pose(wheel, road, x).turn_rad for x in _places(wheel, road, count=1200)]
    assert all(b > a for a, b in itertools.pairwise(turns))
    bump = w.bump_m(wheel, road)
    for k in range(-2, 3):
        # Either side of a valley, or of the corner it tips over: the same turn.
        edge = (k + 0.5) * bump
        before = w.pose(wheel, road, math.nextafter(edge, -math.inf)).turn_rad
        after = w.pose(wheel, road, edge).turn_rad
        assert after == pytest.approx(before, abs=1e-12)
        # A whole bump (or a side's length on flat ground) on, a whole side turned.
        assert w.pose(wheel, road, k * bump).turn_rad == pytest.approx(k * 2 * math.pi / sides, abs=1e-12)


@pytest.mark.parametrize("sides", SIDES)
def test_on_flat_ground_the_axle_moves_on_a_circle_about_the_corner_it_stands_on(sides: int):
    wheel = w.Wheel(sides=sides)
    reach = w.corner_m(wheel)
    for x in _places(wheel, "flat"):
        p = w.pose(wheel, "flat", x)
        assert math.hypot(p.x_m - p.contact_x_m, p.axle_m) == pytest.approx(reach, rel=1e-14)
        # The corner it stands on is one of the wheel's own, on the ground.
        assert min(abs(cx - p.contact_x_m) + abs(cy) for cx, cy in w.corners(wheel, p)) < 1e-12
    side = w.side_m(wheel)
    assert w.pose(wheel, "flat", 0.0).axle_m == pytest.approx(wheel.inradius_m, rel=1e-14)
    assert w.pose(wheel, "flat", side / 2).axle_m == pytest.approx(reach, rel=1e-15)


@pytest.mark.parametrize("sides", SIDES)
def test_the_bumps_are_as_high_as_the_axle_bobs_on_flat_ground(sides: int):
    wheel = w.Wheel(sides=sides, inradius_m=0.37)
    f = w.figures(wheel)
    expected = wheel.inradius_m * (1 / math.cos(math.pi / sides) - 1)
    assert f.bump_height_m == pytest.approx(expected, rel=1e-12)
    assert f.flat_bob_m == pytest.approx(expected, rel=1e-12)
    heights = [w.pose(wheel, "flat", x).axle_m for x in _places(wheel, "flat")]
    assert max(heights) - min(heights) == pytest.approx(expected, rel=1e-12)


@pytest.mark.parametrize("sides", SIDES)
def test_a_bump_s_arc_is_as_long_as_a_side_measured_along_the_road_drawn(sides: int):
    wheel = w.Wheel(sides=sides)
    half = w.half_bump_m(wheel)
    n = 20000
    xs = [-half + 2 * half * i / n for i in range(n + 1)]
    ys = [w.road_m(wheel, "catenary", x) for x in xs]
    length = sum(math.hypot(xs[i + 1] - xs[i], ys[i + 1] - ys[i]) for i in range(n))
    assert length == pytest.approx(w.side_m(wheel), rel=1e-8)
    assert w.figures(wheel).arc_m == pytest.approx(w.side_m(wheel), rel=1e-14)


@pytest.mark.parametrize("sides", SIDES)
def test_the_bumps_meet_in_a_valley_at_the_wheel_s_corner_angle(sides: int):
    wheel = w.Wheel(sides=sides)
    f = w.figures(wheel)
    assert f.valley_deg == pytest.approx(f.corner_deg, abs=1e-12)
    half = w.half_bump_m(wheel)
    # The road meets the valley floor at both sides, and is continuous there.
    assert w.road_m(wheel, "catenary", half) == pytest.approx(0.0, abs=1e-15)
    assert w.road_m(wheel, "catenary", math.nextafter(half, 0.0)) == pytest.approx(0.0, abs=1e-15)
    # A corner sits in the valley as the next side comes down.
    p = w.pose(wheel, "catenary", half)
    assert min(math.hypot(cx - half, cy) for cx, cy in w.corners(wheel, p)) < 1e-15


def test_every_wheel_with_the_same_inradius_rolls_on_the_same_catenary_cut_shorter():
    widths = [w.half_bump_m(w.Wheel(sides=n)) for n in SIDES]
    assert all(b < a for a, b in itertools.pairwise(widths))
    for n in SIDES:
        wheel = w.Wheel(sides=n)
        for x in (0.0, 0.05, 0.1):
            if x < w.half_bump_m(wheel):
                depth = w.corner_m(wheel) - w.road_m(wheel, "catenary", x)
                assert depth == pytest.approx(0.2 * math.cosh(x / 0.2), rel=1e-14)
    # The hexagon's bump is a·ln 3 long, the square's 2a·ln(1 + √2).
    assert w.bump_m(w.Wheel(sides=6), "catenary") == pytest.approx(0.2 * math.log(3), rel=1e-14)
    assert w.bump_m(SQUARE, "catenary") == pytest.approx(0.4 * math.log(1 + math.sqrt(2)), rel=1e-14)


@pytest.mark.parametrize("sides", range(4, w.MOST_SIDES + 1))
def test_from_four_sides_on_nothing_but_the_touching_side_comes_down_to_the_road(sides: int):
    wheel = w.Wheel(sides=sides)
    for x in _places(wheel, "catenary", bumps=1.0, count=721):
        assert w.clearance_m(wheel, "catenary", x) > -1e-15
    assert w.deepest_cut(wheel) == w.Cut(depth_m=0.0, at_m=None)
    for x in _places(wheel, "flat", bumps=1.0, count=101):
        assert w.clearance_m(wheel, "flat", x) == pytest.approx(0.0, abs=1e-15)


def test_the_triangle_s_corner_cuts_into_the_next_bump_before_it_reaches_its_valley():
    triangle = w.Wheel(sides=3)
    cut = w.deepest_cut(triangle)
    # 1.9 cm deep for the page's 20 cm, 0.095 of the inradius, with the axle
    # two thirds of an inradius past the bump's top.
    assert round(cut.depth_m * 100, 1) == 1.9
    assert round(cut.depth_m / triangle.inradius_m, 3) == 0.095
    assert cut.at_m is not None and round(cut.at_m / triangle.inradius_m, 2) == 0.66
    # There it is the leading corner, past the valley, under the next bump.
    p = w.pose(triangle, "catenary", cut.at_m)
    cx, cy = w.corners(triangle, p)[0]
    assert cx > w.half_bump_m(triangle)
    assert w.road_m(triangle, "catenary", cx) - cy == pytest.approx(cut.depth_m, rel=1e-12)
    assert w.clearance_m(triangle, "catenary", cut.at_m) == pytest.approx(-cut.depth_m, rel=1e-15)
    # Mirrored, the trailing corner cuts as deep into the bump behind.
    assert w.clearance_m(triangle, "catenary", -cut.at_m) == pytest.approx(-cut.depth_m, rel=1e-12)
    # On flat ground the triangle stands on its corners, never in the ground.
    for x in _places(triangle, "flat", bumps=1.0, count=101):
        assert w.clearance_m(triangle, "flat", x) == pytest.approx(0.0, abs=1e-15)
    assert w.figures(triangle).cut_m == cut.depth_m
    # The page's figure for one place: the cut there, naught where the wheel only touches.
    assert w.cut_m(triangle, "catenary", cut.at_m) == pytest.approx(cut.depth_m, rel=1e-15)
    assert w.cut_m(triangle, "catenary", 0.0) == 0.0
    assert all(w.cut_m(SQUARE, "catenary", x) == 0.0 for x in _places(SQUARE, "catenary", count=301))


def test_the_deepest_cut_is_pinned_down_between_the_scan_s_places():
    triangle = w.Wheel(sides=3)
    cut = w.deepest_cut(triangle)
    assert cut.at_m is not None
    h = 1e-6
    for x in (cut.at_m - h, cut.at_m + h):
        assert w.clearance_m(triangle, "catenary", x) >= -cut.depth_m - 1e-15


def test_at_a_steady_ride_the_wheel_turns_faster_over_a_top_than_in_a_valley():
    f = w.figures(SQUARE)
    h = 1e-7
    top = (w.pose(SQUARE, "catenary", h).turn_rad - w.pose(SQUARE, "catenary", -h).turn_rad) / (2 * h)
    half = w.half_bump_m(SQUARE)
    valley = (w.pose(SQUARE, "catenary", half - h).turn_rad - w.pose(SQUARE, "catenary", half - 2 * h).turn_rad) / h
    assert top == pytest.approx(f.turn_top_rad_m, rel=1e-6)
    assert valley == pytest.approx(f.turn_valley_rad_m, rel=1e-5)
    # In a valley 71 % as fast as over a top: cos 45°.
    assert round(f.turn_valley_rad_m / f.turn_top_rad_m, 2) == 0.71


def test_the_wheel_reaches_further_below_its_axle_as_it_turns_onto_a_corner():
    a = SQUARE.inradius_m
    assert w.reach_m(SQUARE, 0.0) == pytest.approx(a)
    assert w.reach_m(SQUARE, math.pi / 4) == pytest.approx(w.corner_m(SQUARE))
    assert w.reach_m(SQUARE, math.pi / 2 + 0.1) == pytest.approx(w.reach_m(SQUARE, 0.1))
    for x in _places(SQUARE, "catenary", count=101):
        p = w.pose(SQUARE, "catenary", x)
        assert w.reach_m(SQUARE, p.turn_rad) + w.road_m(SQUARE, "catenary", x) == pytest.approx(p.axle_m, rel=1e-14)


def test_the_engine_refuses_what_no_wheel_or_road_is():
    # The page's tests run wheels of 3 to 12 sides: every one the engine takes.
    assert (w.FEWEST_SIDES, w.MOST_SIDES) == (3, 12)
    for bad in (
        {"sides": 2},
        {"sides": 13},
        {"sides": 4.0},
        {"sides": True},
        {"inradius_m": 0.01},
        {"inradius_m": 2.5},
    ):
        with pytest.raises(ValueError):
            w.Wheel(**bad)  # type: ignore[arg-type]
    for call in (w.road_m, w.road_slope, w.pose, w.clearance_m):
        with pytest.raises(ValueError):
            call(SQUARE, "cobbles", 0.0)
    with pytest.raises(ValueError):
        w.bump_m(SQUARE, "cobbles")


def test_the_six_check_cases_hold_with_the_numbers_their_words_give():
    found = checks.results("wheels")
    assert [r.key for r in found] == ["road", "arc", "level", "flat", "hexagon", "triangle"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in found}
    square = {"sides": 4.0, "inradius_m": 0.2, "road": "catenary"}
    assert by_key["road"].setting == square
    # 2 · 20 cm · ln(1 + √2) = 35.25 cm.
    assert round(by_key["road"].expected, 2) == 35.25
    assert by_key["arc"].expected == 40.0
    # The corner's 40/√2 = 28.28 cm.
    assert round(by_key["level"].expected, 2) == 28.28
    assert by_key["flat"].setting == {**square, "road": "flat"}
    # 28.28 − 20 = 8.28 cm.
    assert round(by_key["flat"].expected, 2) == 8.28
    # 20 cm · ln 3 = 21.97 cm, shorter than the hexagon's side of 23.09 cm.
    assert by_key["hexagon"].setting == {**square, "sides": 6.0}
    assert round(by_key["hexagon"].expected, 2) == 21.97
    assert round(w.side_m(w.Wheel(sides=6)) * 100, 2) == 23.09
    assert round(by_key["triangle"].expected, 2) == 1.90
    assert by_key["triangle"].setting == {"sides": 3.0, "inradius_m": 0.2, "road": "catenary", "at_m": 0.1325}
