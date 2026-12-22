"""How far is a star? The engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: the earth's two
places 299 million km apart and the nearest star's 1.54″, a 2 cm coin at 2.7 km;
the parsec; the six stars' distances; 61 Cygni's ellipse, 0.572″ by 0.450″, its
drift of 5.28″ and its 2.08″ in half a year; the best days and what the wrong
ones show; Bessel's 10.4 light-years and their range; how far Bessel, Hipparcos
and Gaia keep a tenth; Tycho's 700 Saturns and the 39; Barnard's Star at 90 km/s;
the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace
from datetime import date, timedelta

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import parallax_figures, parallax_star, stellar_parallax

pytestmark = pytest.mark.unit

m = stellar_parallax
CYGNI = parallax_star("cygni")


def day_of(day: float) -> str:
    """The page's date of a day of the year."""
    return (date(2027, 1, 1) + timedelta(days=round(day) - 1)).strftime("%d %B").lstrip("0")


def test_the_earth_moves_299_million_km_and_the_nearest_star_as_much_as_a_coin_at_2_7_km():
    assert f"{2 * m.AU_M / 1e9:.0f}" == "299" and f"{m.AU_M / 1e9:.1f}" == "149.6"
    f = parallax_figures(parallax_star("proxima"))
    assert f"{f.swing_mas / 1000:.2f}" == "1.54"
    # The coin is as wide as the parallax at coin_m, as the whole jump at half of that.
    assert f"{f.coin_m / 2 / 1000:.1f}" == "2.7"
    # The earth's path as wide as the coin: one centimetre to the astronomical unit.
    assert f"{f.distance_au * 0.01 / 1000:.1f}" == "2.7"
    assert round(f.distance_au, -4) == 270_000


def test_a_second_of_arc_is_a_parsec_and_half_the_angle_twice_the_distance():
    assert round(m.distance_au(1000)) == 206_265
    assert f"{m.distance_ly(1000):.2f}" == "3.26"
    assert m.distance_au(1000) * m.AU_M == pytest.approx(30_856_775_814_913_673, rel=1e-10)
    assert m.distance_ly(500) == pytest.approx(2 * m.distance_ly(1000), rel=1e-10)


@pytest.mark.parametrize(
    ("name", "angle", "light_years"),
    [
        ("proxima", "0.768", "4.25"),
        ("cygni", "0.286", "11.4"),
        ("vega", "0.13", "25"),
        ("polaris", "0.00754", "433"),
        ("regulus", "0.0411", "79.3"),
        ("barnard", "0.547", "5.96"),
    ],
)
def test_the_stars_stand_where_wikipedia_puts_them(name: str, angle: str, light_years: str):
    f = parallax_figures(parallax_star(name))
    assert f.read_mas is not None and f"{f.read_mas / 1000:.3g}" == angle
    assert f"{f.distance_ly:.3g}" == light_years


def test_61_cygni_draws_an_ellipse_0_572_by_0_450_and_regulus_a_line():
    assert f"{CYGNI.lat_deg:.1f}" == "51.9"
    assert f"{2 * CYGNI.parallax_mas / 1000:.3f}" == "0.572"
    assert f"{2 * CYGNI.parallax_mas * math.sin(math.radians(CYGNI.lat_deg)) / 1000:.3f}" == "0.450"
    regulus = parallax_star("regulus")
    assert f"{regulus.lat_deg:.2f}" == "0.46" and f"{2 * regulus.parallax_mas / 1000:.4f}" == "0.0823"
    assert 0 < 2 * regulus.parallax_mas * math.sin(math.radians(regulus.lat_deg)) < 1
    # Every place of the year lies on the ellipse of half axes p and p·sin β.
    short = CYGNI.parallax_mas * math.sin(math.radians(CYGNI.lat_deg))
    for years in (0.0, 0.13, 0.37, 0.8):
        x, y = m.wobble_mas(CYGNI, years)
        assert (x / CYGNI.parallax_mas) ** 2 + (y / short) ** 2 == pytest.approx(1, rel=1e-12)


