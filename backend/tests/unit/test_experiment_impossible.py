"""The triangle that cannot be: its engine against the geometry its page states.

Why three right angles make no triangle; that the body of three beams closes in the
picture from one line and nowhere else; that every face is drawn over the ones behind it,
checked ray by ray; that the cut shows edge on from the spot; and every figure the page's
texts name (CLAUDE.md: "the prose states only what a test asserts").
"""

from __future__ import annotations

import math
import random
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import impossible_figure as e
from staunlabor.domain.experiments import impossible_figures

#: The years, sizes and pages the texts name: the Illusions Index (Reutersvärd 1934, Gregory 1968, the sculpture
#: in Perth 13.5 m high) and Crossref's record of the Penroses' article (Br. J. Psychol. 49, 31-33, 1958).
REUTERSVARD, GREGORY, PENROSES, PERTH_M = 1934, 1968, 1958, 13.5


def _seen(**values: float) -> e.ImpossibleFigures:
    return impossible_figures(e.View(**values))


def _inside(p: e.Vec2, outline: tuple[e.Vec2, ...]) -> bool:
    """Whether a point lies in a flat outline, by counting crossings."""
    hit = False
    for a, b in zip(outline, (*outline[1:], outline[0]), strict=True):
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < a[0] + (p[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1]):
            hit = not hit
    return hit


def test_three_beams_at_right_angles_lead_away_and_not_round():
    beams = [tuple(b - a for a, b in zip(p, q, strict=True)) for p, q in pairwise(e.CORNERS)]
    assert [math.hypot(*b) for b in beams] == [1.0, 1.0, 1.0]
    for one, two in ((0, 1), (1, 2), (0, 2)):
        assert sum(x * y for x, y in zip(beams[one], beams[two], strict=True)) == 0
    # A triangle's three sides add up to nothing, these to the cube's diagonal; and 3 · 90 is not 180.
    assert [sum(b[k] for b in beams) for k in range(3)] == [1.0, 1.0, 1.0]
    assert 3 * 90 == 270 != 180
    assert f"{100 * _seen().apart_m:.0f}" == "173"
    assert _seen().apart_m > e.BEAM_M


def test_the_frame_is_square_and_the_triangle_stands_on_its_second_beam():
    for view in (e.View(), e.View(turn_deg=37, tilt_deg=-20)):
        axes = e.frame(view)
        for i in range(3):
            for j in range(3):
                assert sum(a * b for a, b in zip(axes[i], axes[j], strict=True)) == pytest.approx(
                    float(i == j), abs=1e-12
                )
    a, b, c, d = (e.project(e.View(), p) for p in e.CORNERS)
    assert a == pytest.approx((0, 0), abs=1e-12) and d == pytest.approx((0, 0), abs=1e-12)
    # The second beam lies level but for perspective, the closed corner above it.
    assert abs(b[1] - c[1]) < 0.01 and b[1] < -0.69 and b[0] == pytest.approx(-c[0], abs=0.01)


def test_the_gap_closes_on_one_line_only_and_grows_with_every_degree():
    for distance in (4.0, 17.0, 60.0):
        last = 0.0
        for tenth in range(1, 901):
            gap = e.gap_m(tenth / 10 * e.RAD, distance)
            assert gap > last
            last = gap
    for turn in range(-175, 180, 5):
        for tilt in range(-45, 46, 5):
            if (turn, tilt) != (0, 0):
                assert _seen(turn_deg=turn, tilt_deg=tilt).gap_m > 0.14


def test_the_gap_is_what_the_picture_shows():
    rng = random.Random(194)
    for _ in range(200):
        view = e.View(rng.uniform(-180, 180), rng.uniform(-45, 45), rng.uniform(6, 20), rng.uniform(4, 60))
        gap = math.dist(e.project(view, e.CORNERS[0]), e.project(view, e.CORNERS[3]))
        assert e.figures(view).gap_m == pytest.approx(gap, abs=1e-9)


def test_every_face_covers_what_is_behind_it():
    """The painter's order against single lines of sight: the last face drawn over a point is the nearest there."""
    rng = random.Random(1958)
    compared = 0
    for _ in range(250):
        view = e.View(rng.uniform(-180, 180), rng.uniform(-45, 45), rng.uniform(6, 20), rng.uniform(4, 60))
        right, up, to_eye = e.frame(view)
        eye = tuple(m + view.distance_m * u for m, u in zip(e.MIDDLE, to_eye, strict=True))
        solids = [face for block in e._blocks(view.thick_cm / 200) for face in block]
        drawn = e.scene(view)
        for _ in range(60):
            p = rng.choice(rng.choice(drawn).outline)
            p = (p[0] + rng.gauss(0, 0.05), p[1] + rng.gauss(0, 0.05))
            over = [f for f in drawn if _inside(p, f.outline)]
            if not over:
                continue
            ray = tuple(m + p[0] * r + p[1] * u - o for m, r, u, o in zip(e.MIDDLE, right, up, eye, strict=True))
            nearest, tone = math.inf, ""
            for name, normal, corners, _sides in solids:
                facing = sum(r * n for r, n in zip(ray, normal, strict=True))
                if facing >= 0:
                    continue
                share = sum((c - o) * n for c, o, n in zip(corners[0], eye, normal, strict=True)) / facing
                if share < nearest - 1e-9 and _inside(p, tuple(e.project(view, c) for c in corners)):
                    nearest, tone = share, name
            assert over[-1].tone == tone, (view, p)
            compared += 1
    assert compared > 5000


