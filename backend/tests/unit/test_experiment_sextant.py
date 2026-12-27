"""The Sun brought down to the sea: the engine against the physics and the words of the page ``sextant``.

Every figure the page's sentences state is asserted here: the doubled angle and the scale to 120°; the start's 60°, 14 o'clock and
40° north; the dip of 3.0′ and 9.6′; the lift of 0.6′; 12.4 miles without the corrections; the Sun that sinks by 1′ in 4.5
minutes; the parallax under 0.15′; the declination over the year; four seconds and a mile; and the checks' figures.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import sextant_sight as engine

pytestmark = pytest.mark.unit

START = engine.Sight()


def on_the_horizon(sight: engine.Sight) -> engine.SightFigures:
    """The figures once the Sun has been brought down as well as the drum can be set."""
    return engine.figures(replace(sight, reading_deg=engine.figures(sight).drum_deg))


def test_two_mirrors_turn_the_light_by_twice_their_angle():
    """Against vectors: ``d − 2(d·n)n`` at each mirror."""

    def reflected(d: tuple[float, float], mirror_deg: float) -> tuple[float, float]:
        n = (-math.sin(math.radians(mirror_deg)), math.cos(math.radians(mirror_deg)))
        dot = d[0] * n[0] + d[1] * n[1]
        return d[0] - 2 * dot * n[0], d[1] - 2 * dot * n[1]

    for height, arm in ((60.0, 30.0), (0.0, 0.0), (15.0, 40.0), (90.0, 10.0)):
        d = (math.cos(math.radians(height)), math.sin(math.radians(height)))
        d = reflected(reflected(d, engine.HORIZON_MIRROR_DEG + arm), engine.HORIZON_MIRROR_DEG)
        assert math.degrees(math.atan2(d[1], d[0])) == pytest.approx(engine.image_deg(height, arm), abs=1e-9)
        assert engine.image_deg(height, arm) == pytest.approx(height - 2 * arm, abs=1e-12)
    # Turned by 30°, one looks 60° up; the arc of 60° carries a scale up to 120°.
    assert engine.image_deg(60.0, 30.0) == 0.0
    assert engine.READING_DEG[1] == 120.0 and engine.figures(replace(START, reading_deg=120.0)).arm_deg == 60.0


def test_turning_the_whole_sextant_leaves_the_sun_on_the_horizon():
    # Both mirrors lean by the same 5°, the line of sight by as much: the image stands where it stood against the horizon.
    lean = 5.0
    first = 2 * (engine.HORIZON_MIRROR_DEG + 30 + lean) - 60.0
    assert 2 * (engine.HORIZON_MIRROR_DEG + lean) - first == pytest.approx(engine.image_deg(60.0, 30.0), abs=1e-12)


def test_at_the_start_the_sun_is_60_degrees_high_and_the_ship_at_40_north_30_west():
    assert (START.latitude_deg, START.longitude_deg, START.declination_deg, START.eye_m) == (40.0, -30.0, 10.0, 3.0)
    f = on_the_horizon(START)
    assert f.altitude_deg == 60.0
    assert f.clock_h == 14.0 and f.found_longitude_deg == -30.0
    # 59° 47.6′ on the scale.
    assert int(f.drum_deg) == 59 and f"{60 * (f.drum_deg % 1):.1f}" == "47.6"
    assert f.found_latitude_deg == pytest.approx(40.0, abs=0.05 / 60)
    assert f.off_miles < 0.05 and f.as_at_sea


def test_the_three_corrections_are_what_the_page_says_once_the_sun_is_on_the_horizon():
    f = on_the_horizon(START)
    assert f"{f.dip_min:.1f}" == "3.0" and f"{f.refraction_min:.1f}" == "0.6" and f.half_sun_min == 16.0
    assert f"{engine.figures(replace(START, eye_m=30.0)).dip_min:.1f}" == "9.6"
    assert f"{f.uncorrected_miles:.1f}" == "12.4"
    assert f"{f.uncorrected_miles * engine.MILE_KM:.0f}" == "23"
    # Forgotten, they give another latitude by just that much.
    assert 60 * abs(10 + 90 - f.drum_deg - 40) == pytest.approx(f.uncorrected_miles, abs=0.05)


def test_a_minute_read_wrong_is_a_nautical_mile():
    f = on_the_horizon(START)
    far = engine.figures(replace(START, reading_deg=f.drum_deg + 1 / 60))
    # The mirrors bring the Sun a minute too low, the ship comes a mile too far south, but for the air's change in between.
    assert far.image_min - f.image_min == pytest.approx(-1.0, abs=1e-9)
    assert far.north_miles - f.north_miles == pytest.approx(-1.0, abs=1e-3)
    assert engine.MILE_KM == 1.852 and engine.PRACTICE_MILES == 1.5
    assert far.off_km == pytest.approx(1.852 * far.off_miles, rel=1e-15)
    # In the telescope a minute is a thirtieth of the Sun's width.
    assert round(2 * engine.HALF_SUN_MIN, -1) == 30


def test_the_sun_on_the_horizon_gives_the_latitude_everywhere():
    for latitude in range(-60, 61, 5):
        for declination in (-23.44, -10.0, 0.0, 10.0, 23.44):
            for eye in (0.0, 3.0, 30.0):
                sight = engine.Sight(float(latitude), 0.0, declination, eye, 0.0)
                f = engine.figures(sight)
                assert f.touch_deg > 6
                exact = engine.figures(replace(sight, reading_deg=f.touch_deg))
                assert exact.found_latitude_deg == pytest.approx(latitude, abs=1e-9)
                assert exact.image_min == pytest.approx(0.0, abs=1e-9)
                assert on_the_horizon(sight).off_miles < 0.06


def test_the_sun_too_high_in_the_telescope_puts_the_ship_away_from_it():
    f = engine.figures(START)
    north = engine.figures(replace(START, latitude_deg=0.0))
    # The Sun in the south: too far north. In the north: too far south.
    assert f.image_min > 0 and f.north_miles > 0
    assert north.image_min > 0 and north.north_miles < 0


def test_the_clock_gives_the_longitude_four_seconds_a_mile():
    for seconds in (4.0, -4.0, 120.0):
        f = engine.figures(engine.Sight(latitude_deg=0.0, clock_s=seconds))
        assert f.east_miles == pytest.approx(-seconds / 4, abs=1e-12)
    sixty = engine.figures(engine.Sight(latitude_deg=60.0, clock_s=4.0))
    assert sixty.east_miles == pytest.approx(-0.5, abs=1e-12)
    assert engine.figures(replace(START, longitude_deg=90.0)).clock_h == 6.0
    # Across the date line.
    over = engine.figures(replace(START, longitude_deg=-180.0, clock_s=4.0))
    assert over.found_longitude_deg == pytest.approx(180 - 1 / 60, abs=1e-9)
    assert engine.DEG_PER_HOUR == 360 / 24


def test_the_sun_hangs_at_noon_a_minute_of_arc_in_four_and_a_half_minutes():
    phi, delta = math.radians(START.latitude_deg), math.radians(START.declination_deg)

    def height(minutes: float) -> float:
        turned = math.radians(minutes / 4)
        return math.degrees(
            math.asin(math.sin(phi) * math.sin(delta) + math.cos(phi) * math.cos(delta) * math.cos(turned))
        )

    assert height(0) == pytest.approx(60.0, abs=1e-9)
    assert f"{60 * (height(0) - height(4.5)):.2f}" == "1.00"


def test_what_is_left_out_is_as_small_as_the_page_says():
    # The Sun's parallax at most: the earth's radius seen from the Sun.
    assert 0.14 < 60 * math.degrees(math.asin(6378.137 / 149_597_870.7)) < 0.15
    # A minute of the globe with 40 007.86 km round the poles is a nautical mile to a thousandth.
    assert abs(40_007.86 / 360 / 60 - engine.MILE_KM) < 1e-3 * engine.MILE_KM
    # The declination's ends are the tilt of the earth's axis.
    assert engine.DECLINATION_DEG == (-23.44, 23.44) and f"{engine.DECLINATION_DEG[1]:.1f}" == "23.4"


def test_bennett_s_formula_falls_from_34_minutes_at_the_horizon_to_naught_overhead():
    assert f"{engine.refraction_min(0.0):.0f}" == "34"
    assert abs(engine.refraction_min(90.0)) < 0.01
    assert engine.refraction_min(45.0) == pytest.approx(1.0, abs=0.02)


def test_the_engine_refuses_what_no_ship_can_be():
    for change, words in (
        ({"latitude_deg": 60.5}, "latitude is from -60 to 60"),
        ({"latitude_deg": math.nan}, "latitude is from"),
        ({"longitude_deg": -181.0}, "longitude is from"),
        ({"declination_deg": 23.5}, "declination is from"),
        ({"eye_m": 31.0}, "eye's height is from 0 to 30"),
        ({"reading_deg": 121.0}, "reading is from 0 to 120"),
        ({"clock_s": 121.0}, "clock's error is from"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(START, **change)


def test_the_six_checks_hold():
    found = results("sextant")
    assert [r.key for r in found] == ["mirrors", "noon", "dip", "equinox", "seconds", "sixty"]
    assert [r.derived for r in found] == [False, False, False, False, False, True]
    for r in found:
        assert r.deviation <= r.tolerance, r.key


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("sextant")}
    assert found["mirrors"].expected == 120.0 and found["mirrors"].setting["reading_deg"] == 120.0
    may = found["noon"].setting
    assert f"{60 * (float(may['reading_deg']) - 69):.1f}" == "18.1" and pytest.approx(16.0 + 2.1) == 18.1
    assert f"{may['eye_m']:.1f}" == "14.6"
    assert 60 * abs(found["noon"].measured - found["noon"].expected) < 0.1
    assert f"{60 * (float(may['declination_deg']) - 19):.1f}" == "9.2"
    # Bowditch's own corrections on the way: a dip of 6.7′ and +15.6′ for air and half Sun.
    f = engine.figures(engine.Sight(**{k: float(v) for k, v in may.items()}))
    assert f"{f.dip_min:.1f}" == "6.7" and f"{f.half_sun_min - f.refraction_min:.1f}" == "15.6"
    assert f"{found['dip'].setting['eye_m']:.2f}" == "5.49" and f"{found['dip'].measured:.1f}" == "4.1"
    assert found["equinox"].expected == 70.0
    assert found["seconds"].setting["clock_s"] == found["sixty"].setting["clock_s"] == 4.0
    assert found["sixty"].expected == pytest.approx(math.cos(math.radians(60)), rel=1e-12)
