"""To Tokyo by way of Greenland? (``great_circle.py``) against the physics its page states.

Every figure in the page's sentences is asserted here: Zurich to Tokyo, 9595 km tight and 10,988 km on the map's straight line, 65.8°
north, the courses 37°, 150° and 97°; what the bend saves elsewhere; the way that crosses Greenland and the one that does not; the
detour by Anchorage; the map's stretch at 60°; the checks. The engine against a second reckoning: arrows from the Earth's middle, small
steps along both ways, and the finger tried at every tenth of a degree.
"""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import great_circle as engine
from staunlabor.domain.experiments.map_outlines import OUTLINES

pytestmark = pytest.mark.unit

WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/shortestflight/en.json"
ANCHORAGE = (61 + 10 / 60 + 27 / 3600, -(149 + 59 / 60 + 54 / 3600))
PAIRS = list(itertools.permutations(engine.PLACES, 2))


def flight(start: str, goal: str, finger: float = 0.0) -> engine.Flight:
    return engine.Flight(*engine.PLACES[start], *engine.PLACES[goal], finger)


def arrow(place: engine.Point) -> tuple[float, float, float]:
    lat, lon = map(math.radians, place)
    return math.cos(lat) * math.cos(lon), math.cos(lat) * math.sin(lon), math.sin(lat)


def km(p: engine.Point, q: engine.Point) -> float:
    """By the chord between the two places, not by the engine's angle."""
    return 2 * math.asin(min(1.0, math.dist(arrow(p), arrow(q)) / 2)) * engine.EARTH_KM


def greenland(place: engine.Point) -> bool:
    lat, lon = place
    ring = OUTLINES["greenland"][0]
    corners = list(zip(ring[1::2], ring[::2], strict=True))
    crossings = 0
    for (lat1, lon1), (lat2, lon2) in itertools.pairwise([*corners, corners[0]]):
        if (lat1 > lat) != (lat2 > lat) and lon < lon1 + (lat - lat1) / (lat2 - lat1) * (lon2 - lon1):
            crossings += 1
    return crossings % 2 == 1


def tight(start: str, goal: str) -> list[engine.Point]:
    best = engine.figures(flight(start, goal)).best_deg
    return engine.ways(flight(start, goal, best), 200).string


def test_the_page_starts_with_the_string_on_the_map_s_line_from_zurich_to_tokyo():
    page = engine.Flight()
    f = engine.figures(page)
    assert (page.start_lat, page.start_lon) == engine.PLACES["zurich"]
    assert (page.goal_lat, page.goal_lon) == engine.PLACES["tokyo"]
    assert f"{f.line_deg:.1f}" == "41.9" == f"{page.finger_deg}"
    assert engine.EARTH_KM == 6371
    # The chart's two marks, and what the status line says at the start.
    assert f"{f.string_km:.0f} {f.string_km - f.great_km:.0f}" == "10700 1106"


def test_zurich_to_tokyo_as_the_page_tells_it():
    f = engine.figures(engine.Flight())
    assert f"{f.great_km:.0f} {f.line_km:.0f} {f.line_km - f.great_km:.0f}" == "9595 10988 1393"
    assert f"{100 * (f.line_km / f.great_km - 1):.0f}" == "15"
    assert f"{f.furthest_deg:.1f} {f.best_deg:.1f}" == "65.8 65.7"
    assert [f"{v:.0f}" for v in (f.start_course_deg, f.goal_course_deg, f.line_course_deg)] == ["37", "150", "97"]


def test_not_every_bend_saves_much():
    saved = {pair: (f := engine.figures(flight(*pair))).line_km - f.great_km for pair in PAIRS}
    assert f"{saved['zurich', 'new_york']:.0f}" == "302"
    assert 0 < saved["tokyo", "sydney"] < 1
    assert all(v >= -1e-9 for v in saved.values())
    # Along the equator and along a meridian the two lines are one.
    for ends in ((0.0, 10.0, 0.0, 95.0), (-20.0, 30.0, 55.0, 30.0)):
        f = engine.figures(engine.Flight(*ends, 0.0))
        assert f.line_km == pytest.approx(f.great_km, rel=1e-12)
    f = engine.figures(engine.Flight(60.0, 0.0, 60.0, 90.0, 60.0))
    assert f"{100 * (f.line_km / f.great_km - 1):.1f}" == "8.7"
    # Along a parallel: R·cos φ·Δλ.
    assert f.line_km == pytest.approx(engine.EARTH_KM * math.cos(math.radians(60)) * math.pi / 2, rel=1e-12)


