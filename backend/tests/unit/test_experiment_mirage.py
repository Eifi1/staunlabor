"""The floating image: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import mirage as mi

pytestmark = pytest.mark.unit

TOY = mi.Mirage()
F = TOY.focal_m


def _hit_by_halving(y_of, px: float, py: float, ux: float, uy: float, inside_sign: float) -> float:
    """Where the ray first meets the curve ``y_of``, by halving from where it
    is still on its side: a second way to the engine's quadratic."""
    lo, hi = 1e-9, 1e-9
    while inside_sign * (py + hi * uy - y_of(px + hi * ux)) > 0:
        lo, hi = hi, hi * 1.5
    for _ in range(200):
        mid = (lo + hi) / 2
        if inside_sign * (py + mid * uy - y_of(px + mid * ux)) > 0:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def test_the_rims_meet_root_two_focal_lengths_out_so_the_toy_is_2_83_times_as_wide_as_high():
    rim = mi.rim_m(TOY)
    assert rim == pytest.approx(math.sqrt(2) * F, rel=1e-15)
    assert mi.bottom_y(TOY, rim) == pytest.approx(mi.top_y(TOY, rim), rel=1e-14)
    assert mi.bottom_y(TOY, rim) == pytest.approx(F / 2, rel=1e-14)
    # The toy Adhya and Noé measured: 22.8 cm across, 8.06 cm high, a hole 6.2 cm wide.
    assert 2 * rim == pytest.approx(0.228, abs=5e-4)
    assert mi.height_m(TOY) == pytest.approx(0.0806)
    assert 2 * rim / mi.height_m(TOY) == pytest.approx(2.83, abs=0.005)
    assert TOY.hole_m == pytest.approx(2.45 * 0.0254, abs=1e-4)
    assert TOY.focal_m == pytest.approx(3.175 * 0.0254, abs=1e-4)
    # The hole's edge 7.76 cm up, 3 mm below the upper vertex.
    assert mi.hole_rim_y(TOY) == pytest.approx(0.0776, abs=5e-5)
    # Lifted, the vertices part by f + lift and the rims by the lift.
    lifted = mi.Mirage(lift_m=0.01)
    assert mi.height_m(lifted) == pytest.approx(F + 0.01)
    assert mi.top_y(lifted, rim) - mi.bottom_y(lifted, rim) == pytest.approx(0.01, rel=1e-12)


@pytest.mark.parametrize("deg", [25.0, 30.0, 45.0, 60.0, 70.0, -40.0])
def test_a_ray_from_the_lower_vertex_comes_down_parallel_and_meets_again_at_the_upper_vertex(deg: float):
    ray = mi.trace(TOY, 0.0, 0.0, math.radians(deg))
    assert (ray.end, ray.reflections) == ("hole", 2)
    # Off the upper mirror straight down: the parabola's reflective property.
    assert ray.xs[2] == pytest.approx(ray.xs[1], abs=1e-15)
    # Off the lower one through its focus, f up: the upper vertex, in the hole.
    x2, y2, x3, y3 = ray.xs[2], ray.ys[2], ray.xs[3], ray.ys[3]
    assert y2 + (0 - x2) * (y3 - y2) / (x3 - x2) == pytest.approx(F, rel=1e-13)
    assert abs(x3) < 1e-15 and y3 == pytest.approx(F, rel=1e-14)


def test_every_reflection_keeps_the_angle_and_lies_on_the_mirror_found_by_halving():
    ray = mi.trace(TOY, 0.01, mi.bottom_y(TOY, 0.01) + 0.002, math.radians(35.0))
    assert ray.end == "hole" and ray.reflections == 2
    ux, uy = math.sin(math.radians(35.0)), math.cos(math.radians(35.0))
    px, py = ray.xs[0], ray.ys[0]
    for i, (y_of, side) in enumerate(((lambda x: mi.top_y(TOY, x), -1.0), (lambda x: mi.bottom_y(TOY, x), 1.0))):
        t = _hit_by_halving(y_of, px, py, ux, uy, side)
        assert (px + t * ux, py + t * uy) == pytest.approx((ray.xs[i + 1], ray.ys[i + 1]), abs=1e-14)
        # The normal by a difference quotient of the mirror, not the engine's formula.
        x = ray.xs[i + 1]
        slope = (y_of(x + 1e-7) - y_of(x - 1e-7)) / 2e-7
        nx, ny = -slope / math.hypot(slope, 1), 1 / math.hypot(slope, 1)
        out = ray.xs[i + 2] - x, ray.ys[i + 2] - ray.ys[i + 1]
        length = math.hypot(*out)
        vx, vy = out[0] / length, out[1] / length
        assert abs(ux * nx + uy * ny) == pytest.approx(abs(vx * nx + vy * ny), abs=1e-8)
        assert ux * ny - uy * nx == pytest.approx(vx * ny - vy * nx, abs=1e-8)
        px, py, ux, uy = x, ray.ys[i + 1], vx, vy


