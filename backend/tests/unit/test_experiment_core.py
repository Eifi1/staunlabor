"""The shadow of the earth's core (``seismic_shadow``): every figure the page ``core`` states."""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks.core import CASES
from staunlabor.domain.experiments import core_arrivals, core_figures, core_globe, core_shadow
from staunlabor.domain.experiments import seismic_shadow as s

#: Rows of ObsPy's ``iasp91.tvel``: depth, km, the two speeds, km/s, and the layer meant where it has two.
TABLE = (
    (0.0, 5.8000, 3.3600, 0),
    (20.0, 6.5000, 3.7500, 1),
    (35.0, 8.0400, 4.4700, 2),
    (120.0, 8.0500, 4.5000, 2),
    (210.0, 8.3000, 4.5180, 3),
    (210.0, 8.3000, 4.5220, 4),
    (410.0, 9.0300, 4.8700, 4),
    (410.0, 9.3600, 5.0700, 5),
    (660.0, 10.2000, 5.6000, 5),
    (660.0, 10.7900, 5.9500, 6),
    (760.0, 11.0558, 6.2095, 6),
    (1007.5, 11.4761, 6.3883, 7),
    (1502.5, 12.1881, 6.6809, 7),
    (1997.5, 12.7915, 6.9199, 7),
    (2492.5, 13.3610, 7.1449, 7),
    (2740.0, 13.6564, 7.2645, 8),
    (2889.0, 13.6908, 7.3015, 8),
    (2889.0, 8.0088, 0.0000, 9),
    (4046.62, 9.5900, 0.0000, 9),
    (5153.9, 10.2578, 0.0000, 9),
    (5153.9, 11.0914, 3.4385, 10),
    (5711.74, 11.1971, 3.5276, 10),
    (6371.0, 11.2409, 3.5645, 10),
)
#: The core's depth in the model, and the four earths' waves the page can ask for.
CORE_DEPTH = 2889
ASKED = [(e, w) for e in s.EARTHS for w in s.WAVES if (e, w) != ("sketch", "s")]

#: What the page quotes beside the model's 98° to 144°: Wikipedia ("P wave", after Lowrie, 1997; "Shadow
#: zone") and Lehmann's gap of 102° to 143° (Eos, 1987).
BOOKS = ((103, 142), (104, 140), (102, 143))
#: Gutenberg's depth of the core in 1914, km (de.wikipedia, "Erdkern").
GUTENBERG_KM = 2900


def first(earth: str, wave: str, station: float) -> s.Arrival:
    return core_arrivals(core_globe(earth, wave), station)[0]


@pytest.mark.parametrize(("depth", "p", "shear", "layer"), TABLE)
def test_the_polynomials_give_the_published_table_to_its_last_digit(
    depth: float, p: float, shear: float, layer: int
) -> None:
    assert s.speed(layer, s.EARTH_KM - depth, "p") == pytest.approx(p, abs=6e-5)
    assert s.speed(layer, s.EARTH_KM - depth, "s") == pytest.approx(shear, abs=6e-5)


def test_the_waves_run_faster_the_deeper_until_the_core_slows_them() -> None:
    assert round(s.speed(0, 6371, "p"), 1) == 5.8
    assert round(s.speed(8, s.CORE_KM, "p"), 1) == 13.7
    assert round(s.speed(9, s.CORE_KM, "p"), 1) == 8.0
    assert (s.EARTH_KM - s.CORE_KM, round(s.EARTH_KM - s.INNER_KM)) == (CORE_DEPTH, 5154)
    assert round(s.CORE_KM / s.EARTH_KM, 2) == 0.55
    assert round(s.speed(9, s.INNER_KM, "p"), 1) == 10.3
    assert round(s.speed(10, s.INNER_KM, "p"), 1) == 11.1


def test_snells_law_holds_at_the_core_and_bends_the_wave_towards_the_middle() -> None:
    globe = core_globe("liquid", "p")
    p = 0.9 * s.CORE_KM / s.speed(8, s.CORE_KM, "p")
    above, below = (math.degrees(math.asin(p * v / s.CORE_KM)) for v in (13.6908, 8.0088))
    assert (round(above), round(below)) == (64, 32)
    # The ray's path itself, by its two shells on either side of the core's edge.
    down, _ = s.leg(globe, p)
    k = next(i for i, knee in enumerate(down) if knee.r_km == s.CORE_KM)
    for a, b, sine in ((down[k - 1], down[k], above), (down[k], down[k + 1], below)):
        middle = (a.r_km + b.r_km) / 2
        slope = middle * (b.angle - a.angle) / (a.r_km - b.r_km)
        assert math.degrees(math.atan(slope)) == pytest.approx(sine, abs=2)


