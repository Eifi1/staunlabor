"""How many are there, if one saw five?: the engine against the counting its page states.

Every figure in the page's catalogue sentences is asserted here: the first town's five taxis, 616 estimated and 556 there, its
limit of 934; the four rules' errors for 500 taxis; the 226 towns in which twice the mean cannot be right; the three months of
the war. The closed forms are held to every sample of a small town, counted out; the limit to its promise, once in twenty.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import TAXINUMBERS_HISTORY as HISTORY
from staunlabor.domain.experiments import serial_numbers as e
from staunlabor.domain.experiments import taxinumbers_exact as exact
from staunlabor.domain.experiments import taxinumbers_reading as reading
from staunlabor.domain.experiments import taxinumbers_sightings as sightings
from staunlabor.domain.experiments import taxinumbers_trial as trial

pytestmark = pytest.mark.unit

PAGE = e.Setup()


def test_the_first_town_has_556_taxis_and_five_seen_say_616():
    numbers = sightings(PAGE.seed, PAGE.seen)
    read = reading(numbers)
    assert numbers == [514, 270, 299, 48, 423]
    assert e.fleet(PAGE.seed) == 556
    assert (read.largest, round(read.gap), round(read.estimate), read.limit) == (514, 102, 616, 934)
    assert read.gaps == [47, 221, 28, 123, 90]


def test_every_town_has_100_to_999_taxis_and_shows_each_at_most_once():
    for seed in range(2000):
        taxis, numbers = e.fleet(seed), sightings(seed, 10)
        assert 100 <= taxis <= 999
        assert len(set(numbers)) == 10 and 1 <= min(numbers) <= max(numbers) <= taxis
        assert sightings(seed, 4) == numbers[:4], "a further taxi leaves the ones before"
    assert (e.FLEET_LOW, e.FLEET_HIGH, e.MOST_SEEN, e.TOWNS) == (100, 999, 10, 1000)


def test_every_taxi_is_as_likely_to_be_seen_as_any_other():
    counts = [0] * 20
    for seed in range(1000):
        for number in e._sample(20, 5, seed, 1):
            counts[number - 1] += 1
    # 5000 sightings, 250 a taxi; the spread of a count is 13.7.
    assert all(abs(count - 250) < 4 * 13.7 for count in counts)


def test_the_gaps_add_up_to_the_largest_less_the_taxis_seen_so_the_lower_numbers_do_not_matter():
    for numbers in ([7, 300, 12], [298, 299, 300], [1, 2, 300]):
        read = reading(numbers)
        assert sum(read.gaps) == 300 - 3
        assert read.estimate == pytest.approx(300 + 300 / 3 - 1)


def test_the_closed_forms_hold_over_every_sample_of_a_small_town():
    taxis, seen = 20, 4
    guesses: list[list[float]] = [[], [], [], []]
    for sample in itertools.combinations(range(1, taxis + 1), seen):
        top = max(sample)
        for rule, guess in enumerate(
            (top, 2 * sum(sample) / seen - 1, top + min(sample) - 1, top * (seen + 1) / seen - 1)
        ):
            guesses[rule].append(guess)
    for rule, counted in zip(exact(taxis, seen), guesses, strict=True):
        assert rule.mean == pytest.approx(sum(counted) / len(counted))
        assert rule.miss == pytest.approx(math.sqrt(sum((guess - taxis) ** 2 for guess in counted) / len(counted)))


def test_of_500_taxis_five_seen_the_gap_rule_misses_by_84_and_twice_the_mean_by_129():
    rules = exact(500, 5)
    assert [round(rule.miss) for rule in rules] == [108, 129, 109, 84]
    assert rules[0].mean == 417.5
    assert round(exact(500, 10)[3].miss) == 45


def test_from_two_taxis_on_no_other_rule_of_the_page_misses_by_less():
    for taxis in (20, 21, 50, 100, 500, 2000):
        for seen in range(2, 11):
            misses = [rule.miss for rule in exact(taxis, seen)]
            assert min(misses[:3]) > misses[3]


def test_in_a_single_town_the_highest_number_alone_may_be_nearer():
    # Of 500 taxis, five seen: nearer wherever the highest is at most as far below 500 as the rule's guess is above.
    nearer = [m for m in range(5, 501) if 500 - m < abs(m + m / 5 - 1 - 500)]
    share = sum(math.comb(m - 1, 4) for m in nearer) / math.comb(500, 5)
    assert 1 / 3 < share < 0.4
    # In the page's first town too, by 42 against 60: not said there, for 514 and 42 would give the held answer away.
    read = reading(sightings(PAGE.seed, PAGE.seen))
    town = e.fleet(PAGE.seed)
    assert (town - read.largest, round(read.estimate - town)) == (42, 60)


def test_in_226_of_the_first_thousand_towns_twice_the_mean_is_below_a_number_seen():
    towns = trial(500, 5, PAGE.seed)
    assert towns.impossible == 226
    assert all(sum(bars) == 1000 for bars in towns.bars)
    for drawn, counted in zip(towns.rules, exact(500, 5), strict=True):
        assert drawn.mean == pytest.approx(counted.mean, rel=0.02)
        assert drawn.miss == pytest.approx(counted.miss, rel=0.05)


def test_the_limit_is_passed_by_at_most_one_town_in_twenty():
    for taxis, seen in ((100, 1), (100, 5), (556, 5), (999, 10), (37, 3)):
        # The largest number that still puts the limit below the town's own; everything up to it does so too.
        low = [top for top in range(seen, taxis + 1) if e._limit(top, seen) < taxis]
        chance = math.comb(max(low), seen) / math.comb(taxis, seen) if low else 0.0
        assert chance < 0.05
        if low:
            assert math.comb(max(low) + 1, seen) / math.comb(taxis, seen) >= 0.05, "and by no fewer than it must"


def test_the_war_s_three_months():
    june_1940, june_1941, august_1942 = HISTORY
    assert june_1940 == (1940, 6, 169, 1000, 122)
    assert june_1941 == (1941, 6, 244, 1550, 271)
    assert august_1942 == (1942, 8, 327, 1550, 342)
    assert june_1940[2] - june_1940[4] == 47
    assert 8 < june_1940[3] / june_1940[4] < 8.5


def test_a_question_without_an_answer_is_refused():
    for seen in (0, 11):
        with pytest.raises(ValueError, match="1 to 10 taxis"):
            sightings(1994, seen)
    with pytest.raises(ValueError, match="1 to 10 taxis"):
        reading([])
    for number in (0, 10_000, 2.5):
        with pytest.raises(ValueError, match="whole numbers"):
            reading([number])
    with pytest.raises(ValueError, match="every taxi once"):
        reading([7, 7])
    for taxis in (19, 2001, 99.5):
        with pytest.raises(ValueError, match="a fleet of 20 to 2000"):
            exact(taxis, 5)
    with pytest.raises(ValueError, match="1 to 10 taxis"):
        trial(500, 11, 1994)


def test_the_checks_hold_and_say_what_the_page_says():
    found = {result.key: result for result in results("taxinumbers")}
    assert list(found) == ["four", "column", "limit", "largest", "spread", "thousand"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert found["four"].measured == pytest.approx(74)
    assert f"{found['column'].expected:.1f} {found['column'].measured:.1f}" == "109.2 109.4"
    assert f"{found['limit'].expected:.1f} {found['limit'].measured:.0f}" == "167.5 165"
    assert found["largest"].measured == 417.5
    assert f"{found['spread'].measured:.1f}" == "84.2"
    assert f"{found['spread'].measured / math.sqrt(1000):.1f}" == "2.7"
