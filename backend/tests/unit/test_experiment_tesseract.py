"""The shadow of a four-dimensional cube (``tesseract``): the body, its turns, its shadow in both lights, and the volumes of the
cells' shadows, held against closed forms and convex hulls worked out here.

Every figure the page and its cards state is asserted here, with the engine's refusals and the check cases' words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import combinations, product
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import tesseract as checks
from staunlabor.domain.experiments import hypercube as engine
from staunlabor.domain.experiments import tesseract_cube, tesseract_figures, tesseract_shadow

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
SUN = engine.Setup(light="sun")
FLAT_DEG = 70.528779365509308
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/tesseract"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
TURNS = [(24.0, 0.0, 0.0), (70.0, 20.0, 0.0), (133.0, 17.0, 62.0), (200.0, 80.0, 45.0), (287.5, 71.0, 8.0)]


def _words(code: str) -> dict:
    return json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"]


def _posed(name: str, light: str = "sun") -> engine.Setup:
    return engine.Setup(*engine.POSES[name], light=light)


def _parts(n: int, m: int) -> int:
    """How many parts of dimension m a cube of dimension n has, counted: m directions free, the others at either end."""
    return sum(1 for _ in product(combinations(range(n), m), product((0, 1), repeat=n - m)))


def _area_within(points: list[tuple[float, float]]) -> float:
    """The area of a flat convex hull: Andrew's chain, first along the bottom, then back along the top."""
    ring: list[tuple[float, float]] = []
    for way in (sorted(points), sorted(points, reverse=True)):
        chain: list[tuple[float, float]] = []
        for x, y in way:
            while len(chain) > 1:
                (p, q), (r, s) = chain[-2:]
                if (r - p) * (y - q) - (s - q) * (x - p) > 1e-12:
                    break
                chain.pop()
            chain.append((x, y))
        ring += chain[:-1]
    return sum(x * t - s * y for (x, y), (s, t) in zip(ring, ring[1:] + ring[:1], strict=True)) / 2


def _hull_volume(points: list[tuple[float, float, float]]) -> float:
    """The volume of a convex hull by brute force: every plane through three points with all others on one side is a face, and
    the pyramid over it from the middle, which is 0, is its area by its distance by a third."""
    seen: set[tuple[float, ...]] = set()
    volume = 0.0
    for a, b, c in combinations(points, 3):
        u, v = ([q[i] - a[i] for i in range(3)] for q in (b, c))
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
        size = math.hypot(*n)
        if size < 1e-9:
            continue
        n = [x / size for x in n]
        away = [sum(n[i] * (p[i] - a[i]) for i in range(3)) for p in points]
        if max(away) > 1e-9 and min(away) < -1e-9:
            continue
        if max(away) > 1e-9:
            n = [-x for x in n]
        reach = sum(n[i] * a[i] for i in range(3))
        key = tuple(round(x, 7) + 0.0 for x in (*n, reach))
        if key in seen:
            continue
        seen.add(key)
        first = [x / math.hypot(*u) for x in u]
        side = [n[1] * first[2] - n[2] * first[1], n[2] * first[0] - n[0] * first[2], n[0] * first[1] - n[1] * first[0]]
        face = [p for p, d in zip(points, away, strict=True) if abs(d) < 1e-9]
        flat = [(sum(first[i] * p[i] for i in range(3)), sum(side[i] * p[i] for i in range(3))) for p in face]
        volume += reach * _area_within(flat) / 3
    return volume


def test_the_body_has_the_parts_the_page_counts():
    assert [_parts(4, m) for m in range(4)] == [16, 32, 24, 8]
    assert all(_parts(n, m) == 2 ** (n - m) * math.comb(n, m) for n in range(5) for m in range(n + 1))
    assert len(engine.CORNERS) == 16
    assert len(set(engine.EDGES)) == 32
    assert all(math.dist(engine.CORNERS[a], engine.CORNERS[b]) == 1 for a, b in engine.EDGES)
    # A and B have twelve edges each, eight join them.
    assert [sum((a >= 8) + (b >= 8) == n for a, b in engine.EDGES) for n in (2, 0, 1)] == [12, 12, 8]


@pytest.mark.parametrize("turn", TURNS)
def test_a_turn_leaves_the_body_as_it_is(turn):
    placed = engine.turned(engine.Setup(*turn))
    for a, b in combinations(range(16), 2):
        assert math.dist(placed[a], placed[b]) == pytest.approx(math.dist(engine.CORNERS[a], engine.CORNERS[b]))


def test_the_first_turn_leaves_y_and_z_alone():
    for before, after in zip(engine.CORNERS, engine.turned(replace(PAGE, turn_deg=133)), strict=True):
        assert after[1:3] == pytest.approx(before[1:3])


