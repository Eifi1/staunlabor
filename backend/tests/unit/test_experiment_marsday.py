"""A day 40 minutes longer, against NASA's formula and the diary of a man who worked on Mars time.

Every figure in the page's words is asserted here: 39 min 35 s a sol, round the clock in 36.4 sols and 37.4 days, always one sol fewer;
Curiosity's sols in Pasadena, 23:56 on sol 1, 16:26 on sol 26 when the clocks agree, 4:18 on sol 44; the hours of night; the inner clock's
28 minutes; the time zone passed every sol and a half; and that the words carry the sources' figures.
"""

from __future__ import annotations

import json
from datetime import UTC, date, datetime, timedelta
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.marsday import CASES
from staunlabor.domain.experiments import mars_time as e

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/marsday"


def at(sol: int, **others: float) -> e.MarsdayFigures:
    return e.figures(e.Setup(sol=sol, **others))


def clock(hours: float) -> str:
    minutes = round(hours * 60) % 1440
    return f"{minutes // 60}:{minutes % 60:02d}"


def unix(*moment: int) -> float:
    return datetime(*moment, tzinfo=UTC).timestamp()


def test_a_sol_is_39_minutes_35_seconds_longer_than_a_day():
    f = at(26)
    assert divmod(round(60 * f.drift_min), 60) == (39, 35)
    assert f"{e.SOL_D * e.DAY_S:.3f}" == "88775.244"
    assert f"{f.hour_min:.1f}" == "61.6"
    assert f"{100 * (e.SOL_D - 1):.2f}" == "2.75"


def test_the_shift_is_round_the_clock_in_five_weeks_and_a_bit_one_sol_fewer_than_days():
    f = at(26)
    assert (f"{f.turn_sols:.1f}", f"{f.turn_days:.1f}", f"{f.turn_days / 7:.1f}") == ("36.4", "37.4", "5.3")
    assert f.turn_days - f.turn_sols == pytest.approx(1)
    # Half round: 18 sols, a little over two and a half weeks.
    assert at(18).moved_h == pytest.approx(12, abs=0.2)
    assert at(18).days / 7 == pytest.approx(2.6, abs=0.05)
    assert f"{f.turn_days / 14:.1f}" == "2.7"
    # 36 sols are almost 37 days, 73 are 75.
    assert (f"{at(36).days:.2f}", f"{at(73).days:.3f}") == ("36.99", "75.007")
    # Five weeks on from sol 26, 34 sols, the shift that began at 16:26 begins at 14:52.
    assert (at(34).days / 7, clock(at(60).start_h)) == (pytest.approx(5, abs=0.01), "14:52")
    # A zone, an hour, every one and a half sols.
    assert 60 / f.drift_min == pytest.approx(1.5, abs=0.02)


def test_curiositys_team_in_pasadena():
    said = {sol: (clock(at(sol).start_h), clock(at(sol).end_h)) for sol in (1, 26, 27, 44, 62)}
    assert said == {
        1: ("23:56", "8:09"),
        26: ("16:26", "0:39"),
        27: ("17:05", "1:18"),
        44: ("4:18", "12:31"),
        62: ("16:11", "0:24"),
    }
    assert date(1970, 1, 1) + timedelta(days=at(26).day) == date(2012, 9, 1)
    assert date(1970, 1, 1) + timedelta(days=at(e.LAST_SOL).day) == date(2012, 10, 27)
    # As the sol begins the two clocks are a minute apart.
    assert abs(60 * at(26, shift_h=0.0).gap_h) < 1.5
    assert f"{60 * at(26).gap_h:.0f}" == "26"
    assert abs(at(44).gap_h) > 11.5
    # Two rounds on or none: a wrong sol is 40 minutes out.
    assert 60 * (at(27).gap_h - at(26).gap_h) == pytest.approx(39.6, abs=0.1)


def test_who_began_in_the_afternoon_works_all_night_after_a_week_and_early_in_the_morning_after_half_the_round():
    # Eight sols on from sol 26, a good week: 21:42 to 5:56, all but a quarter of an hour of it night.
    assert (clock(at(34).start_h), clock(at(34).end_h)) == ("21:42", "5:56")
    assert 7 < at(34).days - at(26).days < 9
    assert at(34).length_h - at(34).night_h < 0.3
    assert at(34).night_h == max(at(sol).night_h for sol in range(26, 63))
    # Half the round on: from 4:18, and only its first hours are night.
    assert f"{at(44).night_h:.1f}" == "1.7"


