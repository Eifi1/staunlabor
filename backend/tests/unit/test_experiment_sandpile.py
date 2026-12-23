"""The heap that gets no steeper against the physics its page states.

Every figure of the page's catalogue sentences is asserted here: dry sand's 34° and its
friction of 0.67, half a metre of it 1.48 m wide, a metre 2.97 m wide with eight times the
sand; wet sand of 600 Pa a wall up to 14 cm, 48° at 20 cm, 39° at half a metre, 36° at a
metre, 34.2° at ten; the steepest slope a heap leaps to, 62°, and the same slope from the
stress in the sand; Dhar's worked grain; that the order of the topplings changes nothing;
the full grid's 2.08 grains a cell against 2.125 without an edge; 35.9 topplings a grain,
5.0 on ten cells and 135 on sixty; the grains that move nothing, the slides alike in number
from doubling to doubling, the fitted exponent near 1; the refusals; and the checks' figures.
"""

from __future__ import annotations

import math
import random

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import sandpile_figures, sandpile_slope
from staunlabor.domain.experiments.sandpile_slope import FILL, Grid, Heap

pytestmark = pytest.mark.unit

PAGE = Heap()
SIDE = sandpile_slope.EXHIBIT_SIDE


def _full(side: int, more: int) -> Grid:
    grid = Grid(side, sandpile_slope.EXHIBIT_SEED)
    grid.pour(FILL * side * side + more)
    return grid


@pytest.fixture(scope="module")
def run() -> Grid:
    """The page's grid, full, and 20,000 grains more."""
    return _full(SIDE, 20_000)


def test_a_dry_heap_has_one_slope_whatever_its_size():
    assert Heap(34.0, 0.5, 0.0) == PAGE
    f = sandpile_figures(PAGE)
    assert f"{f.friction:.2f}" == "0.67" and f.slope_deg == pytest.approx(34.0, rel=1e-14)
    assert f"{f.width_m:.2f}" == "1.48" and f"{1000 * f.sand_m3:.0f}" == "288"
    twice = sandpile_figures(Heap(height_m=1.0))
    assert f"{twice.width_m:.2f}" == "2.97" and f"{twice.sand_m3:.1f}" == "2.3"
    assert twice.sand_m3 / f.sand_m3 == pytest.approx(8.0, rel=1e-12)
    for height in (0.02, 0.1, 3.0, 100.0):
        assert sandpile_figures(Heap(height_m=height)).slope_deg == f.slope_deg
    # Wheat runs flatter, crushed stone steeper; at 45° friction is the whole weight.
    assert f"{sandpile_slope.friction(27.0):.2f}" == "0.51" and f"{sandpile_slope.friction(45.0):.2f}" == "1.00"
    assert not f.upright and f.upright_m == 0.0


def test_the_weight_cancels_a_dry_layer_holds_at_every_depth():
    """``m·g·sin θ`` against ``µ·m·g·cos θ`` for a gram and for a tonne."""
    for mass in (0.001, 1000.0):
        for deg, holds in ((33.9, True), (34.1, False)):
            a = math.radians(deg)
            pull, grip = mass * 9.81 * math.sin(a), sandpile_slope.friction(34.0) * mass * 9.81 * math.cos(a)
            assert (pull <= grip) is holds