def test_a_star_over_the_earth_s_path_draws_a_circle_and_is_seen_shifted_towards_the_sun():
    over = m.Trial(100.0, 0.0, 90.0, 0.0, 0.0, 10.0)
    for years in (0.0, 0.2, 0.6):
        assert math.hypot(*m.wobble_mas(over, years)) == pytest.approx(100, rel=1e-12)
    # The sun a quarter of a circle east of the star: shifted east by the whole parallax.
    beside = m.Trial(100.0, 0.0, 30.0, 0.0, 0.0, m.EQUINOX_DAY + m.YEAR_DAYS / 4)
    assert m.wobble_mas(beside, 0.0) == pytest.approx((100, 0), abs=1e-9)


def test_two_photographs_show_2_08_seconds_and_three_part_them():
    f = parallax_figures(CYGNI)
    assert f"{f.drift_mas / 1000:.2f}" == "5.28" and f"{f.jump_mas / 1000:.2f}" == "2.08"
    assert f"{f.swing_mas / 1000:.3f}" == "0.572"
    assert 9 < f.drift_mas / f.swing_mas < 9.5
    # The drift alone from the first photograph to the third, whatever the star.
    for name in m.STARS:
        t = parallax_star(name)
        g = parallax_figures(t)
        assert g.drift_mas == pytest.approx(math.hypot(*m.STARS[name][3:]), rel=1e-9)
        assert g.read_mas == pytest.approx(t.parallax_mas, rel=1e-9)


def test_the_best_days_are_27_may_and_26_november_and_a_quarter_of_a_year_off_79_percent_are_left():
    assert day_of(CYGNI.first_day) == "27 May" and day_of(CYGNI.first_day + 183) == "26 November"
    assert parallax_figures(CYGNI).share == pytest.approx(1, abs=1e-6)
    late = parallax_figures(replace(CYGNI, first_day=238.0))
    assert f"{100 * late.share:.0f}" == "79" and f"{late.swing_mas / 1000:.3f}" == "0.450"
    # The parallax is read back all the same, with a larger error.
    assert late.read_mas == pytest.approx(CYGNI.parallax_mas, rel=1e-9)
    assert late.error_mas == pytest.approx(20 / late.share, rel=1e-12)
    regulus = parallax_star("regulus")
    assert parallax_figures(replace(regulus, first_day=regulus.first_day - 91)).share == pytest.approx(0.01, abs=0.005)


def test_a_star_in_the_plane_on_the_blind_day_shows_nothing():
    f = parallax_figures(m.Trial(100.0, 0.0, 0.0, 30.0, -40.0, m.EQUINOX_DAY))
    assert f.read_mas is None and f.low_ly is None and f.high_ly is None
    assert f.drift_mas == pytest.approx(50, rel=1e-12) and f.jump_mas == pytest.approx(25, rel=1e-9)


def test_bessel_s_star_lies_between_9_8_and_11_1_light_years():
    then = parallax_figures(replace(CYGNI, parallax_mas=314.0))
    assert f"{then.distance_ly:.1f}" == "10.4"
    assert then.low_ly is not None and then.high_ly is not None
    assert (f"{then.low_ly:.1f}", f"{then.high_ly:.1f}") == ("9.8", "11.1")
    # More play upwards than downwards; and the angle now known far more than a hundred times better.
    assert then.high_ly - then.distance_ly > then.distance_ly - then.low_ly
    assert 100 < 20 / 0.0599
    # Bessel's probable error against the standard error of Reid and Menten.
    standard = 13.6 * 1.4826
    assert standard == pytest.approx(m.INSTRUMENTS["bessel"], rel=0.01)


