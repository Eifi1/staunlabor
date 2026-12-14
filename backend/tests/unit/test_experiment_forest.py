"""The forest fire's engine against a second computation, and every figure its
page states.

Written again here: the fire by relaxing every tree's step until nothing
changes, the crossing density by a union-find that adds places in the order of
their draws, the exact chances by trying every planting with that fire, the
2 × 2 forests' polynomials in exact fractions, and the generator against
galton's.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from fractions import Fraction
from functools import cache

import pytest

from staunlabor.domain import checks
from staunlabor.domain.checks import forest as forest_checks
from staunlabor.domain.experiments import FOREST_SWEEP_FORESTS, FOREST_SWEEP_SIZE, forest_spread, forest_sweep, galton
from staunlabor.domain.experiments import forest_fire as forest

pytestmark = pytest.mark.unit

SQUARE = forest.THRESHOLDS["square"]


def _steps_by_relaxing(size: int, lattice: str, trees: tuple[bool, ...]) -> list[int]:
    """Each tree's step: naught in the left column, else one more than its
    lowest neighbour's, relaxed until nothing changes; ``-1`` where none burns."""
    far = size * size
    steps = [0 if trees[i] and i % size == 0 else far for i in range(far)]
    near = forest.neighbours(size, lattice)
    changed = True
    while changed:
        changed = False
        for i in range(far):
            if trees[i] and steps[i] > 0:
                best = min((steps[j] + 1 for j in near[i]), default=far)
                if best < steps[i]:
                    steps[i], changed = best, True
    return [s if s < far else -1 for s in steps]


def _threshold_by_union(size: int, lattice: str, seed: int) -> float:
    """The places in the order of their draws, each joined to its planted
    neighbours, until the left edge and the right one are joined."""
    u = forest.uniforms(seed, size * size)
    n = size * size
    parent = list(range(n + 2))

    def root(x: int) -> int:
        while parent[x] != x:
            x = parent[x]
        return x

    planted: set[int] = set()
    for i in sorted(range(n), key=lambda k: u[k]):
        planted.add(i)
        joins = [j for j in forest.neighbours(size, lattice)[i] if j in planted]
        joins += [n] * (i % size == 0) + [n + 1] * (i % size == size - 1)
        for j in joins:
            parent[root(j)] = root(i)
        if root(n) == root(n + 1):
            return u[i]
    raise AssertionError("never joined")


def _counts_by_trying(size: int, lattice: str) -> list[int]:
    """Every planting set alight by the relaxed fire: how many cross, by trees."""
    n = size * size
    counts = [0] * (n + 1)
    for bits in range(1 << n):
        trees = tuple(bool(bits >> i & 1) for i in range(n))
        steps = _steps_by_relaxing(size, lattice, trees)
        if any(steps[r * size + size - 1] >= 0 for r in range(size)):
            counts[sum(trees)] += 1
    return counts


@cache
def _forests(size: int, lattice: str) -> tuple[float, ...]:
    """The chart's forests: 400 of each size from the exhibit's seed."""
    return forest.thresholds(size, lattice, forest.CHART_FORESTS, forest.EXHIBIT_SEED)


def test_the_exhibit_is_a_square_forest_of_fifty_at_55_percent_from_the_seed_1957():
    assert (forest.EXHIBIT_LATTICE, forest.EXHIBIT_SIZE) == ("square", 50)
    assert (forest.EXHIBIT_DENSITY, forest.EXHIBIT_SEED) == (0.55, 1957)
    assert forest.THRESHOLDS == {"square": 0.59274621, "triangular": 0.5}
    assert forest.CHART_SIZES == (8, 16, 32, 64) and forest.CHART_FORESTS == 400


def test_the_generator_is_mulberry32_as_the_galton_board_draws_it():
    # mulberry32(1)'s first draw, as every JavaScript copy of it gives it.
    assert forest.uniforms(1, 1) == (0.6270739405881613,)
    assert forest.uniforms(1957, 300) == galton.uniforms(1957, 300)
    assert forest.uniforms(2**32 - 1, 8) == galton.uniforms(2**32 - 1, 8)


def test_a_denser_forest_from_the_same_seed_keeps_every_tree_and_adds_others():
    thin = forest.plant(40, 0.4, 7)
    dense = forest.plant(40, 0.6, 7)
    assert all(d for t, d in zip(thin, dense, strict=True) if t)
    assert sum(dense) > sum(thin)
    assert forest.plant(3, 0.0, 1) == (False,) * 9 and forest.plant(3, 1.0, 1) == (True,) * 9
    assert sum(forest.plant(100, 0.55, 1957)) == pytest.approx(5500, abs=3 * math.sqrt(10_000 * 0.55 * 0.45))


@pytest.mark.parametrize("lattice", forest.LATTICES)
def test_neighbours_are_mutual_four_inside_the_square_and_six_inside_the_rhombus(lattice):
    near = forest.neighbours(5, lattice)
    for i, ns in enumerate(near):
        assert all(i in near[j] for j in ns)
    assert len(near[2 * 5 + 2]) == (4 if lattice == "square" else 6)
    # The rhombus's corners: the top left and the bottom right touch three.
    assert [len(near[c]) for c in (0, 4, 20, 24)] == ([2, 2, 2, 2] if lattice == "square" else [2, 3, 3, 2])


