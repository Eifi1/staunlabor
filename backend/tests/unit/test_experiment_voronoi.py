"""Whose field is this: the engine against a plain count of spots and against every figure the page's sentences state.

The cells are held to a fine raster in which every spot is asked for its nearest well; the centring to the law that no round makes the typical
way longer; the hexagon's bound to random wells; Snow's counts to his own words (On the Mode of Communication of Cholera, 1855, read at Project
Gutenberg, 72894).
"""

from __future__ import annotations

import itertools
import json
import math
import random
import re
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.voronoi_cells import (
    APART_M,
    LONDON,
    MOST_ROUNDS,
    SIDE_M,
    TIE_M,
    Setup,
    after,
    cells,
    centres,
    course,
    figures,
    household,
    wells,
)

pytestmark = pytest.mark.unit

#: The seam the page draws between the giraffe's patches (``voronoi-views.tsx``), m.
SEAM_M = 36.0

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/voronoi"
PAGE = Setup()
STARTS = [PAGE, Setup("grid"), Setup("london"), Setup(count=2), Setup(count=30, seed=3)]


def _area(polygon: list[tuple[float, float]]) -> float:
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(polygon, polygon[1:] + polygon[:1], strict=True)) / 2


@pytest.mark.parametrize("setup", STARTS)
def test_the_cells_are_what_a_raster_of_nearest_wells_gives(setup: Setup):
    points = wells(setup)
    n = 150
    step = SIDE_M / n
    counted = [0] * len(points)
    square = 0.0
    for i in range(n):
        for j in range(n):
            spot = ((i + 0.5) * step, (j + 0.5) * step)
            near = [math.dist(spot, p) for p in points]
            counted[near.index(min(near))] += 1
            square += min(near) ** 2
    shown = figures(points)
    assert sum(shown.areas_ha) == pytest.approx(225)
    for area, spots in zip(shown.areas_ha, counted, strict=True):
        assert area == pytest.approx(spots * step * step / 10_000, abs=0.45)
    assert shown.typical_m == pytest.approx(math.sqrt(square / n**2), rel=2e-3)
    # The farthest spot is a corner of a cell, so no raster spot lies farther.
    assert shown.largest_ha == max(shown.areas_ha) and shown.smallest_ha == min(shown.areas_ha)


@pytest.mark.parametrize("setup", STARTS)
def test_every_corner_of_a_cell_is_nobody_elses(setup: Setup):
    points = wells(setup)
    farthest = 0.0
    for p, polygon in zip(points, cells(points, 0.0), strict=True):
        for corner in polygon:
            own = math.dist(corner, p)
            assert own <= min(math.dist(corner, q) for q in points) + 1e-6
            farthest = max(farthest, own)
    assert figures(points).farthest_m == pytest.approx(farthest)


@pytest.mark.parametrize("setup", STARTS)
def test_no_round_makes_the_typical_way_longer(setup: Setup):
    way = course(wells(setup))
    assert len(way) == MOST_ROUNDS + 1
    before = math.inf
    for rounds in [k / 4 for k in range(4 * MOST_ROUNDS + 1)]:
        now = figures(after(way, rounds)).typical_m
        assert now <= before + 1e-9
        before = now
    assert after(way, 0) == way[0]
    assert after(way, MOST_ROUNDS) == [pytest.approx(p) for p in way[-1]]


def test_the_middle_of_a_cell_is_its_centroid():
    points = wells(PAGE)
    for middle, polygon in zip(centres(points), cells(points, 0.0), strict=True):
        # Balanced: a fan of triangles from any corner gives the same point.
        fan = [(polygon[0], a, b) for a, b in itertools.pairwise(polygon[1:])]
        whole = _area(polygon)
        for k in (0, 1):
            assert sum(_area(list(t)) * sum(c[k] for c in t) / 3 for t in fan) / whole == pytest.approx(middle[k])


def test_twenty_wells_by_lot_as_the_page_tells_it():
    way = course(wells(PAGE))
    start, one, end = (figures(after(way, r)) for r in (0, 1, 60))
    assert round(start.typical_m) == 247 and round(one.typical_m) == 170 and round(end.typical_m) == 138
    assert round(start.hexagon_m) == 134
    assert end.typical_m / end.hexagon_m - 1 == pytest.approx(0.025, abs=0.0005)
    assert (round(start.largest_ha, 1), round(start.smallest_ha, 1)) == (29.2, 2.8)
    assert (round(end.largest_ha, 1), round(end.smallest_ha, 1)) == (13.0, 8.8)
    # The first round does most of it.
    assert round(start.typical_m - one.typical_m) == 77 and round(start.typical_m - end.typical_m) == 109


