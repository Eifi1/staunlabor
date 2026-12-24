"""Greenland is not that big: the engine against the figures its page states.

Asserted here: Mercator draws Greenland 16.6 times too large and Africa 1.1 times, so that Greenland is the
larger on the map and fits into Africa 14 times in truth; laid on the equator it is 1 % too large; the Equal
Earth map keeps every area and stretches by 1.35 at the equator and 3.8 in Greenland; Winkel's map is between;
a coastline moved about the ball keeps its area and its distances; the ellipses are the maps' own derivatives;
the flight of 9534 km over Greenland and the 10 746 km of one course; the ball's triangle of three right
angles; the refusals; the checks and their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import map_projection as engine
from staunlabor.domain.experiments import worldmap_figures
from staunlabor.domain.experiments.map_outlines import OUTLINES

pytestmark = pytest.mark.unit

PLACES = list(itertools.product((-150.0, -42.0, 0.0, 19.0, 175.0), (-59.0, -30.0, 0.0, 7.0, 45.0, 73.0, 83.0)))


def home(name: str, piece: str) -> engine.Figures:
    return worldmap_figures(name, piece, *engine.HOME[piece])  # type: ignore[arg-type]


def reach_deg(piece: str, lat: float) -> float:
    """How far east or west the piece's centre may go at a latitude before a part leaves the map's side."""
    return 180.0 - max(abs(lon) for ring in engine.moved(piece, 0.0, lat) for lon, _ in ring)


def between(p: engine.Point, q: engine.Point) -> float:
    """The angle between two places, radians."""
    (a, b), (c, d) = (tuple(map(math.radians, x)) for x in (p, q))
    half = math.sin((d - b) / 2) ** 2 + math.cos(b) * math.cos(d) * math.sin((c - a) / 2) ** 2
    return 2 * math.asin(math.sqrt(half))


def test_mercator_draws_greenland_larger_than_africa_which_holds_it_fourteen_times():
    greenland, africa = home("mercator", "greenland"), home("mercator", "africa")
    assert f"{greenland.growth:.1f}" == "16.6" and f"{africa.growth:.1f}" == "1.1"
    assert greenland.drawn_km2 > africa.drawn_km2
    assert f"{greenland.africa_drawn:.2f}" == "0.94"
    assert f"{greenland.africa_true:.0f}" == "14" and f"{greenland.africa_true:.1f}" == "13.9"
    assert f"{greenland.true_km2:.1f}" == "2.2" and f"{africa.true_km2:.0f}" == "30"


def test_laid_on_the_equator_greenland_shrinks_to_its_size():
    there = worldmap_figures("mercator", "greenland", 19.0, 0.0)
    assert f"{100 * (there.growth - 1):.0f}" == "1"
    on_africa = worldmap_figures("mercator", "greenland", 19.0, 7.0)
    assert f"{100 * (on_africa.growth - 1):.0f}" == "3" and f"{on_africa.africa_drawn:.1f}" == "15.1"


def test_the_coastlines_have_the_areas_the_atlases_give():
    # Millions of km²: Wikipedia's Greenland, Africa and South America; Australia as Natural Earth draws it.
    for piece, area in (("greenland", 2.166), ("africa", 30.37), ("south_america", 17.84), ("australia", 7.64)):
        assert engine.true_area_km2(piece) == pytest.approx(area, rel=0.015)
    # Snyder: Greenland "is only one-eighth the size of South America".
    assert f"{engine.true_area_km2('south_america') / engine.true_area_km2('greenland'):.0f}" == "8"


def test_the_equal_earth_map_keeps_every_area():
    for lon, lat in PLACES:
        assert engine.ellipse("equal_earth", lon, lat).area == pytest.approx(1.0, abs=1e-12)
    for piece, (south, north) in engine.LAT_LIMITS.items():
        for lat in (south, 0.0, north):
            reach = reach_deg(piece, lat)
            for lon in (0.0, 0.9 * reach):
                assert engine.figures("equal_earth", piece, lon, lat).growth == pytest.approx(1.0, abs=0.012)
        assert f"{home('equal_earth', piece).growth:.2f}" == "1.00"


def test_and_pays_with_the_shapes():
    equator, greenland = engine.ellipse("equal_earth", 0.0, 0.0), home("equal_earth", "greenland").centre
    assert f"{equator.long / equator.short:.2f}" == "1.35" and abs(equator.tilt_deg) == 90.0
    assert f"{greenland.long / greenland.short:.1f}" == "3.8"
    true_shape = engine.ellipse("equal_earth", 0.0, 40.4)
    assert f"{true_shape.long / true_shape.short:.2f}" == "1.00"


def test_mercator_keeps_every_shape_and_doubles_the_lengths_at_sixty_degrees():
    for lon, lat in PLACES:
        e = engine.ellipse("mercator", lon, lat)
        assert e.long == pytest.approx(e.short, rel=1e-12) and e.area == pytest.approx(e.long**2, rel=1e-12)
        assert e.long == pytest.approx(1 / math.cos(math.radians(lat)), rel=1e-12)
    assert engine.ellipse("mercator", 0.0, 60.0).long == pytest.approx(2.0)
    assert engine.ellipse("mercator", 0.0, 60.0).area == pytest.approx(4.0)


def test_winkel_s_map_lies_between_the_two():
    greenland, africa = home("winkel", "greenland"), home("winkel", "africa")
    assert f"{greenland.growth:.1f}" == "1.9" and f"{africa.growth:.2f}" == "0.85"
    assert f"{greenland.africa_drawn:.1f}" == "6.3"
    for lon, lat in PLACES:
        e = engine.ellipse("winkel", lon, lat)
        assert e.area == pytest.approx(e.long * e.short, rel=1e-9)
    # No place is free of a fault: neither a circle nor the true area near the equator.
    middle = engine.ellipse("winkel", 0.0, 0.0)
    assert middle.long == pytest.approx(1.0) and f"{middle.short:.2f}" == "0.82"


def test_the_slopes_are_the_maps_own_derivatives():
    h = 1e-4
    unit = 2 * math.radians(h)
    for name in engine.MAPS:
        for lon, lat in (*PLACES, (0.1, 0.1), (0.2, 0.0), (0.5, 0.3)):
            east, west = engine.project(name, lon + h, lat), engine.project(name, lon - h, lat)  # type: ignore[arg-type]
            north, south = engine.project(name, lon, lat + h), engine.project(name, lon, lat - h)  # type: ignore[arg-type]
            told = engine.slopes(name, lon, lat)  # type: ignore[arg-type]
            seen = (
                (east[0] - west[0]) / unit,
                (north[0] - south[0]) / unit,
                (east[1] - west[1]) / unit,
                (north[1] - south[1]) / unit,
            )
            assert told == pytest.approx(seen, rel=1e-7, abs=1e-7), (name, lon, lat)


def test_the_ellipse_is_what_a_small_circle_becomes():
    for name in engine.MAPS:
        for lon, lat in ((120.0, 60.0), (-60.0, -45.0), (30.0, 20.0)):
            e = engine.ellipse(name, lon, lat)  # type: ignore[arg-type]
            x0, y0 = engine.project(name, lon, lat)  # type: ignore[arg-type]
            small, far = 1e-4, []
            for k in range(720):
                w = math.radians(k / 2)
                x, y = engine.project(  # type: ignore[arg-type]
                    name, lon + small * math.sin(w) / math.cos(math.radians(lat)), lat + small * math.cos(w)
                )
                far.append((math.hypot(x - x0, y - y0) / math.radians(small), math.degrees(math.atan2(y - y0, x - x0))))
            longest, course = max(far)
            assert longest == pytest.approx(e.long, rel=1e-4) and min(far)[0] == pytest.approx(e.short, rel=1e-4)
            if e.long / e.short > 1.01:
                assert abs((course - e.tilt_deg + 90) % 180 - 90) < 1.0


def test_the_maps_middles_edges_and_widths():
    for name in engine.MAPS:
        assert engine.project(name, 0.0, 0.0) == (0.0, 0.0)  # type: ignore[arg-type]
    wide, high = engine.project("equal_earth", 180.0, 0.0)[0], engine.project("equal_earth", 0.0, 89.9)[1]
    # Wikipedia: an aspect ratio of 2.05458 to 1.
    assert wide / high == pytest.approx(2.05458, rel=5e-4)
    assert engine.project("winkel", 180.0, 0.0)[0] == pytest.approx((2 + math.pi) / 2)


def test_a_coastline_moved_about_the_ball_stays_as_it_is():
    for piece, flat in OUTLINES.items():
        at_home = engine.moved(piece, *engine.HOME[piece])
        told = [p for ring in flat for p in zip(ring[::2], ring[1::2], strict=True)]
        assert [p for ring in at_home for p in ring] == [pytest.approx(p, abs=1e-9) for p in told]
        for lat in engine.LAT_LIMITS[piece]:
            away = engine.moved(piece, 10.0, lat)
            for before, after in zip(at_home, away, strict=True):
                for i in range(0, len(before), 7):
                    far, now = between(before[0], before[i]), between(after[0], after[i])
                    assert now == pytest.approx(far, abs=1e-9)


def test_the_piece_stays_on_the_page_s_map():
    assert (engine.SOUTH_EDGE, engine.NORTH_EDGE) == (-60.0, 84.0)
    for piece, (south, north) in engine.LAT_LIMITS.items():
        assert south <= engine.HOME[piece][1] <= north
        assert abs(engine.HOME[piece][0]) <= reach_deg(piece, engine.HOME[piece][1])
        for lat in (south, north):
            reach = reach_deg(piece, lat)
            assert reach > 90
            places = [p for ring in engine.moved(piece, reach, lat) for p in ring]
            assert all(engine.SOUTH_EDGE <= y <= engine.NORTH_EDGE and abs(x) <= 180.0 + 1e-9 for x, y in places)


def test_the_shortest_way_goes_over_greenland_and_the_straight_one_is_longer():
    f = engine.flight(400)
    assert f"{f.great_km:.0f}" == "9534" and f"{f.rhumb_km:.0f}" == "10746"
    assert f"{f.rhumb_km - f.great_km:.0f}" == "1212"
    top = max(f.great, key=lambda p: p[1])
    assert f"{top[1]:.0f}" == "63" and f"{top[0]:.0f}" == "-48"
    # That place is inside Greenland's coastline: a ray east crosses it an odd number of times.
    coast = engine.moved("greenland", *engine.HOME["greenland"])[0]
    crossings = sum(
        (q[1] > top[1]) != (p[1] > top[1]) and top[0] < p[0] + (top[1] - p[1]) / (q[1] - p[1]) * (q[0] - p[0])
        for p, q in zip(coast, coast[1:] + coast[:1], strict=True)
    )
    assert crossings % 2 == 1
    # Step by step both ways are as long as told, and end where they should.
    for way, length in ((f.great, f.great_km), (f.rhumb, f.rhumb_km)):
        assert sum(between(p, q) for p, q in itertools.pairwise(way)) * engine.EARTH_KM == pytest.approx(
            length, rel=1e-4
        )
        assert way[0] == pytest.approx(engine.ZURICH) and way[-1] == pytest.approx(engine.LOS_ANGELES)
    # The way of one course is straight on Mercator's map.
    flat = [engine.project("mercator", *p) for p in f.rhumb]
    slope = (flat[-1][1] - flat[0][1]) / (flat[-1][0] - flat[0][0])
    assert all(y - flat[0][1] == pytest.approx(slope * (x - flat[0][0]), abs=1e-12) for x, y in flat)


def test_the_ball_s_triangle_of_three_right_angles():
    # From the pole down two meridians a quarter turn apart and along the equator: three equal sides.
    corners = ((0.0, 90.0), (0.0, 0.0), (90.0, 0.0))
    sides = [between(p, q) * engine.EARTH_KM for p, q in itertools.combinations(corners, 2)]
    assert [f"{s:.0f}" for s in sides] == ["10008"] * 3
    assert 3 * 90 == 270 and 270 - 180 == 90 and 180 / 3 == 60


def test_the_engine_refuses_what_is_no_map_piece_or_place():
    with pytest.raises(ValueError, match="the map is"):
        engine.project("globe", 0.0, 0.0)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="the map is"):
        engine.figures("globe", "africa", 0.0, 0.0)  # type: ignore[arg-type]
    for lon, lat in ((math.nan, 0.0), (0.0, 90.0), (0.0, math.nan)):
        with pytest.raises(ValueError, match="a place on the map"):
            engine.project("winkel", lon, lat)
    with pytest.raises(ValueError, match="the piece is"):
        engine.moved("europe", 0.0, 0.0)
    with pytest.raises(ValueError, match="the piece is"):
        engine.true_area_km2("europe")
    for lon, lat in ((0.0, 73.1), (0.0, -47.1), (math.inf, 0.0)):
        with pytest.raises(ValueError, match="centre lies between"):
            engine.moved("greenland", lon, lat)
    for steps in (0, 1001):
        with pytest.raises(ValueError, match="1 to 1000 steps"):
            engine.flight(steps)


def test_the_six_checks_hold_and_are_what_their_words_state():
    found = {r.key: r for r in results("worldmap")}
    assert list(found) == ["scale", "area", "africa", "stretch", "great", "rhumb"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert not r.derived
    assert f"{found['scale'].measured:.7f}" == "1.2207746"
    assert f"{found['area'].measured:.2f}" == "11.70"
    assert f"{found['africa'].expected:.2f}" == "14.02" and f"{found['africa'].measured:.1f}" == "13.9"
    assert f"{found['stretch'].measured:.3f}" == "1.347"
    assert f"{found['great'].expected:.0f}" == "9534" and f"{found['rhumb'].expected:.0f}" == "10746"
    # The steps by hand: cos c = 0.0742, c = 85.74°; 13.52 degrees of latitude at a course 81.96° from south.
    (_, north), (_, south) = engine.ZURICH, engine.LOS_ANGELES
    arc = found["great"].expected / engine.EARTH_KM
    assert f"{math.cos(arc):.4f}" == "0.0742" and f"{math.degrees(arc):.2f}" == "85.74"
    assert f"{north - south:.2f}" == "13.52"
    assert (
        f"{math.degrees(math.acos(math.radians(north - south) * engine.EARTH_KM / found['rhumb'].expected)):.2f}"
        == "81.96"
    )