def test_at_the_start_a_cube_of_half_the_edge_sits_in_the_large_one():
    places = tesseract_shadow(PAGE)
    outer, inner = math.dist(places[8], places[9]), math.dist(places[0], places[1])
    assert (outer, inner) == pytest.approx((1.5, 0.75))
    assert inner / outer == pytest.approx((1.5 - 0.5) / (1.5 + 0.5)) == pytest.approx(0.5)
    shown = tesseract_figures(PAGE)
    assert (shown.cell_a, -shown.cell_b) == pytest.approx((1.5**3, 0.75**3))
    assert (round(shown.cell_a, 2), round(-shown.cell_b, 2)) == (3.38, 0.42)
    # The other six are truncated pyramids that share the room between the two.
    assert 6 * abs(tesseract_figures(replace(PAGE, turn_deg=90)).cell_a) == pytest.approx(1.5**3 - 0.75**3)


def test_the_nearer_the_lamp_the_smaller_the_inner_cube():
    shares = []
    for lamp in (1.5, 2.0, 3.0, 4.0):
        shown = tesseract_figures(replace(PAGE, lamp=lamp))
        shares.append((abs(shown.cell_b) / shown.cell_a) ** (1 / 3))
    assert shares == sorted(shares)
    assert shares == pytest.approx([(d - 0.5) / (d + 0.5) for d in (1.5, 2.0, 3.0, 4.0)])


def test_a_is_flat_once_and_then_turned_inside_out():
    flat = tesseract_figures(PAGE).flat_deg
    assert flat == pytest.approx(FLAT_DEG)
    assert round(flat, 1) == 70.5
    assert math.cos(math.radians(flat)) == pytest.approx(1 / (2 * 1.5))
    sizes = [tesseract_figures(replace(PAGE, turn_deg=float(d))).cell_a for d in range(181)]
    assert all(size > 0 for size in sizes[:71])
    assert all(size < 0 for size in sizes[71:])
    # First flat, then the truncated pyramid at the side, at last the inner cube, now a mirror image of the first.
    assert (sizes[90], sizes[180]) == pytest.approx((-0.4921875, -(0.75**3)))
    start, end = tesseract_shadow(PAGE), tesseract_shadow(replace(PAGE, turn_deg=180))
    for n in range(8, 16):
        x, y, z = (place / 2 for place in start[n])
        assert end[n] == pytest.approx((-x, y, z))


def test_a_and_b_change_places_in_half_a_turn():
    for turn in (0.0, 24.0, 70.0, 90.0, 133.0, 180.0):
        one, other = (tesseract_figures(replace(PAGE, turn_deg=t)) for t in (turn, 180 - turn))
        assert one.cell_a == pytest.approx(other.cell_b)
        assert one.height_a == pytest.approx(-other.height_a)


@pytest.mark.parametrize("turn", TURNS)
@pytest.mark.parametrize(("lamp", "light"), [(1.5, "lamp"), (4.0, "lamp"), (1.5, "sun")])
def test_the_cells_facing_the_light_fill_the_shadow_once(turn, lamp, light):
    setup = engine.Setup(*turn, lamp=lamp, light=light)
    assert tesseract_figures(setup).whole == pytest.approx(_hull_volume(tesseract_shadow(setup)), rel=1e-6)


@pytest.mark.parametrize("turn", TURNS)
def test_the_cells_facing_the_lamp_are_counted_as_their_outer_side_is(turn):
    setup = engine.Setup(*turn)
    # How high above the centre the middle of the cell at the end of each direction is, twice over: the cosine to the lamp.
    placed = engine.turned(setup)
    ends = [placed[1 << axis][3] - placed[0][3] for axis in range(4)]
    assert tesseract_figures(setup).facing == sum(1.5 * abs(end) > 0.5 for end in ends)
    assert math.hypot(*ends) == pytest.approx(1)
    in_sun = tesseract_figures(replace(setup, light="sun"))
    assert in_sun.whole == pytest.approx(sum(abs(end) for end in ends))
    assert in_sun.cell_a == pytest.approx(-in_sun.cell_b) == pytest.approx(ends[3])


def test_in_sunlight_the_four_poses_give_the_bodies_the_page_names():
    volumes = {name: tesseract_figures(_posed(name)).whole for name in engine.POSES}
    assert volumes == pytest.approx({"cell": 1, "face": math.sqrt(2), "edge": math.sqrt(3), "corner": 2})
    assert [round(v, 2) for v in volumes.values()] == [1.0, 1.41, 1.73, 2.0]
    assert [tesseract_figures(_posed(name)).facing for name in engine.POSES] == [1, 2, 3, 4]
    # The hexagonal prism has the edge along z, one edge long, and a hexagon of area √3 round it.
    prism = tesseract_shadow(_posed("edge"))
    assert {round(abs(z), 9) for _, _, z in prism} == {0.5}
    assert len({(round(x, 9) + 0.0, round(y, 9) + 0.0) for x, y, _ in prism}) == 7
    # Of the rhombic dodecahedron's sixteen corners' shadows two fall on the middle; every edge's is √(3/4) long.
    places = tesseract_shadow(_posed("corner"))
    assert sum(math.hypot(*p) < 1e-12 for p in places) == 2
    assert [math.dist(places[a], places[b]) for a, b in engine.EDGES] == pytest.approx([math.sqrt(0.75)] * 32)
    assert round(math.sqrt(0.75), 3) == 0.866
    assert round(engine.POSES["corner"][1], 2) == 35.26


