"""The phases of the moon's engine against the astronomy its page states.

Every figure in the page's catalogue sentences is asserted here: the month of
29.5 days and the moon rising some 50 minutes later each day; three days after
new moon 36.6° from the sun and 9.8 % lit, half at the quarters (7.38 days),
all at full moon (14.77 days), a rim of 0.20 % at a new moon 5.1° from the sun;
the sidereal month of 27.32 days and the year of 365.26, the synodic month of
29.53, the earth 26.9° on and 2.21 days more, 13.37 rounds and 12.37 new moons
a year, 12.19° a day, 50.5 minutes; the earth's umbra 0.69° (2.65 moon radii)
and penumbra 1.22° across their radius, the moon 2.8 % smaller than the sun;
the limits 16.6°, 10.6° and 4.8°, eclipse seasons every 173.31 days, 32.0 days
long, the nodes round in 18.6 years, four to seven eclipses a year; the page's
start, a partial eclipse of the sun in 26.5 days and a total one of the moon
after it; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import moon_phases as m
from staunlabor.domain.experiments import phases_figures

pytestmark = pytest.mark.unit

PAGE = m.Orbit()


def test_the_page_s_orbit_is_a_crescent_three_days_old_on_a_path_tilted_5_145_degrees():
    assert m.Orbit(tilt_deg=5.145, age_d=3.0, node_deg=140.0) == PAGE
    f = phases_figures(PAGE, 0.0)
    assert f.phase == "waxing_crescent" and f.waxing
    assert f"{f.lon_deg:.1f}" == "36.6" and f"{f.elongation_deg:.1f}" == "36.6"
    assert f"{100 * f.lit:.1f}" == "9.8"
    # The next eclipse is a partial one of the sun at the coming new moon, then a total one of the moon.
    assert f.next_kind == "solar_partial" and f"{f.next_d:.1f}" == "26.5"
    later = m.next_eclipse(PAGE, f.next_d)
    assert later is not None and later.kind == "lunar_total" and f"{later.t_d:.1f}" == "41.3"
    assert (f.solar_count, f.lunar_count, f.penumbral_count) == (2, 2, 0)
    assert f.now is None
    # The preview's picture, 4.4 days on: the first quarter, half lit.
    preview = phases_figures(PAGE, 4.4)
    assert preview.phase == "first_quarter" and f"{preview.age_d:.1f}" == "7.4" and round(100 * preview.lit) == 50


def test_half_the_moon_is_always_lit_and_we_see_more_of_it_the_farther_it_stands_from_the_sun():
    assert m.lit_share(0.0) == 0.0 and m.lit_share(90.0) == pytest.approx(0.5, abs=1e-15)
    assert m.lit_share(180.0) == 1.0
    s = m.synodic_month_d()
    assert f"{s / 4:.2f}" == "7.38" and f"{s / 2:.2f}" == "14.77"
    # At either quarter exactly half, however far the moon stands above or below the earth's path.
    for tilt in (0.0, 5.145, 15.0):
        for node in (0.0, 63.0, 140.0):
            orbit = m.Orbit(tilt_deg=tilt, age_d=0.0, node_deg=node)
            for t in (s / 4, 3 * s / 4):
                assert phases_figures(orbit, t).lit == pytest.approx(0.5, abs=1e-12)
            # Full moon: all of it, but for the moon's latitude, at most the tilt.
            assert phases_figures(orbit, s / 2).lit >= (1 + math.cos(math.radians(tilt))) / 2 - 1e-12
    # The lit share grows all the way from new to full moon and shrinks after.
    flat = m.Orbit(tilt_deg=0.0, age_d=0.0)
    shares = [phases_figures(flat, k * s / 40).lit for k in range(41)]
    assert all(a < b for a, b in itertools.pairwise(shares[:21]))
    assert all(a > b for a, b in itertools.pairwise(shares[20:]))


def test_a_new_moon_far_from_the_nodes_passes_5_1_degrees_from_the_sun_and_keeps_a_lit_rim():
    # The sun 90° past the node: the new moon stands at the tilted path's highest point.
    orbit = m.Orbit(age_d=0.0, node_deg=90.0)
    f = phases_figures(orbit, 0.0)
    assert f.phase == "new" and f.latitude_deg == pytest.approx(5.145, abs=1e-12)
    assert f"{f.elongation_deg:.1f}" == "5.1" and f"{100 * f.lit:.2f}" == "0.20"
    assert f.now is None and f.next_kind is not None


def test_the_synodic_month_is_the_sidereal_month_and_the_two_days_the_moon_needs_to_catch_up():
    f = phases_figures(PAGE, 0.0)
    assert f"{f.sidereal_d:.2f}" == "27.32" and f"{m.SIDEREAL_YEAR_D:.2f}" == "365.26"
    assert f"{f.synodic_d:.2f}" == "29.53" and f"{f.synodic_d:.1f}" == "29.5"
    assert f.synodic_d == pytest.approx(1 / (1 / 27.321661554 - 1 / 365.256363004), rel=1e-15)
    # In a sidereal month the earth goes 26.9° on round the sun, and the moon needs 2.21 days more.
    assert f"{360 * f.sidereal_d / m.SIDEREAL_YEAR_D:.1f}" == "26.9"
    assert f"{f.synodic_d - f.sidereal_d:.2f}" == "2.21"
    assert f"{m.YEAR_D / f.sidereal_d:.2f}" == "13.37" and f"{m.YEAR_D / f.synodic_d:.2f}" == "12.37"
    # 12.19° a day against the sun; the moon over a place again after 24 h 50 min 28 s.
    assert f"{f.daily_deg:.2f}" == "12.19"
    assert f"{f.later_min:.1f}" == "50.5" and round(f.later_min) == 50
    assert m.lunar_day_h() == pytest.approx(24 + f.later_min / 60, rel=1e-15)
    total = round(m.lunar_day_h() * 3600)
    assert (total // 3600, total % 3600 // 60, total % 60) == (24, 50, 28)
    # New moons come exactly a synodic month apart, full moons half way between.
    moons = m.syzygies(PAGE, 0.0, 400.0)
    assert [z.new for z in moons[:4]] == [False, True, False, True]
    for a, b in itertools.pairwise(moons):
        assert b.t_d - a.t_d == pytest.approx(f.synodic_d / 2, rel=1e-12)
    for z in moons:
        assert m.elongation_lon_deg(PAGE, z.t_d) % 180 == pytest.approx(0.0, abs=1e-9) or (
            m.elongation_lon_deg(PAGE, z.t_d) % 180 == pytest.approx(180.0, abs=1e-9)
        )


def test_the_moon_s_latitude_follows_a_great_circle_tilted_through_the_nodes():
    s = m.synodic_month_d()
    orbit = m.Orbit(age_d=0.0, node_deg=0.0)
    # At the node no latitude, a quarter of a draconic month on the tilt itself.
    assert m.latitude_deg(orbit, 0.0) == pytest.approx(0.0, abs=1e-12)
    assert m.latitude_deg(orbit, m.DRACONIC_MONTH_D / 4) == pytest.approx(5.145, abs=1e-9)
    assert m.latitude_deg(orbit, m.DRACONIC_MONTH_D / 2) == pytest.approx(0.0, abs=1e-9)
    # The angle past the node grows once a draconic month: the sun's once an eclipse year plus the moon's.
    assert 1 / m.eclipse_year_d() + 1 / s == pytest.approx(1 / m.DRACONIC_MONTH_D, rel=1e-14)
    # Along the ecliptic or along the moon's own path: at most 0.12° apart.
    i = math.radians(m.TILT_DEG)
    worst = max(
        abs(math.atan2(math.cos(i) * math.sin(u), math.cos(u)) - u) for u in (k * math.pi / 3600 for k in range(3601))
    )
    assert math.degrees(worst) < 0.12
    # The angle to the sun by the spherical cosines, against the angle between the two directions in space.
    for lon, lat, sun in ((36.6, 0.3, 10.0), (120.0, -5.0, 200.0), (179.0, 1.2, 77.0), (300.0, 4.9, 333.0)):
        b, a1, a2 = math.radians(lat), math.radians(sun + lon), math.radians(sun)
        moon = (math.cos(b) * math.cos(a1), math.cos(b) * math.sin(a1), math.sin(b))
        towards = (math.cos(a2), math.sin(a2), 0.0)
        dot = sum(x * y for x, y in zip(moon, towards, strict=True))
        assert m.elongation_deg(lon, lat) == pytest.approx(math.degrees(math.acos(dot)), rel=1e-9)


def test_the_earth_s_shadow_at_the_moon_is_0_69_degrees_across_its_radius_and_the_moon_looks_smaller_than_the_sun():
    pm, ps, rm, rs = m.angles_deg()
    # The IAU's horizontal parallax at the mean distance, 3422.608″.
    assert pm * 3600 == pytest.approx(3422.608, abs=0.02)
    umbra, penumbra = m.shadow_deg()
    assert umbra == pytest.approx(ps + pm - rs, rel=1e-15) and penumbra == pytest.approx(ps + pm + rs, rel=1e-15)
    assert f"{umbra:.2f}" == "0.69" and f"{penumbra:.2f}" == "1.22"
    assert f"{umbra / rm:.2f}" == "2.65"
    # The penumbra's ring about a moon's diameter wide (German Wikipedia: "um die 1,03").
    assert f"{(penumbra - umbra) / (2 * rm):.2f}" == "1.03"
    # At the mean distances the moon looks 2.8 % smaller than the sun: a central eclipse is ring-shaped.
    assert f"{100 * (1 - rm / rs):.1f}" == "2.8"


def test_an_eclipse_needs_new_or_full_moon_within_16_6_10_6_or_4_8_degrees_of_a_node():
    f = phases_figures(PAGE, 0.0)
    assert f"{f.solar_limit_deg:.1f}" == "16.6" and f"{f.lunar_limit_deg:.1f}" == "10.6"
    limits = {k: m.node_limit_deg(v, m.TILT_DEG) for k, v in m.latitude_limits().items()}
    assert f"{limits['lunar_total']:.1f}" == "4.8" and f"{limits['lunar_penumbral']:.1f}" == "16.7"
    assert f"{limits['solar_annular']:.1f}" == "10.6"
    # A new moon just inside the sun's limit brings an eclipse, just outside none; so for the umbra.
    for kind, new in (("solar_partial", True), ("lunar_partial", False), ("lunar_total", False)):
        for inside, offset in ((True, -0.01), (False, 0.01)):
            node = limits[kind] + offset + (0 if new else 180)
            orbit = m.Orbit(age_d=0.0 if new else m.synodic_month_d() / 2, node_deg=node % 360)
            (z,) = m.syzygies(orbit, 0.0, 0.0)
            if inside:
                assert z.kind == kind
            else:
                assert z.kind != kind
    # The latitude at the limit is the shadows' radii summed: the moon's edge touching.
    assert math.isclose(
        math.degrees(math.atan(math.tan(math.radians(m.TILT_DEG)) * math.sin(math.radians(limits["lunar_partial"])))),
        m.latitude_limits()["lunar_partial"],
        rel_tol=1e-12,
    )


def test_eclipse_seasons_come_every_173_31_days_and_last_32_days_longer_than_a_month():
    f = phases_figures(PAGE, 0.0)
    assert f"{f.season_d:.2f}" == "173.31" and f"{f.eclipse_year_d:.2f}" == "346.62"
    assert f.eclipse_year_d == pytest.approx(f.synodic_d * f.draconic_d / (f.synodic_d - f.draconic_d), rel=1e-14)
    # The nodes turn back once in 18.6 years, 19.36° a year: the sun meets them before half a year is out.
    assert f"{f.node_years:.1f}" == "18.6"
    assert f"{360 / m.node_period_d() * 365.25:.2f}" == "19.36"
    assert f"{f.window_d:.1f}" == "32.0" and f.window_d > f.synodic_d
    penumbral = 2 * m.node_limit_deg(m.latitude_limits()["lunar_penumbral"], m.TILT_DEG) / (360 / f.eclipse_year_d)
    assert penumbral > f.synodic_d
    # So every season has an eclipse of the sun and one of the moon, at least in the penumbra.
    found = [z for z in m.syzygies(PAGE, 0.0, 20 * 365.25) if z.kind is not None]
    seasons: list[list[m.Syzygy]] = []
    for z in found:
        if seasons and z.t_d - seasons[-1][-1].t_d < 60:
            seasons[-1].append(z)
        else:
            seasons.append([z])
    gaps = [b[0].t_d - a[0].t_d for a, b in itertools.pairwise(seasons)]
    assert all(abs(g - f.season_d) < f.synodic_d for g in gaps)
    for season in seasons[1:-1]:
        assert any(z.new for z in season) and any(not z.new for z in season)
        assert 2 <= len(season) <= 3


def test_a_year_brings_four_to_seven_eclipses():
    s = m.synodic_month_d()
    counts, solar = set(), set()
    for k in range(30):
        for node in range(0, 360, 4):
            orbit = m.Orbit(age_d=k * s / 30, node_deg=float(node))
            kinds = [z.kind for z in m.syzygies(orbit, 0.0, m.YEAR_D) if z.kind is not None]
            counts.add(len(kinds))
            solar.add(sum(k.startswith("solar") for k in kinds))
    assert min(counts) == 4 and max(counts) == 7
    # Of the sun two to four: circles at the mean distances never give the real world's five.
    assert min(solar) == 2 and max(solar) == 4
    seven = phases_figures(m.Orbit(age_d=14.0, node_deg=175.0), 0.0)
    assert (seven.solar_count, seven.lunar_count, seven.penumbral_count) == (4, 3, 0)


def test_a_path_in_the_earth_s_plane_eclipses_at_every_new_and_full_moon_and_a_steeper_one_more_rarely():
    flat = m.Orbit(tilt_deg=0.0)
    moons = m.syzygies(flat, 0.0, 365.0)
    assert {z.kind for z in moons} == {"solar_annular", "lunar_total"}
    f = phases_figures(flat, 0.0)
    assert f.solar_limit_deg == 90.0 and f.next_kind == "lunar_total"
    assert f.next_d == pytest.approx(m.synodic_month_d() / 2 - 3.0, rel=1e-12)
    steep = phases_figures(m.Orbit(tilt_deg=15.0), 0.0)
    assert steep.solar_limit_deg < f.solar_limit_deg and steep.window_d < phases_figures(PAGE, 0.0).window_d


def test_the_eclipse_drawn_now_is_its_new_or_full_moon_s_and_the_next_one_is_later():
    for orbit in (PAGE, m.Orbit(age_d=14.0, node_deg=175.0), m.Orbit(tilt_deg=0.0)):
        for z in [z for z in m.syzygies(orbit, 0.0, 800.0) if z.kind is not None]:
            assert m.eclipse_now(orbit, z.t_d) == z.kind
            coming = m.next_eclipse(orbit, z.t_d)
            assert coming is not None and coming.t_d > z.t_d
        # Half a day from any new or full moon, nothing.
        assert m.eclipse_now(orbit, 7.0) is None
    # Four years with no eclipse on the steepest path and the right start: none found.
    rare = [m.next_eclipse(m.Orbit(tilt_deg=15.0, node_deg=float(n)), 0.0) for n in range(0, 360, 10)]
    assert all(r is None or r.t_d <= 100 * m.synodic_month_d() / 2 for r in rare)


def test_the_phase_s_name_turns_at_its_borders():
    names = [m.phase_name(x) for x in (0.0, 6.0, 6.01, 89.0, 90.0, 96.01, 180.0, 186.01, 270.0, 300.0, 354.0, 359.9)]
    assert names == [
        "new",
        "new",
        "waxing_crescent",
        "first_quarter",
        "first_quarter",
        "waxing_gibbous",
        "full",
        "waning_gibbous",
        "last_quarter",
        "waning_crescent",
        "new",
        "new",
    ]


def test_the_engine_refuses_what_no_orbit_can_be():
    with pytest.raises(ValueError, match="tilted 0 to 15"):
        m.Orbit(tilt_deg=16.0)
    with pytest.raises(ValueError, match="past new moon"):
        m.Orbit(age_d=30.0)
    with pytest.raises(ValueError, match="past the node"):
        m.Orbit(node_deg=math.nan)
    with pytest.raises(ValueError, match="clock runs"):
        m.latitude_deg(PAGE, -1.0)
    with pytest.raises(ValueError, match="clock runs"):
        m.syzygies(PAGE, 0.0, m.MOST_D + 1)
    with pytest.raises(ValueError, match="figures are reckoned"):
        phases_figures(PAGE, m.MOST_D)


def test_the_six_checks_hold():
    found = results("phases")
    assert [r.key for r in found] == ["synodic", "crescent", "moonrise", "seasons", "solar_limit", "seven"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("phases")}
    assert f"{found['synodic'].measured:.9f}" == "29.530588861"
    assert f"{found['crescent'].expected:.5f}" == "0.09845" and found["crescent"].setting["tilt_deg"] == 0.0
    assert f"{100 * found['crescent'].measured:.3f}" == "9.845"
    assert f"{360 * 3 / 29.530588861:.3f}" == "36.572"
    assert f"{found['moonrise'].measured:.2f}" == "50.47" and f"{100 * found['moonrise'].deviation:.2f}" == "0.94"
    assert f"{phases_figures(PAGE, 0.0).daily_deg:.2f}" == "12.19"
    assert f"{found['seasons'].expected:.6f}" == "173.310038" and f"{found['seasons'].measured:.6f}" == "173.310037"
    assert f"{found['seasons'].deviation:.0e}" == "4e-09"
    assert f"{found['solar_limit'].measured:.2f}" == "16.60"
    assert f"{m.latitude_limits()['solar_partial']:.3f}" == "1.474"
    assert found["seven"].measured == 7.0 and found["seven"].setting["node_deg"] == 175.0
    # Seven: a total eclipse of the moon in 18 hours, two weeks later one of the sun; the last two after 340 days.
    seven = [z for z in m.syzygies(m.Orbit(age_d=14.0, node_deg=175.0), 0.0, m.YEAR_D) if z.kind is not None]
    assert [z.kind for z in seven] == [
        "lunar_total",
        "solar_partial",
        "solar_partial",
        "lunar_total",
        "solar_partial",
        "solar_partial",
        "lunar_total",
    ]
    assert round(24 * seven[0].t_d) == 18 and round(seven[1].t_d - seven[0].t_d) == 15
    assert round(seven[5].t_d) == 340
    for r in found.values():
        assert r.setting["t_d"] == 0.0


def test_the_page_s_hints_name_the_quarters_and_how_far_ahead_it_looks():
    s = m.synodic_month_d()
    assert [f"{s * q:.1f}" for q in (0.25, 0.5, 0.75)] == ["7.4", "14.8", "22.1"]
    assert f"{m.eclipse_year_d():.2f}" == "346.62"
    # A hundred new and full moons ahead: a little over four years.
    years = m.AHEAD * s / 2 / m.YEAR_D
    assert m.AHEAD == 100 and 4 < years < 4.1
