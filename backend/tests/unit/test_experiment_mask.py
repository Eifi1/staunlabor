"""The hollow face: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math
from collections.abc import Callable

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import hollow_face as e

pytestmark = pytest.mark.unit

PAGE = e.Mask()
VIEWS_DEG = (-35.0, -27.5, -12.0, -0.5, 0.0, 3.0, 15.0, 20.0, 31.0, 35.0)
#: Points of the face, raised, to try the projections on: a stride through the grid.
POINTS = e.mesh()[::37]


def _rad(deg: float) -> float:
    return math.radians(deg)


def _rotate_y(point: e.Vec, angle: float) -> e.Vec:
    """``R_y(angle)·P`` by the matrix, row by row."""
    c, s = math.cos(angle), math.sin(angle)
    m = ((c, 0.0, s), (0.0, 1.0, 0.0), (-s, 0.0, c))
    x, y, z = (sum(m[i][k] * point[k] for k in range(3)) for i in range(3))
    return x, y, z


def test_the_grid_covers_the_ellipse_row_by_row_its_first_and_last_row_a_point():
    points = e.mesh()
    assert len(points) == (e.ROWS + 1) * (e.COLUMNS + 1)
    for j in range(e.ROWS + 1):
        row = points[j * (e.COLUMNS + 1) : (j + 1) * (e.COLUMNS + 1)]
        up = row[0][1] / e.HALF_HEIGHT_M
        assert up == pytest.approx(-1 + 2 * j / e.ROWS, abs=1e-15)
        assert all(p[1] == row[0][1] for p in row)
        # The row's ends on the ellipse, its points evenly across.
        assert (row[-1][0] / e.HALF_WIDTH_M) ** 2 + up**2 == pytest.approx(1, abs=1e-12)
        assert row[0][0] == pytest.approx(-row[-1][0], abs=1e-15)
        steps = [b[0] - a[0] for a, b in itertools.pairwise(row)]
        assert max(steps) - min(steps) < 1e-15
    assert len({p[:2] for p in points[: e.COLUMNS + 1]}) == 1
    assert len({p[:2] for p in points[-(e.COLUMNS + 1) :]}) == 1
    # A relief: it stands out everywhere but at the rim, a few hundredths of a millimetre at most below it.
    assert min(p[2] for p in points) > -1e-4


def test_the_relief_is_the_dome_and_its_bumps():
    for x, y in ((0.0, 0.0), (0.03, -0.04), (-0.05, 0.06), (0.0, -0.0178)):
        across, up = x / e.HALF_WIDTH_M, y / e.HALF_HEIGHT_M
        dome = e.DOME_M * (1 - across**2 - up**2) ** 1.5
        bumps = sum(
            h * math.exp(-((across - ax) ** 2) / (2 * w**2) - (up - ay) ** 2 / (2 * t**2))
            for h, ax, ay, w, t in e.FEATURES
        )
        assert e.relief_m(x, y) == pytest.approx(dome + bumps, rel=1e-14)
    # The features come in mirrored pairs or stand on the middle line: the face is symmetric.
    for x, y in ((0.02, 0.01), (0.05, -0.06), (0.012, 0.09)):
        assert e.relief_m(x, y) == pytest.approx(e.relief_m(-x, y), rel=1e-14)


@pytest.mark.parametrize("view", VIEWS_DEG)
def test_the_picture_from_far_off_is_the_point_turned_against_the_view_with_its_depth_dropped(view: float):
    for p in POINTS:
        x, y, _ = _rotate_y(p, -_rad(view))
        assert e.parallel_picture(p, _rad(view)) == pytest.approx((x, y), abs=1e-15)


@pytest.mark.parametrize("view", VIEWS_DEG)
def test_the_true_picture_is_the_pinhole_s_from_the_eye_on_the_circle(view: float):
    for distance in (1.0, 2.0, 7.5):
        for p in POINTS:
            # The world turned so the eye stands on the axis at D, looking back at the middle.
            x, y, z = _rotate_y(p, -_rad(view))
            u, v = e.perspective_picture(p, _rad(view), distance)
            assert u == pytest.approx(e.PANE_M * x / (distance - z), rel=1e-12, abs=1e-16)
            assert v == pytest.approx(e.PANE_M * y / (distance - z), rel=1e-12, abs=1e-16)


@pytest.mark.parametrize("view", VIEWS_DEG)
def test_from_far_off_the_hollow_mask_from_one_side_is_the_raised_face_from_the_other_exactly(view: float):
    for p in e.mesh():
        assert e.parallel_picture(e.hollow(p), _rad(view)) == e.parallel_picture(p, -_rad(view))


@pytest.mark.parametrize("view", VIEWS_DEG)
def test_a_face_turned_by_phi_seen_from_theta_is_the_face_seen_from_theta_less_phi(view: float):
    for turn in (-50.0, 12.0, 2 * view):
        for p in POINTS:
            a = e.parallel_picture(e.turned(p, _rad(turn)), _rad(view))
            b = e.parallel_picture(p, _rad(view - turn))
            assert a == pytest.approx(b, abs=1e-15)
    # So the hollow mask's picture is the raised face's turned by 2θ.
    for p in POINTS:
        a = e.parallel_picture(e.hollow(p), _rad(view))
        b = e.parallel_picture(e.turned(p, 2 * _rad(view)), _rad(view))
        assert a == pytest.approx(b, abs=1e-15)


@pytest.mark.parametrize("view", VIEWS_DEG)
def test_the_eye_reads_any_turn_back_from_the_picture_far_off_and_the_mask_s_as_twice_the_view(view: float):
    for turn in (-40.0, 0.0, 25.0):
        us = [e.parallel_picture(e.turned(p, _rad(turn)), _rad(view))[0] for p in e.mesh()]
        assert math.degrees(e.apparent_turn_rad(us, _rad(view))) == pytest.approx(turn, abs=1e-12)
    # A scale does not change the reading.
    us = [3.7 * e.parallel_picture(p, _rad(view))[0] for p in e.shown(True)]
    assert math.degrees(e.apparent_turn_rad(us, _rad(view))) == pytest.approx(2 * view, abs=1e-12)
    for side, expected in ((True, 2 * view), (False, 0.0)):
        assert e.seen(e.Mask(hollow=side), view).parallel_deg == pytest.approx(expected, abs=1e-12)


@pytest.mark.parametrize("view", VIEWS_DEG)
def test_from_the_true_picture_the_eye_reads_the_same_turns_within_a_tenth_of_a_degree(view: float):
    for distance in (1.0, 2.0, 5.0):
        hollow = e.seen(e.Mask(distance_m=distance), view)
        raised = e.seen(e.Mask(distance_m=distance, hollow=False), view)
        assert abs(hollow.apparent_deg - 2 * view) < 0.1
        assert abs(raised.apparent_deg) < 0.1
        assert hollow.past_deg == pytest.approx(hollow.apparent_deg - view, abs=1e-12)


def test_the_true_pictures_differ_by_the_square_of_the_distance_less():
    for view in (0.0, 20.0, 35.0):
        distances, gaps = e.gap_path_arcmin(view)
        assert distances[0] == 1.0 and distances[-1] == pytest.approx(5.0, abs=1e-12) and len(distances) == 41
        scaled = [g * d * d for d, g in zip(distances, gaps, strict=True)]
        assert max(scaled) / min(scaled) < 1.01
        assert all(a > b for a, b in itertools.pairwise(gaps))
    # The gap, by hand for the nose's tip at θ = 0: depth D + z against D − z.
    tip = e.point_at(*e.NOSE_TIP)
    assert e.perspective_picture(e.hollow(tip), 0.0, 2.0)[1] == pytest.approx(tip[1] / (2 + tip[2]), rel=1e-14)
    assert e.perspective_picture(tip, 0.0, 2.0)[1] == pytest.approx(tip[1] / (2 - tip[2]), rel=1e-14)


def test_the_mask_s_inside_faces_the_mirror_of_the_raised_face_so_its_lamp_is_mirrored_too():
    raised = e.normals(e.shown(False))
    inside = e.normals(e.shown(True))
    assert len(raised) == e.ROWS * e.COLUMNS
    for n, m in zip(raised, inside, strict=True):
        assert m == (-n[0], -n[1], n[2])
        assert math.hypot(*n) == pytest.approx(1, abs=1e-15)
        # Every cell faces forward, raised or hollow.
        assert n[2] > 0
    for light, other in (("above", "below"), ("below", "above")):
        towards = e.light_direction(light)
        mirrored = e.light_direction(other)
        assert mirrored == (-towards[0], -towards[1], towards[2])
        for n, m in zip(raised, inside, strict=True):
            assert e.brightness(m, towards) == e.brightness(n, mirrored)
    # Lambert's law: 1 facing the lamp, 0 turned away from it.
    assert e.brightness((0.0, 0.0, 1.0), (0.0, 0.0, 1.0)) == 1.0
    assert e.brightness((0.0, 0.0, 1.0), (0.0, 0.0, -1.0)) == 0.0


def _rows_run_left_to_right(points: tuple[e.Vec, ...], picture: Callable[[e.Vec], tuple[float, float]]) -> bool:
    for j in range(1, e.ROWS):
        row = points[j * (e.COLUMNS + 1) : (j + 1) * (e.COLUMNS + 1)]
        us = [picture(p)[0] for p in row]
        if not all(b > a for a, b in itertools.pairwise(us)):
            return False
    return True


def test_within_the_arc_no_part_of_the_face_hides_another_and_beyond_its_widest_angle_one_does():
    shown = e.figures(PAGE)
    assert shown.widest_deg > e.ARC_DEG
    assert shown.widest_deg == pytest.approx(math.degrees(math.atan(1 / shown.steepest)), rel=1e-15)
    # A degree beyond the widest angle some row folds over itself in the picture.
    beyond = _rad(shown.widest_deg + 1)
    for side in (True, False):
        points = e.shown(side)
        for view in (-e.ARC_DEG, e.ARC_DEG):
            assert _rows_run_left_to_right(points, lambda p, v=view: e.parallel_picture(p, _rad(v)))
            for distance in (e.DISTANCE_MIN_M, 2.0):
                eye = (distance * math.sin(_rad(view)), 0.0, distance * math.cos(_rad(view)))
                assert _rows_run_left_to_right(
                    points, lambda p, v=view, d=distance: e.perspective_picture(p, _rad(v), d)
                )
                # Every cell turns its front to the eye.
                for k, n in enumerate(e.normals(points)):
                    a = points[e.corners(k // e.COLUMNS, k % e.COLUMNS)[0]]
                    assert sum(n[i] * (eye[i] - a[i]) for i in range(3)) > 0
        assert not _rows_run_left_to_right(points, lambda p: e.parallel_picture(p, beyond))
        assert not _rows_run_left_to_right(points, lambda p: e.parallel_picture(p, -beyond))


def test_the_turn_s_curve_over_the_arc():
    views, hollow, raised = e.turn_path_deg(2.0)
    assert views[0] == -e.ARC_DEG and views[-1] == e.ARC_DEG and len(views) == 71
    for v, h, r in zip(views, hollow, raised, strict=True):
        assert h == pytest.approx(e.seen(PAGE, v).apparent_deg, abs=1e-12)
        assert abs(h - 2 * v) < 0.05 and abs(r) < 0.05


def test_the_profile_and_the_eyes_are_the_face_s_own_points():
    row = e.mesh()[e.PROFILE_ROW * (e.COLUMNS + 1) : (e.PROFILE_ROW + 1) * (e.COLUMNS + 1)]
    assert e.profile() == tuple((x, z) for x, _, z in row)
    assert e.profile()[e.COLUMNS // 2][1] == max(z for _, z in e.profile())
    for (across, up), p in zip(e.EYES, e.eye_points(), strict=True):
        assert p == (across * e.HALF_WIDTH_M, up * e.HALF_HEIGHT_M, e.relief_m(p[0], p[1]))


def test_every_figure_the_page_states():
    shown = e.figures(PAGE)
    # The face: 15 cm wide, 21 cm tall, 5.7 cm deep at the nose; seen from 2 m, 4.3° wide.
    assert (2 * e.HALF_WIDTH_M, 2 * e.HALF_HEIGHT_M) == (0.15, 0.21)
    assert round(shown.depth_m, 3) == 0.057
    assert round(shown.width_deg, 1) == 4.3
    # The visitor 20° to the right: the mask seems turned 40°, 20° past them; the raised face 0°.
    at = e.seen(PAGE, 20.0)
    assert at.parallel_deg == pytest.approx(40.0, abs=1e-12)
    assert round(at.apparent_deg, 1) == 40.0 and round(at.past_deg, 1) == 20.0
    assert round(e.seen(e.Mask(hollow=False), 20.0).apparent_deg, 1) == 0.0
    assert round(e.seen(e.Mask(hollow=False), 20.0).past_deg, 1) == -20.0
    # At the arc's end, 35°: 70°; from the true picture at 1 m, 69.94°.
    assert e.seen(PAGE, 35.0).parallel_deg == pytest.approx(70.0, abs=1e-12)
    assert round(e.seen(e.Mask(distance_m=1.0), 35.0).apparent_deg, 2) == 69.94
    # From 2 m the true pictures differ by 3.1′, 1.2 % of the face's width; from 1 m 12.5′, from 4 m 0.78′.
    assert round(at.gap_arcmin, 1) == 3.1 and round(100 * at.gap_share, 1) == 1.2
    assert round(e.seen(e.Mask(distance_m=1.0), 20.0).gap_arcmin, 1) == 12.5
    assert round(e.seen(e.Mask(distance_m=4.0), 20.0).gap_arcmin, 2) == 0.78
    # No part hides another up to 43.4°, beyond the arc's 35°; the lamp 45° above or below.
    assert round(shown.widest_deg, 1) == 43.4
    assert e.ARC_DEG == 35.0 and e.LIGHT_DEG == 45.0
    # A grid of 40 by 30 cells, 1271 points, 1200 cells.
    assert (e.ROWS, e.COLUMNS, len(e.mesh()), e.ROWS * e.COLUMNS) == (40, 30, 1271, 1200)


@pytest.mark.parametrize(
    ("make", "words"),
    [
        (lambda: e.Mask(distance_m=0.5), "1 to 20 m"),
        (lambda: e.Mask(distance_m=21.0), "1 to 20 m"),
        (lambda: e.Mask(light="side"), "above or below"),
        (lambda: e.light_direction("side"), "above or below"),
        (lambda: e.seen(PAGE, 36.0), "on the arc"),
        (lambda: e.gap_rad(_rad(-40.0), 2.0), "on the arc"),
        (lambda: e.relief_m(0.08, 0.0), "outside the face"),
        (lambda: e.corners(e.ROWS, 0), "no such cell"),
        (lambda: e.apparent_turn_rad([0.0, 1.0], 0.0), "each point"),
        (lambda: e.perspective_picture((0.0, 0.0, 3.0), 0.0, 2.0), "in front of the eye"),
    ],
)
def test_the_engine_refuses_what_is_no_such_mask_or_view(make: Callable[[], object], words: str):
    with pytest.raises(ValueError, match=words):
        make()


def test_its_checks_hold():
    for result in checks.results("mask"):
        assert result.deviation <= result.tolerance, result.key


def test_the_checks_words_numbers():
    by_key = {r.key: r for r in checks.results("mask")}
    assert round(by_key["picture"].expected, 2) == 9.42
    # The step: the tip 5.65 cm out, 1.93 cm aside from 20°, 2.053 m before the eye.
    tip = e.point_at(*e.NOSE_TIP)[2]
    assert round(100 * tip, 2) == 5.65
    assert round(100 * tip * math.sin(_rad(20)), 2) == 1.93
    assert round(2 + tip * math.cos(_rad(20)), 3) == 2.053
    assert by_key["reversal"].expected == 0 and by_key["reversal"].measured == 0
    assert by_key["twice"].expected == 30
    assert by_key["perspective"].expected == 70 and round(by_key["perspective"].measured, 2) == 69.94
    assert round(70 - by_key["perspective"].measured, 2) == 0.06
    assert by_key["shading"].measured == 0
