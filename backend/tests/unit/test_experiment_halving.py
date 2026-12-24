"""A million in twenty questions: the cut and what an answer leaves; every number found
by its own answers; the most and the mean against a search for each number; no way of
asking beats the answerer who dodges; one lie against the published values; the refusals;
the checks and the figures the page's words name."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import binary_search as e

MILLION = 1_000_000
BILLION = 1_000_000_000
#: Wikipedia, "World population" (read on 2026-12-23): "approximately 8.3 billion".
PEOPLE = 8_300_000_000
#: Osthus and Watkinson, p. 1: the questions against one lie for n = 2 to 17.
ONE_LIE = (3, 5, 5, 6, 6, 6, 6, *[7] * 8, 8)


def _found(numbers: int, share: int, number: int) -> list[bool]:
    """The answers to somebody who thought of ``number``, until it alone is left."""
    span, answers = e.Span(1, numbers), []
    while span.size > 1:
        cut = e.middle(span, share)
        answers.append(number > cut)
        span = e.answered(span, cut, answers[-1])
    assert span == e.Span(number, number)
    return answers


# ── one question ─────────────────────────────────────────────────────────────


def test_the_page_opens_with_a_million_and_halves() -> None:
    assert e.Task() == e.Task(numbers=MILLION, share=50)
    whole = e.Span(1, MILLION)
    assert e.middle(whole) == 500_000
    assert e.answered(whole, 500_000, True) == e.Span(500_001, MILLION)
    assert e.answered(whole, 500_000, False) == e.Span(1, 500_000)


def test_the_lower_part_gets_its_share_rounded_down_but_one_number_at_least() -> None:
    assert e.middle(e.Span(11, 20), 25) == 12
    assert e.middle(e.Span(11, 13), 5) == 11
    assert [e.middle(e.Span(1, size)) for size in range(2, 8)] == [1, 1, 2, 2, 3, 3]


def test_after_ten_halvings_at_most_977_of_a_million_are_left() -> None:
    left = {MILLION}
    for _ in range(10):
        left = {part for size in left for part in (size // 2, size - size // 2)}
    assert max(left) == 977


# ── the whole search ─────────────────────────────────────────────────────────


@pytest.mark.parametrize("share", [5, 25, 33, 50])
@pytest.mark.parametrize("numbers", [2, 3, 16, 37, 300])
def test_the_most_and_the_mean_are_those_of_a_search_for_each_number(numbers: int, share: int) -> None:
    ways = [_found(numbers, share, number) for number in range(1, numbers + 1)]
    # Each number has answers of its own: no two are found by the same ones.
    assert len({tuple(way) for way in ways}) == numbers
    lengths = [len(way) for way in ways]
    assert e.effort(numbers, share) == e.Effort(max(lengths), sum(lengths) / numbers)


def test_halving_takes_the_fewest_questions_there_can_be() -> None:
    # The fewest that are sure, over every place to cut, against the answer that is worst.
    best = {1: 0}
    for numbers in range(2, 200):
        best[numbers] = 1 + min(max(best[low], best[numbers - low]) for low in range(1, numbers))
        assert best[numbers] == e.least(numbers) == e.effort(numbers).most == math.ceil(math.log2(numbers))


def test_twenty_questions_tell_a_million_apart_and_nineteen_do_not() -> None:
    assert e.effort(MILLION).most == e.least(MILLION) == 20
    assert (2**19, 2**20) == (524_288, 1_048_576) and 2**19 < MILLION < 2**20
    assert (e.least(2**20), e.least(2**20 + 1)) == (20, 21)
    assert round(math.log2(MILLION), 2) == 19.93


def test_a_thousand_times_as_many_numbers_cost_ten_questions_more() -> None:
    assert [e.least(n) for n in (16, 1000, MILLION, BILLION, 10 * BILLION)] == [4, 10, 20, 30, 34]
    assert all(e.least(1000 * n) - e.least(n) <= 10 and e.least(2 * n) == e.least(n) + 1 for n in range(2, 3000))
    assert (2**29, 2**30) == (536_870_912, 1_073_741_824) and 2**29 < BILLION < 2**30
    assert e.least(PEOPLE) == 33 and 2**33 == 8_589_934_592


def test_the_mean_is_19_95_since_48576_numbers_are_found_after_nineteen() -> None:
    assert 2**20 - MILLION == 48_576
    assert e.effort(MILLION).average == pytest.approx(20 - 48_576 / MILLION, abs=1e-12)
    assert round(e.effort(MILLION).average, 2) == 19.95


def test_a_look_that_also_sees_that_it_is_the_one_saves_about_one() -> None:
    # Wikipedia, "Binary search", §Performance: the mean of a search for an entry of the list.
    whole = math.floor(math.log2(MILLION))
    hit = whole + 1 - (2 ** (whole + 1) - whole - 2) / MILLION
    assert e.effort(MILLION).average - hit == pytest.approx(1, abs=1e-4)


def test_a_third_costs_two_questions_more_a_quarter_almost_five() -> None:
    half = e.effort(MILLION).average
    assert e.effort(MILLION, 33).average - half == pytest.approx(2.23, abs=0.005)
    assert e.effort(MILLION, 25).average - half == pytest.approx(4.86, abs=0.005)
    assert round(e.effort(MILLION, 25).average, 1) == 24.8
    assert round(e.effort(MILLION, 10).average, 1) == 42.2 and e.effort(MILLION, 25).most == 48
    bits = -0.25 * math.log2(0.25) - 0.75 * math.log2(0.75)
    assert round(bits, 2) == 0.81 and round(math.log2(MILLION) / bits, 1) == 24.6


def test_halving_a_power_of_two_spells_the_number_less_one_in_binary() -> None:
    for number in range(1, 17):
        assert "".join(str(int(a)) for a in _found(16, 50, number)) == format(number - 1, "04b")


def test_looking_one_after_another_takes_almost_six_days_at_one_a_second() -> None:
    assert e.one_by_one(MILLION) == 500_000.5
    assert 5.7 < e.one_by_one(MILLION) / 86_400 < 5.8


def test_putting_a_million_names_in_order_pays_from_some_forty_searches_on() -> None:
    comparisons = math.lgamma(MILLION + 1) / math.log(2)
    assert round(comparisons / 1e6, 1) == 18.5
    assert 36 < comparisons / (e.one_by_one(MILLION) - 20) < 40


# ── the answerer who dodges ──────────────────────────────────────────────────


@pytest.mark.parametrize("share", [5, 20, 33, 45, 50])
@pytest.mark.parametrize("numbers", [16, 1000, MILLION, BILLION])
def test_whoever_dodges_is_never_caught_before_the_fewest_questions(numbers: int, share: int) -> None:
    span, asked = e.Span(1, numbers), 0
    while span.size > 1:
        cut = e.middle(span, share)
        after = e.answered(span, cut, e.dodged(span, cut))
        assert 2 * after.size >= span.size
        span, asked = after, asked + 1
    assert asked >= e.least(numbers) and (share != 50 or asked == e.least(numbers))


# ── one lie ──────────────────────────────────────────────────────────────────


def test_against_one_lie_the_questions_are_the_published_ones() -> None:
    assert tuple(e.with_a_lie(n) for n in range(2, 18)) == ONE_LIE
    assert e.with_a_lie(MILLION) == 25
    assert MILLION * 25 > 2**24 == 16_777_216 and MILLION * 26 <= 2**25 == 33_554_432


# ── the refusals and the checks ──────────────────────────────────────────────


def test_the_engine_refuses_what_the_page_does_not_offer() -> None:
    for numbers in (1, 10 * BILLION + 1):
        for refused in (e.Task, e.effort, e.one_by_one, e.with_a_lie):
            with pytest.raises(ValueError, match="the numbers are 2 to 10000000000"):
                refused(numbers)
    for share in (4, 51):
        with pytest.raises(ValueError, match="the lower part gets 5 to 50 per cent"):
            e.effort(MILLION, share)
    with pytest.raises(ValueError, match="one number is left"):
        e.middle(e.Span(7, 7))
    for cut in (0, 10):
        with pytest.raises(ValueError, match="cut what is left in two"):
            e.answered(e.Span(1, 10), cut, True)


def test_the_checks_hold() -> None:
    results = {r.key: r for r in checks.results("halving")}
    assert list(results) == ["million", "average", "one", "quarter", "dodge", "lie"]
    assert {key: results[key].measured for key in ("million", "one", "dodge", "lie")} == {
        "million": 20,
        "one": 500_000.5,
        "dodge": 30,
        "lie": 25,
    }
    assert all(r.deviation <= r.tolerance for r in results.values())
    assert results["average"].expected == pytest.approx(19.951424, abs=1e-9)
    assert results["quarter"].deviation == pytest.approx(0.0097, abs=1e-4)
