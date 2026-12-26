"""The bird that keeps its home clock: the engine against the physics and the words of the page ``migrationbird``.

Every figure the page's sentences state is asserted here: the shortest ways of 6672 and 11 386 km; the start on 135.4
degrees that ends 4727 km beside the goal by the stars and 161 km beside it by the clock of home; the courses that lead
there and their detours; the wind's push, half as much by the clock of home; the turn of 14 degrees an hour; Alaska's
three ways against the autumn flights of the five birds that were followed; the refusals; the checks.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import sun_compass_route as engine

pytestmark = pytest.mark.unit

START = engine.Setup()
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/migrationbird/de-CH.json"
#: The lengths of the five Alaskan wheatears' estimated ways to Africa in autumn, km (Muheim and others 2018, table 2, its
#: upper half; the lower half has the spring's ways back, 13 310 to 14 270 km).
TRACKED_KM = (12_840, 14_440, 13_970, 13_950, 14_160)


def flown(**change: object) -> engine.Figures:
    return engine.figures(replace(START, **change))  # type: ignore[arg-type]


def test_the_page_starts_on_the_shortest_ways_own_course_by_the_stars():
    assert engine.Setup("greenland", "stars", 135.4, 0.0) == START
    f = engine.figures(START)
    assert f"{f.shortest_course_deg:.1f}" == "135.4" and f"{f.shortest_km:.0f}" == "6672"
    assert f.end == "arrived" and f"{f.beside_km:.0f}" == "4727" and f"{f.flown_km:.0f}" == "8589"
    assert f"{f.nights:.0f}" == "43" and f.turned_deg == 0.0


def test_with_the_clock_of_home_the_same_start_leads_close_to_the_goal():
    f = flown(compass="home_clock")
    assert f"{f.beside_km:.0f}" == "-161" and f"{f.flown_km:.0f}" == "6638"
    assert f"{f.turned_deg:.0f}" == "34"
    # By the sunset alone it never leaves the north and ends at the pole.
    assert flown(compass="sunset").end == "pole"


def test_the_courses_that_lead_to_the_goal_and_their_detours():
    found = {c: engine.best_course("greenland", c) for c in engine.COMPASSES}
    assert found == {"stars": 155.2, "sunset": 195.7, "home_clock": 133.7}
    detours = {c: flown(compass=c, course_deg=a) for c, a in found.items()}
    assert all(abs(f.beside_km or 1e9) < 10 for f in detours.values())
    more = {c: f"{100 * (f.flown_km / f.shortest_km - 1):.0f}" for c, f in detours.items()}
    assert more == {"stars": "1", "sunset": "9", "home_clock": "0"}


def test_no_neighbouring_course_comes_closer_than_the_one_found():
    for journey, compass in itertools.product(engine.JOURNEYS, engine.COMPASSES):
        best = engine.best_course(journey, compass)
        misses = [
            abs(flown(journey=journey, compass=compass, course_deg=best + d).beside_km or 0) for d in (-0.2, 0, 0.2)
        ]
        assert misses[1] == min(misses), (journey, compass)


def test_a_west_wind_carries_the_bird_half_as_far_astray_by_the_clock_of_home():
    stars = flown(course_deg=155.2, wind_km=20.0).beside_km or 0
    clock = flown(compass="home_clock", course_deg=133.7, wind_km=20.0).beside_km or 0
    assert f"{stars:.0f}" == "990" and f"{clock:.0f}" == "484"
    assert 0.45 < clock / stars < 0.55


def test_a_great_circle_turns_by_the_sine_of_the_latitude_for_every_degree_of_longitude():
    """``dα = sin φ·dλ``: the reason why the clock of home bends the way about right."""

    def course(p: engine.Place, q: engine.Place) -> float:
        lam, a, b = math.radians(q[0] - p[0]), math.radians(p[1]), math.radians(q[1])
        return math.atan2(
            math.sin(lam) * math.cos(b), math.cos(a) * math.sin(b) - math.sin(a) * math.cos(b) * math.cos(lam)
        )

    for journey in engine.JOURNEYS:
        way = engine.great_circle(journey, 1000)
        for p, q in itertools.pairwise(way[50:950:1]):
            # From one place on: the course to the goal there and at the next one.
            turned = course(q, way[-1]) - course(p, way[-1])
            turned = (turned + math.pi) % (2 * math.pi) - math.pi
            east = (math.radians(q[0] - p[0]) + math.pi) % (2 * math.pi) - math.pi
            assert turned == pytest.approx(math.sin(math.radians((p[1] + q[1]) / 2)) * east, rel=1e-3), journey


def test_the_drawn_shortest_way_is_as_long_as_the_figure_and_ends_at_the_goal():
    for journey, km in (("greenland", "6672"), ("alaska", "11386")):
        way = engine.great_circle(journey, 400)  # type: ignore[arg-type]
        home, goal = engine.JOURNEYS[journey]  # type: ignore[index]
        assert way[0] == pytest.approx(home) and way[-1][1] == pytest.approx(goal[1])
        assert (way[-1][0] - goal[0]) % 360 == pytest.approx(0, abs=1e-9) or (way[-1][0] - goal[0]) % 360 > 359.999
        total = 0.0
        for (a, p), (b, q) in itertools.pairwise(way):
            middle = math.cos(math.radians((p + q) / 2))
            total += engine.EARTH_KM * math.hypot(math.radians(q - p), math.radians(b - a) * middle)
        assert f"{total:.0f}" == km
    assert max(lat for _, lat in engine.great_circle("alaska", 400)) == pytest.approx(87.8, abs=0.05)


def test_the_sun_stands_where_the_spherical_triangle_has_it():
    """``cos A = (sin δ − sin h·sin φ)/(cos h·cos φ)`` for the sunset, at places the page flies over."""
    for lon, lat, night in ((-54.0, 70.0, 0), (-30.0, 50.0, 12), (-16.0, 15.0, 33), (100.0, -20.0, 60)):
        along = 2 * math.pi * (engine.FIRST_DAY + night - engine.EQUINOX_DAY) / engine.YEAR_DAYS
        dec = math.sin(math.radians(engine.TILT_DEG)) * math.sin(along)
        h, phi = math.radians(engine.SUNSET_DEG), math.radians(lat)
        cosine = (dec - math.sin(h) * math.sin(phi)) / (math.cos(h) * math.cos(phi))
        seen = engine.sight(START, (lon, lat), night)
        assert seen.sun_deg == pytest.approx(360 - math.degrees(math.acos(cosine)), abs=1e-9)
        assert seen.meant_deg == seen.sun_deg and seen.course_deg == pytest.approx(135.4, abs=1e-9)


def test_30_degrees_east_the_clock_is_two_hours_late_and_the_course_turns_by_28_degrees():
    by_clock = replace(START, compass="home_clock")
    seen = engine.sight(by_clock, (-24.0, 70.0), 0)
    assert f"{seen.sun_deg:.0f}" == "336" and f"{seen.meant_deg:.0f}" == "308" and f"{seen.course_deg:.0f}" == "163"
    assert f"{seen.course_deg - 135.4:.0f}" == "28"
    # In the evening at home all three compasses give the course the bird set out on.
    for compass in engine.COMPASSES:
        here = engine.sight(replace(START, compass=compass), (-54.0, 70.0), 0)
        assert here.course_deg == pytest.approx(135.4, abs=1e-9)
    # The turn from 1 August to the equinox is the sunset's: at 70 degrees north it wanders from 336 to about 270.
    assert engine.sight(START, (-54.0, 70.0), 53).sun_deg == pytest.approx(270, abs=5)


def test_alaskas_birds_flew_further_than_the_clock_of_home_would_lead_them():
    found = {c: engine.best_course("alaska", c) for c in engine.COMPASSES}
    assert found == {"stars": 246.6, "sunset": 273.8, "home_clock": 348.0}
    ways = {c: flown(journey="alaska", compass=c, course_deg=a) for c, a in found.items()}
    assert {c: f"{f.flown_km:.0f}" for c, f in ways.items()} == {
        "stars": "14979",
        "sunset": "13009",
        "home_clock": "11425",
    }
    more = {c: f"{100 * (f.flown_km / f.shortest_km - 1):.0f}" for c, f in ways.items()}
    assert more == {"stars": "32", "sunset": "14", "home_clock": "0"}
    assert f"{ways['home_clock'].shortest_km:.0f}" == "11386"
    # On the course its shortest way starts on, by the stars, the bird comes to the pole.
    assert f"{ways['home_clock'].shortest_course_deg:.1f}" == "354.6"
    assert flown(journey="alaska", course_deg=354.6).end == "pole"
    # The followed birds in autumn: 12 840 to 14 440 km, nearest to the sunset's way.
    assert (min(TRACKED_KM), max(TRACKED_KM)) == (12_840, 14_440)
    mean = sum(TRACKED_KM) / 5
    assert min(ways, key=lambda c: abs(ways[c].flown_km - mean)) == "sunset"
    # The clock's way goes past the pole, over the Arctic Ocean.
    way = engine.route(engine.Setup("alaska", "home_clock", 348.0))
    assert f"{max(lat for _, lat in way.places):.0f}" == "87"


def test_the_german_words_carry_the_followed_birds_ways_and_the_side_of_each_landing():
    words = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["migrationbird"]["sweet"]
    real, answer = (words[key].replace("\u00a0", " ") for key in ("real", "answer"))
    assert "im Herbst geschätzt 12 840 bis 14 440 km" in real
    assert "4727 km zu weit im Osten" in answer and "161 km daneben, im Westen" in answer


def test_a_flight_ends_at_the_goals_latitude_at_the_pole_or_after_a_hundred_nights():
    straight = engine.route(replace(START, course_deg=180.0))
    assert straight.end == "arrived" and straight.places[-1][1] == pytest.approx(15.0, abs=1e-12)
    assert straight.flown_km == pytest.approx(math.radians(55) * engine.EARTH_KM, rel=1e-12)
    assert len(straight.places) == len(straight.courses) + 1
    north = engine.route(replace(START, course_deg=0.0))
    assert north.end == "pole" and north.places[-1][1] < engine.POLE_DEG
    east = engine.figures(replace(START, course_deg=90.0))
    assert east.end == "lost" and east.nights == 100 and east.beside_km is None
    assert east.flown_km == pytest.approx(20_000, rel=1e-9)


def test_the_engine_refuses_what_it_does_not_model():
    for change, words in (
        ({"journey": "mars"}, "Greenland or in Alaska"),
        ({"compass": "magnet"}, "the compass is"),
        ({"course_deg": 361.0}, "0 to 360"),
        ({"course_deg": math.nan}, "0 to 360"),
        ({"wind_km": 61.0}, "at most 60 km"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(START, **change)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="not a pole"):
        engine.sight(START, (0.0, 90.0), 0)
    with pytest.raises(ValueError, match="1 to 1000 steps"):
        engine.great_circle("greenland", 0)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("migrationbird")}
    assert list(found) == ["shortest", "stars", "clock", "sunset", "turn", "wind"]
    assert [r.derived for r in found.values()] == [False] * 5 + [True]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{found['shortest'].expected:.0f}" == "6672"
    assert (
        f"{found['stars'].measured:.2f} {found['clock'].measured:.2f} {found['sunset'].measured:.2f}"
        == "1.01 1.00 1.09"
    )
    assert f"{found['turn'].expected:.1f}" == "14.1" and f"{found['turn'].measured:.1f}" == "14.1"
    assert f"{found['wind'].expected:.0f}" == "990"
