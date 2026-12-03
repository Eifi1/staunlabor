"""The mirror angle: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import kaleidoscope as k
from staunlabor.domain.experiments import kaleidoscope_extremes, kaleidoscope_whole_parts

pytestmark = pytest.mark.unit

HINGE = k.Hinge()


def _places(angle_deg: float, count: int = 59) -> list[float]:
    """The block's places from the first mirror to the second, its ends just inside."""
    return [angle_deg * (i + 0.5) / count for i in range(count)]


def _round(deg: float) -> float:
    return round(deg % 360.0, 9) % 360.0


def test_the_page_s_hinge_shows_five_images_at_2k_alpha_plus_or_minus_theta_all_seen():
    found = k.images(HINGE)
    assert [i.reflections for i in found] == [1, 1, 2, 2, 3]
    # −20°, 100°, −100°, 140° and 220° round the hinge: 2kα ± θ for α = 60°, θ = 20°.
    assert [_round(i.at_deg) for i in found] == [340.0, 100.0, 260.0, 140.0, 220.0]
    assert [i.turned for i in found] == [True, True, False, False, True]
    f = k.figures(HINGE)
    assert (f.images, f.seen, f.parts, f.most_reflections) == (5, 5, 6.0, 3)


def test_every_image_stands_on_the_circle_through_the_block_at_2k_alpha_plus_or_minus_theta():
    for angle in (90.0, 72.0, 60.0, 50.0, 37.0, 30.0, 100.0, 135.0, 180.0):
        for block in _places(angle, 7):
            h = k.Hinge(angle_deg=angle, block_deg=block, block_m=0.13, eye_deg=angle / 2)
            allowed = {_round(2 * j * angle + s * block) for j in range(-40, 41) for s in (1, -1)}
            for image in k.images(h):
                assert math.hypot(image.x_m, image.y_m) == pytest.approx(0.13, abs=1e-15)
                assert _round(image.at_deg) in allowed
                # Even reflections turn the block round the hinge (+θ), odd ones turn it over (−θ).
                sign = -1 if image.turned else 1
                assert any(
                    abs(_round(image.at_deg) - _round(2 * j * angle + sign * block)) < 1e-9 for j in range(-40, 41)
                )
                assert image.turned == (image.reflections % 2 == 1)


@pytest.mark.parametrize(("angle", "images"), [(90.0, 3), (60.0, 5), (45.0, 7), (30.0, 11), (36.0, 9), (20.0, 17)])
def test_where_360_over_alpha_is_whole_and_even_there_are_that_less_one_wherever_the_block_stands(
    angle: float, images: int
):
    assert kaleidoscope_whole_parts(angle) == images + 1
    assert {k.count(angle, b) for b in [*_places(angle), angle / 2]} == {images}
    assert kaleidoscope_extremes(angle) == (images, images)


@pytest.mark.parametrize(("angle", "images"), [(72.0, 5), (120.0, 3), (40.0, 9)])
def test_where_360_over_alpha_is_odd_the_block_on_the_middle_line_has_one_image_fewer(angle: float, images: int):
    assert kaleidoscope_whole_parts(angle) == images
    assert {k.count(angle, b) for b in _places(angle, 60)} == {images}
    assert k.count(angle, angle / 2) == images - 1
    assert kaleidoscope_extremes(angle) == (images - 1, images)
    assert k.changes(angle) == [angle / 2]


def test_the_slider_s_eleven_angles_go_a_whole_number_of_times_into_a_circle():
    angles = (180.0, 120.0, 90.0, 72.0, 60.0, 45.0, 40.0, 36.0, 30.0, 24.0, 20.0)
    assert [kaleidoscope_whole_parts(a) for a in angles] == [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 18]