@pytest.mark.parametrize(("size", "lattice", "density", "seed"), [(20, "square", 0.6, 3), (30, "triangular", 0.5, 9)])
def test_each_tree_burns_in_the_step_its_shortest_chain_from_the_left_edge_reaches_it(size, lattice, density, seed):
    fire = forest.burn(size, lattice, density, seed)
    steps = _steps_by_relaxing(size, lattice, forest.plant(size, density, seed))
    assert list(fire.times) == steps
    assert fire.burnt == sum(s >= 0 for s in steps) and fire.steps == max(steps) + 1
    assert fire.share == fire.burnt / fire.trees


def test_a_forest_without_a_tree_on_its_left_edge_does_not_burn_at_all():
    fire = forest.burn(4, "square", 0.0, 5)
    assert (fire.trees, fire.burnt, fire.share, fire.crossed, fire.steps) == (0, 0, 0.0, False, 0)
    full = forest.burn(6, "square", 1.0, 5)
    assert full.crossed and full.steps == 6 and full.share == 1


@pytest.mark.parametrize("lattice", forest.LATTICES)
def test_the_crossing_density_is_the_bottleneck_a_union_find_also_finds(lattice):
    for seed in range(40):
        size = 3 + seed % 17
        assert forest.threshold(size, lattice, seed) == _threshold_by_union(size, lattice, seed)


@pytest.mark.parametrize("lattice", forest.LATTICES)
def test_a_forest_crosses_at_every_density_above_its_own_and_at_none_up_to_it(lattice):
    for seed in (0, 1957, 2**32 - 1):
        p = forest.threshold(25, lattice, seed)
        assert forest.burn(25, lattice, p, seed).crossed is False
        assert forest.burn(25, lattice, math.nextafter(p, 1), seed).crossed is True
        assert forest.burn(25, lattice, p - 0.01, seed).crossed is False


def test_the_crossing_share_is_the_share_of_forests_the_fire_runs_through():
    values = forest.thresholds(12, "square", 200, 41)
    for p in (0.5, 0.59, 0.65):
        burnt = sum(forest.burn(12, "square", p, 41 + k).crossed for k in range(200))
        assert forest.crossing_share(values, p) == burnt / 200
    # Past 2³² − 1 the seeds start again at naught.
    assert forest.thresholds(5, "square", 3, 2**32 - 1)[1:] == forest.thresholds(5, "square", 2, 0)


def test_the_middle_of_an_odd_count_is_its_middle_one_of_an_even_count_between_the_two():
    assert forest.half_point([0.3, 0.9, 0.5]) == 0.5
    assert forest.half_point([0.3, 0.9, 0.5, 0.7]) == pytest.approx(0.6)
    assert forest_spread([0.5, 0.7]) == pytest.approx(0.1)


@pytest.mark.parametrize(("size", "lattice"), [(s, lat) for s in (1, 2, 3) for lat in forest.LATTICES])
def test_the_exact_counts_are_every_planting_set_alight_one_by_one(size, lattice):
    assert list(forest.crossing_counts(size, lattice)) == _counts_by_trying(size, lattice)


def test_a_2x2_forest_crosses_with_2p2_minus_p4_and_on_six_neighbours_with_3p2_minus_2p3():
    assert forest.crossing_counts(2, "square") == (0, 0, 2, 4, 1)
    assert forest.crossing_counts(2, "triangular") == (0, 0, 3, 4, 1)
    for p in (Fraction(1, 10), Fraction(1, 2), Fraction(3, 5), Fraction(9, 10)):
        assert forest.crossing_chance(2, "square", float(p)) == pytest.approx(float(2 * p**2 - p**4), abs=1e-15)
        assert forest.crossing_chance(2, "triangular", float(p)) == pytest.approx(float(3 * p**2 - 2 * p**3), abs=1e-15)


@pytest.mark.parametrize("size", [1, 2, 3, 4])
def test_on_the_hex_board_trees_and_gaps_trade_places_so_one_half_crosses_with_one_half(size):
    n = size * size
    counts = forest.crossing_counts(size, "triangular")
    # Either the trees join left and right or the gaps join top and bottom.
    assert all(counts[k] + counts[n - k] == math.comb(n, k) for k in range(n + 1))
    assert forest.crossing_chance(size, "triangular", 0.5) == 0.5
    for p in (0.2, 0.45, 0.7):
        assert forest.crossing_chance(size, "triangular", p) + forest.crossing_chance(
            size, "triangular", 1 - p
        ) == pytest.approx(1, abs=1e-14)
    assert sum(counts) == 2 ** (n - 1)


def test_at_the_threshold_small_square_forests_cross_with_57_9_then_56_7_then_55_6_percent():
    shares = [round(100 * forest.crossing_chance(size, "square", SQUARE), 1) for size in (2, 3, 4)]
    assert shares == [57.9, 56.7, 55.6]
    assert forest.crossing_chance(2, "square", 0.5) == 7 / 16


