"""The engine of the picture that keeps looking against what its page states.

Every figure in the page's sentences is asserted here: from 30° aside and 2 m away the picture is 87 % as wide, its iris still
in the middle and its gaze 0.6° beside one's eye, while the head's goes 30.7° and a good metre past; at 60° half as wide; a
gaze meets one within 17 cm of its line at 2 m; the painted gaze comes back within 1.1° from 2 m and 4.3° from 0.5 m, the
solid one within 0.8° and 3°; the sizes of the face; the 38° and 70° at which people's impression ended and Mona Lisa's 15.4°.
From far away both readings are exact, whatever the face's sizes; the projection against a ray through the canvas; the
refusals, and the checks with what their sources say.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import followinggaze as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import followinggaze_figures
from staunlabor.domain.experiments import picture_gaze as engine

pytestmark = pytest.mark.unit

START = engine.Visit()
PLACES = [(angle, gaze) for angle in range(-60, 61, 3) for gaze in (-20, -10, -5, 0, 5, 10, 15.4, 20)]


def _errors(distance: float) -> tuple[float, float]:
    """The largest error of the picture's reading and of the head's, over the page's angles and gazes."""
    picture = head = 0.0
    for angle, gaze in PLACES:
        shown = followinggaze_figures(engine.Visit(angle, gaze, distance))
        picture = max(picture, abs(shown.picture_deg - gaze))
        head = max(head, abs(shown.head_deg - (gaze - angle)))
    return picture, head


def test_the_page_starts_30_degrees_aside_two_metres_away_before_a_straight_look():
    assert (START.angle_deg, START.gaze_deg, START.distance_m) == (30.0, 0.0, 2.0)


def test_from_30_degrees_aside_the_picture_still_looks_and_the_head_looks_a_good_metre_past():
    shown = followinggaze_figures(START)
    assert f"{shown.width_pct:.0f}" == "87"
    assert f"{abs(shown.picture_deg):.1f}" == "0.6" and f"{shown.head_deg:.1f}" == "-30.7"
    assert f"{shown.head_past_cm:.0f}" == "102" and shown.picture_past_cm < 2.2
    assert f"{shown.picture_iris_pct:.0f}" == "50" and f"{shown.head_iris_pct:.0f}" == "42"


def test_from_straight_ahead_both_look_at_one_with_the_iris_in_the_middle():
    shown = followinggaze_figures(engine.Visit(angle_deg=0.0))
    assert shown.width_pct == pytest.approx(100)
    assert shown.picture_deg == pytest.approx(0, abs=1e-12) and shown.head_deg == pytest.approx(0, abs=1e-12)
    assert shown.picture_iris_pct == pytest.approx(50) and shown.head_iris_pct == pytest.approx(50)


def test_a_straight_look_is_felt_from_everywhere_on_the_page():
    for angle in range(-60, 61):
        for distance in (0.5, 0.7, 1.0, 2.0, 5.0):
            assert abs(followinggaze_figures(engine.Visit(angle, 0.0, distance)).picture_deg) < engine.CONE_DEG


def test_the_head_s_look_is_lost_after_a_step_aside():
    shown = followinggaze_figures(START)
    assert f"{shown.reach_cm:.0f}" == "17"
    for angle in range(-60, 61):
        met = abs(followinggaze_figures(engine.Visit(float(angle))).head_deg) <= engine.CONE_DEG
        assert met == (abs(angle) <= 4)


def test_the_painted_gaze_comes_back_from_the_side_and_the_solid_one_less_the_way_walked():
    near, far = _errors(0.5), _errors(2.0)
    assert 1.0 < far[0] < 1.1 and 0.7 < far[1] < 0.8
    assert 4.2 < near[0] < 4.3 and 2.9 < near[1] < 3.0


def test_a_look_painted_past_goes_past_everybody_on_the_same_side():
    for angle in range(-60, 61, 5):
        shown = followinggaze_figures(engine.Visit(angle, engine.LISA_DEG, 2.0))
        assert engine.CONE_DEG < shown.picture_deg < 17