@pytest.mark.parametrize(("angle", "corners"), [(90.0, 4), (60.0, 6)])
def test_with_the_block_on_the_middle_line_block_and_images_make_a_square_at_90_and_a_hexagon_at_60(
    angle: float, corners: int
):
    h = k.Hinge(angle_deg=angle, block_deg=angle / 2, eye_deg=angle / 2)
    places = sorted([_round(i.at_deg) for i in k.images(h)] + [angle / 2])
    assert len(places) == corners
    assert [b - a for a, b in itertools.pairwise(places)] == [pytest.approx(360.0 / corners)] * (corners - 1)


def test_on_the_middle_line_the_last_copy_falls_on_another_image():
    # 72°, the block at 36°: the copy three reflections past the first mirror
    # lies half a turn round, on the other image at 180°.
    h = k.Hinge(angle_deg=72.0, block_deg=36.0, eye_deg=36.0)
    assert sorted(_round(i.at_deg) for i in k.images(h)) == [108.0, 180.0, 252.0, 324.0]
    assert k.copy_deg(72.0, 36.0, -3) == -180.0


def test_one_flat_mirror_shows_one_image_and_ten_degrees_thirty_five():
    assert {k.count(180.0, b) for b in _places(180.0)} == {1}
    assert k.count(10.0, 3.0) == 35


def test_at_100_degrees_the_block_has_three_images_near_a_mirror_and_four_between():
    assert kaleidoscope_whole_parts(100.0) is None
    assert k.changes(100.0) == [pytest.approx(20.0), pytest.approx(80.0)]
    for b in _places(100.0, 99):
        assert k.count(100.0, b) == (4 if 20.0 < b < 80.0 else 3), b
    assert k.count(100.0, 20.0) == 3 and k.count(100.0, 80.0) == 3
    assert kaleidoscope_extremes(100.0) == (3, 4)
    assert kaleidoscope_extremes(50.0) == (7, 8)


def test_between_the_whole_parts_the_count_is_one_of_two_neighbours():
    for tenth in range(200, 1801, 7):
        angle = tenth / 10
        fewest, most = kaleidoscope_extremes(angle)
        assert most - fewest <= 1, angle
        parts = 360.0 / angle
        assert math.floor(parts) - 1 <= fewest <= most <= math.ceil(parts), angle


def test_the_light_reaches_the_eye_along_the_line_to_the_image_folded_into_the_wedge():
    for angle, block, eye in [(60.0, 20.0, 30.0), (30.0, 10.0, 15.0), (72.0, 20.0, 10.0), (100.0, 50.0, 5.0)]:
        h = k.Hinge(angle_deg=angle, block_deg=block, block_m=0.31, eye_deg=eye)
        for s in k.sights(h):
            image = k.images(h)[s.image]
            points = list(zip(s.xs_m, s.ys_m, strict=True))
            assert len(points) == s.reflections + 2 == len(s.mirrors) + 2
            assert points[0] == pytest.approx(k.eye_xy(h), abs=1e-15)
            # As long as the straight line from the eye to the image.
            way = sum(math.dist(p, q) for p, q in itertools.pairwise(points))
            assert way == pytest.approx(s.length_m, rel=1e-12)
            assert s.length_m == pytest.approx(math.dist(points[0], (image.x_m, image.y_m)), rel=1e-12)
            # The mirrors take turns, and every reflection falls on one, within its width.
            assert all(a != b for a, b in itertools.pairwise(s.mirrors))
            for (x, y), mirror in zip(points[1:-1], s.mirrors, strict=True):
                m = 0.0 if mirror == 1 else math.radians(angle)
                assert x * math.sin(m) - y * math.cos(m) == pytest.approx(0.0, abs=1e-15)
                assert 0 < x * math.cos(m) + y * math.sin(m) <= k.MIRROR_M
            # Each reflection keeps the angle: the way in and out mirrored at the mirror's line.
            for (p, q, r), mirror in zip(zip(points, points[1:], points[2:], strict=False), s.mirrors, strict=True):
                m = math.radians(0.0 if mirror == 1 else angle)
                u = (math.cos(m), math.sin(m))
                d_in = (q[0] - p[0], q[1] - p[1])
                d_out = (r[0] - q[0], r[1] - q[1])
                cross_in = (d_in[0] * u[1] - d_in[1] * u[0]) / math.hypot(*d_in)
                cross_out = (d_out[0] * u[1] - d_out[1] * u[0]) / math.hypot(*d_out)
                dot_in = (d_in[0] * u[0] + d_in[1] * u[1]) / math.hypot(*d_in)
                dot_out = (d_out[0] * u[0] + d_out[1] * u[1]) / math.hypot(*d_out)
                assert cross_out == pytest.approx(-cross_in, abs=1e-12)
                assert dot_out == pytest.approx(dot_in, abs=1e-12)