def test_the_way_round_the_sun_adds_two_minutes_to_a_sol_and_four_to_our_day():
    mars_turn_s, earth_turn_s = 88_642.663, 86_164.09
    sol_extra, day_extra = e.SOL_D * e.DAY_S - mars_turn_s, e.DAY_S - earth_turn_s
    assert (round(sol_extra / 60), round(day_extra / 60)) == (2, 4)
    # The slower turning alone is more than the whole difference.
    assert (mars_turn_s - earth_turn_s) / 60 > at(26).drift_min


def test_night_is_what_lies_between_ten_and_six():
    # From 23:56 to 8:09: up to six o'clock.
    assert at(1).night_h == pytest.approx(30 - at(1).start_h)
    assert at(53).night_h == 0
    for sol in range(1, 81):
        f = at(sol, length_h=12.0)
        steps = 2000
        hours = ((f.start_h + (k + 0.5) / steps * f.length_h) % 24 for k in range(steps))
        assert f.night_h == pytest.approx(f.length_h * sum(h >= 22 or h < 6 for h in hours) / steps, abs=0.02)


def test_the_clock_turned_round_gives_the_moment_back():
    for sol, hour in ((1, 0.5), (26, 16.0), (80, 23.5)):
        f = at(sol, shift_h=hour, zone_h=0.0)
        shown = e.lander_clock((f.day + f.start_h / 24) * e.DAY_S, e.LANDERS["curiosity"])
        assert (shown.sol, shown.hour) == (sol, pytest.approx(hour, abs=1e-6))


def test_two_rovers_two_times():
    landed = e.lander_clock(unix(2012, 8, 6, 5, 17, 57), e.LANDERS["curiosity"])
    assert (landed.sol, clock(landed.hour)) == (0, "15:03")
    now = unix(2026, 12, 26, 12)
    here, there = e.lander_clock(now, e.LANDERS["curiosity"]), e.lander_clock(now, e.LANDERS["perseverance"])
    assert (here.hour - there.hour) % 24 == pytest.approx((137.42 - 77.43) / 15)
    assert clock((137.42 - 77.43) / 15) == "4:00"
    assert e.lander_clock(unix(2021, 2, 18, 20, 44), e.LANDERS["perseverance"]).sol == 0


def test_leap_seconds_move_the_clock_by_no_jump_but_their_own():
    for since, _ in e.LEAPS[1:]:
        before, after = e.lander_clock(since - 1, e.LANDERS["prime"]), e.lander_clock(since, e.LANDERS["prime"])
        assert (after.hour - before.hour) % 24 * 3600 * e.SOL_D == pytest.approx(2, abs=1e-3)


def test_later_than_the_inner_clock():
    assert f"{at(26).body_min:.0f}" == "28"


@pytest.mark.parametrize(
    "change",
    [
        {"sol": 0},
        {"sol": 81},
        {"sol": 1.5},
        {"sol": True},
        {"shift_h": 24.1},
        {"shift_h": float("nan")},
        {"length_h": 0.5},
        {"length_h": 13.0},
        {"zone_h": 14.5},
    ],
)
def test_refuses_what_no_shift_is(change):
    with pytest.raises(ValueError):
        e.Setup(**change)


@pytest.mark.parametrize("moment", [0.0, 5e9, float("inf")])
def test_refuses_a_moment_without_leap_seconds(moment):
    with pytest.raises(ValueError):
        e.lander_clock(moment, e.LANDERS["curiosity"])


def test_the_checks_hold():
    found = results("marsday") if len(CASES) == 6 else ()
    assert len(found) == 6
    assert all(r.deviation <= r.tolerance for r in found)


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_carry_these_figures(code):
    words = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    page = json.dumps(json.loads(words)["experiments"]["marsday"], ensure_ascii=False)
    point = "." if code in ("de-CH", "en", "zh") else ","
    for figure in ("36.4", "37.4", "24.2", "2.75", "61.6", "668.6", "137.42", "77.43"):
        assert figure.replace(".", point) in page, figure
    # What is a source's alone: the true Sun's 51 and 40 minutes (NASA's Mars24, as Wikipedia has it).
    # The first 90 sols on Mars time (Space.com's report at CBS News, November 2012; JPL says three months).
    assert all(figure in page for figure in ("51", "40", "90", "2012"))