@pytest.mark.parametrize("beside", [0.0005, 0.001, 0.002])
def test_a_point_beside_the_axis_is_imaged_as_far_on_the_other_side(beside: float):
    image = mi.image_of(TOY, beside, mi.bottom_y(TOY, beside))
    assert image is not None
    # To first order −x: the second order is (x/f)² of it at most.
    assert image.x == pytest.approx(-beside, rel=(beside / F) ** 2)
    assert image.y == pytest.approx(F, abs=beside * beside / F)


@pytest.mark.parametrize("up", [0.0005, 0.001, 0.002])
def test_a_point_above_the_vertex_is_imaged_as_far_above_the_upper_one_upright(up: float):
    image = mi.image_of(TOY, 0.0, up)
    assert image is not None and abs(image.x) < 1e-15
    assert image.y - F == pytest.approx(up, rel=2 * up / F)
    # And near the mirror equation's f²/(f − y), to second order in y.
    assert image.y == pytest.approx(F * F / (F - up), rel=(up / F) ** 2)


def test_the_exhibit_s_coin_floats_3_4_mm_above_the_hole_s_edge_as_wide_and_sharp():
    fig = mi.figures(TOY, mi.Coin())
    assert fig.image_x_m == pytest.approx(0.0, abs=1e-15)
    assert fig.above_hole_m == pytest.approx(0.0034, abs=5e-5)
    # Lying on its edges, the coin's middle is 0.4 mm up; its image 0.4 mm above the upper vertex.
    _, middle, _ = mi.coin_points(TOY, mi.Coin())
    assert middle[1] == pytest.approx(0.0004, abs=5e-5)
    assert fig.image_y_m == pytest.approx(F + middle[1], abs=1e-5)
    # As wide, turned round: −1.00.
    assert fig.magnification == pytest.approx(-1.0, abs=0.001)
    assert fig.spread_m < 1e-6
    # 69 % of the fan's rays make the image; the other 31 % go straight out through the hole.
    assert fig.share == pytest.approx(0.69, abs=0.005)
    rays = mi.fan(TOY, *middle, mi.IMAGE_RAYS)
    straight = sum(1 for r in rays if r.end == "hole" and r.reflections == 0)
    assert straight / mi.IMAGE_RAYS == pytest.approx(0.31, abs=0.005)
    assert all(r.end == "hole" and r.reflections in (0, 2) for r in rays)
    assert fig.second_above_hole_m is None
    assert fig.mirror_above_hole_m == pytest.approx(fig.above_hole_m, abs=1e-6)


def test_a_coin_moved_to_the_right_has_its_image_to_the_left_sinking_and_none_past_3_4_cm():
    one = mi.figures(TOY, mi.Coin(x_m=0.01))
    assert one.image_x_m == pytest.approx(-0.010, abs=5e-5)
    assert one.above_hole_m == pytest.approx(0.0029, abs=5e-5)
    assert one.magnification == pytest.approx(-1.0, abs=0.005)
    left = mi.figures(TOY, mi.Coin(x_m=-0.01))
    assert left.image_x_m == pytest.approx(-one.image_x_m, rel=1e-12)
    # Above the hole's edge up to 2.6 cm out, under it from 2.7 cm.
    assert mi.figures(TOY, mi.Coin(x_m=0.026)).above_hole_m > 0
    assert mi.figures(TOY, mi.Coin(x_m=0.027)).above_hole_m < 0
    # No image past 3.4 cm: its rays meet the upper mirror where the hole would be.
    assert mi.figures(TOY, mi.Coin(x_m=0.034)).image_y_m is not None
    assert mi.figures(TOY, mi.Coin(x_m=0.035)).image_y_m is None


def test_lifting_the_upper_mirror_sinks_the_image_below_the_hole_twice_as_fast():
    assert mi.figures(mi.Mirage(lift_m=0.0015), mi.Coin()).above_hole_m > 0
    # Lifted 2 mm, the image lies below the hole's edge.
    assert mi.figures(mi.Mirage(lift_m=0.002), mi.Coin()).above_hole_m < 0
    # At first the image sinks by the lift as the hole rises by it.
    rest = mi.figures(TOY, mi.Coin()).above_hole_m
    assert mi.figures(mi.Mirage(lift_m=0.0005), mi.Coin()).above_hole_m - rest == pytest.approx(-0.001, rel=0.02)
    # Lifted 1 cm: 1.56 cm below the edge (the mirror equation's 1.57), 0.93 as wide.
    one = mi.figures(mi.Mirage(lift_m=0.01), mi.Coin())
    assert one.above_hole_m == pytest.approx(-0.0156, abs=5e-5)
    assert one.mirror_above_hole_m == pytest.approx(-0.0157, abs=5e-5)
    assert one.magnification == pytest.approx(-0.93, abs=0.005)
    assert one.second_above_hole_m is None


def test_lifted_3_25_cm_a_second_image_after_four_reflections_floats_in_the_opening():
    fig = mi.figures(mi.Mirage(lift_m=0.0325), mi.Coin())
    assert fig.second_above_hole_m == pytest.approx(0.0015, abs=5e-5)
    assert fig.above_hole_m == pytest.approx(-0.054, abs=5e-4)
    assert fig.second_share > fig.share
    assert mi.figures(mi.Mirage(lift_m=0.035), mi.Coin()).second_above_hole_m < 0


