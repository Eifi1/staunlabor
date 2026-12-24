"""Down to the valley in fog (``gradient_descent.py``, the page ``descent``): every figure its
prose states, and the engine against itself by other ways: the slopes and curvatures by
differences, the line by the normal equations, the walk on the valley by its closed form.
"""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gradient_descent as e

pytestmark = pytest.mark.unit

Setup = e.Setup
HILLS = {"land": "hills", "x": -3.5, "y": 2.0}
LINE = {"land": "line", "x": 0.0, "y": 0.0}


def figures(**changed) -> e.Figures:
    return e.figures(Setup(**changed))


def test_the_page_starts_in_the_valley_with_short_steps_and_arrives_after_160():
    s = Setup()
    assert (s.land, s.step, s.momentum, s.stretch, s.x, s.y) == ("valley", 0.05, 0.0, 10.0, -3.5, 2.0)
    f = figures()
    assert (f.state, f.bottom, f.steps) == ("arrived", 0, 160)
    assert f.start_height == 26.125 and f.end_height < 1e-6
    assert math.hypot(*e.slope("valley", 10, -3.5, 2.0)) == pytest.approx(20.3, abs=0.02)


def test_in_the_valley_the_best_step_takes_50_and_from_0_2_on_none_arrives():
    f = figures(step=0.182)
    assert (f.state, f.steps) == ("arrived", 50)
    assert f"{f.best:.3f}" == "0.182" and f.limit == pytest.approx(0.2)
    # Best for the worst of starts; from the page's own a slightly shorter one is quicker, and none beats it.
    assert figures(step=0.175).steps == 43 == min(figures(step=i / 1000).steps for i in range(10, 200))
    # At the limit it swings for ever from side to side, just beyond it every swing is wider.
    swing = e.walk(Setup(step=0.2))
    assert swing.state == "restless" and len(swing.path) == 2001
    assert swing.path[-2][1] == pytest.approx(-2) and swing.path[-1][1] == pytest.approx(2)
    assert figures(step=0.21).state == "lost" and figures(step=0.19).state == "arrived"
    # Each step over the bottom, to the other side: 0.19 makes nine tenths of the last swing, 0.21 eleven.
    assert [e.along(1.0, step, 10.0, 1) for step in (0.19, 0.21)] == pytest.approx([-0.9, -1.1])


def test_a_walk_that_begins_on_the_valley_s_axis_never_feels_the_curvature_across():
    # Why the page's limit says "across the valley".
    assert [figures(step=step, y=0.0).state for step in (0.21, 1.0)] == ["arrived", "arrived"]
    assert figures(step=1.0, y=0.0).steps == 1


def test_a_smaller_step_is_slower_in_the_same_measure():
    assert figures(step=0.01).steps == 812 and figures(step=0.02).steps == 404


def test_the_walk_on_the_valley_is_its_closed_form():
    s = Setup(step=0.17)
    for n, (x, y) in enumerate(e.walk(s).path[:40]):
        assert x == pytest.approx(e.along(-3.5, 0.17, 1, n), rel=1e-12)
        assert y == pytest.approx(e.along(2.0, 0.17, 10, n), rel=1e-12)


def test_the_three_walks_of_the_trick_arrive_swing_in_and_swing_out():
    assert [e.along(1.0, step, 1.0, 1) for step in (0.4, 1.9, 2.1)] == pytest.approx([0.6, -0.9, -1.1])
    assert abs(e.along(1.0, 1.9, 1.0, 9)) == pytest.approx(0.387, abs=1e-3)
    assert abs(e.along(0.4, 2.1, 1.0, 9)) == pytest.approx(0.943, abs=1e-3)


def test_a_little_momentum_more_than_halves_the_steps_and_too_much_swings_long():
    assert figures(momentum=0.5).steps == 71 and figures(momentum=0.9).steps == 183
    assert figures(momentum=0.9).limit == pytest.approx(0.38)


@pytest.mark.parametrize("stretch", [1.0, 5.0, 20.0])
@pytest.mark.parametrize("momentum", [0.0, 0.5, 0.95])
def test_the_limit_parts_the_steps_that_arrive_from_those_that_do_not(stretch, momentum):
    limit = (2 + 2 * momentum) / stretch
    for share, state in ((0.9, "arrived"), (0.98, "arrived"), (1.02, "lost"), (1.3, "lost")):
        if limit * share <= 3:
            assert figures(stretch=stretch, momentum=momentum, step=limit * share).state == state


