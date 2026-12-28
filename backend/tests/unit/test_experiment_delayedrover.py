"""Steering eight minutes late: the engine against the numbers its page states and against the sources' distances.

Every figure in the page's sentences is asserted here: the delay on the page's day and its ends in the ten years; how far the rover drives
blind; how a drive on sight ends, stepped second by second as well; the three ways' mean speeds; what Perseverance did; the refusals; the
check cases.
"""

from __future__ import annotations

import math
from dataclasses import replace
from datetime import date, timedelta

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import delayedrover_drive as drive
from staunlabor.domain.experiments import delayedrover_figures as figures
from staunlabor.domain.experiments import delayedrover_outcome as outcome
from staunlabor.domain.experiments.signal_delay import AUTO_SHARE, DAYS, Setup, one_way_s, ways

pytestmark = pytest.mark.unit

PAGE = Setup()
NEAR = replace(PAGE, day=13037)
FAR = replace(PAGE, day=12649)
MOON = replace(PAGE, place="moon")


def on(day: int) -> date:
    return date(2000, 1, 1) + timedelta(day)


def spell(seconds: float) -> tuple[int, int]:
    return divmod(round(seconds), 60)


def test_the_days_run_from_2026_to_2036_and_the_page_opens_on_26_december_2026():
    assert [on(d) for d in DAYS] == [date(2026, 1, 1), date(2036, 1, 1)]
    assert on(PAGE.day) == date(2026, 12, 26)


def test_on_the_pages_day_light_needs_eight_minutes_for_143_million_kilometres():
    f = figures(PAGE)
    assert round(f.distance_mkm) == 143
    assert spell(f.one_way_s) == (7, 58)
    assert spell(f.round_trip_s) == (15, 56)


def test_in_the_ten_years_the_delay_lies_between_3_and_22_minutes():
    delays = {d: one_way_s("mars", d) / 60 for d in range(DAYS[0], DAYS[1] + 1)}
    least, most = min(delays, key=delays.get), max(delays, key=delays.get)
    assert (on(least), on(most)) == (date(2035, 9, 11), date(2034, 8, 19))
    assert (round(delays[least], 1), round(delays[most], 1)) == (3.2, 22.2)
    assert round(figures(NEAR).distance_mkm) == 57
    assert round(figures(FAR).distance_mkm) == 400
    # The nearest in 2027 is far less near: 5.6 minutes.
    assert round(delays[9912], 1) == 5.6


def test_from_the_picture_to_the_halt_the_rover_drives_40_metres():
    f = figures(PAGE)
    assert (round(f.behind_m), round(f.blind_m)) == (20, 40)
    assert (round(figures(NEAR).blind_m), round(figures(FAR).blind_m)) == (16, 112)
    # On the Moon it is 11 cm, after 2.6 s.
    assert round(100 * figures(MOON).blind_m) == 11
    assert round(figures(MOON).round_trip_s, 1) == 2.6


def test_the_rover_has_hit_the_rock_two_minutes_before_the_rock_is_on_the_screen():
    f = figures(PAGE)
    assert (f.rock_m, spell(f.hit_s), spell(f.seen_s)) == (20, (7, 56), (9, 57))
    assert spell(f.seen_s - f.hit_s) == (2, 1)
    end = outcome(PAGE, f.seen_s)
    assert (end.hit, end.halt_m) == (True, 20)
    # Seen from 30 m the rock is on the screen while the rover still drives, and the stop comes too late all the same.
    far = replace(PAGE, sight_m=30)
    g = figures(far)
    assert g.seen_s < g.hit_s
    assert outcome(far, g.seen_s).hit


def test_slow_enough_it_stops_in_time_and_on_the_moon_at_full_speed():
    f = figures(PAGE)
    assert (round(f.limit_cm_s, 1), f.easy_cm_s) == (1.6, 1.2)
    slow = replace(PAGE, speed_cm_s=f.easy_cm_s)
    end = outcome(slow, figures(slow).seen_s)
    assert not end.hit
    assert round(20 - end.halt_m, 1) == 3.5
    moon = outcome(MOON, figures(MOON).seen_s)
    assert not moon.hit
    assert round(20 - moon.halt_m, 1) == 14.9


@pytest.mark.parametrize("speed", [0.5, 1.5, 1.6, 4.2, 10.0])
@pytest.mark.parametrize("setup", [PAGE, NEAR, FAR, MOON])
def test_the_ends_are_those_of_a_drive_stepped_second_by_second(setup, speed):
    setup = replace(setup, speed_cm_s=speed)
    f = figures(setup)
    end = outcome(setup, f.seen_s)
    step = 0.05
    way, t = 0.0, 0.0
    while way < f.rock_m and t < f.seen_s + f.one_way_s:
        way += step * speed / 100
        t += step
    assert end.halt_m == pytest.approx(way, abs=2 * step * speed / 100)
    assert end.hit == (f.blind_m >= setup.sight_m)
    assert end.end_s == pytest.approx(end.halt_s + f.one_way_s)