def test_the_cut_shows_edge_on_from_the_spot_and_plainly_from_elsewhere():
    def cut(view: e.View) -> float:
        area = 0.0
        for face in e.scene(view):
            if face.tone == "cut":
                ring = (*face.outline, face.outline[0])
                area += abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in pairwise(ring))) / 2
        return area

    # From sixty metres at the spot under a fiftieth of a beam's own section, 144 cm².
    assert cut(e.View()) < 0.02 * 0.12**2
    assert cut(e.View(turn_deg=-60, tilt_deg=30)) > 0.5 * 0.12**2


def test_the_pictures_first_beam_stands_before_the_third_at_the_closed_corner():
    """Just inside the closed corner's top the first beam shows, its two outer faces as the drawing has them."""
    drawn = e.scene(e.View())
    assert {f.tone for f in drawn} <= {"x", "y", "z", "cut"}
    assert [f.tone for f in drawn if _inside((-0.02, 0.03), f.outline)][-1] == "z"
    assert [f.tone for f in drawn if _inside((0.05, 0.03), f.outline)][-1] == "y"


def test_the_figures_of_the_page():
    here = _seen()
    assert here.gap_m == 0 and here.off_deg == 0
    assert f"{here.corner_deg:.1f}" == "60.5" and f"{100 * here.thicker:.1f}" == "2.9"
    assert f"{here.room_m:.1f}" == "4.2"
    assert f"{100 * _seen(turn_deg=1).gap_m:.1f}" == "3.0"
    assert f"{100 * _seen(turn_deg=10).gap_m:.0f}" == "30"
    assert f"{100 * _seen(turn_deg=90).gap_m:.0f}" == "173"
    near = _seen(distance_m=4)
    assert f"{100 * near.thicker:.0f}" == "55" and f"{100 * near.room_m:.0f}" == "26"
    # Four degrees off, the gap is a beam's thickness of 12 cm.
    assert f"{100 * _seen(turn_deg=4).gap_m:.0f}" == "12"
    # Far away the formula is √3·sin θ.
    assert e.gap_m(0.3, 1e6) == pytest.approx(math.sqrt(3) * math.sin(0.3), rel=1e-9)


def test_the_room_beside_the_line_is_where_the_gap_is_a_beams_thickness():
    for thick, distance in ((6, 4), (12, 60), (20, 9)):
        view = e.View(thick_cm=thick, distance_m=distance)
        theta = math.asin(e.room_m(view) / distance)
        assert e.gap_m(theta, distance) == pytest.approx(thick / 100, rel=1e-9)


def test_refuses_what_is_no_view():
    for change in ({"turn_deg": 181}, {"tilt_deg": -46}, {"thick_cm": 5}, {"distance_m": 3}, {"turn_deg": math.nan}):
        with pytest.raises(ValueError, match=r"is from .* to"):
            e.View(**change)


def test_the_six_checks_hold():
    found = results("impossible")
    assert [r.key for r in found] == ["diagonal", "corner", "behind", "ten", "near", "thicker"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True, True, True]
    by = {r.key: r for r in found}
    assert f"{by['diagonal'].expected:.1f}" == "173.2" and by["corner"].expected == 60
    assert f"{by['ten'].expected:.2f}" == "30.08" and f"{by['near'].expected:.1f}" == "103.9"
    assert f"{by['thicker'].expected:.1f}" == "55.3"
    # The words of the steps: the simple formula from near by, the two ends' distances, half the diagonal.
    simple = 100 * math.sqrt(3) * math.sin(_seen(turn_deg=30, tilt_deg=20, distance_m=4).off_deg * e.RAD)
    assert f"{simple:.1f}" == "100.7"
    assert (f"{4 + e.HALF_M:.3f}", f"{4 - e.HALF_M:.3f}", f"{e.HALF_M:.3f}") == ("4.866", "3.134", "0.866")
    assert f"{(4 + e.HALF_M) / (4 - e.HALF_M):.3f}" == "1.553"


def test_the_years_and_sizes_the_page_names():
    assert (REUTERSVARD, PENROSES, GREGORY, PERTH_M) == (1934, 1958, 1968, 13.5)
