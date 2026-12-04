"""The oloid: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import oloid as o

pytestmark = pytest.mark.unit

OLOID = o.Body()
TWO = o.Body(shape="two_circle")
UNIT = o.Body(radius_m=1.0)
UNIT_TWO = o.Body(shape="two_circle", radius_m=1.0)


def _nodes(t: o.Track) -> list[float]:
    h = o.QUARTER / 2 / t.steps
    return [k * h for k in range(8 * t.steps + 1)]


def _poses(t: o.Track) -> list[o.Pose]:
    return [o.pose(t, s) for s in _nodes(t)]


def _paper_height(c: float) -> float:
    """Dirnböck & Stachel's eq. (25), in radii: the centre's height when the
    floor's segment meets one circle at ``cos t = c``."""
    return (2 + c) / (2 * math.sqrt(2 * (1 + c)))


def _paper_a(c: float) -> tuple[float, float]:
    """Their eq. (11): the developed circle A, from U^d, at ``cos t = c``."""
    return (
        2
        * math.sqrt(3)
        / 9
        * (
            math.sqrt(max(0.0, 2 * (1 + 2 * c) * (1 - c)))
            + math.acos(max(-1.0, min(1.0, math.sqrt(2) * c / math.sqrt(1 + c))))
        ),
        math.sqrt(3) / 9 * (4 * (1 - c) + math.log(2 / (1 + c))),
    )


def _paper_b(c: float) -> tuple[float, float]:
    """Their eq. (18): the developed circle B, from U^d, at ``cos t = c``."""
    return (
        2
        * math.sqrt(3)
        / 9
        * (
            math.acos(max(-1.0, min(1.0, math.sqrt(2) * c / math.sqrt(1 + c))))
            - math.sqrt(max(0.0, 2 * (1 - c) * (1 + 2 * c))) / (1 + c)
        ),
        math.sqrt(3) / 9 * (math.log(2 / (1 + c)) + (11 + 7 * c) / (1 + c)),
    )


def _cm(m: float) -> float:
    return round(m * 100, 1)


def test_the_page_s_oloid_has_its_figures():
    f = o.figures(OLOID)
    # Circles of 10 cm, their centres 10 cm apart, each with 120° either way in the skin.
    assert (f.radius_m, f.spacing_m) == (0.10, 0.10)
    assert f.reach_deg == pytest.approx(120.0, rel=1e-14)
    # The skin 1256.6 cm², a sphere's of 10 cm, 4π·r².
    assert f.area_m2 == pytest.approx(4 * math.pi * 0.01, rel=1e-8)
    assert round(f.area_m2 * 1e4, 1) == round(f.sphere_area_m2 * 1e4, 1) == 1256.6
    # 3052.4 cm³ inside, 3.0524·r³: 72.9 % of the sphere's 4188.8 cm³.
    assert round(f.volume_m3 * 1e6, 1) == 3052.4
    assert round(f.volume_m3 / 0.001, 4) == 3.0524
    assert round(f.sphere_volume_m3 * 1e6, 1) == 4188.8
    assert round(f.volume_m3 / f.sphere_volume_m3 * 100, 1) == 72.9
    # The floor's segment always 17.3 cm, √3·r.
    assert f.line_low_m == pytest.approx(math.sqrt(3) * 0.10, rel=1e-14)
    assert f.line_high_m == pytest.approx(math.sqrt(3) * 0.10, rel=1e-14)
    assert _cm(f.line_low_m) == 17.3
    # The centre from 7.07 to 7.50 cm, r/√2 to 3r/4: up and down by 4.3 mm, 0.0429·r.
    assert f.centre_low_m == pytest.approx(0.10 / math.sqrt(2), rel=1e-14)
    assert f.centre_high_m == pytest.approx(0.075, rel=1e-14)
    assert (round(f.centre_low_m * 100, 2), round(f.centre_high_m * 100, 2)) == (7.07, 7.50)
    assert round(f.centre_bob_m * 1000, 1) == 4.3
    assert round(f.centre_bob_m / 0.10, 4) == 0.0429
    # A round takes it 48.4 cm on, its centre straying 5.6 cm from side to
    # side and the segment turning 38.9° either way from across the way.
    assert _cm(f.advance_m) == 48.4
    assert _cm(f.meander_m) == 5.6
    assert round(f.swing_deg, 1) == 38.9


