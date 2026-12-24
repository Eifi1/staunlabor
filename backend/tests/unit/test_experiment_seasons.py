"""Why winter is cold: the engine against the sky its page states.

Every figure in the page's catalogue sentences is asserted here: Winterthur's
noon sun 65.9° high and its 15 h 58 min of day on 21 June, 19.1° and
8 h 26 min on 21 December, rising in the north-east and the south-east; a
beam of a square metre on 1.10 m² and 3.06 m² of ground; 483 and 103 W/m² a
day at the top of the air, 11.6 and 2.47 kWh, 4.7 times, a fifth; on 3 January
19.7° and 8 h 34 min, the earth 147.1 million km away, 3.4 % more light than at
the mean distance, 152.1 million km in early July, 3.3 % less, 93.5 % of the
perihelion's light; an upright axis giving 283 to 303 W/m², most on
3 January; the equinoxes and solstices of 2026 and the half-years of 186.4 and
178.8 days; Tromsø's 49 polar nights and 69 polar days; the pole's 524 W/m²
against the equator's 385 on 21 June; the sources' own examples; the refusals;
and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import seasons, seasons_figures

pytestmark = pytest.mark.unit

PAGE = seasons.Place()
JUNE = seasons.Place(day=172.0)
DECEMBER = seasons.Place(day=355.0)
TROMSO_DEG = 69 + 40 / 60 + 33 / 3600


def _hm(hours: float) -> str:
    minutes = round(hours * 60)
    return f"{minutes // 60} h {minutes % 60:02d} min"


def test_the_page_starts_in_winterthur_on_3_january_with_the_earth_s_tilt():
    assert PAGE.latitude_deg == pytest.approx(47.4989, abs=1e-4)
    assert PAGE.day == 3.0 and PAGE.tilt_deg == 23.44
    # 1 January 2026 at 12:00 UT is Julian date 2461042.0.
    assert seasons.n_of(1.0) == 2461042.0 - 2451545.0


def test_in_june_the_sun_climbs_to_66_degrees_and_shines_15_h_58_min():
    f = seasons_figures(JUNE)
    assert f"{f.noon_altitude_deg:.1f}" == "65.9" and round(f.noon_altitude_deg) == 66
    assert _hm(f.day_h) == "15 h 58 min" and round(f.day_h) == 16
    # It rises in the north-east and sets in the north-west, at 52.8° and 307.2°.
    assert 45 < f.rise_azimuth_deg < 60 and 300 < f.set_azimuth_deg < 315
    assert f"{f.rise_azimuth_deg:.1f}" == "52.8" and f"{f.set_azimuth_deg:.1f}" == "307.2"
    assert f.polar == "none"
    # The sun's middle above the horizon without the air: 15 h 46 min.
    assert _hm(f.centre_day_h) == "15 h 46 min"


def test_in_december_it_reaches_19_degrees_and_shines_8_h_26_min():
    f = seasons_figures(DECEMBER)
    assert f"{f.noon_altitude_deg:.1f}" == "19.1" and round(f.noon_altitude_deg) == 19
    assert _hm(f.day_h) == "8 h 26 min" and round(2 * f.day_h) / 2 == 8.5
    # It rises in the south-east and sets in the south-west, at 125.0° and 235.0°.
    assert 120 < f.rise_azimuth_deg < 135 and 225 < f.set_azimuth_deg < 240
    assert f"{f.rise_azimuth_deg:.0f}" == "125"
    # On the Arctic Circle the noon sun just reaches the horizon that day.
    circle = seasons_figures(seasons.Place(latitude_deg=90 - seasons.TILT_DEG, day=355.0))
    assert abs(circle.noon_altitude_deg) < 0.001


def test_a_beam_of_a_square_metre_falls_on_1_10_in_june_and_3_06_in_december():
    assert f"{seasons_figures(JUNE).spread_m2:.2f}" == "1.10"
    assert f"{seasons_figures(DECEMBER).spread_m2:.2f}" == "3.06"
    # Wikipedia's "Effect of Sun angle on climate": at 30° twice the area.
    assert seasons.spread_m2(30.0) == pytest.approx(2.0, rel=1e-12)
    assert seasons.spread_m2(0.0) is None and seasons.spread_m2(-5.0) is None


def test_a_square_metre_gets_483_w_in_june_and_103_in_december_almost_five_times_less():
    june, december = seasons_figures(JUNE), seasons_figures(DECEMBER)
    assert f"{june.insolation_w_m2:.0f}" == "483" and f"{june.insolation_kwh_m2:.1f}" == "11.6"
    assert f"{december.insolation_w_m2:.0f}" == "103" and f"{december.insolation_kwh_m2:.2f}" == "2.47"
    ratio = june.insolation_w_m2 / december.insolation_w_m2
    assert f"{ratio:.1f}" == "4.7" and 4.5 < ratio < 5
    # The darkest day of the year gets a fifth of the brightest's light.
    year = june.year
    assert year.most_day == 171 and year.least_day == 355
    assert f"{100 * year.least_share:.0f}" == "21"


def test_on_3_january_the_earth_is_nearest_yet_the_sun_stands_19_7_degrees_for_8_h_34_min():
    f = seasons_figures(PAGE)
    assert f"{f.noon_altitude_deg:.1f}" == "19.7" and _hm(f.day_h) == "8 h 34 min"
    assert f"{f.distance_km / 1e6:.1f}" == "147.1" and f"{f.distance_au:.5f}" == "0.98329"
    assert f"{100 * (f.light_share - 1):.1f}" == "3.4"
    year = seasons.calendar()
    assert math.floor(year.perihelion) == 3


def test_in_early_july_it_is_farthest_152_1_million_km_3_3_percent_less_light():
    year = seasons.calendar()
    # Day 185.9: 5 July, 09:20 UT.
    assert 185.5 < year.aphelion < 186.5
    far = seasons.sun(seasons.n_of(year.aphelion))
    near = seasons.sun(seasons.n_of(year.perihelion))
    assert f"{far.distance_au * seasons.AU_KM / 1e6:.1f}" == "152.1"
    assert f"{100 * (1 - seasons.light_share(far.distance_au)):.1f}" == "3.3"
    assert f"{far.distance_au:.5f}" == "1.01671" and f"{near.distance_au:.5f}" == "0.98329"
    share = seasons.light_share(far.distance_au) / seasons.light_share(near.distance_au)
    assert f"{100 * share:.1f}" == "93.5"
    # "a 7% variation in sunlight received" (Wikipedia's "Season").
    assert f"{100 * (1 / share - 1):.0f}" == "7"
    # R strays up to 1.7 % from the mean distance; the sun moves on by almost a degree a day.
    assert f"{100 * (far.distance_au - 1):.1f}" == "1.7" and f"{100 * (1 - near.distance_au):.1f}" == "1.7"
    assert 0.98 < seasons.LONGITUDE_RATE_DEG < 1


def test_with_an_upright_axis_winterthur_would_get_283_to_303_w_most_on_3_january():
    upright = seasons.year_figures(seasons.WINTERTHUR_DEG, 0.0)
    assert f"{upright.least_w_m2:.0f}" == "283" and f"{upright.most_w_m2:.0f}" == "303"
    assert upright.most_day == 3
    # Every day twelve hours and ten minutes, the same all year, the noon sun at 42.5°.
    assert upright.longest_day_h == pytest.approx(upright.shortest_day_h, abs=1e-12)
    assert _hm(upright.longest_day_h) == "12 h 10 min"
    level = seasons_figures(seasons.Place(tilt_deg=0.0))
    assert f"{level.noon_altitude_deg:.1f}" == "42.5" and f"{level.insolation_kwh_m2:.2f}" == "7.27"


def test_the_equinoxes_and_solstices_fall_where_the_naval_observatory_puts_them():
    """USNO's 2026: 20 March 14:46, 21 June 08:24, 23 September 00:05,
    21 December 20:50 UT; perihelion 3 January 17:15 UT."""
    year = seasons.calendar()

    def ut(day: float) -> float:
        # Days of 2026 from 12:00 UT, as minutes past that day's midnight.
        return (day - math.floor(day) + 0.5) * 24 * 60 % (24 * 60)

    assert math.floor(year.march + 0.5) == 79 and abs(ut(year.march) - (14 * 60 + 46)) < 10
    assert math.floor(year.june + 0.5) == 172 and abs(ut(year.june) - (8 * 60 + 24)) < 2
    assert math.floor(year.september + 0.5) == 266 and abs(ut(year.september) - 5) < 15
    assert math.floor(year.december + 0.5) == 355 and abs(ut(year.december) - (20 * 60 + 50)) < 5
    assert abs(ut(year.perihelion) - (17 * 60 + 15)) < 90
    # The engine's own minutes: 14:38, 08:24, 00:17 and 20:54; the perihelion at 18:12.
    found = [round(ut(d)) for d in (year.march, year.june, year.september, year.december, year.perihelion)]
    assert found == [14 * 60 + 38, 8 * 60 + 24, 17, 20 * 60 + 54, 18 * 60 + 12]


def test_the_summer_half_of_the_year_is_186_4_days_the_winter_half_178_8():
    year = seasons.calendar()
    assert f"{year.summer_half_d:.1f}" == "186.4" and f"{year.winter_half_d:.1f}" == "178.8"
    assert f"{year.summer_half_d - year.winter_half_d:.1f}" == "7.6"
    # Wikipedia's "Season": 92.75, 93.65, 89.85 and 88.99 days.
    lengths = (year.spring_d, year.summer_d, year.autumn_d, year.winter_d)
    for found, given in zip(lengths, (92.75, 93.65, 89.85, 88.99), strict=True):
        assert found == pytest.approx(given, abs=0.02)
    assert sum(lengths) == pytest.approx(365.2422, abs=0.01)
    # Sixty halvings of 372 days: far less than a microsecond.
    assert 372 / 2**seasons.HALVINGS * 86_400 < 1e-6


def test_tromso_has_49_polar_nights_and_69_polar_days():
    year = seasons.year_figures(TROMSO_DEG, seasons.TILT_DEG)
    assert year.polar_nights == 49 and year.polar_days == 69
    assert seasons_figures(seasons.Place(latitude_deg=TROMSO_DEG, day=355.0)).polar == "night"
    assert seasons_figures(seasons.Place(latitude_deg=TROMSO_DEG, day=172.0)).polar == "day"
    assert year.shortest_day_h == 0.0 and year.longest_day_h == 24.0


def test_the_polar_night_lasts_as_wikipedia_lists_it_by_latitude():
    """Wikipedia's "Polar night": 68° about 9 December to 2 January (25 days),
    69° 1 December to 10 January (41), 70° 26 November to 16 January (52),
    74° 9 November to 1 February (85), 78° 27 October to 14 February (111);
    its 72° (16 November to 25 January, 71 days) and 80° (21 October to
    19 February, 122) are a day off the engine's."""
    for lat, days in ((68, 25), (69, 41), (70, 52), (74, 85), (78, 111)):
        assert seasons.year_figures(float(lat), seasons.TILT_DEG).polar_nights == days
    for lat, days in ((72, 71), (80, 122)):
        assert abs(seasons.year_figures(float(lat), seasons.TILT_DEG).polar_nights - days) == 1


