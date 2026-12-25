"""The sofa round the corner (``sofa``): the four shapes get round, a sofa with too small a hole does not, and their areas.

Every figure the page and its cards state is asserted here, with the engine's refusals and the check cases' words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import sofa as checks
from staunlabor.domain.experiments import moving_sofa as engine
from staunlabor.domain.experiments import sofa_figures, sofa_outline, sofa_pose

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
BEST = engine.Setup("handset", 1.0, 4 / math.pi, 2 / math.pi)
GERVER = engine.Setup("gerver")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/sofa"
#: What the page tells: "In 1968, John Hammersley stated a lower bound"; "In 1992, Joseph L. Gerver"; "capping the sofa constant at
#: 2.37", Kallus and Romik 2018; "In November 2024, Jineon Baek posted a 119-page arXiv preprint"; "In December 2026, Jerry
#: Anunrojwong published a preprint" (Wikipedia, "Moving sofa problem"); "3 straight line segments and 15 distinct curved segments"
#: (Romik, arXiv:1606.08111, sect. 1.1).
CAP_SQUARES = 2.37
PROOF_PAGES = 119
STRAIGHT, CURVED = 3, 15


def _text(code: str = "de-CH") -> dict:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))
    return words["experiments"]["sofa"]


def _worst(s: engine.Setup) -> tuple[float, float]:
    """How far the sofa reaches through the outer walls and past the inner corner on its whole way, in corridor widths."""
    outer = inner = -math.inf
    points = sofa_outline(s, 40)
    for step in range(501):
        at = sofa_pose(s, step / 500)
        t = math.radians(at.turn_deg)
        for x, y in points:
            u, v = x - at.corner_x, y - at.corner_y
            along = u * math.cos(t) + v * math.sin(t) + at.slide_x
            across = v * math.cos(t) - u * math.sin(t) + at.slide_y
            outer = max(outer, along - 1, across - 1)
            inner = max(inner, min(-along, -across))
    return outer, inner


@pytest.mark.parametrize("shape", engine.SHAPES)
def test_every_shape_gets_round_and_touches_the_walls(shape):
    outer, inner = _worst(replace(PAGE, shape=shape))
    assert outer == pytest.approx(0, abs=1e-12)
    assert inner == pytest.approx(0, abs=1e-12)
    assert sofa_figures(replace(PAGE, shape=shape)).passes


def test_the_way_begins_in_the_first_arm_and_ends_in_the_second():
    for shape in engine.SHAPES:
        s = replace(PAGE, shape=shape)
        first, last = sofa_pose(s, 0.0), sofa_pose(s, 1.0)
        assert first.turn_deg == 0 and last.turn_deg == (0 if shape == "square" else 90)
        assert first.slide_x < 0 and first.slide_y == 0
        assert last.slide_x == 0 and last.slide_y < 0
        # No jump: a thousandth of the way moves the sofa by less than a hundredth of the width.
        for step in range(1000):
            a, b = sofa_pose(s, step / 1000), sofa_pose(s, (step + 1) / 1000)
            assert math.hypot(b.corner_x - a.corner_x, b.corner_y - a.corner_y) < 0.01
            assert abs(b.slide_x - a.slide_x) + abs(b.slide_y - a.slide_y) < 0.01


def test_the_areas_the_page_states():
    areas = {s: sofa_figures(replace(PAGE, shape=s)).area_m2 for s in ("square", "halfdisc", "gerver")}
    assert areas["square"] == pytest.approx(1)
    assert f"{areas['halfdisc']:.2f}" == "1.57"
    assert (f"{areas['gerver']:.2f}", f"{areas['gerver']:.4f}") == ("2.22", "2.2195")
    best = sofa_figures(BEST).squares
    assert f"{best:.4f}" == "2.2074"
    assert areas["gerver"] > 2 * areas["square"]
    assert 0.005 < areas["gerver"] / best - 1 < 0.006
    assert areas["gerver"] < CAP_SQUARES
    assert sofa_figures(PAGE).area_m2 == pytest.approx(math.pi / 2 + 0.8 - math.pi * 0.4**2 / 2, rel=1e-7)


def test_the_best_round_hole_is_two_over_pi():
    def seat(hole: float) -> float:
        return sofa_figures(replace(PAGE, middle=2 * hole, hole=hole)).squares

    holes = [i / 1000 for i in range(951)]
    assert max(holes, key=seat) == pytest.approx(2 / math.pi, abs=0.001)
    assert f"{2 / math.pi:.2f}" == "0.64"
    # A little more radius: twice as much middle piece, π·r times as much hole.
    for hole in (0.3, 2 / math.pi, 0.9):
        slope = (seat(hole + 1e-4) - seat(hole - 1e-4)) / 2e-4
        assert slope == pytest.approx(2 - math.pi * hole, abs=1e-4)


def test_a_hole_smaller_than_half_the_middle_piece_stops_the_sofa():
    small = replace(PAGE, middle=1.0, hole=0.3)
    f = sofa_figures(small)
    assert not f.passes and f.cut_m == pytest.approx(0.2)
    # The corner's deepest place against the hole's rim, measured on the way.
    deepest = max(math.hypot(p.corner_x + 0.5, p.corner_y) for p in (sofa_pose(small, i / 100) for i in range(101)))
    assert deepest - 0.3 == pytest.approx(f.cut_m)
    assert f.area_m2 > sofa_figures(GERVER).area_m2
    assert sofa_figures(replace(small, hole=0.5)).passes and sofa_figures(replace(small, hole=0.6)).passes
    # Any other place of the corner that keeps the walls outside lies deeper: the round ends forbid less.
    for turn in range(5, 90, 5):
        t = math.radians(turn)
        reach = [
            max(x * c + y * d for x, y in sofa_outline(small, 400))
            for c, d in ((math.cos(t), math.sin(t)), (-math.sin(t), math.cos(t)))
        ]
        along, across = reach[0] - 1, reach[1] - 1
        nearest = (along * math.cos(t) - across * math.sin(t), along * math.sin(t) + across * math.cos(t))
        assert nearest == pytest.approx(engine.corner(small, turn), abs=1e-5)


def test_the_corner_goes_round_its_half_circle_twice_as_fast():
    for turn in (0.0, 15.0, 45.0, 80.0, 90.0):
        x, y = engine.corner(PAGE, turn)
        assert (x + 0.4, y) == pytest.approx(
            (0.4 * math.cos(math.radians(2 * turn)), 0.4 * math.sin(math.radians(2 * turn)))
        )


def test_gervers_numbers_solve_gervers_equations():
    """Romik's eqs. 1 to 4, linear in A and B: two of them give A and B, the other two must then hold."""
    phi, theta, half = engine.PHI, engine.THETA, math.pi / 2
    c, s, ct, st = math.cos(phi), math.sin(phi), math.cos(theta), math.sin(theta)
    # Eq. 1: A·a1 + B·b1 = e1; eq. 3: A·a3 + B·b3 = e3.
    a1, b1, e1 = ct - c, -2 * s, -((theta - phi - 1) * ct - st + c + s)
    a3, b3, e3 = c, -s, s + 0.5 - 0.5 * c
    det = a1 * b3 - a3 * b1
    big, small = (e1 * b3 - e3 * b1) / det, (a1 * e3 - a3 * e1) / det
    assert big * (3 * st + s) - 2 * small * c + 3 * (theta - phi - 1) * st + 3 * ct - s + c == pytest.approx(
        0, abs=1e-9
    )
    gap = theta - phi
    assert (big + half - phi - theta) - (small - gap / 2 * (1 + big) - gap**2 / 4) == pytest.approx(0, abs=1e-9)