def test_the_page_s_image_after_three_reflections_is_reached_by_light_59_8_cm_long():
    (third,) = [s for s in k.sights(HINGE) if s.reflections == 3]
    assert third.mirrors == (1, 2, 1)
    assert round(third.length_m * 100, 1) == 59.8


def test_where_360_over_alpha_is_even_an_eye_anywhere_at_the_front_sees_every_image():
    for angle in (90.0, 60.0, 45.0, 30.0):
        for block in _places(angle, 9):
            for eye in _places(angle, 9):
                h = k.Hinge(angle_deg=angle, block_deg=block, eye_deg=eye)
                assert len(k.sights(h)) == len(k.images(h)), (angle, block, eye)


def test_the_image_straight_behind_the_hinge_is_seen_in_the_seam_through_both_mirrors():
    h = k.Hinge(angle_deg=90.0, block_deg=45.0, eye_deg=45.0)
    back = k.images(h)[-1]
    assert back.ways_deg == (-135.0, 225.0) and _round(back.at_deg) == 225.0
    (seam,) = [s for s in k.sights(h) if s.image == 2]
    # The line from the eye runs through the hinge, every reflection on it.
    assert all(math.hypot(x, y) < 1e-15 for x, y in zip(seam.xs_m[1:-1], seam.ys_m[1:-1], strict=True))


def test_from_the_middle_line_at_72_degrees_the_eye_sees_four_of_five_the_fifth_within_16_degrees_of_the_left_mirror():
    seen = {eye: k.figures(k.Hinge(angle_deg=72.0, block_deg=20.0, eye_deg=eye)).seen for eye in range(1, 72)}
    assert seen[36] == 4
    # At 16° the line to the fifth runs through the hinge: seen in the seam.
    assert {eye for eye, n in seen.items() if n == 5} == set(range(1, 17))
    assert k.figures(k.Hinge(angle_deg=72.0, block_deg=20.0, eye_deg=36.0)).images == 5


def test_the_engine_refuses_what_no_hinge_is():
    for bad in (
        {"angle_deg": 9.0},
        {"angle_deg": 181.0},
        {"block_deg": 0.0},
        {"block_deg": 60.0},
        {"block_m": 0.0},
        {"block_m": 0.41},
        {"eye_deg": 0.0},
        {"eye_deg": 60.0},
    ):
        with pytest.raises(ValueError):
            k.Hinge(**bad)
    with pytest.raises(ValueError):
        k.count(5.0, 1.0)
    with pytest.raises(ValueError):
        k.count(60.0, 61.0)
    with pytest.raises(ValueError):
        k.sight(HINGE, 5)
    with pytest.raises(ValueError):
        k.changes(200.0)


def test_the_six_check_cases_hold_with_the_numbers_their_words_give():
    results = {r.key: r for r in checks.results("kaleidoscope")}
    assert list(results) == ["right", "sixty", "eighth", "twelfth", "odd", "turned"]
    assert [results[key].measured for key in ("right", "sixty", "eighth", "twelfth", "odd")] == [3, 5, 7, 11, 5]
    assert results["turned"].measured == 140.0
    # The block a third of the way from the first mirror: 30°, 20°, 15°, 10° and 24°.
    assert [results[key].setting["block_deg"] for key in ("right", "sixty", "eighth", "twelfth", "odd")] == [
        30.0,
        20.0,
        15.0,
        10.0,
        24.0,
    ]
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in results.values())