def test_on_21_june_the_pole_gets_524_w_more_than_the_equator_s_385():
    pole = seasons_figures(seasons.Place(latitude_deg=90.0, day=172.0))
    equator = seasons_figures(seasons.Place(latitude_deg=0.0, day=172.0))
    assert f"{pole.insolation_w_m2:.0f}" == "524" and f"{equator.insolation_w_m2:.0f}" == "385"
    # At the pole the sun circles at δ all day: S·(1/R)²·sin δ.
    assert pole.insolation_w_m2 == pytest.approx(
        seasons.SOLAR_W_M2 * pole.light_share * math.sin(math.radians(pole.declination_deg)), rel=1e-12
    )
    assert pole.polar == "day" and pole.day_h == 24.0
    # The sun circles 23.4° high all day.
    assert f"{pole.noon_altitude_deg:.1f}" == "23.4" and f"{pole.midnight_altitude_deg:.1f}" == "23.4"


def test_the_sources_own_examples():
    # German Wikipedia's "Sonnenstand": at 50°, 63.44° and 16.56° at the solstices.
    assert seasons.noon_altitude_deg(50.0, 23.44) == pytest.approx(63.44, abs=1e-12)
    assert seasons.noon_altitude_deg(50.0, -23.44) == pytest.approx(16.56, abs=1e-12)
    # "Effect of Sun angle on climate": a tilt of 23° at 45°, 68° and 22°, 93 % and 37 %.
    for dec, height, share in ((23.0, 68.0, 93), (-23.0, 22.0, 37)):
        noon = seasons.noon_altitude_deg(45.0, dec)
        assert noon == pytest.approx(height, abs=1e-12)
        assert round(100 * math.sin(math.radians(noon))) == share
    # "Sunrise equation": at the equator twelve hours, the hemispheres' days sum to 24 h.
    assert seasons.day_hours(0.0, 17.0, 0.0) == pytest.approx(12.0, abs=1e-12)
    assert seasons.day_hours(47.5, 17.0, 0.0) + seasons.day_hours(-47.5, 17.0, 0.0) == pytest.approx(24.0)
    # The almanac's example in German Wikipedia's "Sonnenstand": 6 August 2006, 6 UT, δ = 16.726°.
    munich = seasons.sun(2408.75)
    assert seasons.declination_deg(munich.longitude_deg, 23.438) == pytest.approx(16.726, abs=5e-4)


