"""The aberration's engine against what its page says.

Every figure in the page's catalogue sentences is asserted here: the constant and the
coin; the four stars' ellipses; Bradley's two stars in March and September; the parallax
he looked for, a quarter of a year apart and hundreds of times smaller; the speed of light
he found; the walker in the rain; what is left out; the refusals; and the checks' words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import aberration_figures, stellar_parallax
from staunlabor.domain.experiments import stellar_aberration as engine

pytestmark = pytest.mark.unit

ELTANIN = engine.star("eltanin")
CAMEL = engine.star("camel")
#: What the page says the sources measured: Picard's Polaris (1680), Bradley's constant and ratio, seconds of arc.
PICARD, BRADLEY_KAPPA, BRADLEY_RATIO = 40.0, 20.2, 10_210
#: The equator's speed, km/s: 40,075 km in a sidereal day.
EQUATOR_KM_S = 40_075 / 86_164


def test_every_star_swings_by_twenty_and_a_half_seconds_of_arc():
    f = aberration_figures(ELTANIN)
    assert (f"{f.kappa_arcsec:.1f}", f"{f.kappa_arcsec:.2f}", f"{f.width_arcsec:.0f}") == ("20.5", "20.50", "41")
    assert f"{f.ratio:.0f}" == "10064"
    # As wide as a coin of 2 cm from a hundred metres.
    assert f"{0.02 / 100 * engine.ARCSEC:.0f}" == "41"
    # Two thirds of a minute of arc.
    assert 0.6 < f.width_arcsec / 60 < 0.7


def test_the_width_is_the_same_for_all_and_the_height_goes_with_the_star_s_place():
    shown = {name: aberration_figures(engine.star(name)) for name in engine.STAR_NAMES}
    assert len({f.width_arcsec for f in shown.values()}) == 1
    heights = {name: f"{f.height_arcsec:.1f}" for name, f in shown.items()}
    assert heights == {"eltanin": "39.6", "camel": "19.3", "polaris": "37.5", "regulus": "0.3"}
    angles = {name: f"{engine.star(name).lat_deg:.1f}" for name in engine.STAR_NAMES}
    assert angles == {"eltanin": "74.9", "camel": "28.1", "polaris": "66.1", "regulus": "0.5"}
    away = {name: f"{stellar_parallax.distance_ly(engine.star(name).parallax_mas):.0f}" for name in engine.STAR_NAMES}
    assert away == {"eltanin": "154", "camel": "411", "polaris": "433", "regulus": "79"}
    # Picard saw it at the Pole Star in 1680 and could not explain it.
    assert abs(shown["polaris"].width_arcsec - PICARD) < 1.1


def test_the_pole_s_star_runs_on_a_circle_and_the_plane_s_on_a_line():
    pole, plane = replace(ELTANIN, lat_deg=90.0), replace(ELTANIN, lat_deg=0.0)
    kappa = engine.constant_arcsec(engine.EARTH_KM_S)
    for day in range(0, 366, 30):
        assert math.isclose(math.hypot(*engine.place(pole, day)), kappa)
        assert engine.place(plane, day)[1] == 0
    assert aberration_figures(plane).south_day is None
    assert aberration_figures(plane).height_arcsec == 0


def test_the_star_is_seen_towards_where_the_earth_is_going():
    """The way of the earth from its places on two days, taken along the sky at the star, against the engine's."""
    for setup in (ELTANIN, CAMEL, replace(ELTANIN, lon_deg=200.0, lat_deg=-40.0)):
        lon, lat = math.radians(setup.lon_deg), math.radians(setup.lat_deg)
        for day in (10.0, 100.0, 222.0, 300.0):

            def earth(at: float) -> tuple[float, float]:
                turned = math.radians(stellar_parallax.sun_deg(at) + 180)
                return math.cos(turned), math.sin(turned)

            (x0, y0), (x1, y1) = earth(day - 0.01), earth(day + 0.01)
            vx, vy = (x1 - x0) / 0.02, (y1 - y0) / 0.02
            speed = math.hypot(vx, vy)
            east = (-vx * math.sin(lon) + vy * math.cos(lon)) / speed
            north = -(vx * math.cos(lon) + vy * math.sin(lon)) * math.sin(lat) / speed
            kappa = engine.constant_arcsec(setup.speed_km_s)
            assert engine.place(setup, day) == pytest.approx((kappa * east, kappa * north), abs=1e-6)


def test_bradley_s_two_stars_went_opposite_ways_from_september_to_march():
    march, september = 79.0, 79.0 + 365.25 / 2
    down = engine.place(ELTANIN, september)[1] - engine.place(ELTANIN, march)[1]
    up = engine.place(CAMEL, march)[1] - engine.place(CAMEL, september)[1]
    assert (f"{down:.1f}", f"{up:.1f}") == ("39.6", "19.3")
    # Furthest south on 18 March (day 77) and furthest north half a year later, 16 or 17 September.
    south = aberration_figures(ELTANIN).south_day
    assert south is not None and round(south) == 77
    assert 259 <= south + 365.25 / 2 <= 260
    camel = aberration_figures(CAMEL).south_day
    assert camel is not None and 244 < camel < 273
    # South of the ecliptic too it is the lowest place of the year.
    below = replace(ELTANIN, lat_deg=-30.0)
    day = aberration_figures(below).south_day
    assert day is not None
    assert engine.place(below, day)[1] == pytest.approx(min(engine.place(below, d)[1] for d in range(366)), abs=2e-3)


