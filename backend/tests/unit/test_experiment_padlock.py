"""The padlock anyone can close against the arithmetic its page states: every figure of the prose is asserted here."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import padlock as checks
from staunlabor.domain.experiments import public_key as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
F = engine.figures(PAGE.p, PAGE.q, PAGE.m)
PAIRS = [(p, q) for p in engine.PRIMES for q in engine.PRIMES if p < q]


def _prime(n: int) -> bool:
    return n > 1 and all(n % d for d in range(2, math.isqrt(n) + 1))


def test_the_page_locks_65_up_as_wikipedia_does_and_the_secret_key_gives_it_back():
    assert (PAGE.p, PAGE.q, PAGE.m, PAGE.digits, PAGE.length) == (61, 53, 65, 12, 200)
    assert (F.n, F.c, F.period, F.d, F.opened) == (3233, 2790, 780, 413, 65)
    assert engine.E * F.d == 7021 == 9 * 780 + 1
    # What shuts it does not open it.
    assert F.twice == pow(2790, 17, 3233) != 65


def test_shutting_takes_five_steps_and_opening_thirteen():
    assert [s.kind for s in F.lock_steps] == ["square"] * 4 + ["times"]
    assert (len(F.lock_steps), len(F.open_steps)) == (5, 13)
    assert f"{engine.E:b}" == "10001"


def test_every_number_comes_back_from_every_lock():
    for p, q in PAIRS:
        f = engine.figures(p, q, 2)
        assert engine.E * f.d % f.period == 1 and f.d < f.period
        # Numbers that share a prime with n come back as well.
        for m in (0, 1, 2, p, q, p * 5, p * q - 1):
            shown = engine.figures(p, q, m)
            assert shown.opened == m and shown.c == pow(m, engine.E, p * q)
    assert all(engine.figures(61, 53, m).opened == m for m in range(3233))


def test_25_of_the_3233_numbers_stay_as_they_are_nought_and_one_among_them():
    same = [m for m in range(3233) if engine.figures(61, 53, m).c == m]
    assert len(same) == 25 and same[:2] == [0, 1]


def test_15_of_the_210_pairs_give_away_their_key_13_and_37_among_them():
    alike = [(p, q) for p, q in PAIRS if engine.figures(p, q, 2).d == engine.E]
    assert (len(alike), len(PAIRS)) == (15, 210) and (13, 37) in alike


def test_with_the_other_pairs_the_public_key_opens_only_the_lesser_part_of_the_numbers():
    # The status calls it chance, and says that with most numbers it does not happen: 1 + gcd(288, p − 1) numbers
    # modulo each prime come back from e·e = 289.
    for p, q in PAIRS:
        n, d = p * q, engine.inverse(engine.E, engine.period(p, q))
        back = (1 + math.gcd(288, p - 1)) * (1 + math.gcd(288, q - 1))
        if d != engine.E:
            assert back / n < 0.5
    assert sum(engine.figures(61, 53, m).twice == m for m in range(3233)) == 13 * 5


def test_the_steps_are_the_power_and_never_more_than_two_a_binary_digit():
    for base, exponent, modulus in ((65, 17, 3233), (2790, 413, 3233), (7, 1000, 97), (5, 2, 11)):
        steps = engine.power_steps(base, exponent, modulus)
        assert steps[-1].value == pow(base, exponent, modulus)
        assert len(steps) <= 2 * math.log2(exponent)


def test_the_inventors_example_of_1978():
    greek = engine.figures(47, 59, 920)
    assert (greek.n, greek.c, greek.d, greek.opened) == (2773, 948, 157, 920)
    # Two letters a block, A = 01: I and T.
    assert (ord("I") - 64, ord("T") - 64) == (9, 20)


def test_the_burglars_locks_are_the_two_largest_primes_under_the_root_that_17_allows():
    for digits, (p, q) in engine.RACE_PRIMES.items():
        assert len(str(p * q)) == digits and p < q
        found, k = [], math.isqrt(10**digits - 1)
        while len(found) < 2:
            if _prime(k) and (k - 1) % engine.E:
                found.append(k)
            k -= 1
        assert found == [q, p]


def test_fermats_method_finds_the_burglars_two_primes_at_the_first_trial():
    # n = a² - b² with a the first whole number not below the root: p = a - b, q = a + b.
    for p, q in engine.RACE_PRIMES.values():
        a = math.isqrt(p * q - 1) + 1
        b = math.isqrt(a * a - p * q)
        assert a * a - b * b == p * q and (a - b, a + b) == (p, q)


def test_he_needs_half_the_root_of_n_ten_times_as_many_for_two_digits_more():
    counts = {digits: engine.contest(digits).divisions for digits in engine.RACE_PRIMES}
    assert counts[12] == 499_990 and f"{counts[15] / 1e6:.1f}" == "15.8"
    for digits in range(4, 16):
        assert counts[digits] == pytest.approx(math.sqrt(engine.contest(digits).n) / 2, rel=0.05)
    for digits in range(4, 14):
        assert counts[digits + 2] / counts[digits] == pytest.approx(10, rel=0.11)
    # Counted, not reckoned.
    lock = engine.contest(6)
    divisors = [2, *range(3, lock.p + 1, 2)]
    assert len(divisors) == lock.divisions
    assert [d for d in divisors if lock.n % d == 0] == [lock.p]


def test_with_the_two_primes_he_works_out_the_owners_key_which_takes_her_a_few_steps():
    for digits in engine.RACE_PRIMES:
        lock = engine.contest(digits)
        assert lock.d == pow(engine.E, -1, math.lcm(lock.p - 1, lock.q - 1))
        assert lock.steps == len(engine.power_steps(2, lock.d, lock.n)) <= 72
        assert pow(pow(65, engine.E, lock.n), lock.d, lock.n) == 65


@pytest.mark.parametrize(
    ("length", "operations", "years"),
    [(75, 9.0e12, 104 / 365.25), (100, 2.3e15, 74), (200, 1.2e23, 3.8e9), (300, 1.5e29, 4.9e15), (500, 1.3e39, 4.2e25)],
)
def test_the_estimate_of_1978_is_the_papers_table(length: int, operations: float, years: float):
    work = engine.long_lock(length)
    assert 10**work.paper_log10 == pytest.approx(operations, rel=0.03)
    assert 10**work.paper_years_log10 == pytest.approx(years, rel=0.03)


def test_fifty_digits_were_an_afternoons_work_even_then():
    work = engine.long_lock(50)
    assert 10**work.paper_log10 == pytest.approx(1.4e10, rel=0.03)
    assert f"{10**work.paper_years_log10 * 365.25 * 24:.1f}" == "3.9"


def test_the_owner_needs_at_most_1328_steps_at_200_digits():
    assert engine.long_lock(200).most_steps == 1328
    assert f"{math.log2(10):.4f}" == "3.3219" and f"{200 * math.log2(10):.1f}" == "664.4"
    assert f"{engine.PAPER_PER_S * engine.YEAR_S:.3e}" == "3.156e+13"
    assert f"{10 ** engine.long_lock(100).paper_years_log10:.1f}" == "74.2"


def test_a_number_of_2048_bits_has_617_digits_and_the_records_are_named():
    assert len(str(2**2048 - 1)) == engine.MOST_LENGTH == 617
    assert engine.BROKEN == ((200, 2005), (270, 2026))


def test_dividing_a_long_lock_takes_half_its_root():
    work = engine.long_lock(100)
    assert 10 ** (work.divisions_log10 - 50) == pytest.approx(0.5)
    assert work.divisions_log10 - work.division_years_log10 == pytest.approx(math.log10(1e9 * 365.25 * 86_400))


def test_the_tricks_powers_come_round_after_60_steps():
    powers = engine.round_trip(121)
    assert engine.period(11, 13) == 60 and engine.ROUND_N == 11 * 13
    assert [k for k, value in enumerate(powers, 1) if value == 2] == [1, 61, 121]
    assert powers[:60] == powers[60:120] and len(set(powers)) == 60
    small = engine.figures(11, 13, 2)
    assert (powers[16], small.c, small.d, small.opened) == (84, 84, 53, 2)
    assert 17 * 53 == 901 == 15 * 60 + 1


def test_what_no_lock_can_be_is_refused():
    for p, q in ((61, 61), (61, 15), (7, 11)):
        with pytest.raises(ValueError, match="two different primes"):
            engine.figures(p, q, 5)
    for m in (-1, 3233, True, 1.5):
        with pytest.raises(ValueError, match="the number to lock up"):
            engine.figures(61, 53, m)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="from 4 to 15"):
        engine.contest(16)
    with pytest.raises(ValueError, match="from 50 to 617"):
        engine.long_lock(replace(PAGE, length=49).length)
    with pytest.raises(ValueError, match="the powers shown"):
        engine.round_trip(0)
    with pytest.raises(ValueError, match="no key"):
        engine.inverse(17, 34)


def test_every_check_holds():
    assert [c.key for c in checks.CASES] == ["locked", "secret", "greek", "burglar", "owner", "table"]
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
