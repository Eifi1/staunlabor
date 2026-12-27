"""Corners minus edges plus faces (``eulersolid``): the solids cut and built upon are held to be closed, true bodies, and what is
counted on them against the formulas and the sources.

Every figure the page and its cards state is asserted here, with the engine's refusals and the check cases' words.
"""

from __future__ import annotations

import json
import math
from collections import Counter
from fractions import Fraction
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import eulersolid as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import euler_polyhedron as engine
from staunlabor.domain.experiments import eulersolid_body, eulersolid_figures, eulersolid_shares

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
REGULAR = {
    "tetrahedron": (3, 3),
    "cube": (4, 3),
    "octahedron": (3, 4),
    "dodecahedron": (5, 3),
    "icosahedron": (3, 5),
}
EVERY = [
    engine.Setup(solid, cuts, roofs)
    for solid, (corners, faces) in engine.MOST.items()
    for cuts in range(corners + 1)
    for roofs in range(0, faces + 1, 3)
]
FOOTBALL = engine.Setup("icosahedron", 12)
DOME = engine.Setup("dodecahedron", 0, 12)


def _less(a, b):
    return [x - y for x, y in zip(a, b, strict=True)]


def _cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def _dot(a, b):
    return sum(x * y for x, y in zip(a, b, strict=True))


def _volume(shape: engine.Body) -> float:
    total = 0.0
    for face in shape.faces:
        first, *rest = (shape.corners[n] for n in face.ring)
        total += sum(_dot(first, _cross(b, c)) / 6 for b, c in pairwise(rest))
    return total


def _counts(s: engine.Setup) -> tuple[int, int, int]:
    shown = eulersolid_figures(s)
    return shown.corners, shown.edges, shown.faces


def _face_sizes(s: engine.Setup) -> Counter:
    return Counter(len(face.ring) for face in eulersolid_body(s).faces)


def test_the_whole_solids_have_the_known_counts():
    assert {solid: _counts(engine.Setup(solid, 0)) for solid in engine.MOST} == {
        "tetrahedron": (4, 6, 4),
        "cube": (8, 12, 6),
        "octahedron": (6, 12, 8),
        "dodecahedron": (20, 30, 12),
        "icosahedron": (12, 30, 20),
        "ring": (16, 32, 16),
    }


def test_whatever_is_cut_and_built_the_balance_stays():
    for s in EVERY:
        shown = eulersolid_figures(s)
        assert shown.balance == shown.corners - shown.edges + shown.faces == (0 if s.solid == "ring" else 2), s


def test_a_cut_and_a_roof_add_what_the_page_says():
    before = _counts(engine.Setup("cube", 0))
    assert tuple(b - a for a, b in zip(before, _counts(engine.Setup("cube", 1)), strict=True)) == (2, 3, 1)
    for solid, (n, q) in REGULAR.items():
        whole = _counts(engine.Setup(solid, 0))
        cut, roof = _counts(engine.Setup(solid, 1)), _counts(engine.Setup(solid, 0, 1))
        assert tuple(b - a for a, b in zip(whole, cut, strict=True)) == (q - 1, q, 1)
        assert tuple(b - a for a, b in zip(whole, roof, strict=True)) == (1, n, n - 1)


@pytest.mark.parametrize("s", EVERY[::3], ids=str)
def test_every_body_is_closed_and_its_faces_are_flat_and_look_outwards(s):
    shape = eulersolid_body(s)
    # Every edge is run through once each way: closed, and all faces turned the same.
    ways = Counter((face.ring[n - 1], face.ring[n]) for face in shape.faces for n in range(len(face.ring)))
    assert set(ways.values()) == {1}
    assert all((b, a) in ways for a, b in ways)
    for face in shape.faces:
        first, *rest = (shape.corners[n] for n in face.ring)
        fan = [_cross(_less(b, first), _less(c, first)) for b, c in pairwise(rest)]
        out = [sum(parts) for parts in zip(*fan, strict=True)]
        assert math.hypot(*out) > 1e-3
        assert all(abs(_dot(out, _less(corner, first))) < 1e-9 for corner in rest)
        if s.solid != "ring":
            # No corner stands out over a face: the solid is convex, and what looks away is hidden.
            used = {n for other in shape.faces for n in other.ring}
            assert all(_dot(out, _less(shape.corners[n], first)) < 1e-9 for n in used)
    assert _volume(shape) > 0