def test_a_drive_shows_the_rover_and_its_picture_one_delay_later():
    f = figures(PAGE)
    for t in (0.0, 200.0, f.one_way_s, 600.0, 900.0, 5000.0):
        now = drive(PAGE, t, f.seen_s)
        assert now.rover_m == pytest.approx(min(20, 0.042 * t))
        assert now.screen_m == pytest.approx(min(20, 0.042 * max(0, t - f.one_way_s)))
        assert now.rock_seen == (t >= f.seen_s)
        assert (now.command is None) == (t < f.seen_s)
    assert drive(PAGE, f.seen_s + f.one_way_s / 2, f.seen_s).command == pytest.approx(0.5)
    # Stopped on a guess, before the rock is in sight: it never comes on the screen.
    slow = replace(PAGE, speed_cm_s=0.5)
    assert not outcome(slow, 0.0).hit
    assert not drive(slow, 9000.0, 0.0).rock_seen


def test_the_three_ways_make_56_41_and_80_metres_an_hour_and_far_away_20_18_and_80():
    w = figures(PAGE).ways
    assert [round(v) for v in (w.creep_m_h, w.stopgo_m_h, w.auto_m_h)] == [56, 41, 80]
    w = figures(FAR).ways
    assert [round(v) for v in (w.creep_m_h, w.stopgo_m_h, w.auto_m_h)] == [20, 18, 80]
    # Without a delay it would be 151 m/h; on the Moon stop and look loses next to nothing.
    assert round(4.2 * 36) == 151
    assert round(figures(MOON).ways.stopgo_m_h) == 150
    # Of the 21.9 minutes of a leg, the wait is 15.9.
    assert (round(15 / 0.042 / 60, 1), round(figures(PAGE).round_trip_s / 60, 1)) == (6.0, 15.9)


def test_a_motor_ten_times_as_fast_does_not_get_a_driver_on_the_earth_over_56_metres_an_hour():
    delay = figures(PAGE).one_way_s
    fast = ways(delay, 42.0, 15.0)
    assert (round(fast.creep_m_h), round(fast.stopgo_m_h)) == (56, 54)
    assert ways(delay, 1e9, 15.0).stopgo_m_h == pytest.approx(3600 * 15 / (2 * delay))


def test_with_30_metres_of_sight_it_would_be_113_and_the_driver_is_ahead_of_the_rover_at_eight_minutes():
    far = figures(replace(PAGE, sight_m=30)).ways
    assert round(far.creep_m_h) == 113
    assert far.creep_m_h > far.auto_m_h
    assert round(ways(figures(PAGE).one_way_s, 42.0, 30.0).creep_m_h) == 113
    # Below these delays, minutes, the drive on sight is ahead of the rover that looks for itself.
    for sight, border in ((15.0, 5.6), (30.0, 11.3)):
        for minutes, ahead in ((border - 0.1, True), (border + 0.1, False)):
            w = ways(60 * minutes, 4.2, sight)
            assert (w.creep_m_h > w.auto_m_h) == ahead


def test_perseverance_drove_by_itself_at_53_per_cent_of_its_top_speed_211_metres_a_drive():
    assert round(100 * AUTO_SHARE) == 53
    assert figures(PAGE).ways.auto_m_h == pytest.approx(79.7)
    # Rankin and others: 5063.4 m in 24 drives.
    assert round(5063.4 / 24) == 211


@pytest.mark.parametrize("day", [9497, 9856, 12649, 13037])
@pytest.mark.parametrize("speed", [0.1, 4.2, 10.0])
@pytest.mark.parametrize("sight", [5.0, 15.0, 50.0])
def test_a_drive_lasts_half_a_minute_at_most_on_the_page_and_the_slow_speed_stops(day, speed, sight):
    f = figures(Setup("mars", day, speed, sight))
    assert f.pace % 10 == 0
    assert (f.hit_s + f.one_way_s) / f.pace <= 20
    slow = Setup("mars", day, f.easy_cm_s, sight)
    assert not outcome(slow, figures(slow).seen_s).hit


def test_mars_moves_less_than_a_tenth_of_a_second_of_light_while_the_signal_is_on_its_way():
    moved = [one_way_s("mars", d + 1335 / 86_400) - one_way_s("mars", d) for d in range(DAYS[0], DAYS[1])]
    assert max(abs(v) for v in moved) < 0.1


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"place": "venus"}, "one of mars, moon"),
        ({"day": 9496}, "9497 to 13149"),
        ({"speed_cm_s": 0.0}, "0.1 to 10"),
        ({"sight_m": math.nan}, "5 to 50"),
    ],
)
def test_it_refuses_what_the_page_cannot_ask(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)
    with pytest.raises(ValueError, match="at the start or later"):
        outcome(PAGE, -1.0)
    with pytest.raises(ValueError, match="naught or more"):
        drive(PAGE, math.nan, None)


def test_the_check_cases_hold():
    held = results("delayedrover")
    assert [r.key for r in held] == ["near2027", "near2035", "moon", "blind", "limit", "stopgo"]
    assert [r.derived for r in held] == [False, False, False, True, True, True]
    for r in held:
        assert r.deviation <= r.tolerance, r.key
    assert [round(r.measured, 2) for r in held] == [101.41, 0.38, 1.28, 28.41, 3.95, 52.24]