def test_greenland_lies_on_the_way_to_san_francisco_and_not_to_tokyo():
    assert any(greenland(place) for place in tight("zurich", "san_francisco"))
    assert not any(greenland(place) for place in tight("zurich", "tokyo"))
    # Over Siberia: at its northernmost the way is between the Urals (60° E) and the Yenisei's east.
    north = max(tight("zurich", "tokyo"))
    assert 60 < north[1] < 90
    # By way of Anchorage, where they refuelled.
    detour = km(engine.PLACES["zurich"], ANCHORAGE) + km(ANCHORAGE, engine.PLACES["tokyo"])
    assert f"{detour:.0f}" == "13296"


def test_the_map_draws_a_kilometre_at_60_degrees_twice_as_long():
    heights = [math.asinh(math.tan(math.radians(lat))) for lat in (59.99, 60.01)]
    assert (heights[1] - heights[0]) / math.radians(0.02) == pytest.approx(2, rel=1e-6)
    assert 1 / math.cos(math.radians(60)) == pytest.approx(2)


@pytest.mark.parametrize(("start", "goal"), PAIRS)
def test_the_string_is_shortest_where_the_great_circle_crosses_the_finger_s_meridian(start: str, goal: str):
    f = engine.figures(flight(start, goal))
    assert f.great_km == pytest.approx(km(engine.PLACES[start], engine.PLACES[goal]), rel=1e-9)
    assert abs(f.best_deg) < engine.FINGER_DEG
    assert engine.string_km(flight(start, goal, f.best_deg)) == pytest.approx(f.great_km, rel=1e-12)
    tried = [i / 10 for i in range(-800, 801)]
    lengths = {deg: engine.string_km(flight(start, goal, deg)) for deg in tried}
    # Between New York and Valparaíso the valley is nearly flat: compared by length, not by place.
    assert min(lengths.values()) == pytest.approx(f.great_km, abs=0.05)
    assert min(lengths.values()) >= f.great_km - 1e-9
    assert min(lengths, key=lengths.__getitem__) == pytest.approx(f.best_deg, abs=0.06)
    # The slider's nearest tenth of a degree is tight as the page counts it: within half a kilometre.
    assert engine.string_km(flight(start, goal, round(f.best_deg, 1))) - f.great_km < 0.5


@pytest.mark.parametrize(("start", "goal"), PAIRS)
def test_both_ways_are_as_long_as_told_and_the_line_is_straight_on_the_map(start: str, goal: str):
    f = engine.figures(flight(start, goal, 55.0))
    w = engine.ways(flight(start, goal, 55.0), 400)
    for way, length in ((w.string, f.string_km), (w.line, f.line_km)):
        assert sum(km(p, q) for p, q in itertools.pairwise(way)) == pytest.approx(length, rel=1e-4)
        assert way[0] == pytest.approx(engine.PLACES[start])
        assert math.dist(arrow(way[-1]), arrow(engine.PLACES[goal])) < 1e-12
    assert w.string[400][0] == pytest.approx(55.0)
    flat = [(math.radians(lon), math.asinh(math.tan(math.radians(lat)))) for lat, lon in w.line]
    (x0, y0), (x1, y1) = flat[0], flat[-1]
    assert all((x - x0) * (y1 - y0) == pytest.approx((y - y0) * (x1 - x0), abs=1e-9) for x, y in flat)
    assert math.degrees(math.atan2(x1 - x0, y1 - y0)) % 360 == pytest.approx(f.line_course_deg)
    # On the map's line the finger's meridian is met at line_deg.
    assert w.line[200][0] == pytest.approx(f.line_deg)
    # The globe is seen from over the middle of the shortest way: half of it on either side.
    assert km(engine.PLACES[start], w.middle) == pytest.approx(f.great_km / 2)
    assert km(w.middle, engine.PLACES[goal]) == pytest.approx(f.great_km / 2)


