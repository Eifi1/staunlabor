"""The sundial you stand in: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import dataclasses
import itertools
import math
import random

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import analemmatic_sundial as e
from staunlabor.domain.experiments import sundial_hour_point, sundial_least_hand_m, sundial_year_curve

pytestmark = pytest.mark.unit

DIAL = e.Dial()
YEAR = 2026
CURVE = sundial_year_curve(DIAL, YEAR)


def _at(day: int, clock_h: float, year: int = YEAR, dial: e.Dial = DIAL) -> e.Reading:
    return e.reading(dial, e.Moment(year=year, day=day, clock_h=clock_h))


def _noon(day: int, year: int = YEAR) -> e.Reading:
    return _at(day, e.clock_for_h(DIAL, year, day, 12.0), year)


def _hms(minutes: float) -> tuple[int, int]:
    """Whole minutes and seconds of a span in minutes."""
    s = round(abs(minutes) * 60)
    return s // 60, s % 60


def test_the_page_s_dial_lies_in_winterthur_4_m_wide_and_2_95_m_deep_the_hand_2_1_m_up():
    assert (DIAL.half_width_m, DIAL.hand_m) == (2.0, 2.1)
    assert (round(DIAL.latitude_deg, 2), round(DIAL.longitude_deg, 2)) == (47.50, 8.73)
    assert round(2 * DIAL.half_width_m * math.sin(math.radians(DIAL.latitude_deg)), 2) == 2.95
    assert e.Moment() == e.Moment(year=2026, day=172, clock_h=12.0)


def test_the_calendar_counts_leap_years_and_finds_the_last_sundays():
    assert [e.days_in_year(y) for y in (1996, 2000, 2026, 2028, 2100)] == [366, 366, 365, 366, 365]
    assert e.days_to_year(2000) == 0 and e.days_to_year(2026) == 9497 and e.days_to_year(1996) == -1461
    assert e.weekday(2000, 1) == 6 and e.weekday(2026, 349) == 2, "a Saturday; 15 December 2026, a Tuesday"
    assert (e.last_sunday(2026, 3), e.last_sunday(2026, 10)) == (88, 298), "29 March and 25 October"
    assert (e.last_sunday(2027, 3), e.last_sunday(2027, 10)) == (87, 304), "28 March and 31 October"
    assert e.month_start(2028, 3) == 61 and e.month_start(2026, 3) == 60
    assert [e.zone_h(2026, d) for d in (87, 88, 297, 298)] == [1.0, 2.0, 2.0, 1.0]


def test_the_sun_stands_where_the_usno_puts_it_at_the_seasons_of_2026():
    # The USNO's seasons, UT: 20 March 14:46, 21 June 08:24, 23 September 00:05, 21 December 20:50.
    assert abs(e.sun(e.days_since_j2000(2026, 79, 14 + 46 / 60)).declination_deg) < 1 / 60
    assert abs(e.sun(e.days_since_j2000(2026, 266, 5 / 60)).declination_deg) < 1 / 60
    june = e.sun(e.days_since_j2000(2026, 172, 8.4)).declination_deg
    december = e.sun(e.days_since_j2000(2026, 355, 20 + 50 / 60)).declination_deg
    assert june == pytest.approx(23.4355, abs=1e-4) and december == pytest.approx(-23.4355, abs=1e-4)
    assert max(p.declination_deg for p in CURVE) == pytest.approx(june, abs=1e-4)


def test_the_equation_of_time_is_apparent_less_mean_time_16_min_27_s_ahead_on_3_november():
    assert _hms(_at(307, 12.0).equation_of_time_min) == (16, 27)
    assert _hms(_at(42, 12.0).equation_of_time_min) == (14, 12) and _at(42, 12.0).equation_of_time_min < 0
    most = max(CURVE, key=lambda p: p.equation_of_time_min)
    least = min(CURVE, key=lambda p: p.equation_of_time_min)
    assert (most.day, least.day) == (307, 42)


def test_the_equation_of_time_is_naught_near_15_april_13_june_1_september_and_25_december():
    zeros = [a.day for a, b in itertools.pairwise(CURVE) if a.equation_of_time_min * b.equation_of_time_min < 0]
    assert zeros == [105, 163, 244, 358]


def test_the_equation_of_time_agrees_with_the_classic_two_sine_formula_within_a_minute():
    """Wikipedia's ``Δt_ey`` is good to under a minute over the year."""
    for p in CURVE:
        d = e.days_since_j2000(YEAR, p.day, p.noon_clock_h - e.zone_h(YEAR, p.day))
        m = 6.24004077 + 0.01720197 * d
        two_sines = -7.659 * math.sin(m) + 9.863 * math.sin(2 * m + 3.5932)
        assert abs(two_sines - p.equation_of_time_min) < 1.0, p.day