@pytest.mark.parametrize("lattice", forest.LATTICES)
def test_the_s_curve_narrows_to_about_0_6_each_time_the_side_doubles(lattice):
    narrow = forest_spread(_forests(32, lattice)) / forest_spread(_forests(8, lattice))
    assert 0.57 < math.sqrt(narrow) < 0.65
    assert round(2 ** (-3 / 4), 2) == 0.59


@pytest.mark.parametrize("lattice", forest.LATTICES)
def test_half_of_the_chart_s_forests_of_32_cross_within_a_percent_of_the_threshold(lattice):
    assert forest.half_point(_forests(32, lattice)) == pytest.approx(forest.THRESHOLDS[lattice], abs=0.01)
    # The page's case: the spread at 32 places stays under the 0.04 it allows for.
    spread = forest_spread(forest.thresholds(32, lattice, 1000, 1957))
    assert round(spread, 4) == {"square": 0.0386, "triangular": 0.0389}[lattice] < 0.04


def test_the_fire_burns_longest_a_little_above_the_threshold_at_64_and_54_percent():
    densities = tuple(round(0.30 + 0.02 * k, 2) for k in range(31))
    for lattice, peak in (("square", 0.64), ("triangular", 0.54)):
        swept = forest_sweep(FOREST_SWEEP_SIZE, lattice, densities, FOREST_SWEEP_FORESTS, forest.EXHIBIT_SEED)
        top = max(range(len(densities)), key=lambda k: swept.steps[k])
        assert densities[top] == peak
        assert forest.THRESHOLDS[lattice] < peak <= forest.THRESHOLDS[lattice] + 0.06
        assert swept.shares[0] < 0.1 and swept.shares[-1] > 0.99


def test_the_exhibit_s_forest_dies_at_55_percent_and_crosses_from_61_24_percent():
    fire = forest.burn(50, "square", 0.55, 1957)
    assert (fire.trees, fire.burnt, fire.crossed, fire.steps) == (1364, 315, False, 47)
    assert round(100 * forest.threshold(50, "square", 1957), 2) == 61.24


def test_every_forest_case_holds_and_the_figures_its_words_name_are_these(
    check_results: Callable[[str], tuple[checks.Result, ...]],
):
    results = {r.key: r for r in check_results("forest")}
    assert set(results) == {"square", "cardy", "triangular", "hex", "two_by_two"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert round(results["square"].measured, 4) == 0.5905
    assert round(100 * results["square"].deviation, 2) == 0.38
    assert round(100 * results["square"].tolerance, 2) == 0.80
    assert results["cardy"].expected == pytest.approx(0.5, abs=1e-9)
    assert results["cardy"].measured == 0.521
    assert round(100 * results["cardy"].tolerance, 1) == 9.5
    assert round(results["triangular"].measured, 4) == 0.4995
    assert round(100 * results["triangular"].tolerance, 2) == 0.95
    assert forest.crossing_counts(4, "triangular")[8] * 2 == math.comb(16, 8)
    assert round(results["two_by_two"].expected, 4) == 0.5793
    # The words' alternatives: the fire across a corner, the Hex board without its diagonals.
    assert round(100 * forest.crossing_chance(2, "triangular", SQUARE), 1) == 63.8
    assert round(100 * forest.crossing_chance(4, "square", 0.5), 1) == 33.9
    # Cardy's square: the aspect ratio is 1 at k = 3 − 2√2, where η is one half.
    assert forest_checks._aspect(3 - 2 * math.sqrt(2)) == pytest.approx(1, abs=1e-9)
    assert ((1 - (3 - 2 * math.sqrt(2))) / (1 + (3 - 2 * math.sqrt(2)))) ** 2 == pytest.approx(0.5)
    assert round(math.sqrt(math.pi / 2) * 0.04 / math.sqrt(1000), 4) == 0.0016


@pytest.mark.parametrize(
    "call",
    [
        lambda: forest.plant(0, 0.5, 1),
        lambda: forest.plant(101, 0.5, 1),
        lambda: forest.plant(5, 1.1, 1),
        lambda: forest.plant(5, 0.5, -1),
        lambda: forest.plant(5, 0.5, 2**32),
        lambda: forest.burn(5, "hexagonal", 0.5, 1),
        lambda: forest.thresholds(5, "square", 0, 1),
        lambda: forest.thresholds(5, "square", forest.MOST_FORESTS + 1, 1),
        lambda: forest.crossing_counts(5, "square"),
        lambda: forest.crossing_share([], 0.5),
        lambda: forest.half_point([]),
        lambda: forest_spread([]),
        lambda: forest_sweep(5, "square", (0.5,), 0, 1),
        lambda: forest.uniforms(1, forest.MOST_SIZE**2 + 1),
    ],
)
def test_the_forest_refuses_what_it_cannot_be(call):
    with pytest.raises(ValueError):
        call()
