"""The engine of the satellite that stands still against the orbits and the directions its page states.

Every figure in the page's sentences is asserted here: 35,786 km and 3.07 km/s; the laps at 550 and 20,200 km; the slips of
100 km too high and 1000 km too low and the 2.4 hours in the beam of a dish in Zurich; the swing of an orbit tilted by 10°;
the dish's direction from Zurich, at 60° and at the last latitude; a quarter and half a second of delay; the low swarm's
4.0 % and 13 minutes; the round Earth's error against the flattened one; and that one height alone will do. The satellite's way is held
to a flight stepped through the Earth's pull, the direction to the paper's spherical triangle.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import geostation as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import geostation_figures as figures
from staunlabor.domain.experiments import geostationary_orbit as g

pytestmark = pytest.mark.unit

PAGE = g.Setup()
SWARM = g.Setup(height_km=550.0, tilt_deg=53.0, lat_deg=47.4, east_deg=5.0)


def test_the_page_s_satellite_stands_still_at_35_786_km_and_flies_at_3_07_km_a_second():
    f = figures(PAGE)
    assert f"{PAGE.height_km:.2f}" == "35786.03" and PAGE.tilt_deg == 0
    assert f.lap_s == pytest.approx(g.TURN_S, rel=1e-12) and f.still and f.sight_s is None
    assert f"{f.speed_km_s:.2f}" == "3.07"
    # The page's Astra: 19.2° East, seen from Zurich's 8.5°.
    assert PAGE.lat_deg == 47.4 and PAGE.east_deg == pytest.approx(19.2 - 8.5)
    for hours in range(0, 1000, 37):
        assert g.off_deg(PAGE, hours * 3600.0) < 1e-6


def test_the_lap_grows_with_the_height_so_one_height_alone_will_do():
    laps = [g.lap_s(float(h)) for h in range(300, 50_001, 10)]
    assert all(a < b for a, b in itertools.pairwise(laps))
    for lap in (6000.0, 43_082.0, g.TURN_S, 1e5):
        assert g.lap_s(g.height_km(lap)) == pytest.approx(lap, rel=1e-12)
    assert f"{g.lap_s(550.0) / 60:.0f}" == "96" and f"{g.lap_s(20_200.0) / 3600:.1f}" == "12.0"
    low, day = figures(replace(PAGE, height_km=550.0)), figures(PAGE)
    assert low.speed_km_s > day.speed_km_s and low.drift_deg_day > 0
    assert figures(replace(PAGE, height_km=50_000.0)).drift_deg_day < 0


def test_a_turn_of_the_earth_is_four_minutes_short_of_a_day():
    hours, minutes = divmod(round(g.TURN_S / 60), 60)
    assert (hours, minutes) == (23, 56) and f"{(g.DAY_S - g.TURN_S) / 60:.0f}" == "4"


def test_a_wrong_height_makes_it_slip():
    high = figures(replace(PAGE, height_km=PAGE.height_km + 100))
    assert f"{high.drift_deg_day:.1f}" == "-1.3" and not high.still
    low = figures(replace(PAGE, height_km=PAGE.height_km - 1000))
    assert f"{low.drift_deg_day:.1f}" == "13.2"
    assert f"{low.sight_s / 3600:.1f}" == "2.4"
    # The point beneath it runs as fast as the figure says.
    after = g.look(replace(PAGE, height_km=PAGE.height_km - 1000), g.DAY_S)
    assert after.under_east_deg - PAGE.east_deg == pytest.approx(low.drift_deg_day, abs=1e-9)


def test_a_tilted_orbit_swings_and_draws_a_narrow_eight():
    tilted = replace(PAGE, tilt_deg=10.0)
    looks = [g.look(tilted, g.TURN_S * k / 720) for k in range(721)]
    up = [at.elevation_deg for at in looks]
    assert f"{max(up):.0f}" == "45" and f"{min(up):.0f}" == "24"
    assert max(at.under_lat_deg for at in looks) == pytest.approx(10, abs=1e-9)
    assert min(at.under_lat_deg for at in looks) == pytest.approx(-10, abs=1e-9)
    # Narrow: half a degree to either side; an eight: on both sides in the north as in the south.
    aside = [(at.under_lat_deg, at.under_east_deg - PAGE.east_deg) for at in looks]
    assert max(abs(e) for _, e in aside) < 0.5
    for north in (1, -1):
        assert {e > 0 for la, e in aside if la * north > 1 and abs(e) > 0.1} == {True, False}
    # Back in its place after a turn.
    assert g.off_deg(tilted, g.TURN_S) < 1e-6
    f = figures(tilted)
    assert not f.still and 0 < f.sight_s < g.TURN_S
    assert figures(replace(PAGE, tilt_deg=0.5)).sight_s is None


def test_the_dish_points_as_the_paper_s_triangle_says():
    f = figures(PAGE)
    assert f"{f.elevation_deg:.1f}" == "34.5" and f"{180 - f.azimuth_deg:.0f}" == "14"
    for lat, east in ((47.4, 10.7), (45.0, 30.0), (20.0, -50.0), (70.0, 5.0)):
        f = figures(replace(PAGE, lat_deg=lat, east_deg=east))
        r = g.EARTH_KM + PAGE.height_km
        phi, dl = math.radians(lat), math.radians(east)
        gamma = math.acos(math.cos(phi) * math.cos(dl))
        d = r * math.sqrt(1 + (g.EARTH_KM / r) ** 2 - 2 * g.EARTH_KM / r * math.cos(gamma))
        assert f.distance_km == pytest.approx(d, rel=1e-12)
        assert math.cos(math.radians(f.elevation_deg)) == pytest.approx(r / d * math.sin(gamma), abs=1e-12)
        up = math.degrees(math.atan2(math.cos(gamma) - g.EARTH_KM / r, math.sin(gamma)))
        assert f.elevation_deg == pytest.approx(up, abs=1e-9)
        assert 180 - f.azimuth_deg == pytest.approx(math.degrees(math.atan(math.tan(dl) / math.sin(phi))), abs=1e-9)


def test_further_north_it_stands_lower_and_beyond_81_3_degrees_it_never_rises():
    up = [figures(replace(PAGE, lat_deg=float(la), east_deg=0.0)).elevation_deg for la in range(0, 91, 5)]
    assert all(a > b for a, b in itertools.pairwise(up))
    assert f"{figures(replace(PAGE, lat_deg=60.0, east_deg=0.0)).elevation_deg:.1f}" == "21.9"
    edge = figures(PAGE).reach_deg
    assert f"{edge:.1f}" == "81.3"
    assert figures(replace(PAGE, lat_deg=edge - 0.01, east_deg=0.0)).elevation_deg > 0
    gone = figures(replace(PAGE, lat_deg=edge + 0.01, east_deg=0.0))
    assert gone.elevation_deg < 0 and gone.delay_ms is None and gone.sight_s == 0


def test_from_the_north_the_ring_lies_in_the_south_and_neighbours_aim_alike():
    for east in range(-75, 76, 15):
        north = figures(replace(PAGE, lat_deg=30.0, east_deg=float(east))).azimuth_deg
        south = figures(replace(PAGE, lat_deg=-30.0, east_deg=float(east))).azimuth_deg
        assert 90 < north < 270 and (south < 90 or south > 270)
    # A house a kilometre further north: two hundredths of a degree, against a beam of 1.46° to either side.
    there = figures(replace(PAGE, lat_deg=PAGE.lat_deg + 1 / 111.3))
    here = figures(PAGE)
    assert abs(there.elevation_deg - here.elevation_deg) < 0.02
    assert abs(there.azimuth_deg - here.azimuth_deg) < 0.02


def test_the_signal_takes_a_quarter_of_a_second_and_the_answer_half_a_second():
    delay = figures(PAGE).delay_ms
    assert f"{delay:.0f}" == "255" and f"{2 * delay / 1000:.1f}" == "0.5"
    assert f"{figures(replace(PAGE, lat_deg=0.0, east_deg=0.0)).delay_ms:.1f}" == "238.7"


def test_a_low_satellite_sees_little_and_is_gone_in_13_minutes():
    f = figures(SWARM)
    assert f"{f.delay_ms:.1f}" == "4.5" and f"{100 * f.share:.1f}" == "4.0"
    assert f"{100 * figures(PAGE).share:.0f}" == "42"
    risen = [t for t in range(-1500, 1501) if g.look(SWARM, float(t)).elevation_deg > 0]
    assert risen[-1] - risen[0] == len(risen) - 1 and f"{len(risen) / 60:.0f}" == "13"
    assert f.sight_s < 5
    # The share is the cap it sees: the ball's surface within the reach, added up in rings.
    rings, step = 20_000, math.radians(f.reach_deg) / 20_000
    assert f.share == pytest.approx(sum(math.sin((k + 0.5) * step) * step for k in range(rings)) / 2, rel=1e-6)


def test_the_beam_is_half_of_a_60_cm_dish_s_at_12_ghz():
    assert (g.DISH_M, g.BAND_GHZ, g.WIDTH_K) == (0.6, 12.0, 70.0) and f"{g.BEAM_DEG:.2f}" == "1.46"
    for s in (SWARM, replace(PAGE, height_km=20_200.0), replace(PAGE, tilt_deg=10.0), replace(PAGE, lat_deg=81.0)):
        t = g.sight_s(s)
        if t is None:
            assert all(g.off_deg(s, g.TURN_S * k / 500) < g.BEAM_DEG for k in range(501))
            continue
        assert g.off_deg(s, t) == pytest.approx(g.BEAM_DEG, abs=2e-3 * g.BEAM_DEG)
        assert all(g.off_deg(s, t * k / 500) < g.BEAM_DEG for k in range(500))


def test_the_way_is_that_of_a_satellite_falling_round_the_earth():
    """A flight stepped by Runge and Kutta through ``−μ·r/|r|³`` from the start's place and speed, turned back by the
    Earth's angle, against the closed form."""
    s, step = g.Setup(height_km=20_200.0, tilt_deg=55.0, lat_deg=20.0, east_deg=30.0), 20.0
    turn = 2 * math.pi / g.TURN_S

    def place(t: float) -> list[float]:
        at = g.look(s, t)
        r, la = g.EARTH_KM + s.height_km, math.radians(at.under_lat_deg)
        lo = math.radians(at.under_east_deg) + turn * t
        return [r * math.cos(la) * math.cos(lo), r * math.cos(la) * math.sin(lo), r * math.sin(la)]

    def pull(y: list[float]) -> list[float]:
        far = math.hypot(*y[:3]) ** 3
        return [*y[3:], *(-g.MU_KM3_S2 * x / far for x in y[:3])]

    now = place(0.0)
    y = [*now, *((b - a) / 0.02 for a, b in zip(place(-0.01), place(0.01), strict=True))]
    for _ in range(1000):
        k1 = pull(y)
        k2 = pull([a + step / 2 * b for a, b in zip(y, k1, strict=True)])
        k3 = pull([a + step / 2 * b for a, b in zip(y, k2, strict=True)])
        k4 = pull([a + step * b for a, b in zip(y, k3, strict=True)])
        y = [a + step / 6 * (p + 2 * q + 2 * u + v) for a, p, q, u, v in zip(y, k1, k2, k3, k4, strict=True)]
    assert math.dist(y[:3], place(1000 * step)) < 0.5


