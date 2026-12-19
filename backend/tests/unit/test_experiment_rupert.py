"""The cube through the cube's engine against the geometry its page states.

Every figure in the page's catalogue sentences is asserted here: the five solids'
corners, edges and faces; looking straight at a face, a copy turned 45° that
fits only to 0.707 and, turned back, exactly, with no rim; along the diagonal a
regular hexagon of side √(2/3) = 0.816 and Wallis's square 1.0353, 3.5 % larger,
its rim 2.4 % of the edge; Nieuwland's tunnel along (2, 2, 1)/3, tilted 70.5°,
15.8° off the diagonal, a cube 1.0607 as large, 6 % larger, its rim 3.8 %; the
copy turned in space by 45°, 69.7° and 82.1°; the published passages, 1.0145,
1.0606, 1.0108 and 1.0108, the tetrahedron's with its shift; the cube's map,
more than 1 wherever the tunnel is not parallel to a face, at least 1.0006 on
its 3° grid, at most 1.0606; the largest copy against a halving of its own and
the best turn against a fine scan; the copy as the solid turned; the tunnel's
edges inside the solid; the refusals; and the checks' figures held to their
words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rupert, rupert_figures

pytestmark = pytest.mark.unit

START = rupert.Passage()
#: Passages the brute-force tests go through: the start, a tilt, Wallis's and
#: Nieuwland's tunnels, the copy aslant, every published passage.
SOME = (
    START,
    rupert.Passage(phi_deg=30.0),
    rupert.wallis(),
    rupert.nieuwland(),
    rupert.Passage(theta_deg=17.0, phi_deg=63.0, copy_theta_deg=200.0, copy_phi_deg=33.0, turn_deg=-75.0),
    *(rupert.published(s) for s in rupert.SOLIDS),
)


def _sub(a: tuple[float, ...], b: tuple[float, ...]) -> tuple[float, ...]:
    return tuple(x - y for x, y in zip(a, b, strict=True))


def _cross3(a: tuple[float, ...], b: tuple[float, ...]) -> tuple[float, float, float]:
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _inside(point: tuple[float, float], outline: tuple[tuple[float, float], ...]) -> bool:
    """Strictly left of every side of the anticlockwise outline."""
    for k, a in enumerate(outline):
        b = outline[(k + 1) % len(outline)]
        if (b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0]) <= 0:
            return False
    return True


def _halved(p: rupert.Passage) -> float:
    """The largest copy at the passage's turn by halving: every corner of the
    scaled, turned, shifted copy strictly inside the solid's shadow."""
    outer = rupert.shadow(p.solid, p.theta_deg, p.phi_deg)
    seen = rupert.shadow(p.solid, p.copy_theta_deg, p.copy_phi_deg)
    a = math.radians(p.turn_deg)
    lo, hi = 0.0, 3.0
    for _ in range(80):
        mid = (lo + hi) / 2
        corners = [
            (
                mid * (math.cos(a) * x - math.sin(a) * y) + p.shift_x,
                mid * (math.sin(a) * x + math.cos(a) * y) + p.shift_y,
            )
            for x, y in seen
        ]
        lo, hi = (mid, hi) if all(_inside(c, outer) for c in corners) else (lo, mid)
    return lo


def test_the_five_solids_have_their_corners_edges_and_faces():
    counts = {s: (len(rupert.vertices(s)), len(rupert.edges(s)), len(rupert.faces(s))) for s in rupert.SOLIDS}
    assert counts == {
        "cube": (8, 12, 6),
        "tetrahedron": (4, 6, 4),
        "octahedron": (6, 12, 8),
        "dodecahedron": (20, 30, 12),
        "icosahedron": (12, 30, 20),
    }
    touching = {"cube": 4, "tetrahedron": 3, "octahedron": 3, "dodecahedron": 5, "icosahedron": 3}
    for s in rupert.SOLIDS:
        v, e, f = counts[s]
        assert v - e + f == 2, s
        corners = rupert.vertices(s)
        radius = math.sqrt(sum(x * x for x in corners[0]))
        assert all(math.isclose(math.sqrt(sum(x * x for x in p)), radius, rel_tol=1e-15) for p in corners), s
        for n, h in rupert.faces(s):
            on = [p for p in corners if math.isclose(sum(a * b for a, b in zip(n, p, strict=True)), h, rel_tol=1e-12)]
            assert len(on) == touching[s], s
            assert all(sum(a * b for a, b in zip(n, p, strict=True)) <= h + 1e-12 for p in corners), s
    assert rupert.edge_length("cube") == 2.0 and rupert.edge_length("icosahedron") == 2.0
    assert rupert.edge_length("tetrahedron") == pytest.approx(2 * math.sqrt(2), rel=1e-15)
    assert rupert.edge_length("dodecahedron") == pytest.approx(2 / rupert.PHI, rel=1e-15)