def test_winterthur_s_clock_runs_25_min_5_s_ahead_of_its_mean_sun_and_an_hour_more_in_summer():
    assert _hms((e.ZONE_MERIDIAN_DEG - DIAL.longitude_deg) * 4) == (25, 5)
    for day, clock in ((10, 9.5), (172, 15.25), (340, 11.0)):
        r = _at(day, clock)
        assert (r.clock_h - r.mean_local_h) * 60 == pytest.approx(r.zone_h * 60 - DIAL.longitude_deg * 4, abs=1e-9)
        assert r.lead_min == pytest.approx((r.clock_h - r.true_local_h) * 60, abs=1e-9)
    assert _at(172, 12.0).summer and not _at(355, 12.0).summer


def test_true_noon_on_the_clock_falls_from_12_09_to_12_39_in_winter_and_13_09_to_13_32_in_summer_time():
    winter = [p for p in CURVE if not e.summer_time(YEAR, p.day)]
    summer = [p for p in CURVE if e.summer_time(YEAR, p.day)]
    clock = lambda h: (int(h), round((h - int(h)) * 60))  # noqa: E731
    assert clock(min(p.noon_clock_h for p in winter)) == (12, 9)
    assert clock(max(p.noon_clock_h for p in winter)) == (12, 39)
    assert clock(min(p.noon_clock_h for p in summer)) == (13, 9)
    assert clock(max(p.noon_clock_h for p in summer)) == (13, 32)
    assert max(summer, key=lambda p: p.noon_clock_h).day == 207, "26 July"
    assert min(winter, key=lambda p: p.noon_clock_h).day == 307, "3 November"


def test_at_true_noon_the_sun_stands_due_south_and_the_clock_s_lead_is_the_longitude_s_less_the_equation():
    for day in (42, 120, 172, 307, 335):
        r = _noon(day)
        assert r.true_local_h == pytest.approx(12.0, abs=1e-10)
        assert r.azimuth_deg == pytest.approx(180.0, abs=1e-8)
        assert r.lead_min == pytest.approx(r.zone_h * 60 - DIAL.longitude_deg * 4 - r.equation_of_time_min, abs=1e-8)