def test_at_the_start_it_stands_over_the_latitude_nearest_the_house_s():
    for tilt, lat, under in ((0.0, 47.4, 0.0), (10.0, 47.4, 10.0), (53.0, 47.4, 47.4), (53.0, -33.9, -33.9)):
        at = g.look(g.Setup(tilt_deg=tilt, lat_deg=lat, east_deg=-7.0), 0.0)
        assert at.under_lat_deg == pytest.approx(under, abs=1e-6) and at.under_east_deg == pytest.approx(-7, abs=1e-6)
    overhead = figures(g.Setup(lat_deg=0.0, east_deg=0.0))
    assert overhead.azimuth_deg is None and overhead.elevation_deg == pytest.approx(90)


def test_it_refuses_what_is_no_orbit_and_no_house():
    for change, words in (
        ({"height_km": 299.0}, "300 to 50000"),
        ({"height_km": math.nan}, "300 to 50000"),
        ({"tilt_deg": 90.1}, "0 to 90"),
        ({"lat_deg": 91.0}, "a latitude"),
        ({"east_deg": -181.0}, "at most 180"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="a time"):
        g.look(PAGE, math.inf)
    with pytest.raises(ValueError, match="no time"):
        g.height_km(0.0)


def test_the_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("geostation")}
    assert list(found) == ["height", "elevation", "azimuth", "delay", "edge", "slip"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.key for r in found.values() if r.derived] == ["slip"]
    assert f"{found['height'].measured:.2f}" == "35786.03"
    assert f"{found['elevation'].expected:.1f} {found['elevation'].measured:.1f}" == "38.2 38.2"
    assert f"{abs(found['elevation'].expected - found['elevation'].measured):.2f}" == "0.02"
    assert f"{found['azimuth'].measured:.4f}" == "140.7685"
    assert f"{found['delay'].measured:.1f}" == "238.7"
    assert f"{found['edge'].measured:.1f}" == "81.3"
    assert f"{abs(found['edge'].expected - found['edge'].measured):.2f}" == "0.03"
    assert f"{found['slip'].expected:.2f}" == "-1.28"
    lap = g.lap_s(PAGE.height_km + 100)
    assert f"{PAGE.height_km + 100 + g.EARTH_KM:.2f} {lap:.2f} {lap - g.TURN_S:.1f}" == "42264.17 86470.80 306.7"
    assert 0 < figures(replace(PAGE, lat_deg=81.0, east_deg=0.0)).elevation_deg < 1