def test_the_square_grid_is_at_rest_and_not_the_best():
    grid = wells(Setup("grid"))
    now = figures(grid)
    assert centres(grid) == [pytest.approx(p) for p in grid]
    assert round(now.typical_m, 1) == 153.1 and round(now.hexagon_m, 1) == 150.2
    assert now.typical_m / now.hexagon_m - 1 == pytest.approx(0.019, abs=0.0005)
    for i in range(16):
        for dx, dy in ((100, 60), (30, 0), (0, -100)):
            nudged = list(grid)
            nudged[i] = (grid[i][0] + dx, grid[i][1] + dy)
            assert figures(course(nudged)[-1]).typical_m == pytest.approx(152.9, abs=0.05)


def test_a_well_of_the_grid_nudged_slantwise_mostly_ends_at_152_9_m_and_else_at_153_0():
    grid = wells(Setup("grid"))
    ends = []
    for i, dx, dy in itertools.product(range(16), (-100, -30, 30, 100), (-1, 1)):
        nudged = list(grid)
        nudged[i] = (grid[i][0] + dx, grid[i][1] + dy * abs(dx))
        ends.append(f"{figures(course(nudged)[-1]).typical_m:.1f}")
    assert (ends.count("152.9"), ends.count("153.0"), len(ends)) == (96, 32, 128)


def test_no_wells_beat_the_hexagon():
    rng = random.Random(1953)
    for count in (2, 7, 16, 30):
        for _ in range(12):
            points = [(rng.uniform(0, SIDE_M), rng.uniform(0, SIDE_M)) for _ in range(count)]
            assert figures(points).typical_m > figures(points).hexagon_m
            assert figures(course(points)[-1]).typical_m > figures(points).hexagon_m


def test_wells_by_lot_keep_apart_and_come_again():
    for seed in range(40):
        points = wells(Setup(count=30, seed=seed))
        assert len(points) == 30
        assert min(math.dist(a, b) for i, a in enumerate(points) for b in points[:i]) >= APART_M
        assert points == wells(Setup(count=30, seed=seed))
        assert all(0 <= x <= SIDE_M and 0 <= y <= SIDE_M for x, y in points)


def test_the_giraffes_seam_is_36_metres_wide_everywhere_inside():
    points = wells(PAGE)
    for p, whole, patch in zip(points, cells(points, 0.0), cells(points, SEAM_M), strict=True):
        assert 0 < _area(patch) < _area(whole)
        for x, y in patch:
            inside = [
                (math.dist((x, y), q) ** 2 - math.dist((x, y), p) ** 2) / (2 * math.dist(p, q))
                for q in points
                if q != p
            ]
            assert min(inside) >= SEAM_M / 2 - 1e-6


def test_londons_pumps_and_snows_ten_of_83():
    points = wells(Setup("london"))
    assert len(points) == len(LONDON) == 13
    assert all(0 < x < SIDE_M and 0 < y < SIDE_M for x, y in points)
    shown = figures(points)
    assert round(shown.areas_ha[6], 1) == 21.7
    # Its cell touches no edge of the land, so pumps off the map would not change it unless nearer than its corners' circles.
    assert all(0 < x < SIDE_M and 0 < y < SIDE_M for x, y in cells(points, 0.0)[6])
    # Snow: "the eighty-three deaths", "only ten deaths in houses situated decidedly nearer to another street pump", five of whose
    # families "always sent to the pump in Broad Street", three were children who went to school near it.
    assert 83 - 10 == 73
    for code in ("de-CH", "en", "es", "fr", "it", "hu", "zh"):
        text = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["voronoi"]
        assert {"83", "73"} <= set(re.findall(r"\d+", text["model"]["snow"]))


def test_whose_the_house_is():
    points = wells(PAGE)
    home = household(points, (PAGE.house_x, PAGE.house_y))
    assert (home.well + 1, round(home.near_m), home.second + 1, round(home.far_m), home.ties) == (11, 131, 19, 174, 1)
    grid = wells(Setup("grid"))
    # On a side two are as near, at a corner of the grid four.
    assert household(grid, (375, 200)).ties == 2
    assert household(grid, (375, 375)).ties == 4
    assert household(grid, (375 + TIE_M, 200)).ties == 1


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"start": "circle"}, "scattered, grid, london"),
        ({"count": 1}, "2 to 30"),
        ({"count": 2.5}, "2 to 30"),
        ({"seed": -1}, "4294967295"),
        ({"rounds": 61}, "0 to 60"),
        ({"rounds": math.nan}, "0 to 60"),
        ({"house_x": 1501}, "on the land"),
    ],
)
def test_what_is_not_on_the_page_is_refused(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)  # type: ignore[arg-type]


def test_the_check_cases_hold():
    held = {r.key: r for r in results("voronoi")}
    assert list(held) == ["broad", "border", "corner", "square", "hexagon", "halves"]
    assert all(r.deviation <= r.tolerance for r in held.values())
    shown = {key: round(r.expected, 1) for key, r in held.items()}
    assert shown == {
        "broad": 21.7,
        "border": 192.3,
        "corner": 284.1,
        "square": 153.1,
        "hexagon": 150.2,
        "halves": 484.1,
    }
    # The steps' numbers.
    assert math.dist((657.1, 742.7), (286.4, 845.4)) == pytest.approx(384.6, abs=0.1)