def test_a_view_s_two_rows_and_its_direction_are_a_right_handed_frame():
    for th, ph in ((0.0, 0.0), (45.0, 54.7), (17.0, 63.0), (-200.0, 300.0)):
        e1, e2, x = rupert.frame(th, ph)
        for a in (e1, e2, x):
            assert sum(c * c for c in a) == pytest.approx(1.0, rel=1e-15)
        assert sum(a * b for a, b in zip(e1, e2, strict=True)) == pytest.approx(0.0, abs=1e-15)
        assert _cross3(e1, e2) == pytest.approx(x, abs=1e-15)


def test_straight_at_a_face_the_copy_turned_45_degrees_fits_only_to_0_707_and_turned_back_exactly():
    f = rupert_figures(START)
    assert START.solid == "cube" and START.theta_deg == 45.0 and START.phi_deg == 0.0
    assert f"{f.scale:.3f}" == "0.707" and f.scale == pytest.approx(1 / math.sqrt(2), rel=1e-11)
    assert f.best_turn_deg == pytest.approx(45.0, abs=1e-9) and f.best_scale == pytest.approx(1.0, rel=1e-11)
    assert not f.passes and f.turn_angle_deg == pytest.approx(45.0, abs=1e-9)
    turned = rupert_figures(rupert.Passage(turn_deg=45.0))
    assert not turned.passes and turned.clearance == pytest.approx(0.0, abs=1e-11)


def test_along_the_diagonal_the_shadow_is_a_regular_hexagon_and_wallis_s_square_is_3_5_percent_larger():
    w = rupert.wallis()
    assert w.theta_deg == 45.0 and f"{w.phi_deg:.1f}" == "54.7"
    f = rupert_figures(w)
    sides = [math.dist(f.outer[k], f.outer[(k + 1) % 6]) / 2 for k in range(6)]
    assert len(f.outer) == 6 and all(s == pytest.approx(math.sqrt(2 / 3), rel=1e-11) for s in sides)
    assert f"{sides[0]:.3f}" == "0.816"
    assert f.best_scale == pytest.approx(math.sqrt(6) - math.sqrt(2), rel=1e-11)
    assert f"{f.best_scale:.4f}" == "1.0353" and f"{100 * (f.best_scale - 1):.1f}" == "3.5"
    assert f.passes and f.scale == pytest.approx(f.best_scale, rel=1e-11)
    assert f"{100 * f.clearance:.1f}" == "2.4" and f"{f.turn_angle_deg:.1f}" == "69.7"


def test_nieuwland_s_tunnel_lets_a_cube_6_percent_larger_through():
    # The square through four points three quarters along the edges, by hand on the unit cube.
    a, b, c, d = (0.75, 0.0, 0.0), (0.0, 0.75, 0.0), (0.25, 1.0, 1.0), (1.0, 0.25, 1.0)
    side = math.dist(a, b)
    assert all(math.dist(*q) == pytest.approx(side, rel=1e-15) for q in ((b, c), (c, d), (d, a)))
    assert side == pytest.approx(3 * math.sqrt(2) / 4, rel=1e-15)
    normal = _cross3(_sub(b, a), _sub(c, b))
    assert [x / normal[0] for x in normal] == pytest.approx([1.0, 1.0, -0.5])  # (2, 2, −1), mirrored (2, 2, 1)
    n = rupert.nieuwland()
    x = rupert.frame(n.theta_deg, n.phi_deg)[2]
    assert x == pytest.approx((2 / 3, 2 / 3, 1 / 3), abs=1e-15) and f"{n.phi_deg:.1f}" == "70.5"
    off = math.degrees(math.acos(sum(x) / math.sqrt(3)))
    assert f"{off:.1f}" == "15.8"
    f = rupert_figures(n)
    assert f.best_scale == pytest.approx(side, rel=1e-11) and f"{f.best_scale:.4f}" == "1.0607"
    assert f"{100 * (f.best_scale - 1):.0f}" == "6"
    assert f"{100 * f.clearance:.1f}" == "3.8" and f"{f.turn_angle_deg:.1f}" == "82.1"


