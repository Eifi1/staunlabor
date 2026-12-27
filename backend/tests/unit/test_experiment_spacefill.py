"""Solids that fill space (``spacefill``): the seven solids, the rings round an edge, the blocks, and the walls, held against
closed forms and against what the pieces must do: lie side by side, share whole faces, and leave nothing over.

Every figure the page and its cards state is asserted here, with the engine's refusals and the check cases' words.
"""

from __future__ import annotations

import json
import math
from itertools import combinations, pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import spacefill as checks
from staunlabor.domain.experiments import space_filling as engine
from staunlabor.domain.experiments import spacefill_figures, spacefill_pieces, spacefill_walls

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/spacefill"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
FILLERS = [kit for kit, what in engine.KITS.items() if what.fills]
CRACKED = [kit for kit, what in engine.KITS.items() if not what.fills]
PHI = (1 + math.sqrt(5)) / 2


def _words(code: str) -> dict:
    return json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"]


def _full(kit: str, pull: float = 0.0, build: str = "ring") -> engine.Setup:
    return engine.Setup(kit, len(engine.KITS[kit].ring), pull, build)


def _faces(piece: engine.Piece) -> list[frozenset]:
    """A placed piece's faces, each as the set of its corners' places."""
    return [
        frozenset(tuple(round(x, 7) + 0.0 for x in piece.corners[n]) for n in face)
        for face in engine.SOLIDS[piece.solid].faces
    ]


def _centre(points) -> list[float]:
    return [sum(p[i] for p in points) / len(points) for i in range(3)]


def _det(a, b, c) -> float:
    return a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])


def _volume(points, faces) -> float:
    """From pyramids over the faces' triangles, their tip at 0; positive if the faces run counter-clockwise from outside."""
    return sum(_det(points[f[0]], points[f[i]], points[f[i + 1]]) / 6 for f in faces for i in range(1, len(f) - 1))


def test_the_solids_are_what_they_are_called():
    counted = {}
    for name, solid in engine.SOLIDS.items():
        edges = {frozenset((f[i - 1], f[i])) for f in solid.faces for i in range(len(f))}
        assert all(math.dist(*(solid.corners[n] for n in edge)) == pytest.approx(1) for edge in edges)
        assert len(solid.corners) - len(edges) + len(solid.faces) == 2
        counted[name] = (len(solid.corners), len(edges), sorted({len(f) for f in solid.faces}), len(solid.faces))
    assert counted == {
        "tetrahedron": (4, 6, [3], 4),
        "cube": (8, 12, [4], 6),
        "octahedron": (6, 12, [3], 8),
        "dodecahedron": (20, 30, [5], 12),
        "icosahedron": (12, 30, [3], 20),
        "rhombic": (14, 24, [4], 12),
        "truncated": (24, 36, [4, 6], 14),
    }
    sides = [len(face) for face in engine.SOLIDS["truncated"].faces]
    assert (sides.count(6), sides.count(4)) == (8, 6)


def test_the_angles_are_the_known_ones():
    known = {
        "tetrahedron": math.acos(1 / 3),
        "cube": math.pi / 2,
        "octahedron": math.acos(-1 / 3),
        "dodecahedron": 2 * math.atan(PHI),
        "icosahedron": math.acos(-math.sqrt(5) / 3),
        "rhombic": 2 * math.pi / 3,
    }
    for kit, angle in known.items():
        assert engine.dihedral_deg(*engine.KITS[kit].ring[0]) == pytest.approx(math.degrees(angle))
    assert engine.dihedral_deg("truncated", 6, 6) == pytest.approx(math.degrees(math.acos(-1 / 3)))
    assert engine.dihedral_deg("truncated", 6, 4) == pytest.approx(math.degrees(math.acos(-1 / math.sqrt(3))))
    assert round(engine.dihedral_deg("truncated", 4, 6), 2) == 125.26


def test_only_the_cube_among_the_regular_solids_leaves_nothing_open():
    left = {kit: round(spacefill_figures(_full(kit)).left_deg, 2) for kit in engine.KITS}
    cracks = {"tetrahedron": 7.36, "octahedron": 31.59, "dodecahedron": 10.30, "icosahedron": 83.62}
    assert left == {**dict.fromkeys(FILLERS, 0.0), **cracks}
    assert round(spacefill_figures(engine.Setup()).filled_deg, 2) == 352.64
    assert 7 < spacefill_figures(engine.Setup()).left_deg < 7.5
    for kit in CRACKED:
        shown = spacefill_figures(_full(kit))
        # One more does not fit; and at an edge on a neighbour's face, with 180° open, no number of them comes out either.
        assert 0 < shown.left_deg < shown.next_deg
        for turn in (180, 360):
            over = turn % shown.next_deg
            assert min(over, shown.next_deg - over) > 1