def test_a_cut_takes_away_and_a_roof_adds():
    for solid in engine.MOST:
        whole = _volume(eulersolid_body(engine.Setup(solid, 0)))
        assert _volume(eulersolid_body(engine.Setup(solid, 1))) < whole
        assert _volume(eulersolid_body(engine.Setup(solid, 0, 1))) > whole


def test_the_ring_has_a_hole_and_four_faces_above_and_below():
    shape = eulersolid_body(engine.Setup("ring", 0))
    outer, inner, high = engine.RING
    assert _volume(shape) == pytest.approx((4 * outer**2 - 4 * inner**2) * 2 * high)
    level = [{shape.corners[n][2] for n in face.ring} for face in shape.faces]
    assert (level.count({high}), level.count({-high})) == (4, 4)
    assert sum(face.inside for face in shape.faces) == 4


def test_the_icosahedron_with_its_corners_cut_is_the_football():
    shown = eulersolid_figures(FOOTBALL)
    assert (shown.corners, shown.edges, shown.faces) == (60, 90, 32)
    assert (shown.pentagons, shown.hexagons, shown.kind) == (12, 20, "ball")
    shape = eulersolid_body(FOOTBALL)
    sides = {
        round(math.dist(shape.corners[face.ring[n - 1]], shape.corners[face.ring[n]]), 9)
        for face in shape.faces
        for n in range(len(face.ring))
    }
    assert sides == {round(1 / 3, 9)}
    # Equal sides and all corners equally far out: every face is regular.
    used = {n for face in shape.faces for n in face.ring}
    assert len({round(math.hypot(*shape.corners[n]), 9) for n in used}) == 1


def test_the_depth_of_the_cut_does_not_change_the_count(monkeypatch):
    counted = _counts(FOOTBALL)
    for depth in (0.05, 0.2, 0.45):
        monkeypatch.setattr(engine, "CUT_AT", depth)
        assert _counts(FOOTBALL) == counted


def test_the_dome_has_twelve_corners_with_five_triangles_and_twenty_with_six():
    shown = eulersolid_figures(DOME)
    assert (shown.fives, shown.sixes, shown.corners, shown.kind) == (12, 20, 32, "dome")
    assert set(_face_sizes(DOME)) == {3}


def test_each_kind_is_only_where_the_page_says_it():
    kinds = {kind: [s for s in EVERY if eulersolid_figures(s).kind == kind] for kind in ("ball", "dome", "ring")}
    assert kinds["ball"] == [engine.Setup("dodecahedron", 0), FOOTBALL]
    # A corner cut where three of the dodecahedron's faces meet leaves a dome; its twelve corners with five stay, as they must.
    assert DOME in kinds["dome"]
    assert {(s.solid, s.roofs, eulersolid_figures(s).fives) for s in kinds["dome"]} == {("dodecahedron", 12, 12)}
    assert {s.solid for s in kinds["ring"]} == {"ring"}


def test_the_shares_make_two_with_four_triangles_six_squares_or_twelve_pentagons():
    found = {one.corners: one for one in eulersolid_shares()}
    assert {n: one.needed for n, one in found.items()} == {3: 4, 4: 6, 5: 12, 6: None, 7: None}
    assert [Fraction(found[n].sixths, 6) for n in found] == [
        Fraction(1, 2),
        Fraction(1, 3),
        Fraction(1, 6),
        0,
        Fraction(-1, 6),
    ]
    for n, one in found.items():
        assert Fraction(n, 3) - Fraction(n, 2) + 1 == Fraction(one.sixths, 6)
    # The solids on which three faces meet at every corner bear it out, whole and with the corners cut off.
    for solid, n in (("tetrahedron", 3), ("cube", 4), ("dodecahedron", 5)):
        assert _face_sizes(engine.Setup(solid, 0)) == {n: found[n].needed}
    for solid, n in (("tetrahedron", 3), ("octahedron", 4), ("icosahedron", 5)):
        assert _face_sizes(engine.Setup(solid, engine.MOST[solid][0]))[n] == found[n].needed


