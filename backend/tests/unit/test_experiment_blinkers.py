"""Two indicators in step: the engine against the arithmetic its page states.

Every figure in the page's catalogue sentences is asserted here: 83 and 75 flashes a minute, 80 ms a flash, 7.2 s, ten flashes
against nine; 99 s for periods a hundredth of a second apart; Jupiter's 398.9 days by the same formula; the caliper's tenths;
the meetings against a count flash by flash; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import blinkers_figures, blinkers_moment
from staunlabor.domain.experiments import vernier_beat as e

pytestmark = pytest.mark.unit

PAGE = e.Pair()


def test_the_page_opens_with_ten_flashes_against_nine():
    f = blinkers_figures(PAGE)
    assert (PAGE.first_s, PAGE.second_s, PAGE.late_s) == (0.72, 0.8, 0.0)
    assert f"{f.first_per_min:.0f} {f.second_per_min:.0f} {f.gain_ms:.0f}" == "83 75 80"
    assert f.meet_s == pytest.approx(7.2)
    assert (f.first_flashes, f.second_flashes) == (pytest.approx(10), pytest.approx(9))
    assert f.meetings_s == pytest.approx([7.2 * k for k in range(9)])


def test_the_rates_are_the_regulation_s():
    assert (60 / e.PERIOD_S[1], 60 / e.PERIOD_S[0]) == (90 - 30, 90 + 30)
    assert e.LIT == 0.5
    # Each lamp at most twice a second; by turns both together four times.
    assert 1 / e.PERIOD_S[0] == 2
    quick = e.Pair(0.5, 0.5, 0.25)
    first, second = zip(
        *[(m.first_lit, m.second_lit) for m in (blinkers_moment(quick, k / 8) for k in range(8))], strict=True
    )
    assert first == (True, True, False, False) * 2 and second == (False, False, True, True) * 2


def test_the_closer_the_periods_the_longer_they_take():
    near = blinkers_figures(replace(PAGE, first_s=0.99, second_s=1.0))
    assert near.meet_s == pytest.approx(99) and near.meetings_s == (0.0,)
    assert blinkers_figures(replace(PAGE, first_s=0.79)).meet_s == pytest.approx(63.2)
    # Half the difference, about twice the time.
    assert blinkers_figures(replace(PAGE, first_s=0.76)).meet_s == pytest.approx(15.2)
    same = blinkers_figures(replace(PAGE, first_s=0.8, late_s=0.2))
    assert (same.meet_s, same.first_flashes, same.second_flashes, same.meetings_s) == (None, None, None, ())
    apart = {round(blinkers_moment(replace(PAGE, first_s=0.8, late_s=0.2), t / 7).apart, 9) for t in range(420)}
    assert apart == {0.25}


@pytest.mark.parametrize(
    "pair",
    [
        PAGE,
        replace(PAGE, late_s=0.16),
        replace(PAGE, late_s=1.0),
        e.Pair(0.8, 0.72, 0.3),
        e.Pair(0.5, 1.0, 1.0),
        e.Pair(1.0, 0.5, 0.0),
        e.Pair(0.63, 0.91, 0.77),
        e.Pair(0.99, 1.0, 0.2),
    ],
)
def test_the_two_are_in_step_at_every_meeting_and_nowhere_else(pair: e.Pair):
    f = blinkers_figures(pair)
    for at in f.meetings_s:
        assert blinkers_moment(pair, min(at, 60.0)).apart == pytest.approx(0, abs=1e-8)
    for one, two in zip(f.meetings_s, f.meetings_s[1:], strict=False):
        assert two - one == pytest.approx(f.meet_s)
        assert blinkers_moment(pair, (one + two) / 2).apart == pytest.approx(0.5)
        assert blinkers_moment(pair, one + 0.3 * (two - one)).parting
        assert not blinkers_moment(pair, one + 0.7 * (two - one)).parting
    # Seen in steps of 1/200 s, the times nearest to in step lie at the meetings, and there are as many of them.
    apart = [blinkers_moment(pair, k / 200).apart for k in range(12_001)]
    lows = [k / 200 for k in range(1, 12_000) if apart[k] < 0.02 and apart[k - 1] > apart[k] <= apart[k + 1]]
    inner = [m for m in f.meetings_s if 0.01 < m < 59.99]
    assert len(lows) == len(inner)
    assert all(abs(low - m) < 0.006 for low, m in zip(lows, inner, strict=True))


def test_a_lamp_is_lit_for_the_first_half_of_its_round():
    late = replace(PAGE, late_s=0.16)
    assert blinkers_moment(PAGE, 0.0) == e.Moment(True, True, 0.0, True)
    assert not blinkers_moment(PAGE, 0.37).first_lit and blinkers_moment(PAGE, 0.37).second_lit
    assert not blinkers_moment(late, 0.15).second_lit and blinkers_moment(late, 0.16).second_lit
    # At the page's meeting both lamps have just come on, however the last bit falls.
    met = blinkers_moment(PAGE, blinkers_figures(PAGE).meetings_s[1])
    assert met.first_lit and met.second_lit
    # Half-way they take turns: never both, but for the moment of change, and never neither.
    around = [blinkers_moment(PAGE, 3.6 + k / 1000) for k in (1, 100, 200, 300)]
    assert all(m.first_lit != m.second_lit for m in around)


def test_the_same_formula_brings_jupiter_opposite_the_sun_every_399_days():
    """NASA's Jupiter fact sheet: sidereal periods 4,332.589 and 365.256 days, synodic period 398.88 days."""
    days = 1 / (1 / 365.256 - 1 / 4332.589)
    assert days == pytest.approx(398.88, abs=0.005)


