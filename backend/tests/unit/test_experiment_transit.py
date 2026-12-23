"""The shadow of another world: the engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: the lamp a metre across
and the planets before it; HD 209458 b's 1.6 % for 3.05 hours every 3.52 days, its size,
distance and tilt; the earth's 84 and 104 millionths, its 13 hours and one direction in
213; Jupiter's and TRAPPIST-1 e's dips; the star's 55 m/s, 12.5 m/s and 9 cm/s; the
three transits an earth needs by the page's sum and the seven at Kepler's own 2.7; the
150 years of 1999's camera; the noise
that shrinks to a half and a quarter; the disc's edge at 30 %; the closed form of an
even disc; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
import statistics
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import exoplanet_transit, transit_figures, transit_world

pytestmark = pytest.mark.unit

m = exoplanet_transit
OSIRIS = transit_world("osiris")
EARTH = transit_world("earth", m.INSTRUMENTS["kepler"])


def even_disc(p: float, z: float) -> float:
    """Mandel and Agol's Eq. (1), the light an even disc loses."""
    if z >= 1 + p:
        return 0.0
    if z <= 1 - p:
        return p * p
    k0 = math.acos((p * p + z * z - 1) / (2 * p * z))
    k1 = math.acos((1 - p * p + z * z) / (2 * z))
    return (p * p * k0 + k1 - math.sqrt((4 * z * z - (1 + z * z - p * p) ** 2) / 4)) / math.pi


@pytest.mark.parametrize("p", [0.009, 0.1, 0.12, 0.45])
@pytest.mark.parametrize("z", [0.0, 0.3, 0.52, 0.8, 0.93, 1.0, 1.06, 1.2])
def test_an_even_disc_loses_what_the_closed_form_says(p: float, z: float):
    assert m.loss(p, z, 0.0, 0.0) == pytest.approx(even_disc(p, z), rel=2e-4, abs=1e-9)


def test_a_planet_larger_than_its_star_puts_it_out_and_one_right_before_it_a_ring():
    assert m.loss(1.5, 0.2, 0.47, 0.23) == pytest.approx(1, rel=1e-9)
    # Mandel and Agol's case X: the light within r, the planet concentric.
    mu = math.sqrt(1 - 0.3**2)
    within = 0.3 * (1 - mu**2) + 0.93 * 2 / 3 * (1 - mu**3) - 0.23 / 2 * (1 - mu**4)
    whole = 0.3 + 0.93 * 2 / 3 - 0.23 / 2
    assert m.loss(0.3, 0.0, 0.47, 0.23) == pytest.approx(within / whole, rel=1e-9)
    assert m.loss(0.3, 1e-6, 0.47, 0.23) == pytest.approx(within / whole, rel=1e-6)


def test_before_a_lamp_a_metre_across_the_giant_is_a_saucer_and_the_earth_a_pea():
    assert f"{100 * m.ratio(OSIRIS):.0f}" == "12" and f"{1000 * m.ratio(EARTH):.0f}" == "9"


def test_hd_209458_b_takes_1_6_percent_for_3_05_hours_every_3_52_days():
    f = transit_figures(OSIRIS, 1)
    assert f"{100 * f.depth:.1f}" == "1.6" and f"{100 * f.depth:.2f}" == "1.63"
    assert f"{100 * f.ratio**2:.2f}" == "1.46"
    assert f"{f.duration_h:.2f}" == "3.05" and f"{OSIRIS.period_days:.2f}" == "3.52"
    assert f"{f.distance_au:.4f}" == "0.0468" and f"{f.distance_au * m.AU_M / 1e9:.1f}" == "7.0"
    assert 21 < 1 / f.distance_au < 22
    assert f"{OSIRIS.radius:.0f}" == "15" and f"{OSIRIS.radius / m.JUPITER_RADIUS:.2f}" == "1.38"
    assert f"{OSIRIS.tilt_deg:.1f}" == "3.4" and f"{f.miss:.2f}" == "0.52"
    assert f"{f.density:.2f}" == "0.35"
    assert f"{f.star_speed_m_s:.0f}" == "85"
    # One night of the camera of 1999 is enough to see it.
    assert f"{f.signal:.0f}" == "39"


