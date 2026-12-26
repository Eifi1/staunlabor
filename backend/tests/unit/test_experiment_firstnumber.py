"""The first number pulls: the engine against the figures its page states.

Every figure in the page's sentences is asserted here: 1974's two groups, 36 % and 34; the students' 21.4, 24.5 and 18.4 and what
share of the way each distance moved them; the die that moved nobody's price; the four true values; the first round's wheel; what a
hundred and a thousand invented people show.
"""

from __future__ import annotations

import statistics
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import FIRSTNUMBER_TRUTHS as TRUTHS
from staunlabor.domain.experiments import anchoring as e
from staunlabor.domain.experiments import firstnumber_groups as groups
from staunlabor.domain.experiments import firstnumber_measured as measured
from staunlabor.domain.experiments import firstnumber_own_pull as own_pull
from staunlabor.domain.experiments import firstnumber_wheel as wheel

pytestmark = pytest.mark.unit

PAGE = e.Setup()


def test_the_wheel_of_1974_pulled_by_36_per_cent_and_leads_back_to_34():
    low, high, median_low, median_high = e.WHEEL
    assert (low, high, median_low, median_high) == (10, 65, 25, 45)
    assert (high - low, median_high - median_low) == (55, 20)
    pull = e.index(*e.WHEEL)
    own = e.unprompted(*e.WHEEL)
    assert own is not None
    assert (round(100 * pull), round(own)) == (36, 34) == (round(PAGE.pull_pct), e.OWN_MIDDLE)
    assert e.answer(own, low, pull) == pytest.approx(median_low)
    assert e.answer(own, high, pull) == pytest.approx(median_high)


def test_the_true_values_are_what_the_counts_give():
    counted = {
        "africa": round(100 * 54 / 193),
        "forest": 32,
        "bones": round(100 * (2 * 27 + 2 * 26) / 206),
        "north": round(67.3),
    }
    assert counted == TRUTHS


def test_the_students_moved_by_a_fifth_and_further_upwards():
    both, above, below = (measured(side) for side in e.SIDES)
    assert e.STUDENTS == 236
    assert sum(len(changes) for _, changes in e.CHANGES) == 24
    assert (round(both.mean, 1), round(above.mean), round(below.mean)) == (21.4, 24, 18)
    assert [round(100 * step.share) for step in above.steps] == [54, 53, 52, 42]
    assert [round(100 * step.share) for step in below.steps] == [33, 41, 42, 29]
    assert both.steps == below.steps + above.steps
    # From 60 to 80 per cent away the change hardly grows.
    assert above.steps[3].change - above.steps[2].change < 3
    assert abs(below.steps[0].change) - abs(below.steps[1].change) < 3


def test_the_die_moved_a_price_by_less_than_its_own_uncertainty():
    people, slope, error = e.DIE
    assert people == 316
    assert round(100 * slope) == 2
    assert slope < error


def test_every_number_from_0_to_100_comes_up_about_as_often():
    stops = [wheel(seed, question) for seed in range(5050) for question in range(4)]
    counts = [stops.count(number) for number in range(101)]
    assert len(stops) == 20_200 and sum(counts) == 20_200
    assert min(counts) > 140 and max(counts) < 260
    assert [wheel(PAGE.seed, question) for question in range(4)] == [30, 38, 3, 88]


def test_a_readers_pull_is_the_share_of_the_way():
    assert own_pull([(40, 80, 50)]) == pytest.approx(0.25)
    assert own_pull([(40, 80, 40), (20, 90, 20)]) == 0
    assert own_pull([(40, 80, 80), (60, 10, 10)]) == pytest.approx(1)
    assert own_pull([(40, 80, 30)]) == pytest.approx(-0.25)
    assert own_pull([(40, 20, 0)]) == pytest.approx(2)
    # A number next to the estimate counts for little: 5 points of 1 are five times the way there, and hardly move the whole.
    assert own_pull([(40, 41, 45), (20, 80, 20)]) == pytest.approx(5 / 3601)
    # A number that was the estimate says nothing.
    assert own_pull([(30, 30, 50)]) is None
    assert own_pull([(30, 30, 50), (40, 80, 60)]) == pytest.approx(0.5)


def test_a_hundred_people_a_group_show_the_pull_roughly_and_many_draws_exactly():
    shown = groups(PAGE)
    assert (round(shown.low.median), round(shown.high.median), round(100 * shown.index)) == (23, 45, 40)
    for people, spread in ((10, 0.10), (100, 0.03), (500, 0.013)):
        found = [groups(replace(PAGE, seed=seed, people=people)).index for seed in range(300)]
        assert statistics.mean(found) == pytest.approx(0.36, abs=0.01)
        assert statistics.stdev(found) == pytest.approx(spread, rel=0.15)


def test_everybody_is_counted_once_and_stays_when_others_come():
    for people in (10, 11, 100, 499, 500):
        shown = groups(replace(PAGE, people=people))
        assert sum(shown.low.bars) == sum(shown.high.bars) == people
        assert len(shown.low.bars) == e.BINS
    fewer, more = (groups(replace(PAGE, people=people)) for people in (100, 101))
    assert sum(abs(a - b) for a, b in zip(fewer.low.bars, more.low.bars, strict=True)) == 1


def test_without_a_pull_the_numbers_do_nothing_and_a_strong_one_gathers_everybody():
    free, held = (groups(replace(PAGE, people=500, pull_pct=pull)) for pull in (0.0, 90.0))
    assert abs(free.index) < 0.03
    assert held.index == pytest.approx(0.9, abs=0.005)
    assert held.low.median < 13 and held.high.median > 61
    assert groups(replace(PAGE, low=40, high=60, pull_pct=36.0, people=500)).unprompted is not None


def test_a_line_that_misses_the_scale_leads_back_to_nothing():
    assert e.unprompted(40, 60, 30, 55) is None
    assert e.unprompted(40, 60, 90, 95) is None


def test_every_check_agrees_with_its_source():
    found = results("firstnumber")
    assert [result.key for result in found] == ["wheel", "own", "half", "students", "above", "people"]
    for result in found:
        assert result.deviation <= result.tolerance, result.key


def test_what_the_page_cannot_ask_is_refused():
    for change in ({"low": -1}, {"low": 41}, {"high": 59}, {"high": 101}):
        with pytest.raises(ValueError, match="a low number of 0 to 40"):
            groups(replace(PAGE, **change))
    for pull in (-1.0, 91.0, float("nan")):
        with pytest.raises(ValueError, match="a pull of 0 to 90"):
            groups(replace(PAGE, pull_pct=pull))
    for people in (9, 501, 20.5):
        with pytest.raises(ValueError, match="10 to 500 people"):
            groups(replace(PAGE, people=people))
    with pytest.raises(ValueError, match="estimates and numbers of 0 to 100"):
        own_pull([(40, 101, 50)])
    with pytest.raises(ValueError, match="a side of both, above, below"):
        measured("left")
