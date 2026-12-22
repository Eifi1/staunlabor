"""Ebb and flow's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the moon's
tidal acceleration 1.10·10⁻⁶ m/s², 1.1 ten-millionths of gravity, 1.13 and
1.07·10⁻⁶ m/s² exactly on the near and the far side (2.5 % more, 2.4 % less),
0.55 inwards at the sides; the sun 179 times the moon's pull, 389 times as far,
27 million times as heavy, its tidal acceleration 0.52 ten-millionths; the
bulges 35.7 and 16.4 cm, the ranges 53.5 (54) and 24.6 cm, 46 %, 2.18; spring
tide 78 cm, neap tide 29 cm, 2.7 times less, 93 cm with both at their nearest;
the moon 26 % more at its nearest, 16 % less at its farthest, the sun 5 %;
the lunar day 24 h 50 min 28 s, high water every 12 h 25 min, a little over
six hours of rising, some 50 minutes later each day, 12 h 17 min at spring
and 12 h 46 min at neap tide, 12 h for the sun alone; 29.53 and 14.77 days,
12.2° a day; the Bay of Fundy thirty times the moon's range; the page's start,
next high water in 3 h 10 min; the equilibrium tide against the exact pull's
potential; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import tides, tides_figures

pytestmark = pytest.mark.unit

PAGE = tides.Sky()


def _hm(hours: float) -> str:
    """Hours as the page writes them, "12 h 25 min", the minutes rounded."""
    total = round(hours * 60)
    return f"{total // 60} h {total % 60:02d} min"


def test_the_page_s_sky_is_two_days_past_new_moon_both_at_their_mean_distances():
    assert tides.Sky(phase_deg=60.0, moon_km=384_399.0, sun_km=149_597_870.7, bodies="both") == PAGE
    f = tides_figures(PAGE, 0.0)
    assert f.phase_deg == pytest.approx(60.0, abs=1e-12) and f.name == "between"
    # The moon 60° east of the sun stands over the place 4 h 8 min after noon;
    # with the sun the high water comes a little sooner.
    assert _hm(f.next_high_h) == "3 h 10 min" and f"{100 * f.next_high_m:.1f}" == "35.5"
    assert f"{100 * f.range_now_m:.1f}" == "46.4"


def test_the_moon_pulls_the_near_side_harder_and_the_far_side_less_both_outwards():
    f = tides_figures(PAGE, 0.0)
    along = f.moon_pull_g * tides.G_STANDARD
    assert f"{along * 1e6:.2f}" == "1.10" and f"{f.moon_pull_g * 1e7:.1f}" == "1.1"
    assert f"{f.near_m_s2 * 1e6:.2f}" == "1.13" and f"{f.far_m_s2 * 1e6:.2f}" == "1.07"
    assert f"{100 * (f.near_m_s2 / along - 1):.1f}" == "2.5" and f"{100 * (1 - f.far_m_s2 / along):.1f}" == "2.4"
    assert f.far_m_s2 > 0, "the far side's water is pulled away from the earth's middle too"
    # Across the line inwards, half as strong.
    assert f"{-f.side_m_s2 * 1e6:.2f}" == "0.55"
    assert f.side_m_s2 == pytest.approx(-along / 2, rel=1e-3)


def test_the_exact_pull_is_the_moon_s_pull_less_its_pull_at_the_middle():
    """Against the plain vector difference, at angles where it loses no digits."""
    d = tides.MOON_KM * 1000
    for angle in (0.0, 0.3, 1.0, 2.5, math.pi):
        px, py = tides.RADIUS_M * math.cos(angle), tides.RADIUS_M * math.sin(angle)
        dx, dy = d - px, -py
        far = math.hypot(dx, dy) ** 3
        ax, ay = tides.GM_MOON * (dx / far - 1 / d**2), tides.GM_MOON * dy / far
        out = ax * math.cos(angle) + ay * math.sin(angle)
        along = -ax * math.sin(angle) + ay * math.cos(angle)
        got = tides.tidal_pull(tides.GM_MOON, tides.MOON_KM, angle)
        assert got[0] == pytest.approx(out, rel=1e-8, abs=1e-20)
        assert got[1] == pytest.approx(along, rel=1e-8, abs=1e-20)


def test_the_sun_pulls_179_times_harder_from_389_times_as_far_and_raises_less_than_half():
    moon_g = tides.GM_MOON / (tides.MOON_KM * 1000) ** 2
    sun_g = tides.GM_SUN / (tides.SUN_KM * 1000) ** 2
    assert f"{sun_g / moon_g:.0f}" == "179" and f"{tides.SUN_KM / tides.MOON_KM:.0f}" == "389"
    assert f"{tides.GM_SUN / tides.GM_MOON / 1e6:.0f}" == "27"
    f = tides_figures(PAGE, 0.0)
    assert f"{f.sun_pull_g * 1e7:.2f}" == "0.52"
    assert f"{100 * f.sun_share:.0f}" == "46" and f"{1 / f.sun_share:.2f}" == "2.18"
    assert f.sun_pull_g / f.moon_pull_g == pytest.approx(f.sun_share, rel=1e-12)


def test_the_moon_s_bulge_is_35_7_cm_its_range_54_the_sun_s_16_4_and_24_6():
    f = tides_figures(PAGE, 0.0)
    assert f"{100 * f.moon_bulge_m:.1f}" == "35.7" and f"{100 * f.moon_bulge_m:.2f}" == "35.68"
    assert f"{100 * f.moon_range_m:.1f}" == "53.5" and f"{100 * f.moon_range_m:.0f}" == "54"
    assert f"{100 * f.sun_bulge_m:.1f}" == "16.4" and f"{100 * f.sun_range_m:.1f}" == "24.6"
    # The semi-diurnal amplitude 3h/4 against Hendershott's Doodson constant, 26.75 cm.
    assert 0.75 * f.moon_bulge_m == pytest.approx(0.2675, rel=4e-4)
    # Across, the water lies h/2 lower: the range is 3h/2, round the equator.
    water = [tides.water_m(tides.Sky(bodies="moon"), 0.0, k * math.pi / 180) for k in range(360)]
    assert max(water) - min(water) == pytest.approx(f.moon_range_m, rel=1e-6)
    assert min(water) == pytest.approx(-f.moon_bulge_m / 2, rel=1e-6)


def test_the_equilibrium_tide_is_the_exact_pull_s_potential_over_gravity():
    """The height that balances the pull along the surface: the tangential
    exact pull integrated over the angle from the side, divided by g, against
    ``h·P₂(cos ξ) − h·P₂(0)`` (to the size of the terms left out, ``a/d``)."""
    g = tides.GM_EARTH / tides.RADIUS_M**2
    steps = 4000
    h = tides.bulge_m(tides.GM_MOON, tides.MOON_KM)
    for end in (0.0, 0.4, 1.0):
        step = (math.pi / 2 - end) / steps
        rise = sum(
            -tides.tidal_pull(tides.GM_MOON, tides.MOON_KM, end + (k + 0.5) * step)[1] * tides.RADIUS_M * step
            for k in range(steps)
        )
        p2 = (3 * math.cos(end) ** 2 - 1) / 2
        assert rise / g == pytest.approx(h * (p2 + 0.5), rel=0.03)


def test_spring_tide_is_78_cm_neap_tide_29_cm_2_7_times_less():
    f = tides_figures(PAGE, 0.0)
    assert f"{100 * f.spring_range_m:.0f}" == "78" and f"{100 * f.neap_range_m:.0f}" == "29"
    assert f"{f.spring_neap:.1f}" == "2.7"
    assert f.spring_range_m == pytest.approx(f.moon_range_m + f.sun_range_m, rel=1e-12)
    assert f.neap_range_m == pytest.approx(f.moon_range_m - f.sun_range_m, rel=1e-12)
    for phase, name in ((0.0, "spring"), (180.0, "spring"), (90.0, "neap"), (270.0, "neap")):
        g = tides_figures(tides.Sky(phase_deg=phase), 0.0)
        assert g.name == name
    # The half day's range by the formula against the curve's own highs and lows:
    # close at spring tide, where it hardly changes over half a day, and to its
    # change at neap tide and in between (the moon moving on 6° in the half day).
    for phase, within in ((0.0, 2e-3), (37.0, 2e-2), (90.0, 2e-2)):
        sky = tides.Sky(phase_deg=phase)
        hours = [k / 600 for k in range(13 * 600)]
        heights = [tides.height_m(sky, t) for t in hours]
        formula = tides.range_m(sky, tides.phase_at(sky, 6.5))
        assert max(heights) - min(heights) == pytest.approx(formula, rel=within)


def test_the_moon_nearest_gives_26_percent_more_farthest_16_less_the_sun_5_and_both_93_cm():
    def ratio(gm: float, km: float, mean: float) -> float:
        return tides.bulge_m(gm, km) / tides.bulge_m(gm, mean)

    assert f"{100 * (ratio(tides.GM_MOON, tides.MOON_NEAREST_KM, tides.MOON_KM) - 1):.0f}" == "26"
    assert f"{100 * (1 - ratio(tides.GM_MOON, tides.MOON_FARTHEST_KM, tides.MOON_KM)):.0f}" == "16"
    assert f"{100 * (ratio(tides.GM_SUN, tides.SUN_NEAREST_KM, tides.SUN_KM) - 1):.0f}" == "5"
    assert f"{100 * (1 - ratio(tides.GM_SUN, tides.SUN_FARTHEST_KM, tides.SUN_KM)):.0f}" == "5"
    closest = tides.Sky(phase_deg=0.0, moon_km=tides.MOON_NEAREST_KM, sun_km=tides.SUN_NEAREST_KM)
    f = tides_figures(closest, 0.0)
    assert f"{100 * f.range_now_m:.0f}" == "93" and f"{100 * f.range_now_m:.2f}" == "93.02"
    assert f.next_high_h == 0.0, "at noon of a new moon the place is under both bulges"
    assert f"{tides.MOON_NEAREST_KM:,.0f}" == "356,353" and f"{tides.MOON_FARTHEST_KM:,.0f}" == "406,720"
    # At the mean perigee (363,300 km) the source's 93 cm is not reached.
    perigee = tides.Sky(phase_deg=0.0, moon_km=363_300.0, sun_km=tides.SUN_NEAREST_KM)
    assert f"{100 * tides_figures(perigee, 0.0).range_now_m:.1f}" == "89.2"


def test_high_water_comes_every_12_h_25_min_some_50_minutes_later_each_day():
    lunar = tides.lunar_day_h()
    minutes, seconds = divmod(round((lunar - 24) * 3600), 60)
    assert (minutes, seconds) == (50, 28), "24 h 50 min 28 s"
    assert f"{(lunar - 24) * 60:.0f}" == "50"
    moon = tides_figures(tides.Sky(bodies="moon"), 0.0)
    assert moon.between_h == pytest.approx(lunar / 2, rel=1e-12) and _hm(moon.between_h) == "12 h 25 min"
    # A little over six hours from low to high water.
    assert 6 < moon.between_h / 2 < 6.5
    sun = tides_figures(tides.Sky(bodies="sun"), 0.0)
    assert sun.between_h == pytest.approx(12.0, abs=1e-6) and tides.solar_day_h() == pytest.approx(24, abs=1e-7)
    assert _hm(tides_figures(tides.Sky(phase_deg=0.0), 0.0).between_h) == "12 h 17 min"
    assert _hm(tides_figures(tides.Sky(phase_deg=90.0), 0.0).between_h) == "12 h 46 min"


def test_spring_comes_back_after_14_77_days_the_moon_moving_12_2_degrees_a_day():
    f = tides_figures(PAGE, 0.0)
    assert f"{tides.synodic_month_d():.2f}" == "29.53" and f"{f.fortnight_d:.2f}" == "14.77"
    assert f"{360 / tides.synodic_month_d():.1f}" == "12.2"
    later = tides_figures(PAGE, 24 * f.fortnight_d)
    assert later.phase_deg == pytest.approx(240.0, abs=1e-9)
    assert later.range_now_m == pytest.approx(f.range_now_m, rel=1e-12), "the same range half a month on"


def test_the_bay_of_fundy_rises_thirty_times_the_moon_s_range():
    f = tides_figures(PAGE, 0.0)
    assert f"{f.fundy_times:.0f}" == "30"


def test_the_high_waters_are_where_the_rise_stops():
    for sky in (PAGE, tides.Sky(phase_deg=90.0, bodies="moon"), tides.Sky(phase_deg=200.0, moon_km=400_000.0)):
        for t, height in tides.highs(sky, 0.0, 60.0):
            assert height == pytest.approx(tides.height_m(sky, t), rel=1e-15)
            for nearby in (t - 0.05, t + 0.05):
                if nearby >= 0:
                    assert tides.height_m(sky, nearby) < height
            assert tides.rate_m_h(sky, t) == pytest.approx(0.0, abs=1e-9)
    # The rate is the height's slope.
    for t in (1.0, 7.3, 300.2):
        slope = (tides.height_m(PAGE, t + 1e-5) - tides.height_m(PAGE, t - 1e-5)) / 2e-5
        assert tides.rate_m_h(PAGE, t) == pytest.approx(slope, rel=1e-5, abs=1e-9)


def test_the_engine_refuses_what_no_sky_can_be():
    with pytest.raises(ValueError, match="0 to 360 degrees"):
        tides.Sky(phase_deg=-1.0)
    with pytest.raises(ValueError, match="the moon is"):
        tides.Sky(moon_km=300_000.0)
    with pytest.raises(ValueError, match="the sun is"):
        tides.Sky(sun_km=math.nan)
    with pytest.raises(ValueError, match="moon's or the sun's"):
        tides.Sky(bodies="venus")
    with pytest.raises(ValueError, match="clock runs"):
        tides.phase_at(PAGE, -1.0)
    with pytest.raises(ValueError, match="up to 1000 hours"):
        tides.highs(PAGE, 10.0, 5.0)
    with pytest.raises(ValueError, match="figures are reckoned"):
        tides_figures(PAGE, tides.MOST_H)


def test_the_six_checks_hold():
    found = results("tides")
    assert [r.key for r in found] == ["moon_pull", "bulge", "sun_share", "closest", "period", "fortnight"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("tides")}
    assert f"{found['moon_pull'].expected * 1e7:.3f}" == "1.124"
    assert f"{found['moon_pull'].expected * 9.80665 * 1e6:.3f}" == "1.102"
    assert f"{found['moon_pull'].measured * 1e7:.3f}" == "1.122"
    assert f"{found['bulge'].measured * 100:.2f}" == "35.68"
    assert f"{found['sun_share'].expected:.5f}" == "0.45923" and f"{found['sun_share'].measured:.5f}" == "0.45924"
    assert f"{found['closest'].measured * 100:.2f}" == "93.02"
    assert f"{found['period'].measured:.8f}" == "12.42060120"
    assert f"{2 / (1 / 23.9344696 - 1 / 655.719864) / 2:.7f}" == "24.8411997"
    german = 1 / (1 / 23.9344696 - 1 / 655.719864)
    assert f"{(2 * found['period'].measured - german) / german:.1e}" == "1.1e-07"
    assert f"{found['fortnight'].measured:.8f}" == "14.76529443"
    assert found["closest"].setting["moon_km"] == 356_352.93 and found["period"].setting["bodies"] == "moon"
    for r in found.values():
        assert r.setting["t_h"] == 0.0