def test_mandel_and_agol_s_light_of_hd_209458_a_quarter_of_the_way():
    # Their F(z₀) = 0.9835 and F(z₁/₄) = 0.9847, z₁/₄ = √(1 + 3·z₀²)/2.
    z = m.axis_radii(OSIRIS) * math.sin(math.radians(OSIRIS.tilt_deg))
    assert 1 - m.loss(0.1207, z, 0.296, 0.34) == pytest.approx(0.9835, abs=3e-4)
    assert 1 - m.loss(0.1207, math.sqrt(1 + 3 * z * z) / 2, 0.296, 0.34) == pytest.approx(0.9847, abs=3e-4)
    assert m.axis_radii(OSIRIS) == pytest.approx(8.779, abs=0.032)


def test_an_earth_takes_104_millionths_for_13_hours_and_one_direction_in_213_sees_it():
    f = transit_figures(EARTH, 1)
    assert f"{1e6 * f.ratio**2:.0f}" == "84" and f"{1e6 * f.depth:.0f}" == "104"
    assert f"{1e6 * f.mean_depth:.0f}" == "91"
    assert f"{f.duration_h:.1f}" == "13.1"
    assert f"{100 * f.chance:.2f}" == "0.47" and f"{1 / f.chance:.0f}" == "213"
    assert f"{f.most_tilt_deg:.2f}" == "0.27"
    assert f"{f.density:.1f}" == "5.5"
    assert f"{100 * f.star_speed_m_s:.0f}" == "9"


def test_a_hot_giant_is_seen_from_one_direction_in_eight():
    f = transit_figures(OSIRIS, 0)
    assert f"{100 * f.chance:.0f}" == "13" and f"{1 / f.chance:.0f}" == "8" and f.signal == 0
    # Charbonneau's team: at 87.1° a planet further out than 0.1 au would not cross. 1.1 suns across.
    assert 1.1 * m.SUN_M / math.cos(math.radians(87.1)) / m.AU_M == pytest.approx(0.1, abs=0.002)
    # The page's: a year of 11 days still crosses, one of 11.2 days misses, at 0.101 au.
    assert transit_figures(replace(OSIRIS, period_days=11.0), 1).duration_h > 0
    beyond = transit_figures(replace(OSIRIS, period_days=11.2), 1)
    assert beyond.duration_h == 0 and beyond.needed is None and f"{beyond.distance_au:.2f}" == "0.10"


def test_jupiter_takes_1_25_percent_for_33_hours_and_trappist_1_e_0_6_percent_for_56_minutes():
    j = transit_figures(transit_world("jupiter"), 1)
    assert f"{100 * j.depth:.2f}" == "1.25" and f"{j.duration_h:.0f}" == "33"
    assert f"{transit_world('jupiter').period_days / 365.25:.0f}" == "12"
    assert f"{j.star_speed_m_s:.1f}" == "12.5" and f"{j.wait_years:.0f}" == "36"
    e = transit_figures(transit_world("trappist"), 1)
    assert f"{100 * e.depth:.1f}" == "0.6" and f"{60 * e.duration_h:.0f}" == "56"
    # Some sixty times the earth's before the sun, though the planet is smaller.
    assert 55 < e.depth / transit_figures(EARTH, 1).depth < 62


def test_51_pegasi_b_misses_its_star_and_pulls_it_at_55_metres_a_second():
    t = transit_world("pegasi")
    f = transit_figures(t, 10)
    assert f.depth == 0 and f.signal == 0 and f.needed is None and f.wait_years is None
    assert f"{f.miss:.2f}" == "6.35" and f"{f.star_speed_m_s:.0f}" == "55"
    assert f"{t.period_days:.2f}" == "4.23"
    # More than four times the instrument's 13 m/s.
    assert f.star_speed_m_s / 13 > 4


def test_the_star_comes_towards_us_right_after_the_transit_and_goes_away_before_it():
    k = m.star_speed_m_s(OSIRIS)
    assert m.velocity_m_s(OSIRIS, 0.25) == pytest.approx(-k) and m.velocity_m_s(OSIRIS, -0.25) == pytest.approx(k)
    assert m.velocity_m_s(OSIRIS, 0.0) == 0


def test_by_the_page_s_sum_kepler_needs_three_transits_of_an_earth_and_the_camera_of_1999_150_years():
    once = transit_figures(EARTH, 1)
    assert f"{once.signal:.1f}" == "4.4" and once.needed == 3 and f"{once.wait_years:.0f}" == "3"
    assert transit_figures(EARTH, 3).signal > m.THRESHOLD > transit_figures(EARTH, 2).signal
    # Wikipedia's 2.7 a transit, with the noise as it was, asks for seven.
    assert math.ceil((m.THRESHOLD / 2.7) ** 2) == 7
    # Four transits double the signal of one.
    assert transit_figures(EARTH, 4).signal == pytest.approx(2 * once.signal)
    camera = transit_figures(transit_world("earth"), 1)
    assert camera.needed == 150 and f"{camera.wait_years:.0f}" == "150"
    assert f"{transit_figures(transit_world('earth', m.INSTRUMENTS['cheops']), 1).signal:.0f}" == "17"
    assert [f"{m.INSTRUMENTS[name]:.0f}" for name in ("camera", "kepler", "cheops")] == ["564", "74", "19"]