def test_only_five_pairs_leave_more_than_a_half():
    pairs = {(n, q) for n in range(3, 60) for q in range(3, 60) if Fraction(1, n) + Fraction(1, q) > Fraction(1, 2)}
    assert pairs == set(REGULAR.values())
    for solid, (n, q) in REGULAR.items():
        edges = 1 / (Fraction(1, n) + Fraction(1, q) - Fraction(1, 2))
        assert _counts(engine.Setup(solid, 0)) == (2 * edges / q, edges, 2 * edges / n)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"solid": "ball"}, "no such solid"),
        ({"cuts": -1}, "0 to 8 corners"),
        ({"cuts": 9}, "0 to 8 corners"),
        ({"cuts": 1.5}, "0 to 8 corners"),
        ({"roofs": 7}, "0 to 6 roofs"),
        ({"roofs": 0.5}, "0 to 6 roofs"),
        ({"solid": "ring", "cuts": 9}, "0 to 8 corners"),
    ],
)
def test_the_engine_refuses_what_the_page_cannot_set(change, message):
    with pytest.raises(ValueError, match=message):
        engine.Setup(**change)


def test_the_check_cases_hold(monkeypatch):
    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"eulersolid": checks.CASES})
    found = {r.key: r for r in results("eulersolid")}
    assert {key: r.expected for key, r in found.items()} == pytest.approx(
        {"convex": 2, "ring": 0, "corners": 60, "pentagons": 12, "dome": 12, "regular": 30}
    )
    assert all(r.deviation <= case.tolerance for r, case in zip(found.values(), checks.CASES, strict=True))
    for case in checks.CASES:
        engine.Setup(**case.setting)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_figures(code):
    text = (LOCALES / "exhibits/eulersolid" / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]
    page, cases = words["eulersolid"], words["checks"]["cases"]["eulersolid"]

    def states(line: str, *values: int) -> None:
        for value in values:
            assert str(value) in line

    states(page["at"]["count"], 8, 12, 6, 2, 4)
    # Cauchy's year as Wikipedia, "Euler characteristic", has it; the last triangle: 3 − 3 + 1 and the face taken away.
    states(page["model"]["why"], 1811, 3, 1, 2)
    # Wikipedia, "Euler characteristic" (any number of hexagons but one) and "Fullerene" (60 atoms).
    states(page["sweet"]["hexagons"], 20, 60)
    states(page["sweet"]["dome"], 12, 20)
    # Wikipedia, "Adidas Telstar"; the unlimited other patterns: arXiv:math/0606193.
    states(page["sweet"]["balls"], 12, 20, 1970)
    # Wikipedia, "Euler characteristic".
    states(page["sweet"]["history"], 1537, 1758)
    for key, value in {"convex": 2, "ring": 0, "corners": 60, "pentagons": 12, "dome": 12, "regular": 30}.items():
        states(cases[key]["why"], value)
    states(cases["convex"]["setting"], 7, 5)
    states(cases["regular"]["step"], 3, 5, 30)
    assert set(cases) == {case.key for case in checks.CASES}
    assert all(("step" in cases[case.key]) == case.derived for case in checks.CASES)
    assert set(page["play"]["solids"]) == set(engine.MOST)
    assert set(page["play"]["status"]) == {"sum", "solid", "ring", "ball", "dome"}
    card = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["exhibits"]["eulersolid"]
    states(card["summary"], 2, 0)