@pytest.mark.parametrize(("start", "goal"), PAIRS)
def test_the_course_and_the_furthest_place_are_those_of_the_way_itself(start: str, goal: str):
    f = engine.figures(flight(start, goal))
    way = engine.ways(flight(start, goal, f.best_deg), 1000).string
    assert max((lat for lat, _ in way), key=abs) == pytest.approx(f.furthest_deg, abs=1e-4)
    for (p, q), told in ((way[:2], f.start_course_deg), (way[-2:], f.goal_course_deg)):
        east = math.radians(q[1] - p[1]) * math.cos(math.radians((p[0] + q[0]) / 2))
        turned = math.degrees(math.atan2(east, math.radians(q[0] - p[0]))) - told
        assert (turned + 180) % 360 - 180 == pytest.approx(0, abs=0.05)
    # cos φ·sin α is the same at both ends.
    held = [
        math.cos(math.radians(engine.PLACES[town][0])) * math.sin(math.radians(course))
        for town, course in ((start, f.start_course_deg), (goal, f.goal_course_deg))
    ]
    assert held[0] == pytest.approx(held[1], abs=1e-12)


def test_the_engine_refuses_what_is_no_flight():
    town = engine.PLACES["zurich"]
    for values, says in (
        ((70.1, 0.0, 0.0, 10.0, 0.0), "within 70 degrees"),
        ((0.0, 0.0, math.nan, 10.0, 0.0), "within 70 degrees"),
        ((0.0, 0.0, 10.0, 181.0, 0.0), "-180 to 180"),
        ((0.0, 0.0, 10.0, 10.0, 80.1), "within 80 degrees"),
        ((10.0, 0.0, 10.0, 176.0, 0.0), "at most 175 degrees"),
        ((*town, *town, 0.0), "two places"),
    ):
        with pytest.raises(ValueError, match=says):
            engine.Flight(*values)
    for steps in (0, 1001):
        with pytest.raises(ValueError, match="1 to 1000 steps"):
            engine.ways(engine.Flight(), steps)


def test_the_checks_hold_and_are_what_their_words_state():
    found = {r.key: r for r in results("shortestflight")}
    assert list(found) == ["distance", "course", "sixty_great", "sixty_line", "furthest", "string"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.key for r in found.values() if r.derived] == ["furthest", "string"]
    assert f"{math.radians(168.56) * 6371:.0f}" == "18743" == f"{found['distance'].measured:.0f}"
    assert f"{found['course'].measured:.2f}" == "265.59" and f"{360 - 94.41:.2f}" == "265.59"
    assert [f"{found[k].expected:.0f} {found[k].measured:.0f}" for k in ("sixty_great", "sixty_line")] == [
        "4602 4605",
        "5000 5004",
    ]
    assert f"{100 * (2700 / 2485 - 1):.1f}" == "8.7"
    assert f"{-math.cos(math.radians(56.74)):.4f} {found['furthest'].measured:.2f}" == "-0.5484 -33.26"
    middle = (60.0, (engine.PLACES["zurich"][1] + engine.PLACES["tokyo"][1]) / 2)
    parts = [km(engine.PLACES[town], middle) for town in ("zurich", "tokyo")]
    assert [f"{part:.0f}" for part in parts] == ["4348", "5315"] and f"{found['string'].measured:.0f}" == "9663"
    assert f"{(engine.PLACES['tokyo'][1] - engine.PLACES['zurich'][1]) / 2:.2f}" == "65.92"


def test_the_figures_asserted_here_are_the_ones_the_page_writes():
    text = WORDS.read_text(encoding="utf-8").replace("\u00a0", " ")
    page = json.loads(text)["experiments"]["shortestflight"]
    said = {
        "sweet.why": ("9595 km", "10 988 km", "1393 km", "15 %"),
        "sweet.greenland": ("65.8° north", "13 296 km"),
        "model.course_numbers": ("37°", "150°", "97°"),
        "model.when": ("302 km", "less than 1 km", "8.7 %"),
        "computed.best": ("65.7°",),
    }
    for key, figures in said.items():
        part, name = key.split(".")
        assert all(figure in page[part][name] for figure in figures), key
