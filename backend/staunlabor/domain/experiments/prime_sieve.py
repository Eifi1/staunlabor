"""The sieve of primes: a table of numbers of which every second, every third,
every fifth is struck out, and a list of primes that always lacks one.

**The sieve** (:func:`sieve`). From 2 to ``N``; the reader takes a number ``k``
and strikes out ``2k, 3k, 4k, …``. Taken in order (the smallest number still
standing each time) this is the sieve of Eratosthenes: "Find the smallest number
in the list greater than p that is not marked … which is the next prime"
(English Wikipedia, "Sieve of Eratosthenes", §Overview). By hand any number may
be taken; a multiple of ``k`` is composite whether ``k`` is prime or not, so no
prime is ever struck.

**When one may stop.** ``n = a·b`` with ``a ≤ b`` has ``a² ≤ n``: a composite
number has a factor no larger than its square root, "the algorithm is allowed to
terminate in step 4 when p² is greater than n" (ibid.). The same said along the
way (:attr:`Sieve.sure`): with ``q`` the smallest number that stands and
has not been taken, every number standing below ``q²`` is prime, since a factor
below ``q`` would have struck it. Up to 100 the primes 2, 3, 5 and 7 are enough;
they strike 49, 16, 6 and 3 numbers, and 11 finds nothing left to strike.

**There is always one more** (:func:`missing`). Euclid (*Elements* IX, 20; D. E.
Joyce's text): "Prime numbers are more than any assigned multitude of prime
numbers." Of any list of primes take the product and add one, ``q = p₁·…·pₙ + 1``.
Divided by each prime of the list it leaves 1, so whatever primes divide it are
not on the list. ``q`` itself need not be prime: 2·3·5·7·11·13 + 1 = 30,031 =
59·509. From 2 alone, always adding the smallest prime found, come 2, 3, 7, 43,
13, 53, 5 and 6,221,671, the Euclid–Mullin sequence (OEIS A000945).

**How thin they get** (:func:`count_primes`, :func:`simple_estimate`,
:func:`log_integral`). ``π(x)`` primes up to ``x``: 25 of 100, 168 of 1000, 78,498 of a
million (OEIS A006880). The prime number theorem (Hadamard and de la Vallée
Poussin, 1896) says ``π(x) ~ x/ln x``; ``li(x) = ∫₀ˣ dt/ln t`` comes nearer, though
not yet at 100. It is summed here as ``γ + ln ln x + Σ (ln x)ᵏ/(k·k!)`` (English
Wikipedia, "Logarithmic integral function", §Series representation).

**What it leaves out.** Sieving in pieces, as programs do when ``N`` is large;
the tests that tell of one large number whether it is prime; why ``li`` comes so
near; Ulam's spiral and the gaps' records. Nobody knows whether twins, primes
two apart, go on for ever; the sieve counts them (:attr:`Sieve.twins`) and does
not say.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: The table: its last number and its numbers a row.
LEAST_HIGHEST = 30
MOST_HIGHEST = 1000
LEAST_COLUMNS = 4
MOST_COLUMNS = 30
#: The largest number :func:`missing` takes apart: its factors are looked for one by one up to the root.
MOST_NUMBER = 10**12
#: The farthest :func:`count_primes` counts.
MOST_COUNTED = 10**6
#: Primes up to 10⁹, as published (OEIS A006880); more than the page counts itself.
BILLION = 10**9
BILLION_PRIMES = 50_847_534
#: The largest prime known, ``2^p − 1`` (GIMPS, 12 October 2024; still so in December 2026): its ``p``.
RECORD_EXPONENT = 136_279_841
EULER_GAMMA = 0.5772156649015329


@dataclass(frozen=True)
class Table:
    """The numbers from 1 to ``highest``, ``columns`` a row, and the list of
    primes the second part begins with."""

    highest: int = 100
    columns: int = 10
    primes: tuple[int, ...] = (2, 3, 5)

    def __post_init__(self) -> None:
        if not LEAST_HIGHEST <= self.highest <= MOST_HIGHEST:
            raise ValueError(f"the table ends between {LEAST_HIGHEST} and {MOST_HIGHEST}")
        if not LEAST_COLUMNS <= self.columns <= MOST_COLUMNS:
            raise ValueError(f"a row holds {LEAST_COLUMNS} to {MOST_COLUMNS} numbers")
        product_of(self.primes)


@dataclass(frozen=True)
class Sieve:
    """The table after some numbers have been taken, in the reader's order."""

    #: For each number from 0 to ``N``: the taken number that struck it, 0 if it stands.
    struck_by: tuple[int, ...]
    #: For each number taken: how many it struck that stood until then.
    fresh: tuple[int, ...]
    #: How many from 2 on still stand.
    left: int
    #: The smallest number that stands and has not been taken.
    next: int
    #: How many stand below ``next²``: these are prime.
    sure: int
    #: Pairs among those that differ by two.
    twins: int
    #: Whether that is so of all: only primes are left.
    done: bool