def test_a_ring_not_yet_full_has_room_for_the_next():
    for kit, what in engine.KITS.items():
        for count in range(1, len(what.ring)):
            shown = spacefill_figures(engine.Setup(kit, count))
            assert shown.left_deg >= shown.next_deg - 1e-9
            assert shown.filled_deg + shown.left_deg == pytest.approx(360)
            assert shown.fits == len(what.ring)


@pytest.mark.parametrize("kit", engine.KITS)
def test_every_piece_stands_on_the_edge_within_its_own_angle(kit):
    for piece in spacefill_pieces(_full(kit)):
        places = {tuple(round(x, 9) + 0.0 for x in corner) for corner in piece.corners}
        assert {(0.0, 0.0, 0.5), (0.0, 0.0, -0.5)} <= places
        wide = piece.to_deg - piece.from_deg
        turns = []
        for x, y, _ in piece.corners:
            if math.hypot(x, y) > 1e-9:
                turn = (math.degrees(math.atan2(y, x)) - piece.from_deg + 1e-6) % 360 - 1e-6
                assert -1e-6 <= turn <= wide + 1e-6
                turns.append(turn)
        assert (min(turns), max(turns)) == pytest.approx((0, wide), abs=1e-6)
        solid = engine.SOLIDS[piece.solid]
        assert _volume(piece.corners, solid.faces) == pytest.approx(_volume(solid.corners, solid.faces))


@pytest.mark.parametrize("kit", engine.KITS)
def test_neighbours_in_the_ring_share_a_whole_face_and_the_ring_closes_only_for_a_filler(kit):
    ring = [set(_faces(piece)) for piece in spacefill_pieces(_full(kit))]
    assert all(len(one & other) == 1 for one, other in pairwise(ring))
    # As many shared faces as pieces if the last meets the first, one fewer if a crack is between them.
    shared = sum(len(one & other) for one, other in combinations(ring, 2))
    assert shared == len(ring) - (0 if kit in FILLERS else 1)


@pytest.mark.parametrize("kit", FILLERS)
def test_in_a_block_every_face_of_the_middle_piece_has_its_neighbour(kit):
    middle, *others = spacefill_pieces(_full(kit, build="block"))
    faces = _faces(middle)
    assert len(others) == len(faces) == {"cube": 6, "rhombic": 12, "truncated": 14, "mixed": 8}[kit]
    for face, other in zip(faces, others, strict=True):
        assert face in _faces(other)
        solid = engine.SOLIDS[other.solid]
        assert _volume(other.corners, solid.faces) == pytest.approx(_volume(solid.corners, solid.faces))


@pytest.mark.parametrize("kit", ["cube", "rhombic", "truncated"])
def test_the_shifts_through_the_faces_give_each_copy_just_its_own_volume_of_space(kit):
    middle, *others = spacefill_pieces(_full(kit, build="block"))
    shifts = [_centre(other.corners) for other in others]
    assert all(
        math.dist(a, [b[i] + shift[i] for i in range(3)]) < 1e-9
        for other, shift in zip(others, shifts, strict=True)
        for a, b in zip(other.corners, middle.corners, strict=True)
    )
    boxes = [abs(_det(*three)) for three in combinations(shifts, 3)]
    smallest = min(box for box in boxes if box > 1e-9)
    assert smallest == pytest.approx(_volume(middle.corners, engine.SOLIDS[kit].faces))


def test_two_tetrahedra_and_one_octahedron_make_a_slanted_box():
    tetra, octa = (_volume(engine.SOLIDS[n].corners, engine.SOLIDS[n].faces) for n in ("tetrahedron", "octahedron"))
    assert octa == pytest.approx(4 * tetra)
    # The box over a tetrahedron's three edges from one corner has six times its volume.
    assert 2 * tetra + octa == pytest.approx(6 * tetra)


def test_pulling_moves_every_piece_by_as_much_and_turns_none():
    for setup in (
        _full("tetrahedron"),
        _full("truncated"),
        _full("mixed", build="block"),
        _full("cube", build="block"),
    ):
        still = spacefill_pieces(setup)
        pulled = spacefill_pieces(engine.Setup(setup.kit, setup.count, 0.6, setup.build))
        for before, after in zip(still, pulled, strict=True):
            size = 0.6 if any(before.away) else 0.0
            assert math.hypot(*before.away) == pytest.approx(1 if any(before.away) else 0)
            for a, b in zip(before.corners, after.corners, strict=True):
                assert math.dist(a, b) == pytest.approx(size)