def test_sixteen_transits_leave_a_quarter_of_the_noise():
    piece = 1e6 * m.piece_error(EARTH)
    assert [f"{piece / math.sqrt(n):.0f}" for n in (1, 4, 16)] == ["92", "46", "23"]
    # The draws themselves: the same points, their spread as the root of their number.
    spreads = {n: statistics.pstdev(m.scatter(n)) for n in (1, 16, 400)}
    assert spreads[16] == pytest.approx(1 / 4, rel=0.25) and spreads[400] == pytest.approx(1 / 20, rel=0.25)
    first, second = m.scatter(1), m.scatter(2)
    assert all(abs(b - a / 2) < 3 for a, b in zip(first, second, strict=True)) and first != second


def test_the_sun_s_edge_is_30_percent_as_bright_as_its_middle_and_the_whole_80_5():
    assert m.brightness(0, *m.SUN_DARKENING) == 1
    assert m.brightness(1, *m.SUN_DARKENING) == pytest.approx(0.30)
    assert f"{100 * m._inner_light(1, *m.SUN_DARKENING):.1f}" == "80.5"
    # So a planet loses less near the edge than its share of the disc.
    p = m.ratio(EARTH)
    assert m.loss(p, 0.95, *m.SUN_DARKENING) < p * p < m.loss(p, 0.0, *m.SUN_DARKENING)


def test_behind_the_star_nothing_is_missing_and_half_of_the_radius_gives_a_quarter_of_the_dip():
    assert m.dimming(OSIRIS, 12 * OSIRIS.period_days) == 0
    small = transit_figures(replace(OSIRIS, radius=OSIRIS.radius / 2), 1).depth
    assert small / transit_figures(OSIRIS, 1).depth == pytest.approx(0.25, abs=0.003)
    # Eight times the year, four times the distance.
    further = transit_figures(replace(EARTH, period_days=8 * EARTH.period_days), 1)
    assert further.distance_au / transit_figures(EARTH, 1).distance_au == pytest.approx(4, rel=1e-9)
    assert further.duration_h / transit_figures(EARTH, 1).duration_h == pytest.approx(2, rel=1e-4)


@pytest.mark.parametrize(
    ("change", "told"),
    [
        ({"star_radius": 6.0}, "a star has"),
        ({"star_mass": math.nan}, "a star has"),
        ({"dark_1": 0.8, "dark_2": 0.2}, "together under 1"),
        ({"radius": 31.0}, "0.3 to 30 earth radii"),
        ({"mass": 0.0}, "earth masses"),
        ({"period_days": 0.1}, "a year lasts"),
        ({"tilt_deg": 91.0}, "tilt"),
        ({"noise_ppm": 0.0}, "the noise is"),
        ({"star_radius": 5.0, "period_days": 0.5}, "inside the star"),
    ],
)
def test_it_refuses_what_is_no_star_with_a_planet(change: dict[str, float], told: str):
    with pytest.raises(ValueError, match=told):
        replace(OSIRIS, **change)


def test_it_refuses_a_name_and_a_number_of_transits_it_does_not_know():
    with pytest.raises(ValueError, match="the planet is one of"):
        transit_world("vulcan")
    with pytest.raises(ValueError, match="0 to 1000 transits"):
        transit_figures(OSIRIS, 1001)
    with pytest.raises(ValueError, match="1 to 1000 transits"):
        m.scatter(0)


@pytest.mark.parametrize(
    ("key", "by_hand", "page"),
    [
        ("depth", "1.65", "1.63"),
        ("duration", "13", "13.1"),
        ("distance", "0.0467", "0.0468"),
        ("wobble", "55.8", "55.3"),
        ("middle", "104", "104"),
        ("signal", "4.46", "4.43"),
    ],
)
def test_the_checks_hold_and_come_out_as_their_words_say(key: str, by_hand: str, page: str):
    case = next(r for r in results("transit") if r.key == key)
    assert case.deviation <= case.tolerance
    assert f"{case.expected:.3g}" == by_hand and f"{case.measured:.3g}" == page
