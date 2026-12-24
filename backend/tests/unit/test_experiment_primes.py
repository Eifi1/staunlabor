"""The sieve of primes: the four rounds up to 100 and the eleven up to 1000; when
a number is certain, whatever has been taken before; the two columns and the
twins; Euclid's product plus one, for every list; how thin the primes get and how
near the two estimates come; the largest prime known; the refusals; the checks
and the figures the page's words name."""

from __future__ import annotations

import math
import random
from itertools import combinations, pairwise

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import prime_sieve as e

FOUR = (2, 3, 5, 7)
ELEVEN = (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31)


def _is_prime(n: int) -> bool:
    """By the definition, not by the sieve: no divisor from 2 to n − 1."""
    return n > 1 and all(n % d for d in range(2, n))


PRIMES = [n for n in range(1001) if _is_prime(n)]


def _standing(shown: e.Sieve) -> list[int]:
    return [n for n, by in enumerate(shown.struck_by) if n > 1 and by == 0]


def test_the_page_opens_with_a_hundred_numbers_ten_a_row_and_three_primes_on_the_list() -> None:
    assert e.Table() == e.Table(highest=100, columns=10, primes=(2, 3, 5))
    shown = e.sieve(100, ())
    assert (shown.left, shown.next, shown.sure, shown.done) == (99, 2, 2, False)


def test_up_to_a_hundred_four_rounds_are_enough_and_eleven_finds_nothing() -> None:
    shown = e.sieve(100, (*FOUR, 11))
    assert shown.fresh == (49, 16, 6, 3, 0)
    assert _standing(shown) == [p for p in PRIMES if p <= 100] and shown.left == 25
    assert e.sieve(100, FOUR).done and not e.sieve(100, FOUR[:3]).done
    # Two is followed by four, six and eight; four is gone when its turn would come.
    assert shown.struck_by[4] == shown.struck_by[6] == shown.struck_by[8] == 2 and e.sieve(100, (2, 3)).next == 5


def test_up_to_a_thousand_eleven_rounds_are_enough_the_last_with_31() -> None:
    assert e.sieve(1000, ELEVEN).done and not e.sieve(1000, ELEVEN[:-1]).done
    assert _standing(e.sieve(1000, ELEVEN)) == PRIMES and len(PRIMES) == 168


def test_a_golden_number_is_prime_whatever_has_been_taken_and_no_prime_is_ever_struck() -> None:
    draw = random.Random(1)
    for _ in range(200):
        highest = draw.randrange(30, 400)
        shown = e.sieve(highest, draw.sample(range(2, highest + 1), draw.randrange(12)))
        standing = _standing(shown)
        assert all(_is_prime(n) for n in standing if n < shown.next**2)
        assert {p for p in PRIMES if p <= highest} <= set(standing)
        assert shown.done == all(_is_prime(n) for n in standing)
        assert shown.left == highest - 1 - sum(shown.fresh)


def test_every_composite_number_has_a_factor_up_to_its_root() -> None:
    for n in range(4, 1001):
        if n not in PRIMES:
            assert e.factors(n)[0] ** 2 <= n


def test_six_a_row_leaves_the_primes_two_columns_and_the_twins_stand_round_a_multiple_of_six() -> None:
    assert {(p - 1) % 6 + 1 for p in PRIMES if p >= 5} == {1, 5}
    assert all(n % 2 == 0 for n in range(1, 1001) if (n - 1) % 6 + 1 in (2, 4, 6))
    assert all(n % 3 == 0 for n in range(1, 1001) if (n - 1) % 6 + 1 == 3)
    pairs = [(p, q) for p, q in pairwise(PRIMES) if q - p == 2]
    assert (17, 19) in pairs and all((p + 1) % 6 == 0 for p, _ in pairs if p >= 5)
    assert e.sieve(100, FOUR).twins == len([p for p, _ in pairs if p < 100]) == 8
    assert e.sieve(1000, ELEVEN).twins == len(pairs) == 35


def test_no_list_of_primes_is_complete() -> None:
    for size in range(6):
        for primes in combinations(ELEVEN, size):
            shown = e.missing(primes)
            assert shown.number == math.prod(primes) + 1 == math.prod(shown.factors)
            assert all(
                shown.number % p == 1 and p * part + 1 == shown.number
                for p, part in zip(primes, shown.parts, strict=True)
            )
            assert not set(primes) & set(shown.factors)
            assert all(_is_prime(p) for p in shown.factors if p < 1000)


def test_the_lists_the_page_speaks_of() -> None:
    assert e.missing((2, 3, 5)).factors == (31,)
    assert e.missing((2, 3, 5, 7, 11, 13)) == e.Missing(
        30_030, 30_031, (15_015, 10_010, 6_006, 4_290, 2_730, 2_310), (59, 509)
    )
    assert e.missing(()).factors == (2,) and e.missing((7,)).factors == (2, 2, 2)
    # The smallest prime found, always added: OEIS A000945.
    assert e.euclid_mullin(8) == (2, 3, 7, 43, 13, 53, 5, 6_221_671)
    # The eleven primes offered all fit on the list, and no other after them.
    assert e.missing(ELEVEN).number == 200_560_490_131
    with pytest.raises(ValueError, match="below 10¹²"):
        e.missing((*ELEVEN, 37))


