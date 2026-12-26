"""The spy hole in the door against the patent it is built from and the optics its page states.

Every figure in the page's catalogue sentences is asserted here: focal lengths of 4.7 and 24.3 mm, the
hallway 5.2 and 6.3 times smaller, 173° in a picture of 19.6° where an even shrinking needs 33.6°, three
quarters of the radius for the first 45°, the bare hole's 13.7°, 24° from 10 cm; light from 27 m and from
13 cm, 11 by the formula; the patch of 13 cm against the hole's metre; the 41.3° at the hollow face; the patent's own claims and its
slip; the refusals; the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import door_viewer as engine
from staunlabor.domain.experiments import doorviewer_figures

pytestmark = pytest.mark.unit

PAGE = engine.Look()
HOLE = engine.Look("hole")
SLIM = engine.Look("slim")
#: What the patent (US 4,082,434) claims for the two and gives as the eyepiece's focal length, and where it puts it, mm.
WIDE_CLAIM_DEG, SLIM_CLAIM_DEG = 180.0, (170.0, 175.0)
PATENT_F_MM, PATENT_APART_MM, PATENT_SLACK_MM = 17.2, 19.4, 1.0
#: "auf bis zu 200 Grad" (German Wikipedia, "Türspion"): the most a door viewer is said to show.
MOST_DEG = 200.0


def outside(look: engine.Look) -> engine.Look:
    return replace(look, side="outside")


def test_the_lenses_shrink_the_hallway_5_2_times_and_the_slim_one_6_3_times():
    f = doorviewer_figures(PAGE)
    assert f"{-f.front_f_mm:.1f} {f.back_f_mm:.1f}" == "4.7 24.3"
    assert f"{f.shrink:.1f}" == "5.2" and f"{doorviewer_figures(SLIM).shrink:.1f}" == "6.3"
    # The door stands to scale: the tube is 25 mm long and 9.6 mm wide.
    assert f"{f.length_mm:.0f} {f.length_mm:.2f}" == "25 25.08" and engine.SHAPES["wide"].eyepiece_half * 2 == 9.6


def test_a_small_angle_outside_is_so_much_smaller_in_the_picture():
    line = engine.sight(PAGE, 0.01)
    assert line.through and line.leaving_deg == pytest.approx(0.01 * doorviewer_figures(PAGE).shrink, rel=1e-4)


def test_173_degrees_fit_in_19_6_because_the_edge_is_squeezed():
    f = doorviewer_figures(PAGE)
    assert f"{f.field_deg:.0f} {f.picture_deg:.1f}" == "173 19.6"
    assert f"{f.field_deg / f.shrink:.1f}" == "33.6"
    at_45 = doorviewer_figures(replace(PAGE, aside_m=1.0, away_m=1.0))
    assert at_45.visitor_deg == pytest.approx(45.0)
    assert 0.74 < at_45.visitor_at_deg / (f.picture_deg / 2) < 0.78


def test_the_patent_s_claims_hold_and_its_own_focal_length_does_not():
    wide, slim = doorviewer_figures(PAGE), doorviewer_figures(SLIM)
    assert wide.field_deg == pytest.approx(WIDE_CLAIM_DEG, rel=0.04)
    assert f"{slim.field_deg:.0f}" == "175" and slim.field_deg == pytest.approx(SLIM_CLAIM_DEG[1], rel=0.005)
    assert f"{wide.apart_mm:.1f}" == "19.9" and abs(wide.apart_mm - PATENT_APART_MM) < PATENT_SLACK_MM
    # With the 17.2 mm it prints, both foci would meet some 7 mm short of the place it names.
    assert abs(wide.apart_mm - (wide.back_f_mm - PATENT_F_MM) - PATENT_APART_MM) > 5 * PATENT_SLACK_MM
    assert max(doorviewer_figures(replace(look, eye_mm=10.0)).field_deg for look in (PAGE, SLIM)) < MOST_DEG


def test_a_bare_hole_shows_13_7_degrees_and_a_step_back_leaves_24():
    f = doorviewer_figures(HOLE)
    assert f"{f.field_deg:.1f}" == "13.7" and f.field_deg == f.picture_deg and f.shrink == 1.0
    assert f.front_f_mm is None and f.back_f_mm is None and f.apart_mm is None
    assert f"{doorviewer_figures(replace(PAGE, eye_mm=100.0)).field_deg:.0f}" == "24"


@pytest.mark.parametrize("build", engine.BUILDS)
@pytest.mark.parametrize("eye_mm", [10.0, 15.0, 20.0, 28.0, 40.0, 60.0, 100.0])
def test_the_further_out_something_stands_the_further_out_it_is_seen(build, eye_mm):
    """The page draws the hallway by this order; and up to the edge every line of sight gets through."""
    look = engine.Look(build, eye_mm=eye_mm)
    edge = doorviewer_figures(look).picture_deg / 2
    lines = [engine.sight(look, edge * i / 200) for i in range(201)]
    assert all(line.through for line in lines) and not engine.sight(look, edge + 1e-6).through
    seen = [line.leaving_deg for line in lines]
    assert all(a < b for a, b in pairwise(seen))


@pytest.mark.parametrize("build", engine.BUILDS)
def test_the_view_narrows_as_the_eye_steps_back(build):
    fields = [doorviewer_figures(engine.Look(build, eye_mm=float(mm))).field_deg for mm in range(10, 101, 5)]
    assert all(a > b for a, b in pairwise(fields))


def test_the_picture_ends_where_light_grazes_the_second_lens_s_hollow():
    """At the edge the line in the glass meets the hollow at the critical angle, 41.3° for this glass."""
    critical = math.degrees(math.asin(1 / engine.GLASS))
    assert f"{critical:.1f}" == "41.3"
    line = engine.sight(PAGE, doorviewer_figures(PAGE).picture_deg / 2)
    # Points: the eye, the eyepiece's two faces, the second lens's back and hollow, and the front lens's two.
    (x0, y0), (x1, y1) = line.points[3], line.points[4]
    long = doorviewer_figures(PAGE).length_mm
    shape = engine.SHAPES["wide"]
    middle = long - (shape.front_thick + shape.second_deep - shape.second_r)
    way, normal = math.atan2(y1 - y0, x1 - x0), math.atan2(y1, middle - x1)
    assert abs(math.degrees(way + normal)) == pytest.approx(critical, abs=0.01)


@pytest.mark.parametrize(("build", "last_mm"), [("wide", 23), ("slim", 26)])
def test_from_some_2_5_cm_on_a_lens_s_opening_ends_the_picture_and_no_longer_the_hollow(build, last_mm):
    surfaces = engine._seen_from(engine._build(build), "inside")
    for mm in range(10, 101):
        look = engine.Look(build, eye_mm=float(mm))
        blocked = engine.sight(look, doorviewer_figures(look).picture_deg / 2 + 1e-6)
        # The eye first, then a point a surface: the last is where the line ends.
        at = len(blocked.points) - 2
        past_the_rim = abs(blocked.points[-1][1]) > surfaces[at].half
        assert past_the_rim == (mm > last_mm)
        assert past_the_rim or at == 3


def test_the_light_comes_from_27_m_inside_and_from_13_cm_outside():
    f = doorviewer_figures(PAGE)
    assert f"{f.focus_m:.0f}" == "27" and f"{100 * doorviewer_figures(outside(PAGE)).focus_m:.0f}" == "13"
    # The page's short formulas, the tube's length left out.
    assert f.focus_m == pytest.approx(f.shrink**2 * engine.VISITOR_M, rel=0.01)
    assert doorviewer_figures(outside(PAGE)).focus_m == pytest.approx(engine.ROOM_M / f.shrink**2, abs=0.025)
    assert f"{100 * engine.ROOM_M / f.shrink**2:.0f}" == "11"
    assert doorviewer_figures(outside(HOLE)).focus_m == pytest.approx(3.04, abs=0.001)


def test_from_the_outside_13_cm_of_the_room_are_seen_and_a_metre_through_the_hole():
    through, bare = doorviewer_figures(outside(PAGE)), doorviewer_figures(outside(HOLE))
    assert f"{100 * through.patch_m:.0f} {100 * bare.patch_m:.0f}" == "13 102"
    assert through.field_deg is None and through.visitor_at_deg is None
    # The hole's by its triangle: from the pupil's one rim past the far opposite one, on for 3 m.
    slope = (4.8 + engine.PUPIL_MM / 2) / (15 + bare.length_mm)
    assert bare.patch_m == pytest.approx(2 * (4.8 + 3000 * slope) / 1000, rel=0.02)
    for mm in (10.0, 30.0, 100.0):
        assert doorviewer_figures(replace(outside(PAGE), eye_mm=mm)).patch_m < 0.17


def test_the_patch_is_good_to_a_few_per_cent(monkeypatch):
    looks = [replace(outside(look), eye_mm=mm) for look in (PAGE, SLIM, HOLE) for mm in (10.0, 15.0, 40.0, 100.0)]
    coarse = [doorviewer_figures(look).patch_m for look in looks]
    monkeypatch.setattr(engine, "AIM_STEPS", 1000)
    monkeypatch.setattr(engine, "PUPIL_STEPS", 10)
    assert coarse == pytest.approx([doorviewer_figures(look).patch_m for look in looks], rel=0.05)


def test_the_visitor_beside_the_door_is_seen_through_the_viewer_and_not_through_the_hole():
    f = doorviewer_figures(PAGE)
    assert f"{f.visitor_deg:.1f} {f.visitor_at_deg:.1f}" == "63.4 9.2"
    assert doorviewer_figures(HOLE).visitor_at_deg is None
    assert doorviewer_figures(replace(HOLE, aside_m=0.0)).visitor_at_deg == pytest.approx(0.0, abs=1e-9)
    # Flat beside the door, 3 m along the wall: still in it.
    assert doorviewer_figures(replace(PAGE, aside_m=3.0, away_m=0.3)).visitor_at_deg is not None
    # Seen where it is said to be: the line of sight there leads to the visitor.
    assert engine.sight(PAGE, f.visitor_at_deg).leaving_deg == pytest.approx(f.visitor_deg, abs=1e-9)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"build": "door"}, "wide viewer"),
        ({"side": "above"}, "inside or outside"),
        ({"eye_mm": 9.9}, "10 to 100 mm"),
        ({"eye_mm": math.nan}, "10 to 100 mm"),
        ({"aside_m": 3.1}, "0 to 3 m"),
        ({"away_m": 0.2}, "0.3 to 2 m"),
    ],
)
def test_it_refuses_what_is_out_of_bounds(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("angle", [60.1, math.nan])
def test_it_refuses_a_line_of_sight_that_is_too_steep(angle):
    with pytest.raises(ValueError, match="60 degrees"):
        engine.sight(PAGE, angle)


def test_a_line_past_the_glass_is_blocked():
    assert not engine.sight(PAGE, 45.0).through and not engine.sight(outside(PAGE), 45.0).through


def test_the_checks_hold_and_say_what_their_words_say():
    by_key = {r.key: r for r in results("doorviewer")}
    assert list(by_key) == ["eyepiece", "foci", "shrink", "wide", "slim", "hole"]
    for r in by_key.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{by_key['eyepiece'].expected:.1f}" == "24.3" and f"{by_key['foci'].measured:.1f}" == "19.9"
    assert f"{by_key['shrink'].expected:.2f}" == "5.16" and f"{by_key['hole'].expected:.1f}" == "13.7"
    assert f"{by_key['wide'].measured:.0f} {by_key['slim'].measured:.0f}" == "173 175"
    f = doorviewer_figures(PAGE)
    assert f"{f.front_f_mm:.2f} {f.back_f_mm:.2f}" == "-4.71 24.32"
    assert [k for k, r in by_key.items() if r.derived] == ["shrink", "hole"]