def test_wet_sand_stands_as_a_wall_then_leans_the_more_the_higher():
    wet = [sandpile_figures(Heap(height_m=h, cohesion_pa=600.0)) for h in (0.1, 0.14, 0.2, 0.5, 1.0, 10.0)]
    assert [f.upright for f in wet] == [True, True, False, False, False, False]
    assert f"{100 * wet[0].upright_m:.0f}" == "14"
    assert [f"{f.slope_deg:.0f}" for f in wet[2:5]] == ["48", "39", "36"] and f"{wet[5].slope_deg:.1f}" == "34.2"
    assert wet[0].slope_deg == 90.0 and wet[0].width_m is None and wet[0].sand_m3 is None
    # Twice the grip, twice the wall.
    assert sandpile_slope.upright_m(Heap(cohesion_pa=1200.0)) == pytest.approx(2 * wet[0].upright_m, rel=1e-12)
    # Just over that height the heap leaps to 45° + φ/2 = 62°.
    edge = sandpile_figures(Heap(height_m=wet[0].upright_m * (1 + 1e-12), cohesion_pa=600.0))
    assert edge.slope_deg == pytest.approx(62.0, abs=1e-3)
    # Dry sand by a grip that goes to naught, without a step.
    assert sandpile_slope.slope_deg(Heap(cohesion_pa=1e-9)) == pytest.approx(34.0, abs=1e-9)


def test_the_wet_slope_is_where_the_deepest_sand_just_holds():
    """``ρgD·sin θ = µ·ρgD·cos θ + c`` at ``D = h·cos θ``, and less grip than pull a little steeper."""
    for phi, height, grip in ((34.0, 0.5, 600.0), (27.0, 3.0, 2000.0), (45.0, 0.2, 100.0)):
        theta = math.radians(sandpile_slope.slope_deg(Heap(phi, height, grip)))

        def spare(a: float, phi: float = phi, height: float = height, grip: float = grip) -> float:
            load = sandpile_slope.SAND_KG_M3 * sandpile_slope.G0 * height * math.cos(a)
            return load * math.cos(a) * math.tan(math.radians(phi)) + grip - load * math.sin(a)

        assert spare(theta) == pytest.approx(0.0, abs=1e-6)
        assert spare(theta - 0.01) > 0 > spare(theta + 0.01)


def test_dhar_s_worked_grain_topples_four_cells_in_three_sweeps():
    grid = Grid(4, 0, sandpile_slope.EXAMPLE)
    row, column = sandpile_slope.EXAMPLE_AT
    slide = grid.drop(4 * row + column)
    assert (slide.size, slide.sweeps, len(slide.cells)) == (4, 3, 4)
    # His heights, one more than the cells here.
    assert [z + 1 for z in grid.cells] == [4, 3, 2, 1, 2, 4, 3, 2, 4, 1, 3, 3, 3, 1, 3, 4]
    assert grid.sand == sum(grid.cells)


def _in_any_order(side: int, cells: list[int], at: int, order: random.Random) -> tuple[int, list[int]]:
    """The same grain, the full cells toppled one at a time in a drawn order."""
    z, size = list(cells), 0
    z[at] += 1
    while full := [i for i, v in enumerate(z) if v >= 4]:
        i = order.choice(full)
        z[i] -= 4
        size += 1
        row, column = divmod(i, side)
        for r, c in ((row - 1, column), (row + 1, column), (row, column - 1), (row, column + 1)):
            if 0 <= r < side and 0 <= c < side:
                z[r * side + c] += 1
    return size, z


def test_the_order_of_the_topplings_changes_nothing():
    order = random.Random(5)
    grid = _full(8, 0)
    seen = 0
    for _ in range(300):
        at, before = order.randrange(64), list(grid.cells)
        slide = grid.drop(at)
        assert _in_any_order(8, before, at, order) == (slide.size, grid.cells)
        seen = max(seen, slide.size)
    assert seen > 30


def test_the_full_grid_keeps_its_level_as_the_heap_its_slope(run: Grid):
    n2 = SIDE * SIDE
    assert FILL * n2 == 2700
    assert f"{_full(SIDE, 0).level():.2f}" == "2.07"
    assert f"{run.level_sum / run.counted / n2:.2f}" == "2.08" and sandpile_slope.ENDLESS_LEVEL == 2.125
    for seed in (1, 2, 3, 4):
        # Full by three grains a cell, whatever the seed.
        grid = Grid(SIDE, seed)
        grid.pour(2700)
        assert 2.0 < grid.level() < 2.15
    assert run.sand == sum(run.cells) and all(0 <= z < 4 for z in run.cells)