def test_from_far_away_both_readings_are_exact_whatever_the_faces_sizes(monkeypatch):
    # The error falls as one over the distance; bounds aside, from 1000 km nothing is left of it.
    far = engine.Visit()
    for sizes in ({}, {"EYE_X_MM": 28.0, "NOSE_MM": 20.0, "BALL_DEPTH_MM": 5.0, "HALF_OPENING_MM": 13.0}):
        for name, value in sizes.items():
            monkeypatch.setattr(engine, name, value)
        for angle, gaze in PLACES:
            for name, value in (("angle_deg", angle), ("gaze_deg", gaze), ("distance_m", 1e6)):
                object.__setattr__(far, name, value)
            shown = followinggaze_figures(far)
            assert shown.picture_deg == pytest.approx(gaze, abs=1e-5)
            assert shown.head_deg == pytest.approx(gaze - angle, abs=1e-5)


def test_nearer_the_picture_errs_more():
    errors = [abs(followinggaze_figures(engine.Visit(30.0, 0.0, d)).picture_deg) for d in (5.0, 2.0, 1.0, 0.5)]
    assert all(a < b for a, b in itertools.pairwise(errors))


def test_a_place_is_seen_where_its_ray_meets_the_plane_square_to_the_view():
    for angle, distance in ((25.0, 0.8), (-55.0, 0.5), (60.0, 3.0)):
        turn = math.radians(angle)
        view = (math.sin(turn), 0.0, math.cos(turn))
        eye = tuple(1000 * distance * v for v in view)
        right = (math.cos(turn), 0.0, -math.sin(turn))
        for place in ((40.0, 60.0, 0.0), (-31.5, -45.0, 35.0)):
            ray = tuple(p - e for p, e in zip(place, eye, strict=True))
            # Along the ray until its part along the view is used up: the plane through the wall's middle.
            part = 1000 * distance / -sum(r * v for r, v in zip(ray, view, strict=True))
            hit = tuple(e + part * r for e, r in zip(eye, ray, strict=True))
            across = sum(h * r for h, r in zip(hit, right, strict=True))
            assert engine.project(place, engine.Visit(angle, 0.0, distance)) == pytest.approx((across, hit[1]))


def test_the_face_s_sizes_and_the_people_s_limits_are_those_the_page_names():
    assert (2 * engine.EYE_X_MM, 2 * engine.HALF_OPENING_MM, 2 * engine.BALL_MM) == (63, 30, 24)
    assert (engine.NOSE_MM, engine.BALL_DEPTH_MM) == (35, 8)
    assert (engine.CONE_DEG, engine.BREAKS_DEG, engine.SCREEN_BREAKS_DEG, engine.LISA_DEG) == (5, 38, 70, 15.4)


@pytest.mark.parametrize("angle", [-60.5, 61.0, math.nan])
def test_a_place_too_far_to_the_side_is_refused(angle):
    with pytest.raises(ValueError, match="-60 to 60 degrees"):
        engine.Visit(angle_deg=angle)


@pytest.mark.parametrize("gaze", [-21.0, 20.5, math.nan])
def test_eyes_turned_too_far_are_refused(gaze):
    with pytest.raises(ValueError, match="-20 to 20 degrees"):
        engine.Visit(gaze_deg=gaze)


@pytest.mark.parametrize("distance", [0.4, 5.1, math.nan])
def test_a_distance_out_of_bounds_is_refused(distance):
    with pytest.raises(ValueError, match=r"0\.5 to 5 m"):
        engine.Visit(distance_m=distance)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("followinggaze")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {"squeeze": "50.0", "follows": "0.0", "lisa": "15.4", "head": "-40.0", "reach": "17.4"}
    assert {key: f"{r.expected:.1f}" for key, r in checked.items()} == said
    assert f"{abs(checked['follows'].measured):.1f}" == "0.8" and f"{checked['head'].measured:.1f}" == "-40.3"


def test_the_sources_have_the_figures_the_page_takes_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "up to 45º" in said["follows"] and "5° to either side" in said["follows"]
    assert "14.0 cm to 19.5 cm" in said["lisa"] and "15.4° to their right-hand side" in said["lisa"]
    assert "40∘" in said["head"] and "5° to either side" in said["reach"]