def test_without_a_core_every_station_hears_both_waves() -> None:
    for wave in s.WAVES:
        globe = core_globe("none", wave)
        assert core_shadow(globe) is None
        assert all(core_arrivals(globe, d) for d in range(1, 181))


def test_a_liquid_core_leaves_a_ring_from_98_to_144_degrees_without_a_p_wave() -> None:
    globe = core_globe("liquid", "p")
    dark = core_shadow(globe)
    assert dark is not None
    assert (round(dark[0]), round(dark[1])) == (98, 144)
    for d in range(1, 181):
        assert bool(core_arrivals(globe, d)) == (not 98.5 < d < 144.4)
    # As kilometres along the surface.
    assert round(s.EARTH_KM * math.radians(dark[0]), -2) == 10_900
    assert round(s.EARTH_KM * math.radians(dark[1]), -2) == 16_100


def test_the_books_edges_lie_a_few_degrees_inside_the_models() -> None:
    dark = core_shadow(core_globe("liquid", "p"))
    assert dark is not None
    for near, far in BOOKS:
        assert dark[0] < near < far < dark[1]
        assert max(near - dark[0], dark[1] - far) < 6


def test_no_shear_wave_comes_up_from_99_degrees_on() -> None:
    for earth in ("liquid", "inner"):
        dark = core_shadow(core_globe(earth, "s"))
        assert dark is not None
        assert (round(dark[0]), dark[1]) == (99, 180)
        assert not any(core_arrivals(core_globe(earth, "s"), d) for d in range(100, 181))


def test_the_inner_core_throws_waves_into_the_shadow_from_114_degrees_on() -> None:
    globe = core_globe("inner", "p")
    dark = core_shadow(globe)
    assert dark is not None
    assert (round(dark[0]), round(dark[1])) == (98, 114)
    kinds = {up.kind for up in core_arrivals(globe, 120)}
    assert kinds == {"inner", "bounce"}
    assert round(first("inner", "p", 120).t_s / 60, 1) == 18.9
    assert core_figures(s.Listening("liquid", "p", 120)).waves == 0


def test_how_long_the_waves_take() -> None:
    assert round(first("inner", "p", 90).t_s / 60) == 13
    assert round(first("inner", "s", 90).t_s / 60) == 24
    assert round(first("inner", "p", 180).t_s / 60) == 20
    assert first("inner", "p", 180).least_km == 0
    # Without a core the way through the middle takes three minutes less.
    assert round(first("none", "p", 180).t_s / 60) == 17
    # The last ray past the core: 13.6 minutes.
    assert round(first("inner", "p", 98).t_s / 60, 1) == 13.6


def test_each_distance_has_its_depth_and_the_last_one_reached_gives_the_cores() -> None:
    depths = {d: s.EARTH_KM - first("none", "p", d).least_km for d in (30, 60, 90, 98.39)}
    assert [round(v, -2) for v in depths.values()] == [800, 1500, 2700, 2900]
    assert depths[98.39] == pytest.approx(CORE_DEPTH, abs=2)
    assert abs(CORE_DEPTH - GUTENBERG_KM) < 15
    # A straight chord to the same station would only get to 2200 km.
    assert round(s.EARTH_KM * (1 - math.cos(math.radians(98.39 / 2))), -2) == 2200
    deep = [s.EARTH_KM - first("none", "p", d).least_km for d in range(30, 181)]
    assert deep == sorted(deep)


def test_lehmanns_sketch_leaves_out_112_to_154_degrees() -> None:
    dark = core_shadow(core_globe("sketch", "p"))
    assert dark is not None
    assert dark[0] == pytest.approx(2 * math.degrees(math.acos(5 / 9)), abs=1e-3)
    assert (round(dark[0], 1), round(dark[1], 1)) == (112.5, 153.9)

    def through(sine: float) -> float:
        """Two straight pieces in the mantle and one in the core, bent by Snell's law twice."""
        outside, meets, inside = math.asin(sine), math.asin(sine * 9 / 5), math.asin(sine * 9 / 5 * 0.8)
        return math.degrees(2 * (meets - outside) + math.pi - 2 * inside)

    assert dark[1] == pytest.approx(min(through(5 / 9 * k / 10_000) for k in range(1, 10_000)), abs=1e-4)