def test_the_two_circle_roller_has_its_figures():
    f = o.figures(TWO)
    # Centres 14.1 cm apart, √2·r; each arc 114.5° either way.
    assert f.spacing_m == pytest.approx(math.sqrt(2) * 0.10, rel=1e-15)
    assert round(f.reach_deg, 1) == 114.5
    # Its centre stays at 7.07 cm, r/√2, where the oloid's is lowest.
    assert f.centre_low_m == pytest.approx(0.10 / math.sqrt(2), rel=1e-14)
    assert f.centre_high_m == pytest.approx(0.10 / math.sqrt(2), rel=1e-14)
    assert f.centre_bob_m < 1e-15
    # The segment from 20.0 to 22.0 cm, 2·r to √(2 + 2√2)·r.
    assert f.line_low_m == pytest.approx(0.20, rel=1e-14)
    assert f.line_high_m == pytest.approx(math.sqrt(2 + 2 * math.sqrt(2)) * 0.10, rel=1e-14)
    assert (_cm(f.line_low_m), _cm(f.line_high_m)) == (20.0, 22.0)
    # The skin 1392.4 cm², 13.92·r², more than the sphere's; 3281.8 cm³ inside.
    assert round(f.area_m2 * 1e4, 1) == 1392.4
    assert round(f.area_m2 / 0.01, 2) == 13.92
    assert round(f.volume_m3 * 1e6, 1) == 3281.8
    # 46.0 cm on in a round, the segment turning 32.4° either way.
    assert _cm(f.advance_m) == 46.0
    assert round(f.swing_deg, 1) == 32.4


@pytest.mark.parametrize("body", [UNIT, UNIT_TWO])
def test_the_segments_join_points_whose_tangents_lie_in_one_plane(body: o.Body):
    d = o.SPACING[body.shape]
    for i in range(1, 400):
        t = o.reach_rad(body) * i / 400
        u = o.partner_rad(body, t)
        # cos t + cos u + D·cos t·cos u = 0, both ways round.
        assert math.cos(t) + math.cos(u) + d * math.cos(t) * math.cos(u) == pytest.approx(0.0, abs=1e-14)
        assert o.partner_rad(body, u) == pytest.approx(t, abs=1e-9)
        a = (-math.cos(t), math.sin(t), 0.0)
        b = (d + math.cos(u), 0.0, math.sin(u))
        ta = (math.sin(t), math.cos(t), 0.0)
        tb = (-math.sin(u), 0.0, math.cos(u))
        n = o.normal(body, t, u)
        # The normal is square to both tangents and to the segment, and points out.
        for v in (ta, tb, (b[0] - a[0], b[1] - a[1], b[2] - a[2])):
            assert sum(x * y for x, y in zip(n, v, strict=True)) == pytest.approx(0.0, abs=1e-14)
        assert (a[0] - d / 2) * n[0] + a[1] * n[1] > 0
    # The oloid's arcs end at 120°, where the partner is the far point.
    assert o.reach_rad(UNIT) == pytest.approx(2 * math.pi / 3, rel=1e-15)
    assert o.partner_rad(UNIT, 2 * math.pi / 3) == pytest.approx(0.0, abs=1e-7)


def test_every_segment_of_the_oloid_is_root_three_radii_long_and_the_centre_as_high_as_the_paper_says():
    t = o.track(UNIT)
    for p in _poses(t):
        c = o.contact(UNIT, p.progress)
        assert p.line_m == pytest.approx(math.sqrt(3), rel=1e-14)
        # Eq. (25), from either circle's contact: the same height.
        assert p.centre_m == pytest.approx(_paper_height(math.cos(c.a_rad)), rel=1e-13)
        assert p.centre_m == pytest.approx(_paper_height(math.cos(c.b_rad)), rel=1e-13)