def test_the_slide_s_mark_that_meets_the_rule_reads_the_tenths():
    for tenths in range(31):
        read = e.vernier(tenths / 10)
        assert read.mark == tenths % 10
        assert read.read_mm == pytest.approx(tenths / 10) and read.miss_mm == pytest.approx(0, abs=1e-9)
    for hundredths in range(301):
        length = hundredths / 100
        read = e.vernier(length)
        misses = [abs(x - round(x)) for x in (length + n * 0.9 for n in range(11))]
        assert read.miss_mm == pytest.approx(min(misses), abs=1e-9)
        assert abs(read.read_mm - length) <= 0.05 + 1e-9
    # 2.3 mm: mark 3 stands at 5 mm, a tenth more moves the meeting on by 0.9 mm along the slide.
    place = 2.3 + 3 * e.SLIDE_MM
    assert e.vernier(2.3).mark == 3 and place == pytest.approx(5)
    assert e.vernier(2.97) == e.Reading(10, pytest.approx(0.03), 3.0)


def test_the_engine_refuses_what_no_exhibit_can_be():
    for change, words in (
        ({"first_s": 0.49}, r"every 0\.5 to 1 s"),
        ({"second_s": 1.01}, r"every 0\.5 to 1 s"),
        ({"second_s": math.nan}, r"every 0\.5 to 1 s"),
        ({"late_s": -0.1}, "0 to 1 s later"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    for at in (-0.1, 60.1, math.nan):
        with pytest.raises(ValueError, match="0 to 60 s"):
            blinkers_moment(PAGE, at)
    for length in (-0.1, 3.1, math.inf):
        with pytest.raises(ValueError, match="0 to 3 mm"):
            e.vernier(length)


def test_the_five_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("blinkers")}
    assert list(found) == ["beat", "ten", "half", "ends", "late"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, True, True, True]
    assert [f"{r.expected:.2f}" for r in found.values()] == ["7.20", "10.00", "0.50", "1.00", "5.76"]
    assert found["late"].setting["late_s"] == 0.16 and found["half"].setting["at_s"] == 3.6
    assert found["ends"].setting["first_s"] == 0.5 and found["ends"].setting["second_s"] == 1.0
