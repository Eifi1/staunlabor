"""Three of five open the safe against the arithmetic its page states: every figure of the prose is asserted here."""

from __future__ import annotations

from collections import Counter
from dataclasses import replace
from fractions import Fraction
from itertools import combinations, pairwise
from math import comb

import pytest

from staunlabor.domain.checks import secretshare as checks
from staunlabor.domain.experiments import secret_sharing as engine

pytestmark = pytest.mark.unit

PAGE = engine.Safe()
PLAIN = replace(PAGE, reckoning="plain")
PAIRS = list(combinations(engine.PEOPLE, 2))


def _curves(safe: engine.Safe) -> Counter[int]:
    """How many of the 101² · 101 curves the dealer may draw give the shares there are, by their number at nought."""
    shares = engine.figures(safe).shares
    x, *rest = safe.present
    counts: Counter[int] = Counter()
    for a1 in range(safe.prime):
        for a2 in range(safe.prime):
            start = shares[x - 1] - a1 * x - a2 * x * x
            if safe.reckoning == "remainders":
                start %= safe.prime
            elif not 0 <= start < safe.prime:
                continue
            values = [(z, start + a1 * z + a2 * z * z) for z in rest]
            if all((v % safe.prime if safe.reckoning == "remainders" else v) == shares[z - 1] for z, v in values):
                counts[start] += 1
    return counts


def test_the_page_deals_out_37_as_25_49_8_3_and_34():
    assert (PAGE.secret, PAGE.a1, PAGE.a2, PAGE.prime) == (37, 71, 18, 101)
    assert engine.figures(PAGE).shares == (25, 49, 8, 3, 34)
    assert engine.figures(PLAIN).shares == (126, 251, 412, 609, 842)


def test_any_three_of_the_five_open_the_safe_and_so_do_four_and_five():
    for safe in (PAGE, PLAIN, engine.Safe(1234, 166, 94, 1613), engine.Safe(0, 0, 0), engine.Safe(100, 100, 100)):
        for count in (3, 4, 5):
            for present in combinations(engine.PEOPLE, count):
                shown = engine.figures(replace(safe, present=present, guess=safe.secret))
                assert shown.opened == safe.secret and shown.possible == (safe.secret,)
                assert shown.trial.fits and shown.trial.missed == ()
    assert comb(5, 3) == 10


def test_two_one_or_nobody_leave_all_101_numbers_and_each_with_equally_many_curves():
    for present in [(), *((x,) for x in engine.PEOPLE), *PAIRS]:
        shown = engine.figures(replace(PAGE, present=present))
        assert shown.opened is None and shown.possible == tuple(range(101))
    for present, each in (((2, 4), 1), ((1, 5), 1), ((3,), 101)):
        assert set(_curves(replace(PAGE, present=present)).values()) == {each}


def test_a_wrong_number_misses_everybody_after_the_first_two():
    for safe in (PAGE, PLAIN):
        for guess in range(101):
            shown = engine.figures(replace(safe, present=(1, 2, 4, 5), guess=guess))
            assert shown.trial.missed == (() if guess == 37 else (4, 5))


def test_the_curve_tried_starts_at_the_number_and_goes_through_the_shares():
    for safe in (PAGE, replace(PAGE, prime=1613), PLAIN):
        for present in [*((x,) for x in engine.PEOPLE), *PAIRS]:
            for guess in (0, 5, 37, 60, 100):
                shown = engine.figures(replace(safe, present=present, guess=guess))
                for x in present:
                    off = guess + shown.trial.a1 * x + shown.trial.a2 * x * x - shown.shares[x - 1]
                    assert abs(off if safe.reckoning == "plain" else off % safe.prime) < 1e-9
                if safe.reckoning == "remainders":
                    assert max(abs(shown.trial.a1), abs(shown.trial.a2)) <= safe.prime / 2


def test_plain_numbers_leave_50_after_one_share_and_12_after_two_every_eighth():
    assert engine.possible(replace(PLAIN, present=(2,))) == tuple(range(1, 101, 2))
    two = engine.possible(PLAIN)
    assert len(two) == 12 and two == tuple(range(5, 101, 8)) and 37 in two
    assert engine.possible(replace(PLAIN, present=(4, 5))) == (17, 37, 57, 77, 97)


def test_plain_numbers_leave_steps_of_the_two_places_multiplied():
    for a, b in PAIRS:
        left = engine.possible(replace(PLAIN, present=(a, b)))
        assert all(y - x == a * b for x, y in pairwise(left)) and len(left) >= 2


def test_what_is_possible_in_plain_numbers_is_what_every_curve_tried_says():
    for safe in (PLAIN, engine.Safe(90, 3, 99, 101, "plain"), engine.Safe(2, 100, 0, 101, "plain")):
        for present in [*((x,) for x in engine.PEOPLE), (1, 2), (3, 5)]:
            here = replace(safe, present=present)
            assert engine.possible(here) == tuple(sorted(_curves(here)))