def test_the_day_s_mean_light_over_the_globe_and_the_year_is_a_quarter_of_the_sun_s():
    """Every latitude weighted by its circle's length, every day: the mean of
    ``Q̄`` is ``S/4`` times the year's mean of ``(1/R)²``, 340 W/m²."""
    lats = [-90 + (k + 0.5) * 1.0 for k in range(180)]
    weights = [math.cos(math.radians(lat)) for lat in lats]
    total = 0.0
    shares = []
    for day in range(1, seasons.YEAR_DAYS + 1):
        s = seasons.sun(seasons.n_of(day))
        dec = seasons.declination_deg(s.longitude_deg, seasons.TILT_DEG)
        shares.append(seasons.light_share(s.distance_au))
        q = [seasons.daily_insolation_w_m2(lat, dec, s.distance_au) for lat in lats]
        total += sum(w * x for w, x in zip(weights, q, strict=True))
    mean = total / (seasons.YEAR_DAYS * sum(weights))
    assert mean == pytest.approx(seasons.SOLAR_W_M2 / 4 * sum(shares) / len(shares), rel=2e-4)
    assert f"{mean:.0f}" == "340"


def test_the_sun_s_path_climbs_to_noon_and_points_south_there():
    dec = seasons_figures(JUNE).declination_deg
    noon = seasons.sky_point(seasons.WINTERTHUR_DEG, dec, 0.0)
    assert noon.altitude_deg == pytest.approx(seasons_figures(JUNE).noon_altitude_deg, abs=1e-9)
    assert noon.azimuth_deg == pytest.approx(180.0, abs=1e-9)
    morning = seasons.sky_point(seasons.WINTERTHUR_DEG, dec, -60.0)
    assert 60 < morning.azimuth_deg < 120 and morning.altitude_deg < noon.altitude_deg
    assert morning.east > 0 and math.hypot(morning.east, morning.north, morning.up) == pytest.approx(1.0)
    # At the rise hour angle the sun's middle is 0.833° under the horizon.
    rise = seasons.rise_hour_angle_deg(seasons.WINTERTHUR_DEG, dec)
    assert seasons.sky_point(seasons.WINTERTHUR_DEG, dec, rise).altitude_deg == pytest.approx(-0.833, abs=1e-9)