@pytest.mark.parametrize("p", SOME, ids=lambda p: f"{p.solid}-{p.theta_deg:.0f}-{p.phi_deg:.0f}")
def test_the_largest_copy_at_a_turn_agrees_with_a_halving_of_its_own(p):
    assert rupert_figures(p).scale == pytest.approx(_halved(p), rel=1e-12, abs=1e-12)


@pytest.mark.parametrize("p", SOME, ids=lambda p: f"{p.solid}-{p.theta_deg:.0f}-{p.phi_deg:.0f}")
def test_the_best_turn_beats_every_turn_of_a_fine_scan(p):
    f = rupert_figures(p)
    outer = rupert.shadow(p.solid, p.theta_deg, p.phi_deg)
    seen = rupert.shadow(p.solid, p.copy_theta_deg, p.copy_phi_deg)
    shift = (p.shift_x, p.shift_y)
    scanned = max(rupert.fit(outer, seen, k / 10, shift) for k in range(3600))
    assert f.best_scale >= scanned * (1 - 1e-12)
    assert rupert.fit(outer, seen, f.best_turn_deg, shift) == pytest.approx(f.best_scale, rel=1e-12)
    assert 0 <= f.best_turn_deg < 360


def test_every_tunnel_not_parallel_to_a_face_passes_a_cube_and_nieuwland_s_is_the_widest():
    cells = rupert.cube_map(31)
    inner = [v for i, row in enumerate(cells) for j, v in enumerate(row) if 0 < i < 30 and 0 < j < 30]
    rim = [v for i, row in enumerate(cells) for j, v in enumerate(row) if i in (0, 30) or j in (0, 30)]
    assert min(inner) > 1 and f"{min(inner):.4f}" == "1.0006"
    assert all(v == pytest.approx(1.0, abs=1e-9) for v in rim)
    most = max(inner)
    assert f"{most:.4f}" == "1.0606" and most < 3 * math.sqrt(2) / 4
    at = [(i, j) for i, row in enumerate(cells) for j, v in enumerate(row) if v == most]
    assert (16, 21) in at  # φ = 48°, θ = 63°: by (1, 2, 2)/3, one of Nieuwland's three
    # The mirrored half is what the cube gives there.
    face = rupert.shadow("cube", 0.0, 0.0)
    for i, j in ((5, 20), (16, 21), (29, 30), (13, 17)):
        direct = rupert.best_turn(rupert.shadow("cube", 3.0 * j, 3.0 * i), face)[1]
        assert cells[i][j] == pytest.approx(direct, rel=1e-12)
    with pytest.raises(ValueError, match="2 to 91 whole steps"):
        rupert.cube_map(1)
    with pytest.raises(ValueError, match="2 to 91 whole steps"):
        rupert.cube_map(True)  # type: ignore[arg-type]


def test_the_published_passages_give_the_nieuwland_numbers_their_table_states():
    stated = {s: rupert.PUBLISHED[s][-1] for s in rupert.SOLIDS}
    for s in rupert.SOLIDS:
        f = rupert_figures(rupert.published(s))
        # The table cuts its numbers to six places: they are lower bounds.
        assert math.floor(f.scale * 1e6) / 1e6 == pytest.approx(stated[s], abs=1e-12), s
        assert f.passes and f.best_scale >= f.scale and f.best_scale - f.scale < 1e-5, s
    shown = {s: f"{rupert_figures(rupert.published(s)).scale:.4f}" for s in rupert.SOLIDS}
    assert shown == {
        "cube": "1.0607",
        "tetrahedron": "1.0145",
        "octahedron": "1.0606",
        "dodecahedron": "1.0108",
        "icosahedron": "1.0108",
    }
    # The tetrahedron is not point-symmetric: without its shift its passage lets less through.
    t = rupert.published("tetrahedron")
    unshifted = rupert.Passage("tetrahedron", t.theta_deg, t.phi_deg, t.copy_theta_deg, t.copy_phi_deg, t.turn_deg)
    assert rupert_figures(unshifted).best_scale < rupert_figures(t).scale