def test_gervers_outline_is_closed_and_even_on_both_sides():
    points = sofa_outline(GERVER, 50)
    steps = [math.dist(a, b) for a, b in zip(points, points[1:] + points[:1], strict=True)]
    straight = [step for step in steps if step > 0.1]
    assert len(straight) == STRAIGHT
    # The outer wall's touching point rests in one of its five phases: four curves at each end, two at each foot, three at the hole.
    assert CURVED == 2 * 4 + 2 * 2 + 3
    middle = (max(x for x, _ in points) + min(x for x, _ in points)) / 2
    for x, y in points:
        assert min(math.dist((2 * middle - x, y), p) for p in points) < 1e-9
        assert -1e-12 <= y <= 1 + 1e-12


def test_the_length_and_the_thickness_at_the_middle():
    f = sofa_figures(replace(BEST, width_m=2.0))
    assert f.length_m == pytest.approx(2 * (2 + 4 / math.pi))
    assert f.neck_m == pytest.approx(2 * (1 - 2 / math.pi))
    g = sofa_figures(GERVER)
    assert (f"{g.length_m:.2f}", f"{100 * g.neck_m:.1f}") == ("3.23", "33.6")
    assert sofa_figures(replace(GERVER, width_m=0.8)).area_m2 == pytest.approx(0.64 * g.area_m2)


def test_what_the_engine_refuses():
    for change, words in (
        ({"shape": "bed"}, "a square, a half disc, a handset or Gerver's"),
        ({"width_m": 0.5}, "0.6 to 2 m"),
        ({"middle": 2.0}, "0 to 1.9 corridor widths"),
        ({"hole": math.nan}, "0 to 0.95 corridor widths"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="from 0 to 1"):
        sofa_pose(PAGE, 1.1)
    with pytest.raises(ValueError, match="0 to 90 degrees"):
        engine.corner(PAGE, -1)


def test_the_page_says_what_the_engine_and_the_sources_say():
    words = _text()
    assert "2.22 m²" in words["sweet"]["answer"] and "1.57 m²" in words["model"]["half"]
    assert "0.64" in words["model"]["best"] and "0.64" in words["view_trick"]
    assert "2.2074" in words["computed"]["largest"]
    assert "1968" in words["model"]["handset"] and "2016" in words["computed"]["gerver"]
    assert (
        f"{STRAIGHT} geraden und {CURVED} gebogenen" in words["sweet"]["gerver"] and "1992" in words["sweet"]["gerver"]
    )
    for told in (f"{CAP_SQUARES}", f"{PROOF_PAGES} Seiten", "2018", "November 2024", "Dezember 2026"):
        assert told in words["sweet"]["proof"]


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("sofa")}
    assert list(checked) == ["half", "family", "largest", "gerver", "stuck", "narrow"]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert {key: f"{r.measured:.3f}" for key, r in checked.items()} == {
        "half": "1.571",
        "family": "2.178",
        "largest": "2.207",
        "gerver": "2.220",
        "stuck": "0.200",
        "narrow": "1.421",
    }
    assert (
        f"{checked['narrow'].measured:.2f}" == "1.42"
        and 1 - checked["narrow"].measured / checked["gerver"].measured > 1 / 3
    )
    assert f"{sofa_figures(replace(PAGE, middle=1.0, hole=0.3)).area_m2:.2f}" == "2.43"


def test_the_sources_have_the_figures_the_cases_take_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "2.21953166" in said["gerver"] and "2.2074" in said["largest"]
    assert "half-disk of unit radius" in said["half"] and "square of the ratio" in said["narrow"]