def test_a_coin_on_a_stand_has_its_image_higher_and_wider():
    one = mi.figures(TOY, mi.Coin(raised_m=0.01))
    assert one.above_hole_m == pytest.approx(0.0147, abs=5e-5)
    assert one.magnification == pytest.approx(-1.04, abs=0.005)
    two = mi.figures(TOY, mi.Coin(raised_m=0.02))
    assert two.above_hole_m == pytest.approx(0.0303, abs=5e-5)
    assert two.magnification == pytest.approx(-1.22, abs=0.005)


def test_the_mirror_equation_twice_is_the_hand_s():
    for lift in (0.0, 0.01, 0.03):
        m = mi.Mirage(lift_m=lift)
        for y in (0.0, 0.002, 0.01):
            d = F + lift
            if d - y == F:
                expected = F
            else:
                first = 1 / (1 / F - 1 / (d - y))
                expected = 1 / (1 / F - 1 / (d - first))
            assert mi.mirror_image_y(m, y) == pytest.approx(expected, rel=1e-12)
    # A mirror lifted a whole focal length images the vertex onto itself.
    assert mi.mirror_image_y(mi.Mirage(lift_m=F), 0.0) == pytest.approx(0.0, abs=1e-15)


def test_rays_leave_through_the_gap_of_a_lifted_mirror_and_are_given_up_when_trapped():
    high = mi.Mirage(lift_m=F)
    ends = {r.end for r in mi.fan(high, 0.0, 0.0, 41)}
    assert "side" in ends
    tight = mi.Mirage(focal_m=0.03, hole_m=0.003)
    rays = mi.fan(tight, 0.002, mi.bottom_y(tight, 0.002), 41)
    assert any(r.end == "trapped" and r.reflections == mi.MAX_REFLECTIONS for r in rays)


def test_the_engine_refuses_what_the_toy_cannot_be():
    with pytest.raises(ValueError, match="focal length is 2 to 50 cm"):
        mi.Mirage(focal_m=0.01)
    with pytest.raises(ValueError, match="hole"):
        mi.Mirage(hole_m=0.2)
    with pytest.raises(ValueError, match="hole"):
        mi.Mirage(hole_m=0.005)
    with pytest.raises(ValueError, match="lifted"):
        mi.Mirage(lift_m=0.1)
    with pytest.raises(ValueError, match="inside its rim"):
        mi.coin_points(TOY, mi.Coin(x_m=0.1))
    with pytest.raises(ValueError, match="wide"):
        mi.coin_points(TOY, mi.Coin(width_m=0.05))
    with pytest.raises(ValueError, match="stand"):
        mi.coin_points(TOY, mi.Coin(raised_m=0.05))
    with pytest.raises(ValueError, match="between the mirrors"):
        mi.trace(TOY, 0.0, -0.001, 0.0)
    with pytest.raises(ValueError, match="a ray at least"):
        mi.fan_angles(TOY, 0.0, 0.0, 0)


def test_the_check_cases_hold_and_their_words_give_their_numbers():
    for result in checks.results("mirage"):
        assert result.deviation <= result.tolerance, result.key
    by_key = {r.key: r for r in checks.results("mirage")}
    # The ray at 30° meets the upper mirror 4.3 cm out, past the hole's 3.1 cm.
    ray = mi.trace(TOY, 0.0, 0.0, math.radians(30.0))
    assert ray.xs[1] == pytest.approx(0.043, abs=5e-4) and ray.xs[1] > TOY.hole_m / 2
    # The bowl 22.8 cm across and 4.03 cm deep at its rim: f = c²/(16d) = 8.06 cm.
    assert mi.bottom_y(TOY, mi.rim_m(TOY)) == pytest.approx(0.0403, abs=5e-5)
    assert by_key["focus"].expected == pytest.approx(0.0806, rel=1e-12)
    # 1 mm beside the axis: −1 mm, 6·10⁻⁶ of it off.
    assert by_key["turned"].expected == pytest.approx(-0.001, rel=1e-12)
    assert by_key["turned"].deviation == pytest.approx(6e-6, abs=1e-6)
    # Lifted 1 cm: the upper mirror has the point 9.06 cm before it and images it
    # 73 cm before it, 64.0 cm below the lower mirror; that one's image lies
    # 7.16 cm up by the mirror equation, the traced image 0.05 mm higher.
    first = 1 / (1 / F - 1 / (F + 0.01))
    assert first == pytest.approx(0.73, abs=5e-3)
    assert F + 0.01 - first == pytest.approx(-0.640, abs=5e-4)
    assert by_key["lifted"].expected == pytest.approx(0.0716, abs=5e-5)
    assert by_key["lifted"].measured - by_key["lifted"].expected == pytest.approx(5e-5, abs=1e-5)
    assert by_key["lifted"].deviation == pytest.approx(7e-4, abs=1e-4)