def test_the_floor_s_traces_are_the_paper_s_developed_circles():
    # The first quarter ends with A's contact at U, the far point: the paper's
    # origin U^d. Distances from it need no common frame.
    t = o.track(UNIT)
    end = o.pose(t, o.QUARTER)
    worst = 0.0
    for i in range(201):
        p = o.pose(t, o.QUARTER * i / 200)
        c = math.cos(o.contact(UNIT, p.progress).a_rad)
        worst = max(
            worst,
            abs(math.hypot(p.a_x_m - end.a_x_m, p.a_y_m - end.a_y_m) - math.hypot(*_paper_a(c))),
            abs(math.hypot(p.b_x_m - end.a_x_m, p.b_y_m - end.a_y_m) - math.hypot(*_paper_b(c))),
        )
    assert worst < 1e-8
    # Its cusp, the start: (2π√3/9, 2√3/9·(3 + ln 2)) from U^d, ahead by its first coordinate.
    start = o.pose(t, 0.0)
    assert end.a_x_m - start.a_x_m == pytest.approx(2 * math.pi * math.sqrt(3) / 9, rel=1e-8)
    assert abs(end.a_y_m - start.a_y_m) == pytest.approx(2 * math.sqrt(3) / 9 * (3 + math.log(2)), rel=1e-8)


@pytest.mark.parametrize("radius", [0.05, 0.10, 0.15, 1.0])
def test_the_skin_laid_on_the_floor_is_a_sphere_s_four_pi_r_squared(radius: float):
    body = o.Body(radius_m=radius)
    t = o.track(body)
    poses = _poses(t)
    # Summed strip by strip, a quarter of it in each quarter of the round.
    assert poses[-1].area_m2 == pytest.approx(4 * math.pi * radius**2, rel=1e-8)
    for k in range(1, 5):
        assert o.pose(t, k * o.QUARTER).area_m2 == pytest.approx(k * math.pi * radius**2, rel=1e-8)
    # And round the traces, by the shoelace formula.
    outline = [(p.a_x_m, p.a_y_m) for p in poses] + [(p.b_x_m, p.b_y_m) for p in reversed(poses)]
    twice = sum(
        outline[i][0] * outline[(i + 1) % len(outline)][1] - outline[(i + 1) % len(outline)][0] * outline[i][1]
        for i in range(len(outline))
    )
    assert abs(twice) / 2 == pytest.approx(4 * math.pi * radius**2, rel=1e-4)


def test_the_volume_is_the_elliptic_integrals_and_the_two_circle_roller_s_is_larger():
    # K(3/4) and E(3/4) by the arithmetic–geometric mean.
    a, g, c, weight, total = 1.0, 0.5, math.sqrt(0.75), 0.5, 0.375
    while c > 1e-17:
        a, g, c = (a + g) / 2, math.sqrt(a * g), (a - g) / 2
        weight *= 2
        total += weight * c * c
    k = math.pi / (2 * a)
    e = k * (1 - total)
    assert o.figures(UNIT).volume_m3 == pytest.approx(2 / 3 * (2 * e + k), rel=1e-8)
    assert o.figures(UNIT).volume_m3 == pytest.approx(3.0524184684, rel=1e-8)
    assert o.figures(UNIT_TWO).volume_m3 > o.figures(UNIT).volume_m3
    # A finer track agrees to Runge–Kutta's fourth order.
    assert o.figures(UNIT, o.track(UNIT, 256)).volume_m3 == pytest.approx(3.052418468424375, rel=1e-11)


@pytest.mark.parametrize("body", [UNIT, UNIT_TWO])
def test_it_rolls_without_slipping_about_the_segment_it_lies_on(body: o.Body):
    t = o.track(body)
    h = 1e-5
    for i in range(1, 64):
        s = o.ROUND * i / 64 + 0.01
        a, b, _ = o.segment(body, s)
        middle = tuple((x + y) / 2 for x, y in zip(a, b, strict=True))
        before, after = o.pose(t, s - h), o.pose(t, s + h)
        for point in (a, b, middle):
            (p0,), (p1,) = o.placed(before, (point,)), o.placed(after, (point,))
            speed = math.dist(p0, p1) / (2 * h)
            assert speed < 1e-6
        # The centre does move.
        (c0,), (c1,) = (
            o.placed(before, ((o.spacing_m(body) / 2, 0, 0),)),
            o.placed(after, ((o.spacing_m(body) / 2, 0, 0),)),
        )
        assert math.dist(c0, c1) / (2 * h) > 0.05