def test_bessel_reaches_16_light_years_hipparcos_336_and_gaia_16_300():
    reach = {name: m.reach_ly(error) for name, error in m.INSTRUMENTS.items()}
    assert f"{reach['bessel']:.0f}" == "16" and f"{reach['hipparcos']:.0f}" == "336"
    assert round(reach["gaia"], -2) == 16_300
    # The Galactic Centre "about 8000 pc away": beyond Gaia's tenth, against the sentence it stands in.
    assert round(8000 * m.distance_ly(1000), -3) == 26_000 > reach["gaia"]
    marks = {name: f"{error / 1000:g}" for name, error in m.INSTRUMENTS.items()}
    assert marks == {"eye": "30", "bessel": "0.02", "hipparcos": "0.00097", "gaia": "2e-05"}


def test_an_error_as_large_as_the_parallax_leaves_no_upper_end():
    f = parallax_figures(parallax_star("cygni", m.INSTRUMENTS["eye"]))
    assert f.high_ly is None and f.low_ly is not None and f"{f.low_ly:.3f}" == "0.108"
    assert m.read_range_ly(20.0, 20.0)[1] is None and m.read_range_ly(20.0, 19.9)[1] is not None


def test_tycho_s_minute_of_arc_puts_the_stars_700_saturns_off_and_proxima_jumps_39_times_less():
    assert round(m.distance_au(30_000)) == 6_875
    assert f"{m.distance_au(30_000) / 9.5826:.0f}" == "717"
    assert f"{60_000 / parallax_figures(parallax_star('proxima')).swing_mas:.0f}" == "39"


def test_barnard_s_star_flies_90_km_a_second_across_and_61_cygni_88():
    assert f"{parallax_figures(parallax_star('barnard')).across_km_s:.0f}" == "90"
    assert f"{parallax_figures(CYGNI).across_km_s:.0f}" == "88"


def test_a_star_pushed_away_drifts_and_wobbles_less_and_flies_as_fast():
    far = parallax_star("cygni", ly=114.04)
    f, g = parallax_figures(CYGNI), parallax_figures(far)
    assert g.distance_ly == pytest.approx(114.04, rel=1e-12)
    assert (
        g.swing_mas / f.swing_mas == pytest.approx(g.drift_mas / f.drift_mas, rel=1e-6) == pytest.approx(0.1, rel=1e-3)
    )
    assert g.across_km_s == pytest.approx(f.across_km_s, rel=1e-9)
    # The slider's ends, for the star that moves most, are within the engine's bounds.
    for ly in (4.0, 100_000.0):
        parallax_figures(parallax_star("barnard", ly=ly))


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"parallax_mas": 0.0}, "a parallax is 0.01 to 5000"),
        ({"lon_deg": -1.0}, "longitude is 0 to 360"),
        ({"lat_deg": 90.5}, "latitude is −90 to 90"),
        ({"north_mas": math.inf}, "moves up to 20000"),
        ({"first_day": 366.5}, "a day of the year"),
        ({"error_mas": 0.0}, "an error is 0.005 to 60000"),
    ],
)
def test_it_refuses_what_no_star_does(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        replace(CYGNI, **change)


def test_it_refuses_an_unknown_star_and_a_distance_of_naught():
    with pytest.raises(ValueError, match="the star is one of proxima"):
        parallax_star("sirius")
    with pytest.raises(ValueError, match="above naught"):
        m.distance_au(0.0)
    with pytest.raises(ValueError, match="above naught"):
        parallax_star("cygni", ly=0.0)


def test_its_checks_hold_and_say_the_figures_of_their_words():
    by = {r.key: r for r in results("parallax")}
    assert set(by) == {"bessel", "proxima", "barnard", "ellipse", "reach", "tycho"}
    assert all(r.deviation <= r.tolerance for r in by.values())
    assert {r.key for r in by.values() if r.derived} == {"ellipse", "reach", "tycho"}
    assert f"{by['bessel'].measured:.1f}" == "10.4" and f"{by['proxima'].measured:.5f}" == "4.24647"
    assert f"{by['barnard'].measured:.0f}" == "90" and f"{by['ellipse'].measured:.3f}" == "0.450"
    assert f"{by['reach'].measured:.0f}" == "336" and f"{1 / 0.0097:.0f}" == "103"
    assert f"{by['tycho'].expected:.3f}" == "0.106" and f"{by['tycho'].measured:.3f}" == "0.108"
