"""The falling ruler's engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: 20.0 cm for the 202 ms of 2584 students, 101 and 143 ms for 5
and 10 cm; 4.9 and 19.6 cm after 100 and 200 ms; half a 50-franc note after 118 ms, 84 ms before the students' mean, and after
291 on the Moon; 3.3 cm there; 2.0 m/s and 2.5 ms for a reading 5 mm off; the school ruler's 247 and the metre's 452 ms; the 3.9 cm
of the 17.8 ms a screen and a mouse add; the visitor's five tries; the refusals; the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ruler_drop as rd
from staunlabor.domain.experiments import rulerdrop_fallen_mm, rulerdrop_figures, rulerdrop_outcome, rulerdrop_wait_ms

pytestmark = pytest.mark.unit

PAGE = rd.Drop()
MOON = replace(PAGE, place="moon")
#: Woods and others 2015: the mean with and without the devices, their delay, ms, and the adults.
SCREEN_MS, BARE_MS, DEVICES_MS = 231.0, 213.0, 17.8
#: Eckner and others 2010: with the measuring stick and at the computer, ms.
STICK_MS, COMPUTER_MS = 203.0, 268.0


def test_the_page_starts_where_the_students_mean_lets_a_ruler_fall():
    assert (PAGE.fell_mm, PAGE.note_mm, PAGE.place) == (200.0, 137.0, "earth")
    assert rd.STUDENTS_MS == (202.0, 25.0)
    assert f"{rulerdrop_fallen_mm(202.0) / 10:.1f}" == "20.0"
    # The title's fifth of a second.
    assert abs(rd.STUDENTS_MS[0] - 1000 / 5) < 5


def test_each_centimetre_stands_for_a_time():
    ms = {cm: rulerdrop_figures(replace(PAGE, fell_mm=10.0 * cm)).time_ms for cm in (5, 10, 20, 30)}
    assert {cm: f"{t:.0f}" for cm, t in ms.items()} == {5: "101", 10: "143", 20: "202", 30: "247"}
    assert ms[20] / ms[10] == pytest.approx(math.sqrt(2))
    assert [f"{rulerdrop_fallen_mm(t) / 10:.1f}" for t in (100, 200)] == ["4.9", "19.6"]
    assert rulerdrop_fallen_mm(200) == pytest.approx(4 * rulerdrop_fallen_mm(100))


def test_the_fall_stepped_by_hand_is_the_formula():
    # Ten thousand steps of a falling thing, the speed taken in the middle of each.
    fallen, speed, step = 0.0, 0.0, 0.202 / 10_000
    for _ in range(10_000):
        fallen += (speed + 9.80665 * step / 2) * step
        speed += 9.80665 * step
    assert rulerdrop_fallen_mm(202.0) == pytest.approx(1000 * fallen, rel=1e-9)


def test_a_banknote_is_gone_before_the_students_mean():
    f = rulerdrop_figures(PAGE)
    assert f"{f.note_ms:.0f}" == "118" and not f.caught and not f.early
    assert f"{rd.STUDENTS_MS[0] - f.note_ms:.0f}" == "84"
    # More than three times the spread between people.
    assert rd.STUDENTS_MS[0] - f.note_ms > 3 * rd.STUDENTS_MS[1]
    # Yet a little longer than what the study took for an answer at all.
    assert rd.EARLIEST_MS == 110 < f.note_ms


def test_on_the_moon_the_same_hand_would_get_it():
    f = rulerdrop_figures(MOON)
    assert f.time_ms == rulerdrop_figures(PAGE).time_ms
    assert (f"{f.fallen_mm / 10:.1f}", f"{f.note_ms:.0f}", f.caught) == ("3.3", "291", True)
    assert (rd.GRAVITY["earth"], rd.GRAVITY["moon"]) == (9.80665, 1.622)
    assert [f"{rd.GRAVITY[p]:.2f}" for p in ("earth", "moon")] == ["9.81", "1.62"]
    assert 5.5 < rd.GRAVITY["earth"] / rd.GRAVITY["moon"] < 6.5


def test_a_reading_half_a_centimetre_off_costs_two_and_a_half_milliseconds():
    f = rulerdrop_figures(PAGE)
    assert rd.READING_MM == 5.0
    assert f"{f.speed_m_s:.1f}" == "2.0"
    assert [f"{t:.1f}" for t in (f.time_ms - f.low_ms, f.high_ms - f.time_ms)] == ["2.5", "2.5"]
    assert rd.READING_MM / f.speed_m_s == pytest.approx(2.5, abs=0.05)


def test_the_school_ruler_and_the_metre_end():
    assert f"{rulerdrop_figures(PAGE).ruler_ms:.0f}" == "247"
    assert (rd.RULER_MM, rd.STICK_MM) == (300.0, 1000.0)
    assert f"{1000 * math.sqrt(2 / 9.80665):.0f}" == "452"
    assert rulerdrop_fallen_mm(451) < rd.STICK_MM < rulerdrop_fallen_mm(452)


def test_what_a_screen_and_a_mouse_add_is_four_centimetres():
    assert f"{SCREEN_MS - DEVICES_MS:.0f}" == f"{BARE_MS:.0f}"
    further = rulerdrop_fallen_mm(SCREEN_MS) - rulerdrop_fallen_mm(SCREEN_MS - DEVICES_MS)
    assert f"{further / 10:.1f}" == "3.9"
    assert rd.STUDENTS_MS[0] < STICK_MS < BARE_MS < COMPUTER_MS


@pytest.mark.parametrize("place", ["earth", "moon"])
@pytest.mark.parametrize("note", [100.0, 137.0, 200.0])
def test_the_note_is_caught_just_as_long_as_half_of_it_is_above(note: float, place: str):
    for mm in range(10, 501, 5):
        f = rulerdrop_figures(rd.Drop(float(mm), note, place))
        if abs(f.fallen_mm - note / 2) > 1e-6:
            assert f.caught == (f.fallen_mm < note / 2)
        assert f.low_ms < f.time_ms < f.high_ms
        assert f.early == (f.time_ms < 110)
        assert f.speed_m_s == pytest.approx(2 * f.fallen_mm / f.time_ms)


def test_a_fall_of_exactly_half_the_note_still_catches_it():
    assert rulerdrop_figures(rd.Drop(68.5)).caught
    assert not rulerdrop_figures(rd.Drop(68.6)).caught


def test_the_waits_lie_between_one_and_three_seconds_and_do_not_repeat():
    waits = [rulerdrop_wait_ms(seed, k) for seed in range(2001, 2101) for k in range(5)]
    assert rd.WAIT_MS == (1000.0, 3000.0)
    assert 1000 <= min(waits) < 1050 and 2950 < max(waits) < 3000
    assert sum(waits) / len(waits) == pytest.approx(2000, abs=80)
    assert len(set(waits)) == len(waits)


def test_the_middle_try_counts_and_one_that_fell_through_is_the_slowest():
    assert rd.TRIES == 5
    found = rulerdrop_outcome([240.0, 202.0, 231.0, 198.0, 260.0])
    assert (found.middle_ms, found.best_ms, found.through) == (231.0, 198.0, 0)
    assert found.middle_mm == rulerdrop_fallen_mm(231.0)
    found = rulerdrop_outcome([None, 202.0, None, 198.0, 260.0])
    assert (found.middle_ms, found.best_ms, found.through) == (260.0, 198.0, 2)
    found = rulerdrop_outcome([None, 202.0, None, 198.0, None])
    assert (found.middle_ms, found.middle_mm, found.best_ms, found.through) == (None, None, 198.0, 3)
    assert rulerdrop_outcome([None] * 5) == rd.Outcome(None, None, None, 5)


def test_refuses_what_is_out_of_bounds():
    for fell in (9.9, 500.1, math.nan, math.inf):
        with pytest.raises(ValueError, match="1 to 50 cm"):
            rd.Drop(fell_mm=fell)
    for note in (99.0, 201.0, math.nan):
        with pytest.raises(ValueError, match="10 to 20 cm"):
            rd.Drop(note_mm=note)
    with pytest.raises(ValueError, match="earth or on the moon"):
        rd.Drop(place="mars")
    for ms in (-1.0, math.nan, math.inf):
        with pytest.raises(ValueError, match="naught or more"):
            rulerdrop_fallen_mm(ms)
    for times in ([200.0] * 4, [200.0] * 6, [200.0, 200.0, -1.0, 200.0, 200.0], [math.nan] * 5):
        with pytest.raises(ValueError, match="5 times"):
            rulerdrop_outcome(times)


def test_every_check_holds():
    found = {r.key: r for r in results("rulerdrop")}
    assert list(found) == ["students", "moon", "note", "moon_note", "speed", "whole"]
    assert [k for k, r in found.items() if r.derived] == ["note", "moon_note", "speed", "whole"]
    for key, r in found.items():
        assert r.deviation <= r.tolerance, key
