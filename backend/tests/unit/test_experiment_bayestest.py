"""Positive, and mostly healthy still (``positive_test``): the page's figures, the crowd that shows them, and what the
engine refuses. Every number the page's sentences state is asserted here."""

from __future__ import annotations

import math
from collections import Counter
from dataclasses import replace

import pytest

from staunlabor.domain import checks
from staunlabor.domain.checks.bayestest import CASES
from staunlabor.domain.experiments import positive_test as e

PAGE = e.Setup()


def pct(setup: e.Setup) -> float:
    return 100 * e.figures(setup).alarm_right


def test_the_page_starts_with_three_ill_and_a_test_right_in_99_of_100():
    f = e.figures(PAGE)
    assert e.Setup("illness", 3.0, 99.0, 99.0, 1) == PAGE
    assert (round(f.hits, 2), round(f.false_alarms, 2)) == (2.97, 9.97)
    assert f.all_right == pytest.approx(0.99)
    assert round(pct(PAGE), 1) == 23.0


def test_the_healthy_with_an_alarm_outnumber_all_the_ill():
    assert e.figures(PAGE).false_alarms > PAGE.sick


def test_without_an_alarm_one_is_almost_surely_healthy():
    assert round(100 * e.figures(PAGE).quiet_right, 3) == 99.997
    assert round((e.PEOPLE - PAGE.sick) / e.PEOPLE * 100, 1) == 99.7


def test_the_same_test_is_worth_more_where_the_illness_is_frequent():
    assert round(pct(replace(PAGE, sick=10)), 9) == 50.0
    assert round(pct(replace(PAGE, sick=500)), 1) == 99.0
    worths = [pct(replace(PAGE, sick=s)) for s in (1, 3, 10, 30, 100, 300, 500)]
    assert worths == sorted(worths)


def test_a_second_test_with_mistakes_of_its_own_turns_the_doubt_round():
    f = e.figures(replace(PAGE, tests=2))
    assert round(100 * f.alarm_right, 1) == 96.7
    assert f.missed > e.figures(PAGE).missed, "whoever must be positive twice is missed more easily"


def test_a_spam_filter_is_mostly_right_because_spam_is_frequent():
    assert round(pct(e.MAIL), 1) == 98.8
    assert round(pct(replace(e.MAIL, sick=10)), 1) == 44.5
    assert (e.MAIL.sensitivity_pct, round(100 - e.MAIL.specificity_pct, 2), e.MAIL.sick) == (92.0, 1.16, 500.0)


@pytest.mark.parametrize("sick", [1, 3, 10, 500])
def test_an_alarm_multiplies_the_odds_by_99_from_anywhere(sick: float):
    f = e.figures(replace(PAGE, sick=sick))
    before = sick / (e.PEOPLE - sick)
    assert f.hits / f.false_alarms / before == pytest.approx(99)
    assert f.factor == pytest.approx(99)


def test_three_to_997_becomes_297_to_997():
    f = e.figures(PAGE)
    assert f.hits / f.false_alarms == pytest.approx(297 / 997)


def test_a_test_that_never_alarms_by_mistake_is_always_right_and_has_no_factor():
    f = e.figures(replace(PAGE, specificity_pct=100.0))
    assert (f.alarm_right, f.factor, f.false_alarms) == (1.0, None, 0.0)


def test_the_survey_in_boston_is_the_sources_word_for_word():
    asked = next(c for c in CASES if c.key == "asked")
    quote = asked.sources[0].quote
    for words in ("prevalence is 1/1000", "false positive rate of 5%", "14 of 61", "“95%,” given by 27 of 61"):
        assert words in quote
    assert 24 + 26 + 10 + 1 == 61
    assert round(pct(e.Setup("illness", 1.0, 100.0, 95.0))) == 2


def test_the_crowd_shows_the_means_in_whole_people():
    assert Counter(e.crowd(PAGE)) == {0: 987, 1: 10, 4: 3}
    assert Counter(e.crowd(replace(PAGE, tests=2))) == {0: 987, 1: 10, 5: 3}
    assert Counter(e.crowd(e.MAIL)) == {0: 494, 1: 6, 3: 40, 4: 460}


@pytest.mark.parametrize("sick", [1.0, 2.5, 14.8, 500.0])
@pytest.mark.parametrize("found", [50.0, 77.7, 100.0])
@pytest.mark.parametrize("passed", [80.0, 95.5, 100.0])
@pytest.mark.parametrize("tests", [1, 2])
def test_no_drawn_count_is_more_than_half_a_person_off(sick: float, found: float, passed: float, tests: int):
    setup = e.Setup("illness", sick, found, passed, tests)
    f, people = e.figures(setup), Counter(e.crowd(setup))
    assert sum(people.values()) == e.PEOPLE
    assert abs(sum(people[m] for m in (3, 4, 5)) - sick) <= 0.5
    assert abs(people[3 + tests] - f.hits) <= 0.5 + 1e-9
    assert abs(people[tests] - f.false_alarms) <= 0.5 + 1e-9


def test_one_test_always_draws_an_alarm_and_two_may_draw_none():
    assert Counter(e.crowd(e.Setup("illness", 1.0, 50.0, 100.0, 1)))[4] == 1
    two = e.Setup("illness", 1.0, 50.0, 99.0, 2)
    people = Counter(e.crowd(two))
    assert people[2] + people[5] == 0
    assert e.figures(two).hits + e.figures(two).false_alarms < 1


def test_the_crowd_is_shuffled_and_the_same_each_time():
    people = e.crowd(replace(PAGE, sick=500))
    assert people == e.crowd(replace(PAGE, sick=500))
    first = sum(mark >= 3 for mark in people[:500])
    assert 200 < first < 300, "the ill are spread over the picture"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"kind": "weather"}, "one of illness, mail"),
        ({"sick": 0.5}, "from 1 to 500"),
        ({"sick": math.nan}, "from 1 to 500"),
        ({"sensitivity_pct": 49.0}, "sensitivity must be from 50 to 100"),
        ({"specificity_pct": 101.0}, "specificity must be from 80 to 100"),
        ({"tests": 3}, "one test or two"),
        ({"kind": "mail", "tests": 2}, "mail is filtered once"),
    ],
)
def test_it_refuses_what_is_out_of_bounds(change: dict[str, object], says: str):
    with pytest.raises(ValueError, match=says):
        e.figures(replace(PAGE, **change))
    with pytest.raises(ValueError, match=says):
        e.crowd(replace(PAGE, **change))


def test_the_checks_hold():
    found = {r.key: r for r in checks.results("bayestest")}
    assert set(found) == {"asked", "rare", "even", "quiet", "twice", "spam"}
    assert round(found["asked"].measured, 2) == 1.96
    assert round(found["twice"].measured, 2) == 96.72
    assert round(found["spam"].measured, 2) == 98.75
    assert round(found["quiet"].measured, 2) == 99.45