def test_a_polar_day_and_night_and_the_poles_themselves():
    assert seasons.rise_hour_angle_deg(80.0, 20.0) == 180.0
    assert seasons.rise_hour_angle_deg(80.0, -20.0) == 0.0
    assert seasons.rise_hour_angle_deg(90.0, 0.0) == 180.0  # refraction lifts the sun at the equinox
    assert seasons.rise_hour_angle_deg(90.0, -1.0) == 0.0
    assert seasons.daily_insolation_w_m2(80.0, -20.0, 1.0) == 0.0
    night = seasons_figures(seasons.Place(latitude_deg=-80.0, day=172.0))
    assert night.polar == "night" and night.rise_azimuth_deg is None and night.spread_m2 is None
    assert night.noon_w_m2 == 0.0 and night.insolation_w_m2 == 0.0
    pole = seasons.year_figures(90.0, seasons.TILT_DEG)
    assert pole.polar_days == 190 and pole.polar_nights == 175
    assert seasons.year_figures(90.0, 0.0).least_share is None


def test_the_engine_refuses_what_the_page_cannot_be():
    with pytest.raises(ValueError, match="latitude"):
        seasons.Place(latitude_deg=91.0)
    with pytest.raises(ValueError, match="day of 2026"):
        seasons.Place(day=0.5)
    with pytest.raises(ValueError, match="day of 2026"):
        seasons.Place(day=math.nan)
    with pytest.raises(ValueError, match="tilted"):
        seasons.Place(tilt_deg=46.0)
    with pytest.raises(ValueError, match="tilted"):
        seasons.declination_deg(10.0, -1.0)
    with pytest.raises(ValueError, match="finite"):
        seasons.sun(math.inf)
    with pytest.raises(ValueError, match="hour angle"):
        seasons.sky_point(47.0, 10.0, math.nan)
    with pytest.raises(ValueError, match="finite"):
        seasons.crossing_n(math.nan, 0.0)
    with pytest.raises(ValueError, match="finite"):
        seasons.apsis_n(0.0, math.inf)


def test_the_checks_hold_and_say_what_they_compare():
    found = {r.key: r for r in results("seasons")}
    assert set(found) == {"noon_fifty", "shortest_day", "day_mean", "polar_night", "aphelion", "half_years"}
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert not r.derived
    assert f"{found['noon_fifty'].measured:.2f}" == "16.56"
    assert f"{found['shortest_day'].measured:.0f}" == "506"
    assert f"{found['day_mean'].measured:.2f}" == "102.94"
    assert found["polar_night"].measured == 41.0
    assert f"{found['aphelion'].measured:.2f}" == "93.53"
    assert f"{found['half_years'].measured:.2f}" == "7.56"