def test_the_walls_are_the_ones_the_page_states():
    walls = dict(spacefill_walls())
    stated = {"cube": 6.0, "rhombic": 5.345, "truncated": 5.315, "kelvin": 5.306, "weaire": 5.288, "ball": 4.836}
    assert {name: round(size, 3) for name, size in walls.items()} == stated
    assert list(walls.values()) == sorted(walls.values(), reverse=True)
    # The curving saves just under 0.2 %, the other foam another 0.3 %.
    assert 0.0015 < 1 - walls["kelvin"] / walls["truncated"] < 0.002
    assert round(100 * (1 - walls["weaire"] / walls["kelvin"]), 1) == 0.3
    icosahedron = spacefill_figures(_full("icosahedron")).surface
    assert round(icosahedron, 3) == 5.148
    assert icosahedron < walls["weaire"]
    assert spacefill_figures(_full("mixed")).surface is None


def test_the_best_packing_of_tetrahedra_found_fills_the_share_the_page_states():
    # Chen, Engel and Glotzer, arXiv:1001.0586: "density phi = 4000/4671 = 0.856347...".
    assert round(100 * 4000 / 4671, 2) == 85.63


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"kit": "ball"}, "no such kit"),
        ({"count": 0}, "1 to 5 pieces"),
        ({"count": 6}, "1 to 5 pieces"),
        ({"count": 2.5}, "1 to 5 pieces"),
        ({"kit": "cube", "count": 5}, "1 to 4 pieces"),
        ({"pull": 0.7}, "0 to 0.6 edges"),
        ({"pull": math.nan}, "0 to 0.6 edges"),
        ({"build": "tower"}, "a ring or a block"),
        ({"build": "block"}, "only solids that fill space"),
    ],
)
def test_the_engine_refuses_what_the_page_cannot_set(change, message):
    with pytest.raises(ValueError, match=message):
        engine.Setup(**change)


def test_a_solid_has_no_angle_between_faces_it_does_not_have():
    with pytest.raises(ValueError, match="no such edge"):
        engine.dihedral_deg("truncated", 4, 4)


def test_the_check_cases_hold(monkeypatch):
    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"spacefill": checks.CASES})
    found = {r.key: r for r in results("spacefill")}
    assert list(found) == ["tetrahedra", "dodecahedra", "mixed", "truncated", "rhombic", "least"]
    assert all(r.deviation <= case.tolerance for r, case in zip(found.values(), checks.CASES, strict=True))
    expected = [found[key].expected for key in found]
    assert expected == pytest.approx([0.020433, 10.3048465, 360, 360, 5.345, 5.3147397])
    for case in checks.CASES:
        engine.Setup(**case.setting)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_figures(code):
    words = _words(code)
    page, cases = words["spacefill"], words["checks"]["cases"]["spacefill"]
    number = (lambda text: text) if code in ("de-CH", "en", "zh") else (lambda text: text.replace(".", ","))

    def states(text: str, *values: str) -> None:
        for value in values:
            assert number(value) in text

    states(page["model"]["angle"], "90°", "70.53°")
    states(page["model"]["crack"], "352.64°", "7.36°", "10.30°", "31.59°", "83.62°")
    states(page["model"]["mixed"], "70.53°", "109.47°")
    states(page["model"]["truncated"], "109.47°", "125.26°", "360°")
    states(page["computed"]["surface"], "6", "5.315")
    states(page["computed"]["foams"], "5.148")
    states(page["view_walls"], "6", "5.345", "5.315", "5.306", "5.288", "4.836")
    states(page["sweet"]["aristotle"], "85.63", "15" if code not in ("es", "fr", "it") else "XV")
    states(page["sweet"]["foam"], "1887", "0.2")
    states(page["sweet"]["weaire"], "1993", "12", "14", "0.3", "2026")
    states(cases["tetrahedra"]["why"], "0.020433")
    states(cases["dodecahedra"]["why"], "10.305°")
    states(cases["rhombic"]["why"], "5.345")
    states(cases["least"]["why"], "5.315")
    assert set(cases) == {case.key for case in checks.CASES}
    assert all(("step" in cases[case.key]) == case.derived for case in checks.CASES)
    assert set(page["play"]["kits"]) == set(engine.KITS)
    assert set(page["walls"]) == {name for name, _ in spacefill_walls()} | {"axis", "caption"}