def test_in_the_hills_the_walk_ends_in_the_shallow_hollow_and_momentum_carries_it_on():
    slow, heavy = figures(**HILLS, step=0.1), figures(**HILLS, step=0.1, momentum=0.9)
    assert (slow.bottom, slow.steps) == (1, 95) and (heavy.bottom, heavy.steps) == (0, 183)
    deep, shallow = (e.height("hills", 1, *p) for p in e.bottoms("hills"))
    assert f"{deep:.2f}" == "-1.83" and f"{shallow:.2f}" == "-0.34"
    assert slow.end_height == pytest.approx(shallow, abs=1e-5)
    assert f"{slow.limit:.2f}" == "0.78" and f"{slow.strongest:.2f}" == "2.56"
    assert (e.BOWL, e.HOLLOWS) == (0.1, ((1.8, -0.6, 2.0, 0.9), (-1.8, 0.5, 0.5, 0.7)))
    # Longer steps than that never come to rest in the deep hollow.
    assert figures(land="hills", x=3.5, y=2.0, step=0.7).bottom == 0
    assert figures(land="hills", x=3.5, y=2.0, step=0.8).state == "restless"


def test_of_1066_starts_637_lead_to_the_deep_hollow_and_728_with_momentum():
    starts = [(-4 + 0.2 * i, -2.5 + 0.2 * j) for i in range(41) for j in range(26)]
    assert len(starts) == 1066

    def deep(momentum: float) -> int:
        return sum(
            figures(land="hills", step=0.1, momentum=momentum, x=min(4.0, x), y=min(2.5, y)).bottom == 0
            for x, y in starts
        )

    assert (deep(0.0), deep(0.9)) == (637, 728)
    assert f"{100 * 637 / 1066:.0f}" == "60" and f"{100 * 728 / 1066:.0f}" == "68"


def test_the_line_is_found_from_nothing_in_105_steps_or_in_5():
    f = figures(**LINE, step=0.1)
    assert (f.state, f.bottom, f.steps) == ("arrived", 0, 105)
    assert f"{f.end_x:.2f}" == "62.04" and f"{f.end_y:.2f}" == "6.13"
    assert f"{f.limit:.2f}" == "1.64" and f"{f.best:.2f}" == "0.90"
    assert figures(**LINE, step=0.9).steps == 5
    # What is left: 0.7 kg, as the root of the mean square.
    assert f"{math.sqrt(2 * f.end_height):.1f}" == "0.7"
    # At the start the line says 0 kg for everyone.
    assert f"{math.sqrt(2 * f.start_height):.0f}" == "62"


def test_the_line_is_the_one_of_least_squares():
    n = len(e.HEIGHTS_M)
    assert n == len(e.MASSES_KG) == 15
    sx, sy = sum(e.HEIGHTS_M), sum(e.MASSES_KG)
    sxx = sum(h * h for h in e.HEIGHTS_M)
    sxy = sum(h * m for h, m in zip(e.HEIGHTS_M, e.MASSES_KG, strict=True))
    # The source's own sums, so its table was copied without a slip.
    assert [f"{v:.4f}" for v in (sx, sy, sxx, sxy)] == ["24.7600", "931.1700", "41.0532", "1548.2453"]
    tilt = (n * sxy - sx * sy) / (n * sxx - sx * sx)
    foot = (sy - tilt * sx) / n
    assert f"{tilt:.3f}" == "61.272" and f"{foot:.3f}" == "-39.062"
    ((mass, more),) = e.bottoms("line")
    assert more == pytest.approx(tilt / 10) and mass == pytest.approx(foot + 1.65 * tilt)


def test_with_heights_from_the_floor_the_valley_is_1145_times_as_strongly_curved_across():
    n = len(e.HEIGHTS_M)
    mean, square = sum(e.HEIGHTS_M) / n, sum(h * h for h in e.HEIGHTS_M) / n
    middle, apart = (1 + square) / 2, math.hypot((1 - square) / 2, mean)
    assert f"{(middle + apart) / (middle - apart):.0f}" == "1145"
    f = figures(**LINE, step=0.1)
    assert f"{f.strongest / f.weakest:.1f}" == "1.2"


def test_the_error_is_half_the_mean_square_of_what_the_line_misses():
    for x, y in ((0.0, 0.0), (62.0, 6.0), (-10.0, 30.0)):
        misses = [x + y * (h - 1.65) / 0.1 - m for h, m in zip(e.HEIGHTS_M, e.MASSES_KG, strict=True)]
        assert e.height("line", 1, x, y) == pytest.approx(sum(r * r for r in misses) / 30)


