"""The engine of why one gets tired against what its page states.

Every figure in the page's catalogue sentences is asserted here: the usual night, 22:57
to 7:00, 8.06 hours; the pressure of 62, 90 and 97 % after 16, 40 and 64 hours awake; the
clock's lowest and highest hour, 4:36 and 12:36; the night without sleep, 18 points above
the threshold at 5:41, 3 at 11:46, 28 at 23:00, and the numbers of 5:00 and 12:00; the
nap at 15:00, the night shifts, the flights over six zones either way; the day of 22.53
hours without a clock; the sleep of 4.2, 11.0 and 8.6 hours after 24, 36 and 40 hours
awake and the 0.6 hours the model is off six men in Stockholm; what the model gets wrong,
an afternoon ever sleepier and Randy Gardner's 14 hours; the closed forms against small
Runge–Kutta steps; the third harmonic as Skeldon and others print it; the refusals; and
the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import sleep_figures
from staunlabor.domain.experiments import sleep_two_process as sleep

pytestmark = pytest.mark.unit

PAGE = sleep.Sleeper()
USUAL = replace(PAGE, what="usual")

#: Six men's sleepiness in a night without sleep, by the hour, "extremely alert" = 1 to "extremely
#: sleepy" = 13: read off the broken curve of Åkerstedt and Gillberg 1981, Fig. 7, by this site.
RATED_FROM, RATED_TO = 1, 13
RATED = {"early morning": 10.8, "towards noon": 6.5}
#: Randy Gardner in January 1964: hours awake, and hours slept then, by his own words "just over 14".
GARDNER_AWAKE_H, GARDNER_SLEPT_H = 264, 14


def _clock(hour: float) -> str:
    """The hour as the page writes it, to the nearest minute."""
    minutes = round((hour % 24) * 60) % 1440
    return f"{minutes // 60}:{minutes % 60:02d}"


def _points(sleeper: sleep.Sleeper, hour: float) -> tuple[str, str, str]:
    """Pressure, threshold and the points between them, as the page rounds them."""
    s = sleep.pressure(sleeper, sleep.week(sleeper), hour)
    h = sleep.upper(sleeper, hour)
    return f"{100 * s:.0f}", f"{100 * h:.0f}", f"{100 * (s - h):.0f}"


def _nights(sleeper: sleep.Sleeper) -> list[tuple[str, str, float]]:
    """The sleeps from noon of day 1 on: from, to, and how long."""
    return [
        (_clock(x.start), _clock(x.end), x.end - x.start) for x in sleep.week(sleeper) if x.asleep and x.start >= 30
    ]


def test_the_usual_night_runs_from_22_57_to_7_00():
    f = sleep_figures(USUAL)
    assert (_clock(f.usual_bed), _clock(f.usual_wake)) == ("22:57", "7:00")
    assert f"{f.usual_h:.2f}" == "8.06" and f"{f.usual_h:.1f}" == "8.1"
    beds = [x.start % 24 for x in sleep.week(USUAL) if x.asleep and x.start > 0]
    assert max(beds) - min(beds) < 1e-9
    assert f.sleepiest == pytest.approx(0, abs=2e-2)


def test_the_page_starts_from_the_numbers_of_1984():
    assert (PAGE.rise_h, PAGE.fall_h, PAGE.swing) == (18.18, 4.2, 0.12)
    assert (sleep.UPPER, sleep.LOWER, sleep.PHASE_H) == (0.67, 0.17, 8.6)
    # Not quite two thirds of the way up, a good third left of the way down.
    assert f"{sleep.pressure_after(PAGE, 0, 18.18, False):.3f}" == "0.632"
    assert f"{sleep.pressure_after(PAGE, 1, 4.2, True):.3f}" == "0.368"


def test_the_pressure_nears_its_limit_and_a_second_night_adds_hardly_any_sleep():
    morning = next(x for x in sleep.week(USUAL) if not x.asleep and x.start >= 24)
    after = [sleep.pressure_after(PAGE, morning.s, h, False) for h in (16, 40, 64)]
    assert [f"{100 * s:.0f}" for s in after] == ["62", "90", "97"]
    one, two = (sleep.displaced(PAGE, h) for h in (40, 64))
    assert (f"{one:.1f}", f"{two:.1f}") == ("8.6", "8.7")


def test_the_clock_rises_in_eight_hours_and_falls_in_sixteen():
    hours = [i / 1000 for i in range(24_000)]
    low, high = min(hours, key=sleep.clock), max(hours, key=sleep.clock)
    assert (_clock(low), _clock(high)) == ("4:36", "12:36")
    assert f"{high - low:.0f}" == "8"
    assert 0.9 < sleep.clock(high) < 1.1 and sleep.clock(low) == pytest.approx(-sleep.clock(high))
    assert f"{100 * sleep.upper(PAGE, low):.0f}" == "55"


def test_one_is_more_awake_at_noon_than_at_five_after_a_night_without_sleep():
    assert _points(PAGE, 53) == ("73", "55", "18")
    assert _points(PAGE, 60) == ("82", "79", "3")
    assert _points(PAGE, 71)[2] == "28"
    stretches = sleep.week(PAGE)
    woke = next(x.start for x in stretches if not x.asleep and x.start >= 24)
    assert f"{53 - woke:.0f}" == "22"
    minutes = [48 + i / 60 for i in range(18 * 60)]
    over = [sleep.sleepiness(PAGE, stretches, t) for t in minutes]
    most = max(range(12 * 60), key=over.__getitem__)
    least = min(range(most, len(minutes)), key=over.__getitem__)
    assert (_clock(minutes[most]), f"{100 * over[most]:.0f}") == ("5:41", "18")
    assert (_clock(minutes[least]), f"{100 * over[least]:.0f}") == ("11:46", "3")
    # The men in Stockholm felt it the same way round: almost 11 of 13, then about 6½.
    assert RATED_FROM < RATED["towards noon"] < RATED["early morning"] < RATED_TO
    assert f"{RATED['early morning']:.0f}" == "11" and RATED["towards noon"] == 6.5
    # The pressure itself never falls in all these hours.
    pressures = [sleep.pressure(PAGE, stretches, t) for t in minutes]
    assert pressures == sorted(pressures)


def test_after_the_lost_night_one_sleeps_half_an_hour_more():
    f = sleep_figures(PAGE)
    assert (_clock(f.next_bed), _clock(f.next_bed + f.next_h)) == ("23:00", "7:35")
    assert f"{f.next_h - f.usual_h:.1f}" == "0.5"


def test_a_nap_puts_off_the_night():
    nap = replace(PAGE, what="nap", nap_at=15.0, nap_h=1.0)
    f = sleep_figures(nap)
    assert _clock(f.next_bed) == "0:49"
    assert f.next_h < f.usual_h
    asleep = [x for x in sleep.week(nap) if x.asleep and 30 < x.start < 45]
    assert [(x.start, x.end) for x in asleep] == [(39.0, 40.0)]


def test_nobody_naps_before_half_past_eleven():
    # The pressure is under the lower threshold still: the week stays as it was.
    beds = [x.start for x in sleep.week(USUAL) if x.asleep]
    early = sleep.week(replace(PAGE, what="nap", nap_at=11.0))
    assert [x.start for x in early if x.asleep] == pytest.approx(beds, abs=1e-6)
    later = sleep.week(replace(PAGE, what="nap", nap_at=11.5))
    assert any(x.start == 35.5 for x in later if x.asleep)


def test_a_night_shift_leaves_four_and_a_half_hours():
    shifts = replace(PAGE, what="shift")
    first = _nights(shifts)[0]
    assert first[0] == "6:00" and f"{first[2]:.1f}" == "4.5"
    f = sleep_figures(shifts)
    assert f"{f.slept_a_day:.1f}" == "6.0"
    assert f"{f.next_h:.2f}" == "4.45" and f"{f.usual_h - f.next_h:.1f}" == "3.6"
    assert all(
        x.end <= 24 * d + 22 or x.start >= 24 * d + 30 for d in range(1, 5) for x in sleep.week(shifts) if x.asleep
    )
    # An hour earlier or later to bed makes some 0.3 hours.
    by_bed = [sleep.displaced(PAGE, h) for h in (22, 23, 24)]
    steps = [a - b for a, b in itertools.pairwise(by_bed)]
    assert all(0.2 < x < 0.4 for x in steps)


def test_a_flight_east_shifts_the_night_late_and_one_west_early():
    east = _nights(replace(PAGE, what="flight", zones=6.0))
    assert east[0][:2] == ("1:44", "11:20")
    west = _nights(replace(PAGE, what="flight", zones=-6.0))
    assert west[0][:2] == ("20:29", "2:32")
    assert sleep.lag(replace(PAGE, what="flight"), 36) == 6
    assert sleep.lag(replace(PAGE, what="flight"), 84) == 4
    assert sleep.lag(replace(PAGE, what="flight", zones=-1.0), 100) == 0


def test_a_life_without_a_clock_has_days_of_22_and_a_half_hours():
    beds = [x for x in sleep.week(replace(USUAL, swing=0.0)) if x.start > 0][:3]
    lengths = {x.asleep: x.end - x.start for x in beds}
    assert f"{lengths[False]:.2f}" == "16.77" and f"{lengths[True]:.2f}" == "5.76"
    assert f"{lengths[False] + lengths[True]:.2f}" == "22.53"


def test_the_length_of_sleep_follows_the_hour_of_going_to_bed():
    lengths = {h: sleep.displaced(PAGE, h) for h, _ in sleep.MEASURED}
    assert f"{lengths[24]:.1f}" == "4.2" and f"{lengths[36]:.2f}" == "11.05" and f"{lengths[40]:.1f}" == "8.6"
    assert f"{lengths[24] / lengths[16]:.2f}" == "0.52"
    assert f"{sleep.misses(PAGE):.1f}" == "0.6"
    # The measurements themselves: shortest at 7:00, longest at 19:00.
    measured = dict(sleep.MEASURED)
    assert min(measured, key=measured.get) == 24 and max(measured, key=measured.get) == 36


def test_what_the_model_gets_wrong_is_as_the_page_says():
    # Sleepier all afternoon and evening, without the afternoon's low point.
    stretches = sleep.week(USUAL)
    hours = [48 + 13 + i / 10 for i in range(99)]
    over = [sleep.sleepiness(USUAL, stretches, t) for t in hours]
    assert over == sorted(over)
    # Randy Gardner, with the pressure at its very limit: he slept far longer than the model lets him.
    assert 1 - math.exp(-GARDNER_AWAKE_H / PAGE.rise_h) > 0.999999
    for bed in (5.0, 6.0, 7.0):
        woken = sleep._meets(USUAL, 240 + bed, 1.0, True, 400.0)
        assert 5 < woken - 240 - bed < 5.7 < GARDNER_SLEPT_H


def test_the_third_harmonic_as_printed_by_skeldon_wakes_one_five_minutes_earlier(monkeypatch):
    as_read = sleep_figures(USUAL).usual_wake
    monkeypatch.setattr(sleep, "SHARES", (0.97, 0.22, 0.007, 0.03, 0.001))
    assert 4 < 60 * (as_read - sleep_figures(USUAL).usual_wake) < 5


def test_the_slower_sleeper_goes_to_bed_later():
    assert sleep_figures(replace(USUAL, rise_h=24.0)).usual_bed < 2
    assert sleep_figures(replace(USUAL, rise_h=14.0)).usual_bed > 20
    long, short = (sleep_figures(replace(USUAL, fall_h=x)).usual_h for x in (6.0, 3.0))
    assert long > short


def test_the_closed_forms_are_the_differential_equation_s():
    def rate(s: float, asleep: bool) -> float:
        return -s / PAGE.fall_h if asleep else (1 - s) / PAGE.rise_h

    for x in sleep.week(PAGE):
        s, n = x.s, 400
        dt = (x.end - x.start) / n
        for _ in range(n):
            k1 = rate(s, x.asleep)
            k2 = rate(s + dt * k1 / 2, x.asleep)
            k3 = rate(s + dt * k2 / 2, x.asleep)
            k4 = rate(s + dt * k3, x.asleep)
            s += dt * (k1 + 2 * k2 + 2 * k3 + k4) / 6
        assert s == pytest.approx(sleep.pressure_after(PAGE, x.s, x.end - x.start, x.asleep), abs=1e-9)


@pytest.mark.parametrize("what", sleep.DISTURBANCES)
def test_every_week_is_whole_and_turns_only_at_a_threshold_or_a_disturbance(what: str):
    sleeper = replace(PAGE, what=what)
    stretches = sleep.week(sleeper)
    assert stretches[0].start == 0 and stretches[-1].end == 168
    for a, b in itertools.pairwise(stretches):
        assert a.end == b.start and a.asleep != b.asleep
        assert b.s == pytest.approx(sleep.pressure_after(sleeper, a.s, a.end - a.start, a.asleep))
        if what in ("usual", "flight"):
            mark = sleep.lower if a.asleep else sleep.upper
            assert b.s == pytest.approx(mark(sleeper, b.start), abs=1e-9) or b.start == sleep.LANDING_H


def test_the_engine_refuses_what_no_sleeper_can_be():
    for bad, words in (
        ({"rise_h": 9.0}, "climbs with a time constant"),
        ({"fall_h": math.nan}, "falls with a time constant"),
        ({"swing": 0.3}, r"by 0 to 0\.25"),
        ({"what": "party"}, "one of usual, awake"),
        ({"awake_h": 91.0}, "kept awake for 0 to 90"),
        ({"nap_at": 7.0}, "a nap begins"),
        ({"nap_h": 4.0}, "a nap begins"),
        ({"nights": 2.5}, "one to five night shifts"),
        ({"zones": 13.0}, "at most twelve"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **bad)
    with pytest.raises(ValueError, match="kept awake for 0 to 90"):
        sleep.displaced(PAGE, 91.0)
    with pytest.raises(ValueError, match="followed from hour 0 to 168"):
        sleep.pressure(PAGE, sleep.week(PAGE), 169.0)


def test_the_six_checks_hold():
    found = results("sleep")
    assert [r.key for r in found] == ["sleepiest", "morning", "evening", "engineers", "clockless", "usual"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("sleep")}
    off = {key: f"{100 * r.deviation:.1f}" for key, r in found.items()}
    assert f"{found['sleepiest'].measured:.1f}" == "5.7" and f"{100 * found['sleepiest'].deviation:.0f}" == "5"
    assert _clock(found["sleepiest"].setting["hour"]) == "5:42"
    assert off["morning"] == "4.9" and f"{found['morning'].measured:.2f}" == "0.52"
    assert (f"{sleep.displaced(PAGE, 24):.1f}", f"{sleep.displaced(PAGE, 16):.1f}") == ("4.2", "8.0")
    assert _clock(found["morning"].setting["hour"]) == _clock(7 + sleep.displaced(PAGE, 24)) == "11:12"
    assert off["evening"] == "1.4" and f"{found['evening'].expected:.1f}" == "11.2"
    assert f"{100 * 40 / 672:.0f}" == "6"
    # Shown shortly before waking, and still asleep.
    kept = replace(PAGE, awake_h=36.0)
    x = sleep._stretch_at(sleep.week(kept), 78.0)
    assert x.asleep and 0 < x.end - 78 < 0.2
    assert off["engineers"] == "9.3" and f"{found['engineers'].measured:.1f}" == "3.6"
    assert f"{found['clockless'].expected:.2f}" == "22.53"
    assert f"{found['usual'].expected:.2f}" == "8.06"
