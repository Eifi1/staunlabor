"""Where did the earth shake?'s engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the IASPEI
crust's 5.80 and 3.36 km/s, 1.73 times, 0.125 s of lag on every km and 7.99 km
for every second; the page's quake 8 km under the map's middle, magnitude 4:
8.77 s and 70.1 km at Zürich, 16.04 s and 128.1 km at Davos, 10.57 s and
84.4 km at the Sanetsch, the S wave last at Davos after 38.1 s; read to whole
seconds found 1.7 km off and 20.5 km deep; the swings of 8.1 and 3.2 µm, 16.9 mm
on a Wood–Anderson at 2080 times; Richter's zero 0.998 µm; ten times the swing
for each magnitude; the USGS table's 13.5 s at 111 km against the one layer's
14.5 s, and straight above 33 km 4.13 s against 4.0; the two circles' two
places, three circles' one; the spheres' depth; the stations laid flat; the
fronts; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import earthquake, quake_figures

pytestmark = pytest.mark.unit

PAGE = earthquake.Quake()


def _by_code(f: earthquake.QuakeFigures) -> dict[str, earthquake.Reading]:
    return {r.code: r for r in f.readings}


def test_the_page_s_crust_is_the_iaspei_upper_crust_a_second_of_lag_is_7_99_km():
    assert (PAGE.vp_km_s, PAGE.vs_km_s) == (5.80, 3.36)
    assert f"{PAGE.vp_km_s / PAGE.vs_km_s:.2f}" == "1.73"
    assert f"{1 / PAGE.vs_km_s - 1 / PAGE.vp_km_s:.3f}" == "0.125"
    f = quake_figures(PAGE)
    assert f"{f.factor_km_s:.2f}" == "7.99" and f"{f.factor_km_s:.3f}" == "7.987"
    # The rule of 8 km a second to 0.2 %; the row's 6 and 3.5 km/s would give 8.4.
    assert f"{100 * (8 - f.factor_km_s) / 8:.1f}" == "0.2"
    assert f"{earthquake.lag_factor_km_s(6.0, 3.5):.1f}" == "8.4"
    # Poisson's a/√3 to 0.3 %; the SED's "6 bis 8" and "3 bis 4 km/s" round the IASPEI crust.
    assert f"{100 * (math.sqrt(3) - PAGE.vp_km_s / PAGE.vs_km_s) / math.sqrt(3):.1f}" == "0.3"
    assert PAGE.vp_km_s < 6 and 3 <= PAGE.vs_km_s <= 4
    # The factor is the distance over the lag at every station.
    for r in f.readings:
        assert r.distance_km == pytest.approx(r.hypocentral_km, rel=1e-12)
        assert r.lag_s == pytest.approx(r.s_s - r.p_s, rel=1e-12)


def test_the_page_s_quake_is_8_km_under_the_middle_three_stations_read_it():
    assert (PAGE.east_km, PAGE.north_km, PAGE.depth_km, PAGE.magnitude, PAGE.reading_s) == (0.0, 0.0, 8.0, 4.0, 0.0)
    r = _by_code(quake_figures(PAGE))
    assert [s.code for s in earthquake.STATIONS] == ["ZUR", "DAVOX", "SENIN"]
    assert (f"{r['ZUR'].lag_s:.2f}", f"{r['ZUR'].distance_km:.1f}") == ("8.77", "70.1")
    assert (f"{r['DAVOX'].lag_s:.2f}", f"{r['DAVOX'].distance_km:.1f}") == ("16.04", "128.1")
    assert (f"{r['SENIN'].lag_s:.2f}", f"{r['SENIN'].distance_km:.1f}") == ("10.57", "84.4")
    # The trick's rounder figures: 8.8 s at 70 km, 16.0 s at 128 km.
    assert (f"{r['ZUR'].lag_s:.1f}", f"{r['ZUR'].distance_km:.0f}") == ("8.8", "70")
    assert (f"{r['DAVOX'].lag_s:.1f}", f"{r['DAVOX'].distance_km:.0f}") == ("16.0", "128")
    f = quake_figures(PAGE)
    assert f"{f.last_s_s:.1f}" == "38.1" and f.last_s_s == r["DAVOX"].s_s
    assert f.first_p_s == r["ZUR"].p_s
    # Read exactly, the stations find the quake where it is, and its magnitude.
    assert f.miss_km < 1e-9 and f.located.depth_km == pytest.approx(8.0, rel=1e-12)
    assert f.magnitude == pytest.approx(4.0, abs=1e-12)


def test_read_to_whole_seconds_the_circles_miss_by_1_7_km_and_the_depth_is_20_5_km():
    f = quake_figures(earthquake.Quake(reading_s=1.0))
    assert [r.read_lag_s for r in f.readings] == [9.0, 16.0, 11.0]
    assert f"{f.miss_km:.1f}" == "1.7"
    assert f"{f.located.depth_km:.1f}" == "20.5"
    # A second of lag is 8 km of distance.
    assert f.readings[0].distance_km - _by_code(quake_figures(PAGE))["ZUR"].distance_km < 8


def test_the_swings_8_1_and_3_2_um_16_9_mm_on_a_wood_anderson():
    r = _by_code(quake_figures(PAGE))
    assert f"{r['ZUR'].amplitude_nm / 1000:.1f}" == "8.1"
    assert f"{r['DAVOX'].amplitude_nm / 1000:.1f}" == "3.2"
    assert earthquake.WOOD_ANDERSON == 2080.0
    assert f"{r['ZUR'].amplitude_nm * earthquake.WOOD_ANDERSON / 1e6:.1f}" == "16.9"
    # The IASPEI formula by hand.
    rr = r["ZUR"].hypocentral_km
    assert r["ZUR"].amplitude_nm == pytest.approx(10 ** (4 - 1.11 * math.log10(rr) - 0.00189 * rr + 2.09), rel=1e-12)


def test_richter_s_zero_is_0_998_um_and_a_magnitude_more_is_ten_times_the_swing():
    a = earthquake.amplitude_nm(0.0, 100.0)
    assert f"{a:.2f}" == "0.48"
    assert f"{a * earthquake.WOOD_ANDERSON / 1000:.3f}" == "0.998"
    for m in (-1.0, 0.0, 2.5, 6.0):
        assert earthquake.amplitude_nm(m + 1, 84.4) / earthquake.amplitude_nm(m, 84.4) == pytest.approx(10, rel=1e-12)
    assert earthquake.magnitude_of(earthquake.amplitude_nm(3.3, 17.0), 17.0) == pytest.approx(3.3, rel=1e-12)
    # Closer than 1 km the formula is taken at 1 km.
    assert earthquake.amplitude_nm(2.0, 0.0) == earthquake.amplitude_nm(2.0, 1.0) == earthquake.amplitude_nm(2.0, 0.4)


def test_the_one_layer_crust_against_the_usgs_table_of_the_iaspei_model():
    """The table (iasp91, a quake 33 km deep): 4.0 s straight above, 13.5 s at
    1° (111 km). The one layer gives 4.13 and 14.5 s."""
    senin = earthquake.station_km(earthquake.STATIONS[2])
    above = _by_code(quake_figures(earthquake.Quake(east_km=senin[0], north_km=senin[1], depth_km=33.0)))["SENIN"]
    assert above.epicentral_km == pytest.approx(0.0, abs=1e-9)
    assert f"{above.lag_s:.2f}" == "4.13"
    degree = earthquake.EARTH_KM * math.pi / 180
    assert f"{degree:.0f}" == "111"
    lag = math.hypot(degree, 33.0) * (1 / earthquake.VS_KM_S - 1 / earthquake.VP_KM_S)
    assert f"{lag:.1f}" == "14.5"
    # The faster lower crust (6.50 and 3.75 km/s below 20 km) by hand: 0.16 s of the 4.13.
    lower = 13 * (1 / 3.36 - 1 / 5.80 - 1 / 3.75 + 1 / 6.50)
    assert f"{lower:.2f}" == "0.16"


def test_two_circles_cross_in_two_places_the_third_picks_the_epicentre():
    f = quake_figures(earthquake.Quake(depth_km=0.0))
    z, d, s = f.readings
    two = earthquake.crossings((z.east_km, z.north_km), z.distance_km, (s.east_km, s.north_km), s.distance_km)
    assert len(two) == 2
    near = min(two, key=lambda p: math.hypot(*p))
    assert math.hypot(*near) < 1e-9
    far = max(two, key=lambda p: math.hypot(*p))
    # The third circle passes through the one and misses the other.
    assert math.hypot(near[0] - d.east_km, near[1] - d.north_km) == pytest.approx(d.distance_km, rel=1e-12)
    assert abs(math.hypot(far[0] - d.east_km, far[1] - d.north_km) - d.distance_km) > 10
    assert earthquake.crossings((0.0, 0.0), 10.0, (20.0, 0.0), 10.0) == ((10.0, 0.0),)
    assert earthquake.crossings((0.0, 0.0), 10.0, (30.0, 0.0), 10.0) == ()
    assert earthquake.crossings((0.0, 0.0), 30.0, (5.0, 0.0), 10.0) == ()
    assert earthquake.crossings((0.0, 0.0), 10.0, (0.0, 0.0), 10.0) == ()


def test_three_spheres_give_the_epicentre_and_the_depth():
    for q in (
        earthquake.Quake(east_km=-40.0, north_km=30.0, depth_km=0.0),
        earthquake.Quake(east_km=60.0, north_km=-30.0, depth_km=30.0),
        earthquake.Quake(east_km=170.0, north_km=-110.0, depth_km=50.0, vp_km_s=6.5, vs_km_s=3.75),
    ):
        f = quake_figures(q)
        assert f.located.east_km == pytest.approx(q.east_km, abs=1e-9)
        assert f.located.north_km == pytest.approx(q.north_km, abs=1e-9)
        assert f.located.depth_km == pytest.approx(q.depth_km, abs=1e-6)
        # A deeper quake makes each circle wider than its distance along the ground.
        assert all(r.distance_km >= r.epicentral_km - 1e-9 for r in f.readings)
    assert earthquake.locate(((0.0, 0.0), (10.0, 0.0), (25.0, 0.0)), (5.0, 7.0, 9.0)) is None


def test_the_stations_lie_flat_about_46_8_n_8_2_e():
    east, north = earthquake.station_km(earthquake.Station("X", 46.8, 8.2))
    assert (east, north) == (0.0, 0.0)
    zur = earthquake.station_km(earthquake.STATIONS[0])
    assert zur[0] > 0 and zur[1] > 0
    # Against the great-circle distance from the middle: within half a percent.
    lat1, lon1, lat2, lon2 = map(math.radians, (46.8, 8.2, 47.36921, 8.58088))
    arc = 2 * math.asin(
        math.sqrt(math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2)
    )
    assert math.hypot(*zur) == pytest.approx(earthquake.EARTH_KM * arc, rel=5e-3)


def test_the_fronts_reach_the_surface_after_the_depth_and_spread_along_it():
    assert earthquake.front_km(1.0, 5.8, 8.0) is None
    assert earthquake.front_km(1.0, 5.8, 5.8) == 0.0
    assert earthquake.front_km(10.0, 5.8, 8.0) == pytest.approx(math.sqrt(58.0**2 - 64.0), rel=1e-15)
    assert earthquake.front_km(0.0, 3.36, 0.0) == 0.0
    # As the last S wave arrives, its front is at the farthest station, the P wave's ahead.
    f = quake_figures(PAGE)
    farthest = max(f.readings, key=lambda r: r.s_s)
    assert f.s_front_km == pytest.approx(farthest.epicentral_km, rel=1e-12)
    assert f.p_front_km is not None and f.p_front_km > farthest.epicentral_km


def test_the_lags_are_read_to_the_nearest_step_a_half_up():
    assert earthquake.read_lag_s(8.774, 0.0) == 8.774
    assert earthquake.read_lag_s(8.774, 1.0) == 9.0
    assert earthquake.read_lag_s(2.5, 1.0) == 3.0
    assert earthquake.read_lag_s(0.49, 1.0) == 0.0
    assert earthquake.read_lag_s(10.566, 0.5) == 10.5


def test_the_engine_refuses_what_no_quake_can_be():
    with pytest.raises(ValueError, match="east or west"):
        earthquake.Quake(east_km=176.0)
    with pytest.raises(ValueError, match="north or south"):
        earthquake.Quake(north_km=math.nan)
    with pytest.raises(ValueError, match="km deep"):
        earthquake.Quake(depth_km=-1.0)
    with pytest.raises(ValueError, match="magnitude is"):
        earthquake.Quake(magnitude=7.5)
    with pytest.raises(ValueError, match="P wave runs"):
        earthquake.Quake(vp_km_s=9.0)
    with pytest.raises(ValueError, match="S wave runs"):
        earthquake.Quake(vs_km_s=1.0)
    with pytest.raises(ValueError, match=r"at most 0\.8 times"):
        earthquake.Quake(vp_km_s=4.0, vs_km_s=3.5)
    with pytest.raises(ValueError, match="read to naught"):
        earthquake.Quake(reading_s=3.0)
    with pytest.raises(ValueError, match="slower than the P wave"):
        earthquake.lag_factor_km_s(3.0, 3.0)
    with pytest.raises(ValueError, match="naught or more"):
        earthquake.read_lag_s(-1.0, 0.0)
    with pytest.raises(ValueError, match="distance of naught"):
        earthquake.amplitude_nm(3.0, -1.0)
    with pytest.raises(ValueError, match="swing above naught"):
        earthquake.magnitude_of(0.0, 10.0)
    with pytest.raises(ValueError, match="time of naught"):
        earthquake.front_km(-1.0, 5.8, 8.0)
    with pytest.raises(ValueError, match="three stations"):
        earthquake.locate(((0.0, 0.0),), (1.0,))


def test_the_six_checks_hold():
    found = results("quake")
    keys = ["eight", "straight_down", "richter_zero", "hundredfold", "three_circles", "depth"]
    assert [r.key for r in found] == keys
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("quake")}
    assert f"{found['eight'].measured:.3f}" == "7.987"
    assert f"{100 * found['eight'].tolerance:.2f}" == "6.25"
    assert f"{found['straight_down'].measured:.2f}" == "4.13"
    assert f"{100 * found['straight_down'].deviation:.1f}" == "3.3"
    assert f"{found['richter_zero'].measured:.3f}" == "0.998"
    assert f"{100 * found['richter_zero'].tolerance:.2f}" == "1.16"
    assert f"{earthquake.amplitude_nm(0.0, 100.0):.3f}" == "0.480"
    assert found["hundredfold"].setting["magnitude"] == 5.0
    assert found["three_circles"].setting["east_km"] == -40.0 and found["three_circles"].setting["depth_km"] == 0.0
    west = _by_code(quake_figures(earthquake.Quake(east_km=-40.0, north_km=30.0, depth_km=0.0)))
    assert [f"{west[c].lag_s:.2f}" for c in ("ZUR", "DAVOX", "SENIN")] == ["9.59", "21.40", "10.46"]
    assert found["depth"].setting["depth_km"] == 30.0
    for r in found.values():
        assert r.setting["vp_km_s"] == 5.80 and r.setting["vs_km_s"] == 3.36 and r.setting["reading_s"] == 0.0