@pytest.mark.parametrize(("earth", "wave"), ASKED)
def test_a_ray_comes_up_as_it_went_down_and_never_turns_back_in_time(earth: str, wave: str) -> None:
    globe = core_globe(earth, wave)
    rays = [s.ray(globe, p) for p in s.fan(globe)]
    assert len(rays) == s.CORE_RAYS + s.MANTLE_RAYS
    for path in rays:
        assert path[0] == s.Knee(0, s.EARTH_KM, 0)
        assert all(b.t_s >= a.t_s and b.angle >= a.angle for a, b in pairwise(path))
        stopped = wave == "s" and earth in ("liquid", "inner") and path[-1].r_km == s.CORE_KM
        assert stopped or path[-1].r_km == s.EARTH_KM
    # The rays that meet the core, or where it would be, are the steep ones.
    edge = globe.core_km or s.CORE_KM
    assert [min(k.r_km for k in path) <= edge for path in rays] == [True] * s.CORE_RAYS + [False] * s.MANTLE_RAYS


def test_an_arrival_is_the_ray_that_comes_up_there() -> None:
    for earth, wave in ASKED:
        globe = core_globe(earth, wave)
        for station in (20.0, 60.0, 97.0, 118.0, 150.0, 170.0, 179.0):
            for up in core_arrivals(globe, station):
                assert min(abs(up.angle_deg - station), abs(360 - up.angle_deg - station)) < 1e-6


def test_what_the_page_shows_of_a_station() -> None:
    f = core_figures(s.Listening("inner", "p", 90))
    assert (f.waves, round(f.first_s), round(f.surface_km)) == (1, 781, 10_008)
    assert round(f.depth_km) == 2741
    none = core_figures(s.Listening("none", "p", 120))
    assert (none.shadow_from, none.shadow_to) == (0, 0)
    dark = core_figures(s.Listening())
    assert (dark.waves, dark.first_s, dark.depth_km) == (0, 0, 0)


def test_near_20_degrees_several_waves_arrive_because_the_speed_jumps_in_the_rock() -> None:
    assert len(core_arrivals(core_globe("none", "p"), 20)) == 5
    for depth, below in ((410, 5), (660, 6)):
        r = s.EARTH_KM - depth
        assert s.speed(below, r, "p") > s.speed(below - 1, r, "p") + 0.3
    assert all(len(core_arrivals(core_globe("none", "p"), d)) == 1 for d in range(30, 180))


@pytest.mark.parametrize(("wave", "station", "published"), [("p", 90, 781.33), ("s", 90, 1435.77), ("p", 180, 1212.08)])
def test_the_pages_shells_miss_the_published_times_by_less_than_a_tenth_of_a_second(
    wave: str, station: float, published: float
) -> None:
    assert len(s.LAYERS) == 11
    assert abs(first("inner", wave, station).t_s - published) < 0.1


def test_the_finer_the_shells_the_closer_to_the_published_times(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(s, "SHELL_KM", 25.0)
    s.globe_of.cache_clear()
    try:
        assert first("inner", "p", 90).t_s == pytest.approx(781.33, abs=0.02)
        assert first("inner", "p", 180).t_s == pytest.approx(1212.08, abs=0.02)
    finally:
        s.globe_of.cache_clear()


@pytest.mark.parametrize(
    ("earth", "wave", "station", "words"),
    [
        ("flat", "p", 90, "an earth is one of"),
        ("inner", "x", 90, "p or s"),
        ("sketch", "s", 90, "no speed for shear waves"),
        ("inner", "p", 0.5, "1 to 180"),
        ("inner", "p", math.nan, "1 to 180"),
    ],
)
def test_it_refuses_what_it_cannot_answer(earth: str, wave: str, station: float, words: str) -> None:
    with pytest.raises(ValueError, match=words):
        s.Listening(earth, wave, station)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_each_check_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