@pytest.mark.parametrize("body", [OLOID, TWO])
def test_the_body_lies_on_the_floor_along_its_segment_and_nowhere_below_it(body: o.Body):
    t = o.track(body)
    edge_a, edge_b = o.edges(body, 61)
    every = tuple(p.point for p in edge_a + edge_b)
    for i in range(129):
        p = o.pose(t, o.ROUND * i / 128)
        a, b, n = o.segment(body, p.progress)
        (ra, rb) = o.placed(p, (a, b))
        assert ra == pytest.approx((p.a_x_m, p.a_y_m, 0.0), abs=1e-12)
        assert rb == pytest.approx((p.b_x_m, p.b_y_m, 0.0), abs=1e-12)
        assert min(z for _, _, z in o.placed(p, every)) > -1e-12
        # The skin's outward normal along the segment points straight down.
        m = p.rotation
        down = (
            m[0] * n[0] + m[1] * n[1] + m[2] * n[2],
            m[3] * n[0] + m[4] * n[1] + m[5] * n[2],
            m[6] * n[0] + m[7] * n[1] + m[8] * n[2],
        )
        assert down == pytest.approx((0.0, 0.0, -1.0), abs=1e-12)
        # The centre stands as high as the pose says, over its place.
        (g,) = o.placed(p, ((o.spacing_m(body) / 2, 0.0, 0.0),))
        assert g == pytest.approx((p.centre_x_m, p.centre_y_m, p.centre_m), abs=1e-13)


def test_the_centre_is_lowest_four_times_a_round_in_each_quarter_s_middle():
    t = o.track(OLOID)
    heights = [p.centre_m for p in _poses(t)]
    lows = [i for i in range(1, len(heights) - 1) if heights[i] < heights[i - 1] and heights[i] < heights[i + 1]]
    assert lows == [t.steps * (2 * k + 1) for k in range(4)]
    tops = [i for i in range(1, len(heights) - 1) if heights[i] > heights[i - 1] and heights[i] > heights[i + 1]]
    assert tops == [2 * t.steps * k for k in range(1, 4)]
    assert heights[0] == heights[-1] == pytest.approx(0.075, rel=1e-14)


@pytest.mark.parametrize("body", [OLOID, TWO])
def test_a_round_brings_it_back_as_it_started_further_along_the_way(body: o.Body):
    t = o.track(body)
    start, end = o.pose(t, 0.0), o.pose(t, o.ROUND)
    assert end.turn_rad == pytest.approx(start.turn_rad, abs=1e-12)
    assert end.rotation == pytest.approx(start.rotation, abs=1e-12)
    # Runge–Kutta's error, carried over a round: some 10⁻¹¹ m.
    assert end.centre_y_m == pytest.approx(start.centre_y_m, abs=1e-10)
    assert end.centre_x_m - start.centre_x_m == pytest.approx(o.figures(body).advance_m, rel=1e-15)
    # It starts across the way, its centre over the origin, and only ever goes on.
    assert start.turn_rad == -math.pi / 2
    assert (start.centre_x_m, start.centre_y_m) == pytest.approx((0.0, 0.0), abs=1e-15)
    ahead = [p.centre_x_m for p in _poses(t)]
    assert all(b > a for a, b in itertools.pairwise(ahead))
    # Every quarter ends with the segment across the way again.
    for k in range(5):
        assert o.pose(t, k * o.QUARTER).turn_rad == pytest.approx(-math.pi / 2, abs=1e-9)


def test_a_circle_stands_upright_where_a_quarter_ends_and_the_centre_is_highest_there():
    t = o.track(OLOID)
    # 512 Runge–Kutta steps a round, 64 an eighth.
    assert len(t.states) == 513 and t.steps == o.STEPS == 64
    for k in range(5):
        p = o.pose(t, k * o.QUARTER)
        m = p.rotation
        # Circle A's plane (z = 0 in the body) has the normal (0, 0, 1), B's (0, 1, 0):
        # upright where that normal lies level. A at even quarters' ends, B at odd ones.
        assert abs(m[8] if k % 2 == 0 else m[7]) < 1e-9
        assert p.centre_m == pytest.approx(0.075, rel=1e-12)
    # The ball of 10 cm holds 4.19·r³ = 4188.8 cm³.
    assert round(4 / 3 * math.pi, 2) == 4.19


