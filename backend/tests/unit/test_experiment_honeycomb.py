"""The honeycomb's engine against the geometry its page states.

Every figure in the page's catalogue sentences is asserted here: 100 cells of
25 mm² take 1.140 m of wall as triangles, 1.000 m as squares, 0.931 m as
hexagons and 1.772 m as round cells; 7.5 %, 22.5 % and 90.5 % more; the honey
for it; bricks, and what a bend of a tenth of a millimetre and of 1.44 mm does
to them; the 120° at every width; the way down to the hexagon from every start;
the bottom's 109.47° and its 18 %; the shapes' areas by the shoelace formula;
the honey as its source gives it; the refusals; and the six checks.
"""

from __future__ import annotations

import math
import random

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import honeycomb_cells as cells

pytestmark = pytest.mark.unit

BRICKS = cells.Comb(kind="walls")
HEXAGON = cells.Comb(kind="walls", width_mm=cells.BEST_WIDTH_MM, rise_mm=cells.BEST_RISE_MM)


def _shoelace(points: list[tuple[float, float]]) -> tuple[float, float]:
    """A polygon's area and outline."""
    pairs = list(zip(points, points[1:] + points[:1], strict=True))
    area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in pairs)) / 2
    return area, sum(math.dist(a, b) for a, b in pairs)


def _family_cell(w: float, r: float) -> list[tuple[float, float]]:
    h = cells.upright_mm(w, r) / 2
    return [(w / 2, -h), (w / 2, h), (0, h + r), (-w / 2, h), (-w / 2, -h), (0, -h - r)]


def test_a_hundred_cells_take_1_140_1_000_0_931_and_1_772_metres():
    assert (cells.CELL_MM2, cells.CELLS, cells.Comb().kind) == (25.0, 100, "square")
    told = {k: f"{cells.figures(cells.Comb(kind=k)).total_m:.3f}" for k in ("triangle", "square", "round")}
    assert told == {"triangle": "1.140", "square": "1.000", "round": "1.772"}
    best = cells.figures(HEXAGON)
    assert f"{best.total_m:.3f} {best.wall_mm:.2f}" == "0.931 9.31" and best.more < 1e-12
    more = {k: f"{100 * cells.figures(cells.Comb(kind=k)).more:.1f}" for k in told}
    assert more == {"triangle": "22.5", "square": "7.5", "round": "90.5"}


def test_the_hexagon_is_5_4_mm_across_with_sides_of_3_1_mm():
    assert f"{HEXAGON.width_mm:.1f} {cells.SIDE_MM:.1f} {HEXAGON.rise_mm:.2f}" == "5.4 3.1 1.55"
    assert cells.upright_mm(HEXAGON.width_mm, HEXAGON.rise_mm) == pytest.approx(cells.SIDE_MM)
    assert cells.slant_mm(HEXAGON.width_mm, HEXAGON.rise_mm) == pytest.approx(cells.SIDE_MM)


def test_every_cell_of_the_family_holds_25_mm2_and_pays_for_half_its_outline():
    for w in (3.0, 4.2, 5.0, 7.0, 9.0):
        for share in (0.0, 0.3, 0.8, 1.0):
            r = share * 25 / w
            area, outline = _shoelace(_family_cell(w, r))
            assert area == pytest.approx(25)
            assert cells.wall_mm(cells.Comb(kind="walls", width_mm=w, rise_mm=r)) == pytest.approx(outline / 2)


def test_round_cells_have_the_shortest_outline_and_still_take_the_most_wall():
    circle = 2 * math.sqrt(math.pi * 25)
    assert circle < min(cells.outline_mm(n) for n in (3, 4, 6, 50))
    assert cells.wall_mm(cells.Comb(kind="round")) == pytest.approx(circle)
    # Shared, a circle's half outline would be 5 % under the hexagon's: it cannot be.
    assert f"{100 * (1 - circle / 2 / cells.BEST_MM):.0f}" == "5"


def test_a_hexagon_s_kilogram_of_wax_would_be_1_07_in_squares_half_a_kilogram_of_honey_more():
    square, triangle = cells.figures(cells.Comb()), cells.figures(cells.Comb(kind="triangle"))
    assert cells.HONEY_KG == (6.66, 8.80)
    assert f"{square.honey_low_kg:.1f} {square.honey_high_kg:.1f}" == "0.5 0.7"
    assert f"{triangle.honey_low_kg:.1f} {triangle.honey_high_kg:.1f}" == "1.5 2.0"
    assert f"{1000 * square.more:.0f}" == "75"


def test_bricks_cost_what_squares_cost_and_the_first_bend_is_almost_free():
    assert cells.wall_mm(BRICKS) == cells.wall_mm(cells.Comb()) == 10.0
    # A tenth of a millimetre: the upright 0.1 mm shorter, the slanted walls 0.004 mm longer.
    assert cells.upright_mm(5, 0) - cells.upright_mm(5, 0.1) == pytest.approx(0.1)
    assert f"{2 * (cells.slant_mm(5, 0.1) - cells.slant_mm(5, 0)):.3f}" == "0.004"
    bent = cells.figures(cells.Comb(kind="walls", rise_mm=5 / math.sqrt(12)))
    assert f"{5 / math.sqrt(12):.2f} {bent.total_m:.3f} {100 * bent.more:.1f}" == "1.44 0.933 0.3"
    assert f"{100 * (1 - bent.wall_mm / 10):.1f}" == "6.7"
    assert bent.peak_deg == pytest.approx(120) and bent.side_deg == pytest.approx(120)