def test_no_shadow_in_sunlight_is_larger_than_the_corners():
    largest = max(
        tesseract_figures(engine.Setup(a, b, c, light="sun")).whole
        for a in range(0, 361, 15)
        for b in range(0, 91, 10)
        for c in range(0, 91, 10)
    )
    assert largest <= 2 + 1e-12


def test_in_sunlight_a_and_b_cover_each_other_until_one_turns_them():
    places = tesseract_shadow(SUN)
    for below, above in zip(places[:8], places[8:], strict=True):
        assert below == pytest.approx(above)
    moved = tesseract_shadow(replace(SUN, turn_deg=20.0))
    shifts = [tuple(b - a for a, b in zip(p, q, strict=True)) for p, q in zip(moved[:8], moved[8:], strict=True)]
    for shift in shifts:
        assert shift == pytest.approx((-math.sin(math.radians(20)), 0, 0))
    assert tesseract_figures(SUN).flat_deg == pytest.approx(90)
    quarter = tesseract_figures(replace(SUN, turn_deg=90))
    assert (quarter.cell_a, quarter.cell_b) == pytest.approx((0, 0), abs=1e-12)


def test_the_common_cube_does_the_same_one_direction_lower():
    body, flat = tesseract_cube(PAGE)
    assert math.dist(flat[4], flat[5]) == pytest.approx(1.5)
    assert math.dist(flat[0], flat[1]) == pytest.approx(0.75)
    for turn in TURNS:
        body, flat = tesseract_cube(engine.Setup(*turn))
        # The hypercube's shadow without its third turn, looked at along z, lies over the cube's where w is the same.
        solid = tesseract_shadow(engine.Setup(turn[0], turn[1], 0.0))
        for n in range(8):
            four = (n & 3) | (n >> 2) << 3
            assert solid[four][:2] == pytest.approx(flat[n])
        assert math.dist(body[0], body[7]) == pytest.approx(math.sqrt(3))


def test_there_may_be_no_turn_at_which_a_is_flat():
    assert tesseract_figures(engine.Setup(second_deg=80.0)).flat_deg is None
    assert tesseract_figures(engine.Setup(second_deg=90.0, light="sun")).flat_deg is None
    leaning = engine.Setup(second_deg=35.0, third_deg=20.0, lamp=2.5)
    flat = tesseract_figures(leaning).flat_deg
    assert flat is not None
    assert tesseract_figures(replace(leaning, turn_deg=flat)).cell_a == pytest.approx(0, abs=1e-12)


def test_no_shadow_leaves_the_drawing():
    reach = max(
        math.hypot(*place)
        for a in range(0, 361, 5)
        for b in range(0, 91, 15)
        for c in range(0, 91, 15)
        for place in tesseract_shadow(engine.Setup(a, b, c))
    )
    # The furthest a corner one edge from the middle can be thrown: where the lamp's ray just touches its sphere.
    assert reach <= 1.5 / math.sqrt(1.5**2 - 1) + 1e-12
    assert reach < 1.35


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"light": "candle"}, "a lamp or the sun"),
        ({"turn_deg": 361}, "0 to 360 degrees"),
        ({"second_deg": -1}, "0 to 90 degrees"),
        ({"third_deg": math.nan}, "0 to 90 degrees"),
        ({"lamp": 1.4}, "1.5 to 4 edges"),
    ],
)
def test_the_engine_refuses_what_the_sliders_cannot_set(change, message):
    with pytest.raises(ValueError, match=message):
        engine.Setup(**change)


def test_the_check_cases_hold(monkeypatch):
    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"tesseract": checks.CASES})
    found = {r.key: r for r in results("tesseract")}
    assert list(found) == ["edges", "nested", "frustum", "flat", "cellfirst", "cornerfirst"]
    assert all(r.deviation <= 1e-9 for r in found.values())
    expected = [found[key].expected for key in found]
    assert expected == pytest.approx([32, 0.125, 0.4921875, 0, 1, 2])
    assert found["flat"].setting["turn_deg"] == pytest.approx(FLAT_DEG)
    assert round(FLAT_DEG, 2) == 70.53


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_figures(code):
    words = _words(code)
    page, cases = words["tesseract"], words["checks"]["cases"]["tesseract"]
    number = (lambda text: text) if code in ("de-CH", "en", "zh") else (lambda text: text.replace(".", ","))
    for value in ("16", "32", "24", "8"):
        assert value in page["model"]["count"]
    assert number("1.5") in page["model"]["nested"]
    assert number("70.5°") in page["model"]["flat"]
    for value in ("1.41", "1.73", "2"):
        assert number(value) in page["computed"]["bodies"]
    assert number("0.125") in cases["nested"]["why"]
    assert number("0.492") in cases["frustum"]["why"]
    assert number("0.375") in cases["frustum"]["step"]
    assert number("0.866") in cases["cornerfirst"]["step"]
    assert set(cases) == {case.key for case in checks.CASES}
    assert all(("step" in cases[case.key]) == case.derived for case in checks.CASES)
