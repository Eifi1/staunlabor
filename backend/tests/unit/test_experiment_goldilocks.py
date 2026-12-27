"""The engine of the page on where water could be liquid, against the physics its sentences state.

Every figure of the page's prose is asserted here: the Earth's 15 °C and −19 °C; the zone from 0.95 to 1.68 and the wide one from
0.75 to 1.77; a twentieth nearer 22 °C, a twentieth farther 8 °C; the outer edge with the Earth's air at −50 °C and the
greenhouse of 3.7 it needs there; Mars, Venus and Proxima Centauri b; Procyon's zone; the refusals, and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import goldilocks_figures
from staunlabor.domain.experiments import habitable_zone as engine

pytestmark = pytest.mark.unit

EARTH = engine.World()
#: The page's buttons: distance, greenhouse and albedo from NASA's fact sheets; the star of Proxima Centauri b from Wikipedia's
#: "Proxima Centauri" (2833 K, 0.001567 suns), its planet at 0.04848 (Wikipedia, "Proxima Centauri b") with the Earth's air.
VENUS = engine.World(distance_au=0.723, greenhouse=112.0, albedo=0.77)
MARS = engine.World(distance_au=1.524, greenhouse=1.08, albedo=0.25)
PROXIMA = engine.World(star_k=2833.0, light_suns=0.001567, distance_au=0.0485)
#: Procyon A (Wikipedia, "Procyon").
PROCYON = engine.World(star_k=6582.0, light_suns=7.049)
#: Other models' inner edges round the Sun: the same group's a year before, and the largest and smallest of Wikipedia's table
#: ("Habitable zone").
INNER_2013_AU = 0.99
SMALLEST_INNER_AU = 0.38
#: Kopparapu et al. 2014, §1, on Yang et al. 2013: planets that keep one face to their star bear "roughly twice the stellar flux".
ONE_FACE_LIGHT = 2


def celsius(kelvin: float) -> str:
    return f"{kelvin - engine.FREEZES_K:.0f}"


def at(world: engine.World, **change: float) -> engine.WorldFigures:
    return goldilocks_figures(replace(world, **change))


def test_the_page_starts_with_the_earth_at_fifteen_degrees():
    f = goldilocks_figures(EARTH)
    assert (celsius(f.balance_k), celsius(f.ground_k), f.place, f.water) == ("-19", "15", "inside", "liquid")
    assert f"{f.ground_k - f.balance_k:.0f}" == "34"
    assert f"{f.thaw:.2f}" == "1.33"


def test_the_zone_round_the_sun():
    f = goldilocks_figures(EARTH)
    assert [f"{d:.2f}" for d in (f.venus_au, f.inner_au, f.outer_au, f.mars_au)] == ["0.75", "0.95", "1.68", "1.77"]
    # The light at the edges, the Earth's as one: a ninth more, and little over a third.
    assert [f"{1 / d**2:.2f}" for d in (f.inner_au, f.outer_au)] == ["1.11", "0.36"]
    assert SMALLEST_INNER_AU < f.inner_au < INNER_2013_AU < 1


def test_a_twentieth_either_way():
    near, far = at(EARTH, distance_au=0.95), at(EARTH, distance_au=1.05)
    # With the air as it was only a warmer Earth; the edge is where the air would not stay as it was.
    assert (celsius(near.ground_k), near.water, near.place) == ("22", "liquid", "hot_edge")
    assert (celsius(far.ground_k), far.water, far.place) == ("8", "liquid", "inside")


def test_the_earths_air_freezes_long_before_the_outer_edge():
    f = at(EARTH, distance_au=1.67)
    assert (celsius(f.ground_k), f.water, f.place) == ("-50", "ice", "inside")
    freezes = math.sqrt((goldilocks_figures(EARTH).ground_k / engine.FREEZES_K) ** 4)
    assert f"{freezes:.2f}" == "1.11"
    assert at(EARTH, distance_au=1.11).water == "liquid"
    assert at(EARTH, distance_au=1.12).water == "ice"
    edge = goldilocks_figures(EARTH).outer_au
    needs = engine.needed(EARTH, edge, engine.FREEZES_K)
    assert f"{needs:.1f}" == "3.7"
    assert f"{needs / EARTH.greenhouse:.1f}" == "2.3"


def test_light_falls_with_the_square_of_the_distance_and_warmth_with_its_root():
    f, far = goldilocks_figures(EARTH), at(EARTH, distance_au=4.0)
    assert far.light == pytest.approx(f.light / 16)
    assert far.ground_k == pytest.approx(f.ground_k / 2)
    # Sixteen times the greenhouse is twice the kelvins.
    assert at(EARTH, greenhouse=16.0).ground_k == pytest.approx(2 * f.balance_k)


def test_mars_stands_inside_the_zone_and_is_frozen():
    f = goldilocks_figures(MARS)
    assert (f.place, f.water, celsius(f.ground_k), f"{100 * f.light:.0f}") == ("inside", "ice", "-59", "43")
    assert f"{f.thaw:.1f}" == "2.9"


def test_venus_is_inside_the_inner_edge_and_hot_for_its_air():
    f = goldilocks_figures(VENUS)
    assert (f.place, f.water, celsius(f.ground_k)) == ("hot", "steam", "464")
    assert f"{f.light:.1f}" == "1.9"
    # Its clouds send so much light back that without the greenhouse it would be colder than the Earth.
    assert celsius(f.balance_k) == "-46"


def test_proxima_centauri_b_with_the_earths_air():
    f = goldilocks_figures(PROXIMA)
    assert (f.place, f.water, celsius(f.ground_k), f"{100 * f.light:.0f}") == ("inside", "ice", "-13", "67")
    assert [f"{d:.3f}" for d in (f.inner_au, f.outer_au)] == ["0.041", "0.083"]
    # The whole zone would lie some five times inside the orbit of Mercury (0.387).
    assert 4.5 < 0.387 / f.outer_au < 5
    # The same light is more dangerous from a red star.
    assert f"{PROXIMA.light_suns / f.inner_au**2:.2f}" == "0.92"
    # Another model, for planets that keep one face to their star, moves the inner edge in.
    assert f"{f.inner_au / math.sqrt(ONE_FACE_LIGHT):.3f}" == "0.029"


def test_procyons_zone_lies_farther_out():
    f = goldilocks_figures(PROCYON)
    assert [f"{d:.1f}" for d in (f.inner_au, f.outer_au)] == ["2.4", "4.2"]


def test_the_edges_stay_in_order_for_every_star_of_the_sliders():
    for k in range(47):
        f = at(EARTH, star_k=2600.0 + 100 * k)
        assert f.venus_au < f.inner_au < f.outer_au < f.mars_au
        assert 1.7 < f.outer_au / f.inner_au < 2.1


@pytest.mark.parametrize(
    ("distance", "place"),
    [(0.7, "hot"), (0.8, "hot_edge"), (1.0, "inside"), (1.7, "cold_edge"), (1.8, "cold")],
)
def test_the_five_places(distance: float, place: str):
    assert at(EARTH, distance_au=distance).place == place


@pytest.mark.parametrize(
    "change",
    [
        {"star_k": 2500.0},
        {"star_k": 7300.0},
        {"light_suns": 0.0},
        {"light_suns": 11.0},
        {"distance_au": 0.0},
        {"distance_au": math.nan},
        {"greenhouse": 0.9},
        {"greenhouse": 121.0},
        {"albedo": 0.81},
        {"albedo": -0.1},
    ],
)
def test_a_world_out_of_bounds_is_refused(change: dict[str, float]):
    with pytest.raises(ValueError):
        replace(EARTH, **change)


def test_the_checks_hold():
    found = {r.key: r for r in results("goldilocks")}
    assert set(found) == {"inner", "outer", "star", "mars", "proxima", "thaw"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    said = {"inner": "0.95", "outer": "1.68", "star": "0.46", "mars": "209.83", "proxima": "230.04", "thaw": "3.72"}
    assert {key: f"{found[key].measured:.2f}" for key in said} == said


def test_the_figures_worked_by_hand_in_the_checks_words():
    assert f"{1 / math.sqrt(1.107):.4f}" == "0.9504"
    assert f"{1 / math.sqrt(0.356):.3f}" == "1.676"
    kepler = engine.World(star_k=3755.0, light_suns=0.055, distance_au=0.432)
    edge = goldilocks_figures(kepler).outer_au
    assert (f"{0.055 / edge**2:.3f}", f"{edge:.3f}", f"{math.sqrt(0.055 / 0.356):.2f}") == ("0.255", "0.464", "0.39")
    assert f"{engine.SIGMA * engine.FREEZES_K**4:.1f}" == "315.7"
    assert f"{engine.SOLAR_W_M2 / 1.676**2 * 0.7 / 4:.1f}" == "84.8"
    assert f"{at(EARTH, distance_au=2.0).balance_k / goldilocks_figures(EARTH).balance_k:.2f}" == "0.71"