@pytest.mark.parametrize("land", ["valley", "hills", "line"])
def test_slope_and_curvature_are_the_height_s_differences(land):
    d = 1e-4

    def f(x: float, y: float) -> float:
        return e.height(land, 7.0, x, y)

    for x, y in ((1.1, -0.4), (-1.5, 0.9), (0.3, 1.7)):
        gx, gy = (f(x + d, y) - f(x - d, y)) / (2 * d), (f(x, y + d) - f(x, y - d)) / (2 * d)
        assert e.slope(land, 7.0, x, y) == pytest.approx((gx, gy), abs=1e-6)
        right, left, up, down = (e.slope(land, 7.0, *p) for p in ((x + d, y), (x - d, y), (x, y + d), (x, y - d)))
        a, b, c = (right[0] - left[0]) / (2 * d), (right[1] - left[1]) / (2 * d), (up[1] - down[1]) / (2 * d)
        low, high = e.curvatures(land, 7.0, x, y)
        assert low + high == pytest.approx(a + c, abs=1e-5) and low * high == pytest.approx(a * c - b * b, abs=1e-5)


def test_the_bottoms_are_level_and_curved_upwards():
    for land in ("valley", "hills", "line"):
        for place in e.bottoms(land):
            assert math.hypot(*e.slope(land, 10.0, *place)) < 1e-9
            assert e.curvatures(land, 10.0, *place)[0] > 0


def test_short_steps_only_ever_go_down():
    for s in (Setup(), Setup(**HILLS, step=0.1), Setup(**LINE, step=0.1)):
        heights = [e.height(s.land, s.stretch, *p) for p in e.walk(s).path]
        assert all(after < before for before, after in pairwise(heights))


def test_a_level_place_that_is_no_hollow_holds_the_walker_too():
    # The pass between the hollows, found where the slope is nought and the land bends down one way.
    x, y = -0.9, 0.3
    for _ in range(400):
        gx, gy = e.slope("hills", 1, x, y)
        low, _ = e.curvatures("hills", 1, x, y)
        assert low < 0
        # Uphill along the line of the two hollows, downhill across it.
        (dx, dy), (sx, sy) = e.bottoms("hills")
        ux, uy = (dx - sx) / math.hypot(dx - sx, dy - sy), (dy - sy) / math.hypot(dx - sx, dy - sy)
        up = gx * ux + gy * uy
        x, y = x - 0.1 * (gx - 2 * up * ux), y - 0.1 * (gy - 2 * up * uy)
    f = figures(land="hills", x=x, y=y)
    assert (f.state, f.steps, f.bottom) == ("arrived", 0, None)


def test_alexnet_s_weights_are_sixty_million():
    assert e.ALEXNET_WEIGHTS == 60_000_000


def test_the_engine_refuses_what_is_no_walk():
    for wrong, words in (
        ({"land": "sea"}, "valley, hills or line"),
        ({"step": 0.0}, "step size is 0.01 to 3"),
        ({"step": math.nan}, "step size"),
        ({"momentum": 1.0}, "momentum is 0 to 0.95"),
        ({"stretch": 0.5}, "stretch is 1 to 20"),
        ({"x": 4.1}, "on the map"),
        ({"y": -2.6}, "on the map"),
        ({"land": "line", "x": -20.0}, "on the map"),
    ):
        with pytest.raises(ValueError, match=words):
            Setup(**wrong)  # type: ignore[arg-type]


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("descent")}
    assert list(found) == ["limit", "heavy", "best", "line", "left", "ten"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False] * 5 + [True]
    assert found["limit"].expected == 0.2 and found["heavy"].expected == pytest.approx(0.38)
    assert f"{found['best'].expected:.4f}" == "0.8182"
    assert found["line"].expected == 6.1272 and f"{found['line'].measured:.4f}" == "6.1273"
    assert f"{found['left'].expected:.4f}" == "0.2497" and f"{found['left'].measured:.4f}" == "0.2497"
    assert f"{found['ten'].expected:.4f}" == "2.0956"
    # What setting them up shows: thrown out, swinging in, and in fifty steps.
    assert figures(step=0.21).steps == figures(**found["limit"].setting).steps
    assert figures(**found["heavy"].setting).state == "arrived"
    assert figures(**found["best"].setting).steps == 50