def test_a_grain_sets_off_35_9_topplings_on_average_and_more_than_half_none(run: Grid):
    mean = sandpile_slope.mean_topplings
    assert [f"{mean(n):.1f}" for n in (10, 30)] == ["5.0", "35.9"] and f"{mean(60):.0f}" == "135"
    assert mean(1) == pytest.approx(0.25, rel=1e-12) and mean(2) == pytest.approx(0.5, rel=1e-12)
    assert 3.7 < mean(60) / mean(30) < 3.8
    assert run.counted == 20_000 and run.topplings / run.counted == pytest.approx(mean(SIDE), rel=0.02)
    assert 0.55 < run.still / run.counted < 0.6
    assert run.largest > 2 * SIDE * SIDE


def test_slides_of_every_size_from_doubling_to_doubling_alike(run: Grid):
    # 1, 2 to 3, 4 to 7 … 64 to 127 topplings: each kind within a quarter of their mean.
    kinds = run.bins[:7]
    mean = sum(kinds) / 7
    assert all(0.75 * mean < k < 1.25 * mean for k in kinds)
    found = sandpile_slope.fitted(run.bins, SIDE)
    assert found is not None and 0.95 < found[0] < 1.1
    assert sandpile_slope.ENDLESS_TAU == 1.293
    # Too few slides, or a grid too small, and there is no fit.
    assert sandpile_slope.fitted([10, 10, 10], SIDE) is None
    assert sandpile_slope.fitted([1000, 1000, 1000], 4) is None
    # A pure law comes back.
    law = [0] * 24
    for k in range(9):
        middle = math.sqrt(2**k * (2 ** (k + 1) - 1))
        law[k] = round(1e9 * 2**k * middle**-1.5)
    back = sandpile_slope.fitted(law, 60)
    assert back is not None and back[0] == pytest.approx(1.5, abs=1e-5)


def test_the_same_seed_pours_the_same_grid():
    one, other = _full(12, 500), Grid(12, sandpile_slope.EXHIBIT_SEED)
    for _ in range(3 * 144 + 500):
        other.drop()
    assert one.cells == other.cells and one.bins == other.bins
    assert _full(12, 500).cells != (lambda g: (g.pour(932), g.cells)[1])(Grid(12, 5))


def test_the_engine_refuses_what_no_heap_can_be():
    for heap in ((10.0, 0.5, 0.0), (50.0, 0.5, 0.0), (math.nan, 0.5, 0.0)):
        with pytest.raises(ValueError, match="angle of repose"):
            Heap(*heap)
    with pytest.raises(ValueError, match="m high"):
        Heap(height_m=0.0)
    with pytest.raises(ValueError, match="water's grip"):
        Heap(cohesion_pa=-1.0)
    for side in (0, 61, True):
        with pytest.raises(ValueError, match="cells wide"):
            Grid(side, 1)
    with pytest.raises(ValueError, match="a seed"):
        Grid(4, -1)
    with pytest.raises(ValueError, match="0 to 3 grains"):
        Grid(2, 1, [0, 1, 2, 4])
    with pytest.raises(ValueError, match="on a cell"):
        Grid(2, 1).drop(4)
    with pytest.raises(ValueError, match="grains at a time"):
        Grid(2, 1).pour(0)


def test_the_six_checks_hold_and_their_words_are_right():
    found = {r.key: r for r in results("sandpile")}
    assert list(found) == ["funnel", "wet", "upright", "example", "level", "mean"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, True, True, False, False, False]
    assert f"{found['funnel'].expected:.3f}" == "2.965" and f"{found['wet'].expected:.1f}" == "37.6"
    assert f"{100 * found['upright'].expected:.1f}" == "14.1"
    assert f"{found['level'].measured:.2f}" == "2.08" and f"{100 * found['level'].deviation:.0f}" == "2"
    assert f"{found['mean'].expected:.2f}" == "35.94"