def sieve(highest: int, taken: Sequence[int]) -> Sieve:
    """Strike out the multiples of each number taken, one after the other."""
    if not LEAST_HIGHEST <= highest <= MOST_HIGHEST:
        raise ValueError(f"the table ends between {LEAST_HIGHEST} and {MOST_HIGHEST}")
    if len(set(taken)) != len(taken) or any(not 2 <= k <= highest for k in taken):
        raise ValueError("a number is taken once, and from 2 to the table's last")
    struck_by = [0] * (highest + 1)
    fresh = []
    for k in taken:
        new = [n for n in range(2 * k, highest + 1, k) if struck_by[n] == 0]
        for n in new:
            struck_by[n] = k
        fresh.append(len(new))
    standing = [n for n in range(2, highest + 1) if struck_by[n] == 0]
    following = next((n for n in standing if n not in taken), highest + 1)
    sure = {n for n in standing if n < following**2}
    return Sieve(
        struck_by=tuple(struck_by),
        fresh=tuple(fresh),
        left=len(standing),
        next=following,
        sure=len(sure),
        twins=sum(1 for n in sure if n + 2 in sure),
        done=following**2 > highest,
    )


def factors(number: int) -> tuple[int, ...]:
    """The primes a number is a product of, the smallest first, each as often as it divides."""
    if not 2 <= number <= MOST_NUMBER:
        raise ValueError("a number from 2 to 10¹² is taken apart")
    found = []
    rest, p = number, 2
    while p * p <= rest:
        while rest % p == 0:
            found.append(p)
            rest //= p
        p += 1 if p == 2 else 2
    return (*found, rest) if rest > 1 else tuple(found)


def product_of(primes: Sequence[int]) -> int:
    """The product of a list of different primes, 1 for an empty one."""
    product = math.prod(primes)
    if any(p < 2 for p in primes) or product >= MOST_NUMBER:
        raise ValueError("the list's product stays below 10¹²")
    if len(set(primes)) != len(primes) or any(factors(p) != (p,) for p in primes):
        raise ValueError("the list holds primes, each once")
    return product


@dataclass(frozen=True)
class Missing:
    """What Euclid's product plus one shows of a list of primes."""

    product: int
    #: One more than the product.
    number: int
    #: How often each prime of the list goes into it; 1 is left over each time.
    parts: tuple[int, ...]
    #: The primes it is a product of, none of them on the list.
    factors: tuple[int, ...]


def missing(primes: Sequence[int]) -> Missing:
    """Primes the list lacks: those that divide its product plus one."""
    product = product_of(primes)
    return Missing(product, product + 1, tuple(product // p for p in primes), factors(product + 1))


def euclid_mullin(terms: int) -> tuple[int, ...]:
    """From an empty list, always adding the smallest prime found (Mullin 1963)."""
    found: tuple[int, ...] = ()
    for _ in range(terms):
        found = (*found, missing(found).factors[0])
    return found


# ── how thin they get ────────────────────────────────────────────────────────


def count_primes(x: int) -> int:
    """``π(x)``, counted with the sieve, each prime from its square on; for 10⁹ as published."""
    if x == BILLION:
        return BILLION_PRIMES
    if not 2 <= x <= MOST_COUNTED:
        raise ValueError("primes are counted up to a million")
    stands = bytearray([1]) * (x + 1)
    stands[0:2] = b"\x00\x00"
    for p in range(2, math.isqrt(x) + 1):
        if stands[p]:
            stands[p * p :: p] = bytes(len(range(p * p, x + 1, p)))
    return sum(stands)


def simple_estimate(x: float) -> float:
    """``x/ln x``."""
    _check_estimate(x)
    return x / math.log(x)


def log_integral(x: float) -> float:
    """``li(x) = ∫₀ˣ dt/ln t`` (the principal value at 1), from its series."""
    _check_estimate(x)
    u = math.log(x)
    total = EULER_GAMMA + math.log(u)
    power = 1.0
    for k in range(1, 200):
        power *= u / k
        total += power / k
    return total


def _check_estimate(x: float) -> None:
    if not 2 <= x <= BILLION:
        raise ValueError("estimates run from 2 to 10⁹")


def digits_of_mersenne(exponent: int = RECORD_EXPONENT) -> int:
    """The decimal digits of ``2^p − 1``, of the largest prime known if none is named: as
    many as ``2^p`` has, since no power of two ends in 0."""
    return math.floor(exponent * math.log10(2)) + 1
