"""One wire, two shapes: the engine against the geometry its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
square and circle, 30 cm each, the eye points 1 m from the middle; the wire in
the middle plane at the square's side middles and 17.2 cm towards the front eye
behind its corners, (√2 − 1)² of the eye's distance, 17.6 cm from the axis
there, the harmonic mean of 21.2 and 15 cm; 1.79 m long against the square's
1.20 m and the circle's 0.94 m; from the back eye 6.2 cm off the square; 1.1°
round, 2.0 cm aside, the square 5 mm off; the eye points 2 m out, twice as deep
and the same distance from the axis; a triangle in front 34.0 cm deep, a star
45.2 cm and 4.63 m long, a star behind a square 53.5 cm; the same outline on
both sides, flat; every pair seen as its outlines from the two eyes; the
outlines' corners, lengths and distances; the pinhole picture; the refusals;
and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cylinder_figures, two_views

pytestmark = pytest.mark.unit

PAGE = two_views.Wire()


def test_the_page_s_wire_is_a_square_in_front_and_a_circle_behind_30_cm_each_the_eyes_1_m_out():
    assert (PAGE.front, PAGE.back, PAGE.front_m, PAGE.back_m, PAGE.eye_m) == ("square", "circle", 0.3, 0.3, 1.0)
    assert (two_views.START_AROUND_DEG, two_views.START_UP_DEG) == (0.0, 0.0)
    f = cylinder_figures(PAGE)
    assert f"{100 * f.front_perimeter_m:.0f}" == "120" and f"{f.front_perimeter_m:.2f}" == "1.20"
    assert f"{f.back_perimeter_m:.2f}" == "0.94"


def test_the_wire_keeps_to_the_middle_at_the_side_middles_and_comes_17_2_cm_forward_behind_the_corners():
    points = two_views.wire(PAGE)
    for k in (0, 180, 360, 540):
        assert abs(points[k][2]) < 1e-15
    f = cylinder_figures(PAGE)
    assert f.back_z_m == 0.0
    assert f"{100 * f.front_z_m:.1f}" == "-17.2" and f"{100 * f.depth_m:.1f}" == "17.2"
    assert f.front_z_m == pytest.approx(-((math.sqrt(2) - 1) ** 2) * PAGE.eye_m, rel=1e-14)
    assert f.nearest_deg == 45.0
    corner = points[90]
    r = math.hypot(corner[0], corner[1])
    assert f"{100 * r:.1f}" == "17.6" and f"{100 * 0.15 * math.sqrt(2):.1f}" == "21.2"
    assert r == pytest.approx(2 * (0.15 * math.sqrt(2)) * 0.15 / (0.15 * math.sqrt(2) + 0.15), rel=1e-14)


def test_each_point_lies_on_a_line_of_sight_through_the_square_and_one_through_the_circle():
    d = PAGE.eye_m
    for k in range(0, two_views.STEPS, 7):
        phi = two_views.azimuth(k)
        x, y, z = two_views.point(PAGE, phi)
        r = math.hypot(x, y)
        assert r == pytest.approx(two_views.outline_m("square", 0.3, phi) * (d + z) / d, rel=1e-12)
        assert r == pytest.approx(0.15 * (d - z) / d, rel=1e-12)


def test_the_wire_is_1_79_m_long_half_as_long_again_as_the_square():
    # 720 points, one every 0.5°; the leeway stepped by 0.25° and halved 40 times; 5 mm counts as the outline.
    assert two_views.STEPS == 720 and math.degrees(two_views.azimuth(1)) == pytest.approx(0.5, rel=1e-14)
    assert (two_views.WINDOW_STEP_DEG, two_views.WINDOW_HALVINGS, two_views.LOOKS_M) == (0.25, 40, 0.005)
    f = cylinder_figures(PAGE)
    assert f"{f.length_m:.2f}" == "1.79"
    assert 1.45 < f.length_m / f.front_perimeter_m < 1.5


def test_from_the_front_eye_it_is_the_square_from_the_back_the_circle_6_2_cm_off_the_square():
    front = two_views.view(PAGE, 0.0, 0.0)
    assert front.front_miss_m < 1e-15 and front.looks == "square"
    back = two_views.view(PAGE, 180.0, 0.0)
    assert back.back_miss_m < 1e-15 and back.looks == "circle"
    assert f"{100 * back.front_miss_m:.1f}" == "6.2"
    side = two_views.view(PAGE, 90.0, 0.0)
    assert side.looks is None and side.front_miss_m > 0.1 and side.back_miss_m > 0.1


def test_1_1_degrees_round_2_cm_aside_the_square_is_5_mm_off():
    f = cylinder_figures(PAGE)
    assert f.window_deg is not None
    assert f"{f.window_deg:.1f}" == "1.1"
    assert f"{100 * PAGE.eye_m * math.sin(math.radians(f.window_deg)):.1f}" == "2.0"
    assert two_views.miss_m(PAGE, "square", 0.3, f.window_deg, 0.0) <= two_views.LOOKS_M
    assert two_views.miss_m(PAGE, "square", 0.3, f.window_deg + 1e-9, 0.0) > two_views.LOOKS_M
    # The miss grows the farther round one walks, so the first crossing is the window.
    misses = [two_views.miss_m(PAGE, "square", 0.3, a / 10, 0.0) for a in range(0, 200)]
    assert misses == sorted(misses)


def test_twice_as_far_twice_as_deep_and_the_same_distance_from_the_axis():
    near, far = two_views.wire(PAGE), two_views.wire(two_views.Wire(eye_m=2.0))
    assert f"{100 * cylinder_figures(two_views.Wire(eye_m=2.0)).depth_m:.1f}" == "34.3"
    for p, q in zip(near, far, strict=True):
        assert q[2] == pytest.approx(2 * p[2], abs=1e-15)
        assert math.hypot(q[0], q[1]) == pytest.approx(math.hypot(p[0], p[1]), rel=1e-14)


def test_other_pairs_bend_deeper_a_star_in_front_of_a_circle_45_cm_and_4_63_m_long():
    triangle = cylinder_figures(two_views.Wire(front="triangle"))
    assert f"{100 * triangle.depth_m:.1f}" == "34.0"
    star = cylinder_figures(two_views.Wire(front="star"))
    assert f"{100 * star.depth_m:.1f}" == "45.2" and f"{star.length_m:.2f}" == "4.63"
    behind = cylinder_figures(two_views.Wire(back="star"))
    assert f"{100 * behind.depth_m:.1f}" == "53.5"


def test_the_same_outline_on_both_sides_is_a_flat_wire_the_outline_itself():
    for shape in two_views.SHAPES:
        w = two_views.Wire(front=shape, back=shape)
        f = cylinder_figures(w)
        assert f.depth_m == 0.0
        assert f.length_m == pytest.approx(f.front_perimeter_m, rel=1e-4)


def test_every_pair_is_its_front_outline_from_the_front_eye_and_its_back_one_from_the_back():
    for front, back in itertools.product(two_views.SHAPES, repeat=2):
        for widths, d in (((0.3, 0.3), 1.0), ((0.05, 0.4), 0.4), ((0.4, 0.12), 4.0)):
            w = two_views.Wire(front=front, back=back, front_m=widths[0], back_m=widths[1], eye_m=d)
            assert two_views.miss_m(w, front, widths[0], 0.0, 0.0) < 1e-14, (front, back, widths)
            assert two_views.miss_m(w, back, widths[1], 180.0, 0.0) < 1e-14, (front, back, widths)
            assert two_views.view(w, 0.0, 0.0).looks == front


def test_the_outlines_have_their_corners_widths_and_lengths():
    assert two_views.corners("circle", 0.3) == ()
    assert two_views.outline_m("circle", 0.3, 1.234) == 0.15
    assert pytest.approx((3 - math.sqrt(5)) / 2, rel=1e-14) == two_views.STAR_INNER
    assert f"{two_views.STAR_INNER:.3f}" == "0.382"
    for shape in two_views.SHAPES:
        xs = [two_views.outline_m(shape, 0.3, phi) * math.cos(phi) for phi in map(two_views.azimuth, range(720))]
        assert max(xs) - min(xs) == pytest.approx(0.3, rel=1e-12), shape
    assert two_views.perimeter_m("square", 0.3) == pytest.approx(1.2, rel=1e-15)
    assert two_views.perimeter_m("triangle", 0.3) == pytest.approx(0.9, rel=1e-15)
    assert two_views.perimeter_m("circle", 0.3) == pytest.approx(0.3 * math.pi, rel=1e-15)
    # The pentagram's outline: ten equal edges between its corners.
    pts = [(r * math.cos(a), r * math.sin(a)) for a, r in two_views.corners("star", 0.3)]
    edges = [math.dist(pts[k], pts[(k + 1) % 10]) for k in range(10)]
    assert two_views.perimeter_m("star", 0.3) == pytest.approx(sum(edges), rel=1e-15)
    assert max(edges) == pytest.approx(min(edges), rel=1e-12)
    # A side's middle is the apothem, a corner the far radius, for the square and the triangle.
    assert two_views.outline_m("square", 0.3, 0.0) == pytest.approx(0.15, rel=1e-15)
    assert two_views.outline_m("square", 0.3, math.pi / 4) == pytest.approx(0.15 * math.sqrt(2), rel=1e-15)
    assert two_views.outline_m("triangle", 0.3, -math.pi / 2) == pytest.approx(0.3 / (2 * math.sqrt(3)), rel=1e-14)
    assert two_views.outline_m("square", 0.3, 0.3 + 2 * math.pi) == pytest.approx(
        two_views.outline_m("square", 0.3, 0.3), rel=1e-14
    )


def test_the_picture_is_the_pinhole_s_from_the_front_upright_and_mirrored_from_behind():
    eye = two_views.eye(PAGE, 0.0, 0.0)
    assert eye == (0.0, 0.0, -1.0)
    p = (0.05, 0.02, 0.3)
    assert two_views.image(eye, p) == pytest.approx((0.05 / 1.3, 0.02 / 1.3), rel=1e-14)
    behind = two_views.eye(PAGE, 180.0, 0.0)
    assert behind == pytest.approx((0.0, 0.0, 1.0), abs=1e-15)
    assert two_views.image(behind, p) == pytest.approx((-0.05 / 0.7, 0.02 / 0.7), rel=1e-12)
    above = two_views.eye(PAGE, 0.0, 60.0)
    assert above == pytest.approx((0.0, math.sqrt(3) / 2, -0.5), rel=1e-14)
    # Looking down on the middle, the middle stays the picture's middle.
    assert two_views.image(above, (0.0, 0.0, 0.0)) == pytest.approx((0.0, 0.0), abs=1e-15)


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="a square, a circle, a triangle or a star"):
        two_views.Wire(front="heart")
    with pytest.raises(ValueError, match="5 to 40 cm"):
        two_views.Wire(back_m=0.5)
    with pytest.raises(ValueError, match="5 to 40 cm"):
        two_views.Wire(front_m=math.nan)
    with pytest.raises(ValueError, match=r"0\.4 to 4 m"):
        two_views.Wire(eye_m=0.3)
    with pytest.raises(ValueError, match="once round"):
        two_views.eye(PAGE, 400.0, 0.0)
    with pytest.raises(ValueError, match="60° up or down"):
        two_views.eye(PAGE, 0.0, -61.0)
    with pytest.raises(ValueError, match="not in front of the eye"):
        two_views.image((0.0, 0.0, -1.0), (0.0, 0.0, -2.0))
    with pytest.raises(ValueError, match="a square, a circle, a triangle or a star"):
        two_views.corners("heart", 0.3)


def test_the_six_checks_hold():
    found = results("cylinder")
    assert [r.key for r in found] == ["corner", "front", "back", "harmonic", "side", "length"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("cylinder")}
    assert f"{found['corner'].expected:.5f}" == "-0.17157"
    assert f"{found['front'].expected:.5f}" == "0.15000"
    assert f"{found['back'].expected:.5f}" == "0.10000"
    assert f"{0.15 / math.cos(math.radians(18)):.5f}" == "0.15772"
    assert f"{found['harmonic'].expected:.5f}" == "0.17574"
    assert f"{0.15 * math.sqrt(2):.5f}" == "0.21213"
    assert f"{found['side'].expected:.5f}" == "-0.19592"
    assert f"{two_views.wire(PAGE)[90][0]:.5f}" == "0.12426"
    assert f"{found['length'].expected:.5f}" == "1.78589"
    assert f"{found['length'].deviation:.1e}" == "7.0e-06"
    assert found["back"].setting["front"] == "star" and found["back"].setting["back_m"] == 0.2
    assert found["harmonic"].setting["eye_m"] == 3.0
    for r in found.values():
        assert r.setting["up_deg"] == 0.0