def test_the_copy_is_the_solid_turned_in_space_and_the_tunnel_runs_through_the_solid():
    for p in SOME:
        g = rupert.rotation(p)
        gt = [[g[j][i] for j in range(3)] for i in range(3)]
        product = [[sum(g[i][k] * gt[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
        assert product == [pytest.approx([1.0 if i == j else 0.0 for j in range(3)], abs=1e-14) for i in range(3)]
        det = sum(g[0][i] * _cross3(g[1], g[2])[i] for i in range(3))
        assert det == pytest.approx(1.0, abs=1e-14)
        s = rupert.scene(p)
        tunnel = rupert.frame(p.theta_deg, p.phi_deg)
        for q, placed in zip(rupert.vertices(p.solid), s.copy, strict=True):
            seen = tuple(sum(row[i] * q[i] for i in range(3)) for row in g)
            back = tuple(sum(tunnel[k][i] * placed[k] for k in range(3)) for i in range(3))
            shifted = tuple(sum(tunnel[k][i] * v for k, v in enumerate((p.shift_x, p.shift_y, 0.0))) for i in range(3))
            assert back == pytest.approx(tuple(a + b for a, b in zip(seen, shifted, strict=True)), abs=1e-12)
        corners = rupert_figures(p).inner
        planes = list(zip(s.solid_normals, (h for _, h in rupert.faces(p.solid)), strict=True))
        for corner, span in zip(corners, s.tunnel, strict=True):
            if span is None:
                continue
            for w in span:
                point = (corner[0], corner[1], w)
                gaps = [h - sum(a * b for a, b in zip(n, point, strict=True)) for n, h in planes]
                assert min(gaps) == pytest.approx(0.0, abs=1e-12) and all(g > -1e-12 for g in gaps)


def test_the_best_turn_s_cost_is_bounded_by_the_shadows_sizes():
    """How it is computed: the cube's 24 bounds and at most 552 crossings; shadows of up
    to twelve corners, so at most 144 bounds and 20 592 crossings; the published
    dodecahedron's shadows of ten and twelve corners; the grid of 2⁻⁴⁰."""
    w = rupert_figures(rupert.wallis())
    bounds = len(w.outer) * len(w.inner)
    assert bounds == 24 and bounds * (bounds - 1) == 552
    most = 0
    for i in range(36):
        for j in range(19):
            for s in rupert.SOLIDS:
                most = max(most, len(rupert.shadow(s, 10.0 * i + 0.37, 10.0 * j + 0.21)))
    assert most == 12
    assert 144 * 143 == 20_592
    d = rupert_figures(rupert.published("dodecahedron"))
    assert (len(d.outer), len(d.inner)) == (10, 12)
    assert rupert.GRID == 2.0**40


def test_a_shift_outside_the_solid_s_shadow_lets_nothing_through():
    f = rupert_figures(rupert.Passage("octahedron", 0.0, 30.0, 0.0, 0.0, 0.0, 0.5, 0.5))
    assert f.scale == 0.0 and f.best_scale == 0.0 and f.best_turn_deg == 0.0 and not f.passes
    assert f.clearance < 0


def test_the_refusals():
    with pytest.raises(ValueError, match="the solids are"):
        rupert.Passage("prism")
    with pytest.raises(ValueError, match="−360° to 360°"):
        rupert.Passage(phi_deg=361.0)
    with pytest.raises(ValueError, match="−360° to 360°"):
        rupert.Passage(turn_deg=math.nan)
    with pytest.raises(ValueError, match=r"at most 0\.5 across"):
        rupert.Passage(shift_x=0.6)
    with pytest.raises(ValueError, match="the solids are"):
        rupert.published("prism")
    with pytest.raises(ValueError, match="the solids are"):
        rupert.vertices("prism")


def test_the_six_checks_hold():
    found = results("rupert")
    assert [r.key for r in found] == ["hexagon", "wallis", "nieuwland", "tetrahedron", "octahedron", "dodecahedron"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
        assert r.deviation <= r.tolerance / 100, r.key  # the page's "exact"
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("rupert")}
    assert f"{found['hexagon'].expected:.5f}" == "0.81650"
    assert f"{found['wallis'].expected:.5f}" == "1.03528"
    assert f"{found['nieuwland'].expected:.5f}" == "1.06066"
    assert f"{found['tetrahedron'].expected:.7f}" == "1.0144731"
    assert f"{found['octahedron'].expected:.7f}" == "1.0606409"
    assert f"{found['dodecahedron'].expected:.7f}" == "1.0108181"
    for key in ("tetrahedron", "octahedron", "dodecahedron"):
        assert math.floor(found[key].expected * 1e6) / 1e6 == pytest.approx(rupert.PUBLISHED[key][-1], abs=1e-12)
        assert found[key].setting["solid"] == key
    assert found["tetrahedron"].setting["shift_x"] == 0.1788244
    assert found["wallis"].setting["phi_deg"] == pytest.approx(54.7356, abs=1e-4)
    assert found["nieuwland"].setting["phi_deg"] == pytest.approx(70.5288, abs=1e-4)