#: x; π(x), as OEIS A006880 has it; x/ln x and li(x) from Wikipedia's table ("Prime number
#: theorem"), which gives how far each lies from π(x), to the nearest whole number.
PUBLISHED = {
    10**2: (25, 25 - 3, 25 + 5),
    10**3: (168, 168 - 23, 168 + 10),
    10**4: (1_229, 1_229 - 143, 1_229 + 17),
    10**5: (9_592, 9_592 - 906, 9_592 + 38),
    10**6: (78_498, 78_498 - 6_116, 78_498 + 130),
    10**9: (50_847_534, 50_847_534 - 2_592_592, 50_847_534 + 1_701),
}


def test_the_table_of_counts_and_estimates_is_the_published_one() -> None:
    for x, (count, simple, integral) in PUBLISHED.items():
        assert e.count_primes(x) == count
        assert e.simple_estimate(x) == pytest.approx(simple, abs=0.51)
        assert e.log_integral(x) == pytest.approx(integral, abs=0.51)


def test_the_integral_is_the_integral_and_its_last_terms_are_nothing() -> None:
    # From 2 on by the midpoint rule; li(2) = 1.04516378 (Wikipedia, "Logarithmic integral function").
    assert e.log_integral(2) == pytest.approx(1.045163780117)
    steps = 200_000
    width = 998 / steps
    area = sum(width / math.log(2 + (i + 0.5) * width) for i in range(steps))
    assert e.log_integral(1000) - e.log_integral(2) == pytest.approx(area, rel=1e-6)
    u = math.log(e.BILLION)
    assert 199 * math.log(u) - math.lgamma(200) - math.log(199) < math.log(1e-100)


def test_how_thin_they_get() -> None:
    assert 100 / e.count_primes(100) == 4
    assert round(e.BILLION / e.count_primes(e.BILLION)) == 20
    assert round(math.log(10), 1) == 2.3
    # x/ln x misses by more than li, and the ratio of count and formula comes nearer to 1.
    ratios = [count / e.simple_estimate(x) for x, (count, _, _) in PUBLISHED.items() if x >= 1000]
    assert ratios == sorted(ratios, reverse=True) and 1.05 < ratios[-1] < 1.06
    for x, (count, _, _) in PUBLISHED.items():
        assert (abs(e.log_integral(x) - count) < abs(e.simple_estimate(x) - count)) == (x >= 1000)


def test_the_simple_formula_is_the_nearer_one_at_100_but_never_from_1000_on() -> None:
    def simple_is_nearer(x: int) -> bool:
        count = e.count_primes(x)
        return abs(e.simple_estimate(x) - count) <= abs(e.log_integral(x) - count)

    assert simple_is_nearer(100) and simple_is_nearer(226)
    assert not any(simple_is_nearer(x) for x in range(227, 3000))


def test_the_largest_prime_known_has_as_many_digits_as_announced() -> None:
    assert e.RECORD_EXPONENT == 136_279_841
    assert e.digits_of_mersenne() == e.digits_of_mersenne(e.RECORD_EXPONENT) == 41_024_320
    assert all(e.digits_of_mersenne(p) == len(str(2**p - 1)) for p in (2, 3, 5, 7, 13, 127, 521))


def test_the_engine_refuses_what_it_cannot_do() -> None:
    for highest in (29, 1001):
        with pytest.raises(ValueError, match="the table ends"):
            e.sieve(highest, ())
        with pytest.raises(ValueError, match="the table ends"):
            e.Table(highest=highest)
    for columns in (3, 31):
        with pytest.raises(ValueError, match="a row holds"):
            e.Table(columns=columns)
    for taken in ((1,), (101,), (2, 2)):
        with pytest.raises(ValueError, match="taken once"):
            e.sieve(100, taken)
    for primes in ((4,), (2, 2), (2, 9)):
        with pytest.raises(ValueError, match="each once"):
            e.missing(primes)
    with pytest.raises(ValueError, match="below 10¹²"):
        e.missing((1,))
    for number in (1, 10**12 + 1):
        with pytest.raises(ValueError, match="taken apart"):
            e.factors(number)
    for x in (1, 10**6 + 1):
        with pytest.raises(ValueError, match="up to a million"):
            e.count_primes(x)
    for estimate in (e.simple_estimate, e.log_integral):
        with pytest.raises(ValueError, match="from 2 to 10⁹"):
            estimate(1.0)


def test_the_checks_hold_and_their_words_figures_are_the_engine_s() -> None:
    results = {r.key: r for r in checks.results("primes")}
    integral = results.pop("integral")
    assert {key: r.measured for key, r in results.items()} == {
        "hundred": 25,
        "thousand": 168,
        "twins": 35,
        "euclid": 59,
        "mullin": 6_221_671,
    }
    assert all(r.deviation == 0 for r in results.values())
    assert integral.expected == 178 and round(integral.measured) == 178
    assert integral.deviation < integral.tolerance == pytest.approx(0.5 / 178)
    # Their formulas: 99 numbers from 2 on, less those struck; 999 less 831.
    assert 99 - (49 + 16 + 6 + 3) == 25
    fresh = e.sieve(1000, ELEVEN).fresh
    assert (fresh[:3], fresh[-1], 999 - sum(fresh)) == ((499, 166, 66), 1, 168)