def test_where_plain_numbers_rule_nothing_out_some_are_still_likelier():
    first = replace(PLAIN, present=(1,))
    assert len(engine.possible(first)) == 101
    curves = _curves(first)
    assert (curves[0], curves[37]) == (75, 90) and len(set(curves.values())) > 1


def test_the_weights_of_2_4_and_5_are_those_the_text_works_with():
    weights = [Fraction(4 * 5, 2 * 3), Fraction(2 * 5, -2 * 1), Fraction(2 * 4, -3 * -1)]
    assert weights == [Fraction(10, 3), -5, Fraction(8, 3)]
    # A third is 34, since 3 · 34 = 102 leaves 1.
    assert 3 * 34 % 101 == 1 and [10 * 34 % 101, -5 % 101, 8 * 34 % 101] == [37, 96, 70]
    assert 37 * 49 + 96 * 3 + 70 * 34 == 4481 == 44 * 101 + 37
    assert engine.opened({2: 49, 4: 3, 5: 34}, 101) == 37


def test_a_wrong_share_opens_another_number():
    assert engine.opened({2: 49, 4: 3, 5: 35}, 101) == 6
    for three in combinations(engine.PEOPLE, 3):
        right = {x: engine.figures(PAGE).shares[x - 1] for x in three}
        for liar in three:
            assert engine.opened({**right, liar: (right[liar] + 1) % 101}, 101) != 37


def test_wikipedias_example_with_remainders_and_without():
    wiki = engine.Safe(1234, 166, 94, 1613)
    assert engine.figures(wiki).shares == (1494, 329, 965, 176, 1188)
    assert engine.figures(replace(wiki, reckoning="plain")).shares == (1494, 1942, 2578, 3402, 4414)
    even = engine.possible(replace(wiki, reckoning="plain", present=(2,)))
    assert len(even) == 807 and all(n % 2 == 0 for n in even)
    assert engine.possible(wiki) == tuple(range(1613))


def test_the_primes_are_primes_and_a_draw_covers_every_coefficient_evenly():
    for prime in engine.PRIMES:
        assert all(prime % d for d in range(2, int(prime**0.5) + 1))
    drawn = [engine.coefficients(seed, 101) for seed in range(engine.MOST_SEED + 1)]
    for part in (0, 1):
        counts = Counter(pair[part] for pair in drawn)
        assert set(counts) == set(range(101)) and max(counts.values()) < 150


def test_the_fan_fits_no_third_share_but_at_the_true_number():
    fan = engine.fan(PAGE, (17, 37, 57))
    assert [(t.a1, t.a2) for t in fan][1] == (71, 18)
    for guess, trial in zip((17, 37, 57), fan, strict=True):
        assert guess + 2 * trial.a1 + 4 * trial.a2 == 251 and guess + 4 * trial.a1 + 16 * trial.a2 == 609


def test_padlocks_take_10_with_6_keys_each_for_three_of_five_and_462_with_252_for_six_of_eleven():
    small, large = engine.cabinet(5, 3), engine.cabinet(11, 6)
    assert (small.locks, small.keys, large.locks, large.keys) == (10, 6, 462, 252)
    for people in range(3, 12):
        for needed in range(2, people + 1):
            c = engine.cabinet(people, needed)
            assert (c.locks, c.keys) == (comb(people, needed - 1), comb(people - 1, needed - 1))
    # Any three hold a key to every lock; any two lack one.
    everyone = set(engine.PEOPLE)
    for size, opens in ((2, False), (3, True)):
        for group in combinations(engine.PEOPLE, size):
            assert all(set(group) & (everyone - set(lock)) for lock in small.without) is opens


@pytest.mark.parametrize(
    "change",
    [
        {"secret": 101},
        {"secret": -1},
        {"a1": 101},
        {"a2": 0.5},
        {"guess": 101},
        {"prime": 100},
        {"reckoning": "by heart"},
        {"present": (4, 2)},
        {"present": (6,)},
        {"present": (2, 2)},
    ],
)
def test_a_safe_out_of_bounds_is_refused(change: dict[str, object]):
    with pytest.raises(ValueError, match=r"number|prime|remainders|coefficient"):
        engine.figures(replace(PAGE, **change))


def test_the_draw_the_cabinet_and_the_opening_refuse_what_they_cannot_do():
    for call in (
        lambda: engine.coefficients(10_000, 101),
        lambda: engine.cabinet(12, 3),
        lambda: engine.cabinet(5, 6),
        lambda: engine.opened({1: 2, 2: 3}, 101),
    ):
        with pytest.raises(ValueError):
            call()


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