def test_the_paper_s_cusp_is_a_quarter_round_s_way():
    t = o.track(UNIT)
    for k in range(4):
        way = o.pose(t, (k + 1) * o.QUARTER).centre_x_m - o.pose(t, k * o.QUARTER).centre_x_m
        assert way == pytest.approx(2 * math.pi * math.sqrt(3) / 9, rel=1e-8)


@pytest.mark.parametrize("body", [UNIT, UNIT_TWO])
def test_the_contacts_run_on_smoothly_where_quarters_and_halves_meet(body: o.Body):
    for k in range(1, 8):
        at = k * o.QUARTER / 2
        before, after = o.contact(body, at - 1e-9), o.contact(body, at + 1e-9)
        assert (after.a_rad, after.b_rad) == pytest.approx((before.a_rad, before.b_rad), abs=1e-8)
        assert (after.a_rate, after.b_rate) == pytest.approx((before.a_rate, before.b_rate), abs=1e-6)
    # Over a round each contact swings to and fro along its arc, end to end.
    angles = [o.contact(body, o.ROUND * i / 800) for i in range(801)]
    reach = o.reach_rad(body)
    assert min(c.a_rad for c in angles) == pytest.approx(-reach, abs=1e-12)
    assert max(c.a_rad for c in angles) == pytest.approx(reach, abs=1e-12)
    assert min(c.b_rad for c in angles) == pytest.approx(-reach, abs=1e-12)
    assert max(c.b_rad for c in angles) == pytest.approx(reach, abs=1e-12)


def test_an_edge_point_is_seen_on_both_sides_of_it():
    edge_a, edge_b = o.edges(UNIT, 41)
    reach = o.reach_rad(UNIT)
    assert edge_a[0].point == pytest.approx((-math.cos(-reach), math.sin(-reach), 0.0), abs=1e-15)
    assert edge_b[20].point == pytest.approx((2.0, 0.0, 0.0), abs=1e-15)
    for p in edge_a + edge_b:
        n1, n2 = p.normals
        # Two unit normals, the same where the arc ends and the skin is smooth.
        assert sum(x * x for x in n1) == pytest.approx(1.0, rel=1e-15)
        assert sum(x * x for x in n2) == pytest.approx(1.0, rel=1e-15)
    assert edge_a[0].normals[0] == pytest.approx(edge_a[0].normals[1], abs=1e-7)
    assert edge_a[20].normals[0] != pytest.approx(edge_a[20].normals[1], abs=1e-3)


def test_the_engine_refuses_what_no_body_is():
    with pytest.raises(ValueError, match="one of"):
        o.Body(shape="sphere")
    with pytest.raises(ValueError, match="radius"):
        o.Body(radius_m=0.001)
    with pytest.raises(ValueError, match="steps"):
        o.track(OLOID, 1)
    with pytest.raises(ValueError, match="round"):
        o.pose(o.track(OLOID), -0.1)
    with pytest.raises(ValueError, match="round"):
        o.pose(o.track(OLOID), o.ROUND + 0.1)
    with pytest.raises(ValueError, match="3 points"):
        o.edges(OLOID, 2)


def test_the_six_check_cases_hold_with_the_numbers_their_words_give():
    results = {r.key: r for r in checks.results("oloid")}
    assert set(results) == {"area", "volume", "line", "bob", "advance", "level"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    # 4π·(10 cm)² = 1256.64 cm²; 3052.42 cm³; √3·10 cm = 17.32 cm;
    # (3/4 − √2/2)·100 mm = 4.29 mm; 8π√3/9·10 cm = 48.37 cm; and naught.
    assert round(results["area"].expected, 2) == 1256.64
    assert round(results["volume"].expected, 2) == 3052.42
    assert round(results["line"].expected, 2) == 17.32
    assert round(results["bob"].expected, 2) == 4.29
    assert round(results["advance"].expected, 2) == 48.37
    assert results["level"].expected == 0.0
    assert results["advance"].derived and not results["area"].derived