def test_the_flattened_earth_moves_a_satellite_in_the_south_by_0_033_degrees_at_most():
    """The page's ball against WGS 84's ellipsoid: the house at its geodetic latitude, the horizon square to its plumb."""
    squared = (2 - 1 / 298.257223563) / 298.257223563
    r, off = g.EARTH_KM + g.DAY_HEIGHT_KM, {}
    for tenths in range(811):
        phi = math.radians(tenths / 10)
        normal = g.EARTH_KM / math.sqrt(1 - squared * math.sin(phi) ** 2)
        out, south = r - normal * math.cos(phi), normal * (1 - squared) * math.sin(phi)
        up = out * math.cos(phi) - south * math.sin(phi)
        flat = out * math.sin(phi) + south * math.cos(phi)
        ball = figures(replace(PAGE, lat_deg=tenths / 10, east_deg=0.0)).elevation_deg
        off[tenths / 10] = abs(math.degrees(math.atan2(up, flat)) - ball)
    worst = max(off, key=off.__getitem__)
    assert f"{off[worst]:.3f}" == "0.033" and 47 < worst < 50


def test_an_orbit_over_the_poles_drifts_neither_east_nor_west():
    polar = figures(g.Setup(550.0, 90.0, 0.0, 0.0))
    assert polar.drift_deg_day is None and not polar.still
    # Lap by lap the ground alone turns, by 24 degrees; a degree less of tilt and the satellite winds round the axis.
    lap = polar.lap_s
    assert g.look(g.Setup(550.0, 90.0, 0.0, 0.0), lap).under_east_deg == pytest.approx(-360 * lap / g.TURN_S)
    assert figures(g.Setup(550.0, 89.0, 0.0, 0.0)).drift_deg_day == figures(g.Setup(550.0)).drift_deg_day


def test_the_sources_say_what_the_page_takes_from_them():
    """The figure the page only quotes: the tilt a real orbit gains."""
    slip = next(case for case in checks.CASES if case.key == "slip")
    assert any("about 0.85° per year" in source.quote for source in slip.sources)