def test_the_parallax_would_have_come_a_quarter_of_a_year_apart_and_is_970_times_smaller():
    def parallax_place(star: engine.Setup, day: float) -> tuple[float, float]:
        """Where the parallax alone puts the star, seconds of arc: the parallax page's own function."""
        x, y = stellar_parallax.wobble_mas(
            stellar_parallax.Trial(star.parallax_mas, star.lon_deg, star.lat_deg, 0.0, 0.0, day), 0.0
        )
        return x / 1000, y / 1000

    days = range(366)
    south = min(days, key=lambda d: parallax_place(ELTANIN, d)[1])
    north = max(days, key=lambda d: parallax_place(ELTANIN, d)[1])
    # December and June, as Bradley reckoned.
    assert 335 <= south <= 365 and 152 <= north <= 181
    f = aberration_figures(ELTANIN)
    assert (f"{f.factor:.0f}", f"{f.parallax_arcsec:.3f}") == ("970", "0.042")
    quarter = 365.25 / 4
    for day in (20.0, 200.0):
        x, y = parallax_place(ELTANIN, day)
        assert engine.place(ELTANIN, day + quarter) == pytest.approx((x * f.factor, y * f.factor))
    # Its star stands where the parallax page has it.
    there, here = stellar_parallax.star("regulus"), engine.star("regulus")
    assert (here.lon_deg, here.lat_deg, here.parallax_mas) == (there.lon_deg, there.lat_deg, there.parallax_mas)


def test_bradley_s_angle_gives_the_speed_of_light():
    assert f"{1 / math.sin(BRADLEY_KAPPA / engine.ARCSEC):.0f}" == "10211"
    then = aberration_figures(replace(ELTANIN, speed_km_s=engine.LIGHT_KM_S / BRADLEY_RATIO))
    now = aberration_figures(ELTANIN)
    assert then.light_min is not None and now.light_min is not None and now.ratio is not None
    assert (divmod(round(60 * then.light_min), 60), divmod(round(60 * now.light_min), 60)) == ((8, 12), (8, 19))
    assert f"{then.kappa_arcsec:.1f}" == "20.2"
    # A good hundredth too fast.
    assert 1.01 < BRADLEY_RATIO / now.ratio < 1.02
    assert 1.01 < now.light_min / then.light_min < 1.02


def test_an_earth_at_rest_moves_no_star():
    f = aberration_figures(replace(ELTANIN, speed_km_s=0.0))
    assert (f.kappa_arcsec, f.shift_arcsec, f.height_arcsec, f.parallax_arcsec) == (0, 0, 0, 0)
    assert (f.ratio, f.light_min, f.factor, f.south_day, f.like_rain_km_s) == (None,) * 5


def test_the_walker_tilts_the_umbrella_and_rain_as_fast_as_light_would_need_none():
    f = aberration_figures(ELTANIN)
    assert (ELTANIN.walk_m_s, ELTANIN.rain_m_s, f"{f.tilt_deg:.0f}") == (1.5, 6.5, "13")
    # Running at 5 m/s: 38 degrees.
    assert f"{engine.umbrella_deg(5, 6.5):.0f}" == "38"
    assert f"{f.like_rain_km_s:.0f}" == "15"
    still = aberration_figures(replace(ELTANIN, walk_m_s=0.0))
    assert (still.tilt_deg, still.like_rain_km_s) == (0, None)


def test_what_is_left_out_is_small():
    beta = engine.EARTH_KM_S / engine.LIGHT_KM_S
    # Rain's tangent against light's sine: a ten-millionth of a second of arc.
    assert f"{(math.asin(beta) - math.atan(beta)) * engine.ARCSEC:.0e}" == "1e-07"
    assert f"{beta * beta * engine.ARCSEC:.3f}" == "0.002"
    # The earth's daily turning at the equator, and the ellipse of her path.
    assert f"{EQUATOR_KM_S / engine.LIGHT_KM_S * engine.ARCSEC:.2f}" == "0.32"
    assert f"{0.0167 * engine.constant_arcsec(engine.EARTH_KM_S):.1f}" == "0.3"


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"lon_deg": 361.0}, "longitude is 0 to 360"),
        ({"lat_deg": -91.0}, "latitude is -90 to 90"),
        ({"parallax_mas": 0.0}, "parallax is 1 to 1000"),
        ({"day": 367.0}, "day of the year is 0 to 366"),
        ({"speed_km_s": 46.0}, "earth's speed is 0 to 45"),
        ({"speed_km_s": math.nan}, "earth's speed"),
        ({"walk_m_s": -1.0}, "walker's speed is 0 to 10"),
        ({"rain_m_s": 0.0}, "rain's speed is 3 to 10"),
    ],
)
def test_a_setup_outside_its_bounds_is_refused(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        replace(ELTANIN, **change)


def test_an_unknown_star_is_refused():
    with pytest.raises(ValueError, match="the star is one of"):
        engine.star("sirius")


def test_the_checks_hold_as_their_words_say():
    shown = {r.key: r for r in results("aberration")}
    assert all(r.deviation <= r.tolerance for r in shown.values())
    assert list(shown) == ["constant", "eltanin", "camel", "bradley", "sunlight", "march"]
    assert f"{shown['constant'].measured:.5f}" == "20.49559"
    assert (f"{shown['eltanin'].measured:.1f}", f"{shown['camel'].measured:.1f}") == ("39.6", "19.3")
    assert f"{shown['march'].measured:.1f}" == "76.9"
    # The longitude and the sun's, the speed Bradley's ratio stands for, and the minutes the page finds.
    assert (f"{ELTANIN.lon_deg:.2f}", f"{ELTANIN.lon_deg + 90:.2f}") == ("267.97", "357.97")
    assert f"{shown['bradley'].setting['speed_km_s']:.3f}" == "29.363"
    assert (f"{shown['sunlight'].measured:.4f}", f"{shown['sunlight'].measured:.2f}") == ("8.3178", "8.32")