def test_the_page_s_start_21_june_at_noon_by_the_clock_reads_10_33_the_clock_1_h_27_min_ahead():
    r = _at(172, 12.0)
    minutes = round(r.true_local_h * 60)
    assert (minutes // 60, minutes % 60) == (10, 33)
    assert round(r.lead_min) == 87
    assert (round(r.altitude_deg, 1), round(r.azimuth_deg, 1)) == (60.4, 136.6)
    assert round(r.shadow_m or 0, 2) == 1.20 and r.reaches


def test_the_hour_marks_lie_on_the_ellipse_the_noon_mark_north_six_o_clock_west():
    b = DIAL.half_width_m * math.sin(math.radians(DIAL.latitude_deg))
    assert sundial_hour_point(DIAL, 0.0) == pytest.approx((0.0, b))
    assert sundial_hour_point(DIAL, -90.0) == pytest.approx((-2.0, 0.0), abs=1e-12)
    for h in range(-180, 181, 15):
        x, y = sundial_hour_point(DIAL, float(h))
        assert (x / DIAL.half_width_m) ** 2 + (y / b) ** 2 == pytest.approx(1.0, abs=1e-12)
        assert e.time_read_h(DIAL, x, y) == pytest.approx((12 + h / 15) % 24, abs=1e-12)


def test_the_shadow_s_line_crosses_the_ellipse_at_the_true_local_time_on_any_day_and_hour():
    """The analemmatic dial's whole point: with the person on the day's date,
    the shadow reads the Sun's own time, for any dial, latitude and moment."""
    rng = random.Random(1)
    read = 0
    for _ in range(400):
        dial = e.Dial(half_width_m=rng.uniform(0.5, 10), latitude_deg=rng.uniform(25, 80))
        r = _at(rng.randint(1, 365), rng.uniform(0, 24), rng.randint(1996, 2100), dial)
        if r.time_read_h is None:
            assert r.altitude_deg <= 0 and r.shadow_m is None and r.tip is None and not r.reaches
            continue
        read += 1
        gap = (r.time_read_h - r.true_local_h + 12) % 24 - 12
        assert abs(gap) < 1e-9
    assert read > 150


def test_the_person_stands_59_cm_north_of_the_middle_at_midsummer_and_59_cm_south_at_midwinter():
    assert round(_at(172, 10.4).foot_m, 2) == 0.59
    assert round(_at(355, 21.8333).foot_m, 2) == -0.59
    assert abs(_at(79, 15.7667).foot_m) < 0.001


def test_the_noon_shadow_is_h_tan_phi_minus_delta_0_94_m_at_midsummer_6_08_m_at_midwinter():
    for day in (172, 355, 79):
        r = _noon(day)
        assert r.shadow_m == pytest.approx(
            DIAL.hand_m * math.tan(math.radians(DIAL.latitude_deg - r.declination_deg)), rel=1e-9
        )
    assert round(_noon(172).shadow_m or 0, 2) == 0.94
    assert round(_noon(355).shadow_m or 0, 2) == 6.08


def test_the_hand_must_stand_1_99_m_high_for_its_shadow_to_reach_the_ellipse_at_midsummer_noon():
    least = sundial_least_hand_m(DIAL, _noon(172).declination_deg)
    assert round(least, 2) == 1.99
    noon = e.clock_for_h(DIAL, YEAR, 172, 12.0)
    for hand, reaches in ((least * 1.001, True), (least * 0.999, False)):
        r = _at(172, noon, dial=dataclasses.replace(DIAL, hand_m=hand))
        assert r.reaches is reaches
    # The page's hand reaches all year at every hour the Sun is up.
    for p in CURVE[::7]:
        for true_h in (7.0, 10.0, 12.0, 14.0, 17.0):
            r = _at(p.day, e.clock_for_h(DIAL, YEAR, p.day, true_h))
            assert r.altitude_deg <= 0 or r.reaches


def test_the_clock_for_a_true_time_is_found_to_the_last_digits():
    for day in (1, 42, 172, 307, 365):
        for true_h in (6.0, 12.0, 15.0):
            r = _at(day, e.clock_for_h(DIAL, YEAR, day, true_h))
            assert r.true_local_h == pytest.approx(true_h, abs=1e-12)


def test_the_engine_refuses_dials_and_moments_it_cannot_compute():
    with pytest.raises(ValueError, match=r"0\.5 to 10 m"):
        e.Dial(half_width_m=0.4)
    with pytest.raises(ValueError, match="hand"):
        e.Dial(hand_m=6)
    with pytest.raises(ValueError, match="25° and 80° north"):
        e.Dial(latitude_deg=-30)
    with pytest.raises(ValueError, match="longitude"):
        e.Dial(longitude_deg=200)
    with pytest.raises(ValueError, match="1996 to 2100"):
        e.Moment(year=1995)
    with pytest.raises(ValueError, match="one of the year's"):
        e.Moment(year=2026, day=366)
    with pytest.raises(ValueError, match="0 to 24 h"):
        e.Moment(clock_h=24.5)
    assert e.Moment(year=2028, day=366).day == 366


def test_every_check_case_holds():
    for result in checks.results("sundial"):
        assert result.deviation <= result.tolerance, result.key
    keys = [case.key for case in checks.cases("sundial")]
    assert keys == ["hour", "solstice", "equinox", "fast", "slow", "zone"]
    assert [case.key for case in checks.cases("sundial") if case.derived] == ["zone"]


def test_the_check_cases_words_state_their_figures():
    found = {result.key: result for result in checks.results("sundial")}
    assert round(found["hour"].expected, 2) == 53.60
    assert round(found["solstice"].expected, 4) == 0.5858 and round(found["solstice"].measured, 4) == 0.5857
    assert round(found["solstice"].deviation, 5) == 0.00021
    assert round(found["equinox"].measured, 4) == 0.0016
    assert _hms(found["fast"].expected) == (16, 29) and _hms(found["fast"].measured) == (16, 27)
    assert round(found["fast"].deviation * 100, 2) == 0.26 and round(found["fast"].tolerance * 100, 2) == 0.40
    assert _hms(found["slow"].expected) == (14, 13) and _hms(found["slow"].measured) == (14, 12)
    assert round(found["slow"].deviation * 100, 2) == 0.18 and round(found["slow"].tolerance * 100, 2) == 0.47
    assert round(found["zone"].expected, 4) == 25.0856
    settings = {case.key: case.setting for case in checks.cases("sundial")}
    assert settings["hour"]["day"] == 121 and round(float(settings["hour"]["clock_h"]), 4) == 16.3697
    assert settings["equinox"]["clock_h"] == pytest.approx(15 + 46 / 60)
    assert settings["solstice"]["clock_h"] == pytest.approx(10.4)
    assert (settings["fast"]["day"], settings["slow"]["day"], settings["zone"]["day"]) == (307, 42, 335)


def test_the_check_cases_settings_read_as_their_words_say():
    """16:22 CEST for 15:00 by the Sun on 1 May, the Sun 15.20° north and the
    person 37 cm north of the middle; this year's tilt 23.4355° at the
    solstice; the Sun due south at 12:14 CET on 1 December, 6.27° west."""
    settings = {case.key: case.setting for case in checks.cases("sundial")}
    hour = float(settings["hour"]["clock_h"])
    assert (int(hour), round((hour - int(hour)) * 60)) == (16, 22)
    may = _at(121, hour)
    assert round(may.declination_deg, 2) == 15.20 and round(100 * may.foot_m) == 37
    assert round(_at(172, float(settings["solstice"]["clock_h"])).declination_deg, 4) == 23.4355
    zone = float(settings["zone"]["clock_h"])
    assert (int(zone), round((zone - int(zone)) * 60)) == (12, 14)
    assert round(e.ZONE_MERIDIAN_DEG - DIAL.longitude_deg, 2) == 6.27
    assert round(1 / 60, 4) == 0.0167
