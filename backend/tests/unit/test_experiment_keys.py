"""A secret agreed in public: the exchange and that both keys agree, for every
prime, base and pair of secrets on the smallest clocks; the power's steps; the
base's order and the weak bases the words name; the listener's tries and her
shorter way; somebody in the middle; the contest's safe primes; the estimate;
the real primes' figures after the RFC; the refusals; the checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import birthday
from staunlabor.domain.experiments import key_exchange as k

#: RFC 3526, §3: the 2048-bit prime of group 14, its hexadecimal value; its generator is 2.
GROUP_14 = int(
    "FFFFFFFFFFFFFFFFC90FDAA22168C234C4C6628B80DC1CD129024E088A67CC74020BBEA63B139B22514A08798E3404DD"
    "EF9519B3CD3A431B302B0A6DF25F14374FE1356D6D51C245E485B576625E7EC6F44C42E9A637ED6B0BFF5CB6F406B7ED"
    "EE386BFB5A899FA5AE9F24117C4B1FE649286651ECE45B3DC2007CB8A163BF0598DA48361C55D39A69163FA8FD24CF5F"
    "83655D23DCA3AD961C62F356208552BB9ED529077096966D670C354E4ABC9804F1746C08CA18217C32905E462E36CE3B"
    "E39E772C180E86039B2783A2EC07A28FB5C55DF06F4C52C9DE2BCBF6955817183995497CEA956AE515D2261898FA0510"
    "15728E5A8AACAA68FFFFFFFFFFFFFFFF",
    16,
)


def test_the_page_opens_with_eight_and_nineteen_called_and_the_key_two() -> None:
    shown = k.figures(k.Exchange())
    assert (shown.call_a, shown.call_b, shown.key) == (8, 19, 2)
    assert 5**6 == 15_625 == 679 * 23 + 8
    assert 19**6 % 23 == 2 == 8**15 % 23
    assert shown.tries == 6 and shown.steps == 3


def test_both_always_hold_the_same_key_and_any_exponent_that_gives_a_gives_it_too() -> None:
    for p in (5, 7, 11, 13):
        for g, a, b in itertools.product(range(2, p), range(1, p), range(1, p)):
            shown = k.figures(k.Exchange(p, g, a, b, 1))
            assert shown.key == pow(g, a * b, p) == pow(shown.call_a, b, p)
            # The listener's find need not be Anna's own exponent.
            assert pow(shown.call_b, shown.tries, p) == shown.key
            assert pow(shown.call_b, shown.leaps.exponent, p) == shown.key
            assert shown.tries <= a


def test_a_power_takes_a_squaring_a_digit_and_a_multiplication_a_one() -> None:
    for exponent in range(1, 400):
        power = k.power(5, exponent, 1019)
        assert power.value == pow(5, exponent, 1019)
        assert power.squarings == exponent.bit_length() - 1
        assert power.multiplications == exponent.bit_count() - 1
        assert power.squarings + power.multiplications <= 2 * math.log2(1019)
    # Diffie and Hellman's 18, 10010 in binary: five steps against 17.
    eighteen = k.power(5, 18, 23)
    assert (eighteen.squarings, eighteen.multiplications) == (4, 1) and f"{18:b}" == "10010"
    # Wikipedia's 4^13 mod 497 = 445.
    assert k.power(4, 13, 497).value == 445


def test_the_products_stay_whole_in_a_browser() -> None:
    assert (k.MOST_MODULUS - 1) ** 2 < 2**53
    assert max(p for p, _ in k.DUEL_PRIMES.values()) < k.MOST_MODULUS


def test_a_base_reaches_as_many_numbers_as_its_order_a_divisor_of_p_less_one() -> None:
    for p in filter(k.is_prime, range(k.LEAST_PRIME, k.MOST_PRIME + 1)):
        for g in range(1, p):
            powers = k.cycle(p, g)
            assert len(set(powers)) == len(powers) and powers[-1] == 1
            assert (p - 1) % len(powers) == 0
    assert (k.order(23, 5), k.order(23, 2), k.order(23, 22)) == (22, 11, 2)
    assert k.cycle(31, 5) == (5, 25, 1)
    assert [g for g in range(1, 23) if k.order(23, g) == 22] == [5, 7, 10, 11, 14, 15, 17, 19, 20, 21]
    # Three keys only: whatever the secrets, the key is a power of 5.
    keys = {k.figures(k.Exchange(31, 5, a, b, 1)).key for a in range(1, 31) for b in range(1, 31)}
    assert keys == {1, 5, 25}


def test_neighbouring_exponents_leave_remainders_that_leap_about() -> None:
    assert [k.power(5, n, 23).value for n in (6, 7, 8)] == [8, 17, 16]
    assert k.cycle(23, 5)[5:8] == (8, 17, 16)
    assert max(k.tries(23, 5, call) for call in range(1, 23)) == 22


def test_the_shorter_way_finds_what_trying_finds_with_a_table_of_the_root() -> None:
    for p, g in ((23, 5), (101, 2), (31, 5), (1019, 2)):
        table = math.ceil(math.sqrt(p - 1))
        for call in k.cycle(p, g):
            found = k.leaps(p, g, call)
            assert pow(g, found.exponent, p) == call
            assert found.table == table and found.leaps < table and found.place < table
    assert k.leaps(29, 11, 3) == k.Leaps(17, 6, 2, 5)
    assert k.leaps(67_108_187, 2, 5).table == 8192


def test_a_base_is_weak_that_reaches_a_quarter_or_fewer_and_half_are_enough_for_a_large_prime() -> None:
    # The page's rule: the two the words name are weak, 2 modulo 23 with its half is not.
    assert k.order(31, 5) <= 30 / 4 and k.order(23, 22) <= 22 / 4
    assert k.order(23, 2) == 22 / 2 > 22 / 4
    # RFC 3526's base 2 reaches exactly half: (p − 1)/2 is (as good as surely) prime, so its order is that or 1.
    half = (GROUP_14 - 1) // 2
    assert pow(2, half, GROUP_14) == 1
    assert half % 2 == 1 and all(pow(base, half - 1, half) == 1 for base in (2, 3, 5, 7))


def test_somebody_in_the_middle_shares_a_key_with_each_and_they_none_but_by_chance() -> None:
    shown = k.figures(k.Exchange())
    assert shown.call_m == 11 == pow(5, 9, 23)
    assert shown.key_a == pow(shown.call_a, 9, 23) == 9
    assert shown.key_b == pow(shown.call_b, 9, 23) == 10
    # The same number twice does happen: with m = 22 the forger hands out 1, whose powers are all 1.
    alike = k.figures(k.Exchange(m=22))
    assert (alike.call_m, alike.key_a, alike.key_b) == (1, 1, 1)


def test_the_contest_s_primes_are_the_largest_safe_ones_with_their_least_primitive_root() -> None:
    assert list(k.DUEL_PRIMES) == list(range(k.LEAST_BITS, k.MOST_DUEL_BITS + 1))
    for bits, (p, g) in k.DUEL_PRIMES.items():
        assert p.bit_length() == bits and k.is_prime(p) and k.is_prime((p - 1) // 2)
        larger = range(p + 1, min(2**bits, p + 4000))
        assert not any(k.is_prime(n) and k.is_prime((n - 1) // 2) for n in larger)
        assert p + 4000 > 2**bits
        # p − 1 = 2·q: a primitive root gives 1 at neither divisor.
        roots = [h for h in range(2, g + 1) if pow(h, 2, p) != 1 and pow(h, (p - 1) // 2, p) != 1]
        assert roots == [g]


def test_the_contest_s_tries_are_the_secret_itself() -> None:
    for bits in (5, 8, 12, 16):
        for seed in (0, k.EXHIBIT_SEED, 2**32 - 1):
            shown = k.duel(bits, seed)
            assert shown.tries == shown.a == k.tries(shown.p, shown.g, shown.call_a) == shown.leaps.exponent
            assert shown.key == pow(shown.call_b, shown.a, shown.p) == pow(shown.call_a, shown.b, shown.p)
            assert 2 <= shown.a <= shown.p - 2 and 2 <= shown.b <= shown.p - 2
            assert shown.steps <= 2 * bits
    first = k.duel(k.EXHIBIT_BITS, k.EXHIBIT_SEED)
    assert (first.p, first.g, first.a, first.key, first.steps) == (65_267, 2, 33_846, 43_629, 20)
    assert (first.leaps.table, first.leaps.leaps) == (256, 132)
    # "up to 67 million tries" at 26 digits.
    assert round(k.DUEL_PRIMES[26][0] / 1e6) == 67


def test_the_secrets_come_from_birthdays_mulberry32() -> None:
    for seed in (0, 1976, 2**32 - 1):
        for index in (0, 1):
            assert k._draw(seed, index) == birthday._draw(seed, index)
    drawn = [k.secrets(5, seed) for seed in range(200)]
    assert {n for pair in drawn for n in pair} == {2, 3}


def test_a_digit_more_costs_anna_two_steps_and_doubles_the_listeners() -> None:
    for bits in (5, 100, 255):
        now, then = k.work(bits), k.work(bits + 1)
        assert then.most_steps - now.most_steps == 2
        assert 10 ** (then.tries_log10 - now.tries_log10) == pytest.approx(2, rel=1e-9)
    paper = k.work(200)
    assert paper.most_steps == 400
    assert 10**paper.leaps_log10 == pytest.approx(2**100, rel=1e-9)
    assert round(math.log10(2**100)) == 30
    assert 10**paper.years_log10 == pytest.approx(2**100 / 1e9 / (365.25 * 86_400), rel=1e-9)


def test_real_primes_have_617_digits_and_the_record_240() -> None:
    assert GROUP_14.bit_length() == 2048 and len(str(GROUP_14)) == 617
    # RFC 3526's own formula ends the prime; Fermat's test with its generator.
    assert (GROUP_14 + 1) % 2**64 == 0 and pow(2, GROUP_14 - 1, GROUP_14) == 1
    assert 2 * GROUP_14.bit_length() == 4096
    # Boudot et al. 2020, DLP-240: a prime of 240 decimal digits, 795 binary ones.
    assert len(str(2**795 - 1)) == 240


def test_the_engine_refuses_what_it_cannot_do() -> None:
    with pytest.raises(ValueError, match="21 is no prime"):
        k.figures(k.Exchange(p=21))
    with pytest.raises(ValueError, match="the prime: a whole number from 5 to 101"):
        k.figures(k.Exchange(p=103))
    with pytest.raises(ValueError, match="the base: a whole number from 2 to 22"):
        k.figures(k.Exchange(g=1))
    with pytest.raises(ValueError, match="a secret"):
        k.figures(k.Exchange(a=23))
    with pytest.raises(ValueError, match="an exponent"):
        k.power(2, 0, 7)
    with pytest.raises(ValueError, match="no power of the base"):
        k.tries(7, 4, 3)
    with pytest.raises(ValueError, match="no power of the base"):
        k.leaps(7, 4, 3)
    with pytest.raises(ValueError, match="a seed"):
        k.secrets(23, -1)
    with pytest.raises(ValueError, match="from 5 to 26"):
        k.duel(27, 0)
    with pytest.raises(ValueError, match="from 5 to 256"):
        k.work(257)
    with pytest.raises(ValueError, match="whole number"):
        k.is_prime(2.0)  # type: ignore[arg-type]


def test_the_checks_hold_and_their_words_figures_are_the_engines() -> None:
    results = {r.key: r for r in checks.results("keys")}
    assert list(results) == ["textbook", "eighteen", "comes_round", "ten_roots", "leaps", "two_hundred"]
    for r in results.values():
        assert r.deviation <= r.tolerance and not r.derived, r.key
    assert {key: r.measured for key, r in results.items() if key != "two_hundred"} == {
        "textbook": 18,
        "eighteen": 5,
        "comes_round": 3,
        "ten_roots": 10,
        "leaps": 17,
    }
    assert results["two_hundred"].measured == pytest.approx(30.10, abs=0.005)
    example = k.figures(k.Exchange(a=4, b=3))
    assert (example.call_a, example.call_b) == (4, 10)
    assert k.cycle(7, 4) == (4, 2, 1) == (4 % 7, 16 % 7, 64 % 7)
    assert sum(1 for n in range(1, 23) if math.gcd(n, 22) == 1) == 10