def test_at_every_width_the_least_wall_has_corners_of_120_degrees():
    for w in (3.0, 5.0, 6.0, 7.0, 8.0, 9.0):
        most = 25 / w
        rises = [most * i / 4000 for i in range(4001)]
        best = min(rises, key=lambda r: cells.wall_mm(cells.Comb(kind="walls", width_mm=w, rise_mm=min(r, most))))
        # The bend that does it leaves an upright wall at every width up to 9.3 mm.
        assert best == pytest.approx(w / math.sqrt(12), abs=most / 2000)


def test_on_its_point_a_cell_is_a_square_again():
    w = math.sqrt(50)
    f = cells.figures(cells.Comb(kind="walls", width_mm=w, rise_mm=25 / w))
    assert f.upright_mm == 0 and f.wall_mm == pytest.approx(10) and f.peak_deg == pytest.approx(90)


def test_from_every_start_the_corners_give_way_to_the_regular_hexagon_and_never_uphill():
    rng = random.Random(1)
    for _ in range(40):
        w = rng.uniform(cells.WIDTH_LEAST, cells.WIDTH_MOST)
        r = rng.uniform(0, 25 / w)
        last = math.inf
        for _ in range(160):
            wall = cells.wall_mm(cells.Comb(kind="walls", width_mm=w, rise_mm=r))
            assert wall <= last + 1e-12
            last = wall
            w, r = cells.relax(w, r, 24)
        assert (w, r) == (pytest.approx(cells.BEST_WIDTH_MM, abs=1e-3), pytest.approx(cells.BEST_RISE_MM, abs=1e-3))
    assert (round(1 / cells.STEP_S), cells.RATE_MM_S) == (240, 4.0)
    # Bricks are within a thousandth of a percent after four seconds.
    w, r = cells.relax(5.0, 0.0, round(4 / cells.STEP_S))
    assert cells.figures(cells.Comb(kind="walls", width_mm=w, rise_mm=r)).more < 1e-5


def test_the_bottom_pushed_out_by_1_1_mm_saves_18_percent_at_109_47_degrees():
    raises = [i / 10_000 for i in range(30_001)]
    best = min(raises, key=cells.bottom_mm2)
    assert best == pytest.approx(cells.SIDE_MM / math.sqrt(8), abs=1e-4) and f"{best:.1f}" == "1.1"
    f = cells.figures(cells.Comb(raise_mm=cells.SIDE_MM / math.sqrt(8)))
    assert f"{f.bottom_mm2:.1f} {100 * f.bottom_saved:.0f} {f.tip_deg:.2f}" == "20.4 18 109.47"
    # Counted for the two cells that share it: flat, it is one whole hexagon.
    flat = cells.figures(cells.Comb())
    assert flat.bottom_mm2 == cells.CELL_MM2 == 25.0 and flat.bottom_saved == 0 and flat.tip_deg == pytest.approx(120)


def test_the_bottom_s_wall_and_room_by_plain_triangles():
    """The rhombus from the middle (0, 0, x) over two standing corners to the pushed-in one."""
    s = cells.SIDE_MM
    for x in (0.3, 1.0967, 2.5):
        ring = [(s * math.cos(k * math.pi / 3), s * math.sin(k * math.pi / 3), -x if k % 2 else 0.0) for k in range(6)]
        top = (0.0, 0.0, x)
        area = room = 0.0
        for k in (0, 2, 4):
            a, b, c = ring[k], ring[k + 1], ring[(k + 2) % 6]
            for p, q, o in ((a, c, top), (a, b, c)):
                u, v = [q[i] - p[i] for i in range(3)], [o[i] - p[i] for i in range(3)]
                cross = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
                area += math.hypot(*cross) / 2
                room += abs(cross[2]) / 2 * (p[2] + q[2] + o[2]) / 3
            # The four corners lie in one plane.
            assert a[2] + c[2] == pytest.approx(top[2] + b[2])
        assert area - 3 * s * x == pytest.approx(cells.bottom_mm2(x))
        assert room == pytest.approx(0, abs=1e-12)


def test_the_engine_refuses_what_is_no_comb():
    with pytest.raises(ValueError, match="triangles, squares"):
        cells.Comb(kind="pentagon")
    for width in (2.9, 9.1, math.nan):
        with pytest.raises(ValueError, match="mm wide"):
            cells.Comb(width_mm=width)
    for rise in (-0.1, 5.1, math.nan):
        with pytest.raises(ValueError, match="the upright walls are gone"):
            cells.Comb(rise_mm=rise)
    for raised in (-0.1, 3.1, math.nan):
        with pytest.raises(ValueError, match="the bottom is raised"):
            cells.Comb(raise_mm=raised)
    with pytest.raises(ValueError, match="three corners"):
        cells.outline_mm(2)


def test_the_six_checks_hold_and_state_their_words_figures():
    found = {r.key: r for r in results("honeycomb")}
    assert list(found) == ["hexagons", "triangles", "corner", "honey", "tip", "bottom"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, False, True, False, True]
    told = {"hexagons": "0.9306", "triangles": "1.1398", "honey": "0.6562", "tip": "109.4712", "bottom": "20.4124"}
    assert {k: f"{found[k].expected:.4f}" for k in told} == told
    # The words of the steps: 7.46 % of 8.80 kg; three rhombi of 10.21 mm², less as much off the side walls.
    assert f"{100 * cells.figures(cells.Comb()).more:.2f} {cells.SIDE_MM / math.sqrt(8):.2f}" == "7.46 1.10"
    assert f"{2 * math.sqrt(2) * (3 * cells.SIDE_MM / math.sqrt(8)) ** 2:.1f}" == "30.6"
    s = cells.SIDE_MM
    assert (
        f"{3 * math.sqrt(8) / 3 * (3 * s / math.sqrt(8)) ** 2 / 3:.2f} {3 * s * s / math.sqrt(8):.2f}" == "10.21 10.21"
    )
