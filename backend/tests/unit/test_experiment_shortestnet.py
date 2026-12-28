"""The shortest network: the engine against the numbers its page states and against a search that knows nothing of its formulas.

Every figure in the page's sentences is asserted here: the square's three networks, the rectangle where the film stops at the longer one, the side
ratio up to which there are two valleys, the way from corner to corner, the triangle's saving, the number of networks; that no crossings off the
middle line and no other pairing of the towns do better; the film's end from every start; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import shortestnet_figures as figures
from staunlabor.domain.experiments.steiner_tree import SIDE_KM, STEP_S, WAYS, Setup, film, wirings

pytestmark = pytest.mark.unit

PAGE = Setup()
RECTANGLES = [(100.0, 100.0), (100.0, 75.0), (140.0, 80.0), (50.0, 150.0), (150.0, 50.0), (150.0, 150.0)]


def _searched(width: float, height: float) -> float:
    """The shortest network over two crossings anywhere, for each pairing of the towns: every crossing goes to its neighbours' mean, weighted by
    one over their distance, again and again (Weiszfeld), which for lengths of roads ends at the least of them."""
    towns = [(0.0, 0.0), (width, 0.0), (width, height), (0.0, height)]
    best = math.inf
    for mate in (1, 2, 3):
        first = [towns[0], towns[mate]]
        second = [town for i, town in enumerate(towns) if i not in (0, mate)]
        p, q = (0.31 * width, 0.42 * height), (0.63 * width, 0.57 * height)

        def mean(at: tuple[float, float], near: list[tuple[float, float]]) -> tuple[float, float]:
            weights = [1 / math.hypot(math.dist(at, other), 1e-7) for other in near]
            x, y = (sum(w * other[k] for w, other in zip(weights, near, strict=True)) / sum(weights) for k in (0, 1))
            return x, y

        for _ in range(4000):
            p = mean(p, [*first, q])
            q = mean(q, [*second, p])
        length = math.dist(p, q) + sum(math.dist(p, t) for t in first) + sum(math.dist(q, t) for t in second)
        best = min(best, length)
    return best


def test_the_square_takes_300_then_283_then_273_kilometres():
    cross = figures(PAGE)
    assert cross.sides_km == 300
    assert cross.length_km == cross.cross_km == pytest.approx(282.8, abs=0.05)
    assert cross.angle_deg == pytest.approx(90)
    rest = figures(Setup(gap=42.3))
    assert rest.length_km == pytest.approx(273.2, abs=0.05) == rest.shortest_km
    assert rest.angle_deg == pytest.approx(120, abs=0.05)
    assert cross.rest_km == pytest.approx(42.3, abs=0.05)
    assert 1 - rest.shortest_km / rest.sides_km == pytest.approx(0.089, abs=0.0005)
    assert rest.sides_km - rest.shortest_km == pytest.approx(26.8, abs=0.05)


@pytest.mark.parametrize(("width", "height"), RECTANGLES)
def test_no_crossings_anywhere_join_the_towns_with_less_road(width: float, height: float):
    assert _searched(width, height) == pytest.approx(figures(Setup(width, height)).shortest_km, rel=1e-5)


def test_the_film_stops_in_a_valley_that_is_not_the_deepest():
    stuck = film(Setup(100, 75, "up"), 30)
    assert stuck.way == "up"
    now = figures(stuck)
    assert stuck.gap == now.rest_km == pytest.approx(17.26, abs=0.005)
    assert now.length_km == pytest.approx(248.2, abs=0.05)
    assert now.shortest_km == pytest.approx(229.9, abs=0.05)
    assert now.length_km - now.shortest_km == pytest.approx(18.3, abs=0.05)
    # The three sides and a single crossing are alike there, by chance.
    assert now.sides_km == now.cross_km == 250
    # Every small shift makes it longer.
    for shift in (-0.5, 0.5):
        assert figures(Setup(100, 75, "up", stuck.gap + shift)).length_km > now.length_km


def test_two_valleys_up_to_a_side_1_73_times_the_other():
    assert math.sqrt(3) == pytest.approx(1.73, abs=0.005)
    for width, height in itertools.product(range(50, 151, 7), repeat=2):
        both = all(figures(Setup(width, height, way)).rest_km is not None for way in WAYS)
        assert both == (max(width, height) < math.sqrt(3) * min(width, height))


def test_where_there_is_no_rest_the_film_parts_the_other_way():
    start = Setup(150, 50, "up", 50)
    assert figures(start).rest_km is None and figures(start).pull == -1
    lengths = [figures(Setup(150, 50, "up", gap)).length_km for gap in range(0, 51, 5)]
    assert lengths == sorted(lengths)
    end = film(start, 30)
    assert end.way == "across" and end.gap == pytest.approx(121.13, abs=0.005)
    assert figures(end).length_km == pytest.approx(236.6, abs=0.05) == figures(end).shortest_km


@pytest.mark.parametrize("way", WAYS)
@pytest.mark.parametrize(("width", "height"), list(itertools.product((*SIDE_KM, 87.0, 100.0), repeat=2)))
def test_from_anywhere_the_film_ends_at_120_degrees_and_never_grows(width: float, height: float, way: str):
    along = width if way == "across" else height
    for share in (0.0, 0.5, 1.0):
        s = Setup(width, height, way, along * share)  # type: ignore[arg-type]
        before = figures(s).length_km
        for _ in range(40):
            s = film(s, 0.4)
            now = figures(s).length_km
            assert now <= before + 1e-9
            before = now
        assert s.gap == figures(s).rest_km
        assert figures(s).angle_deg == pytest.approx(120)


def test_the_pull_is_what_the_length_loses_when_the_crossings_part():
    for gap in (5.0, 42.0, 90.0):
        slope = (figures(Setup(gap=gap + 1e-4)).length_km - figures(Setup(gap=gap - 1e-4)).length_km) / 2e-4
        assert -slope == pytest.approx(figures(Setup(gap=gap)).pull, abs=1e-6)
    # Too close together the angle is under 120° and they are pulled apart; too far, the other way round.
    close, wide = figures(Setup(gap=42.0)), figures(Setup(gap=43.0))
    assert close.angle_deg < 120 < wide.angle_deg and close.pull > 0 > wide.pull
    # 100 km/s for a pull of one road.
    assert film(PAGE, STEP_S).gap == pytest.approx(100 * figures(PAGE).pull * STEP_S)


def test_little_road_is_not_a_short_trip():
    rest = figures(PAGE).rest_km
    assert rest is not None
    # From A to C: out to a crossing, along the road between them, out again.
    assert rest + 2 * math.hypot((100 - rest) / 2, 50) == pytest.approx(157.7, abs=0.05)
    assert math.hypot(100, 100) == pytest.approx(141.4, abs=0.05)


def test_the_equilateral_triangle_saves_13_4_percent_more_than_any_rectangle_here():
    # Two sides against three roads to the middle, √3 (Wikipedia, "Gilbert–Pollak conjecture").
    triangle = 1 - math.sqrt(3) / 2
    assert triangle == pytest.approx(0.134, abs=0.0005)
    for width, height in itertools.product(range(50, 151, 10), repeat=2):
        shown = figures(Setup(width, height))
        assert 1 - shown.shortest_km / shown.sides_km < triangle


def test_the_table_counts_the_networks():
    assert [wirings(n) for n in (3, 4, 6, 8, 10, 12)] == [1, 3, 105, 10_395, 2_027_025, 654_729_075]
    assert all(wirings(n) == math.factorial(2 * n - 4) // (math.factorial(n - 2) * 2 ** (n - 2)) for n in range(3, 13))


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"way": "down"}, "across, up"),
        ({"width": 49.0}, "width must be 50 to 150"),
        ({"height": math.nan}, "height must be 50 to 150"),
        ({"gap": -1.0}, "between the towns"),
        ({"way": "up", "height": 60.0, "gap": 61.0}, "between the towns"),
    ],
)
def test_what_is_not_on_the_page_is_refused(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)  # type: ignore[arg-type]


def test_a_film_or_a_count_out_of_bounds_is_refused():
    with pytest.raises(ValueError, match="0 to 60"):
        film(PAGE, 61)
    with pytest.raises(ValueError, match="3 to 12"):
        wirings(13)


def test_the_check_cases_hold():
    held = {r.key: r for r in results("shortestnet")}
    assert list(held) == ["square", "sides", "angle", "trap", "turn", "count"]
    assert all(r.deviation <= r.tolerance for r in held.values())
    shown = {key: round(r.expected, 1) for key, r in held.items()}
    assert shown == {"square": 273.2, "sides": 300, "angle": 120, "trap": 248.2, "turn": 236.6, "count": 2_027_025}
    # The settings' distances, and the steps' roads.
    assert 140 - 80 / math.sqrt(3) == pytest.approx(93.8, abs=0.05)
    assert 50 / math.sin(math.radians(60)) == pytest.approx(57.74, abs=0.005)
    assert 25 / math.sin(math.radians(60)) == pytest.approx(28.87, abs=0.005)
    assert 200 / math.sin(math.radians(60)) == pytest.approx(230.94, abs=0.005)
    assert 100 / math.sin(math.radians(60)) == pytest.approx(115.47, abs=0.005)
