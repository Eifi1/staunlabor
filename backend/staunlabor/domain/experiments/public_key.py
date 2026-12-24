"""The padlock anyone can close (the page ``padlock``): the public-key cipher of Rivest, Shamir and Adleman in numbers
small enough to follow, and what the way back costs somebody who has only the public half.

**The lock.** Two primes ``p`` and ``q`` stay secret; their product ``n = p·q`` and a number ``e`` are public. Anybody
locks a number ``m`` below ``n`` with ``c = m^e mod n`` (Rivest, Shamir and Adleman, "A Method for Obtaining Digital
Signatures and Public-Key Cryptosystems", *Commun. ACM* 21, 120, 1978, section V; the words "padlock" and "key" are
the page's picture). ``e`` is 17 throughout, as in the paper's small example and in Wikipedia's.

**The key** (:func:`inverse`). ``λ = lcm(p − 1, q − 1)``, and ``d`` is the number below ``λ`` with ``e·d = 1 + k·λ``;
then ``c^d mod n = m`` for every ``m`` (Wikipedia, "RSA cryptosystem"; the paper has ``(p − 1)(q − 1)`` in place of
``λ``, which gives a key that opens as well). It is found by Euclid's algorithm. Where ``λ`` divides ``e² − 1`` the
secret key is ``e`` itself: such small primes are bad ones, and the page says so.

**The way there** (:func:`power_steps`): squaring and multiplying along the exponent's binary digits, at most
``2·log₂`` of the exponent of them (the paper's section VII).

**The way back** (:func:`contest`). Whoever finds ``p`` and ``q`` works out ``d`` as the owner did. The burglar
of this page divides ``n`` by 2 and by every odd number until one goes in (Wikipedia, "Trial division"): with two
primes of like length that is some ``√n/2`` divisions, ten times as many for every two digits more. His locks'
primes are nearly equal, the most work for plain dividing only: Fermat's method finds such a pair at once, which is
why the same article wants ``p`` and ``q`` not "too close", and the page says so.

**Long locks** (:func:`long_lock`). For an ``n`` of so many decimal digits, taken as ``10^digits``: the owner's steps
at most, the divisions, and the paper's estimate for the best method its authors knew, Schroeppel's,
``exp √(ln n · ln ln n)`` steps, at a step a microsecond (its table 1).

What it leaves out: the padding without which the bare formula is not safe, signatures, how large primes are found,
the owner's short cut through ``p`` and ``q``, and every method of factoring since 1978 (the number field sieve
split 200 digits in 2005 and 270 in 2026). That breaking the lock is as hard as splitting ``n`` nobody has proved, nor
that splitting is hard. These numbers are for looking at, not for keeping secrets.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The primes the play offers: 17 divides none of them less one, so 17 always has a key.
PRIMES = (11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97)
#: The public exponent.
E = 17

#: The burglar's locks: for 4 to 15 digits the two largest primes below the root of ``10^digits``
#: whose predecessors 17 does not divide.
RACE_PRIMES: dict[int, tuple[int, int]] = {
    4: (89, 97),
    5: (311, 313),
    6: (991, 997),
    7: (3_121, 3_137),
    8: (9_967, 9_973),
    9: (31_601, 31_607),
    10: (99_989, 99_991),
    11: (316_219, 316_223),
    12: (999_979, 999_983),
    13: (3_162_253, 3_162_277),
    14: (9_999_973, 9_999_991),
    15: (31_622_741, 31_622_743),
}
#: The page's burglar divides this often a second: slowed down, so that the waiting can be watched.
RACE_PER_S = 1e6

#: The long locks' digits: RSA-2048, never split so far, has 617.
LEAST_LENGTH = 50
MOST_LENGTH = 617
#: What the page gives the divisions of a long lock a second, and the paper its steps: one a microsecond.
DIVISIONS_PER_S = 1e9
PAPER_PER_S = 1e6
YEAR_S = 365.25 * 86_400

#: Two numbers of the public contest that have been split: digits and year, RSA-200 and RSA-896.
BROKEN = ((200, 2005), (270, 2026))

#: The trick's lock, 11 · 13, and the number whose powers it shows: they come round after 60.
ROUND_N = 143
ROUND_BASE = 2


@dataclass(frozen=True)
class Setup:
    #: The two secret primes and the number locked up.
    p: int = 61
    q: int = 53
    m: int = 65
    #: How many digits the burglar's lock has, and the long one's.
    digits: int = 12
    length: int = 200


@dataclass(frozen=True)
class Step:
    """One step of a power: ``square`` or ``times`` the base, and the remainder after it."""

    kind: str
    value: int


@dataclass(frozen=True)
class Figures:
    #: Public: the product, and what the lock makes of ``m``.
    n: int
    c: int
    #: Secret: the period of the powers, and the key.
    period: int
    d: int
    #: What the secret key makes of ``c``, and what the public number makes of it.
    opened: int
    twice: int
    #: The steps to lock and to open.
    lock_steps: tuple[Step, ...]
    open_steps: tuple[Step, ...]


@dataclass(frozen=True)
class Contest:
    """A lock to break: its primes, the product, the key, the owner's steps with it, the burglar's divisions."""

    p: int
    q: int
    n: int
    d: int
    steps: int
    divisions: int


@dataclass(frozen=True)
class LongLock:
    """A long lock: the owner's steps at most; the divisions and the paper's estimate as powers of ten, and the
    years they take."""

    most_steps: int
    divisions_log10: float
    division_years_log10: float
    paper_log10: float
    paper_years_log10: float


def _whole(value: int, least: int, most: int, what: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not least <= value <= most:
        raise ValueError(f"{what}: a whole number from {least} to {most}")


def period(p: int, q: int) -> int:
    """``λ = lcm(p − 1, q − 1)``: after so many factors a power modulo ``p·q`` comes round."""
    return math.lcm(p - 1, q - 1)


def inverse(e: int, modulus: int) -> int:
    """The ``d`` below ``modulus`` with ``e·d mod modulus = 1``, by Euclid's algorithm."""
    rest, next_rest = modulus, e % modulus
    factor, next_factor = 0, 1
    while next_rest:
        times = rest // next_rest
        rest, next_rest = next_rest, rest - times * next_rest
        factor, next_factor = next_factor, factor - times * next_factor
    if rest != 1:
        raise ValueError("the two numbers have a common divisor: there is no key")
    return factor % modulus


def power_steps(base: int, exponent: int, modulus: int) -> tuple[Step, ...]:
    """``base^exponent mod modulus`` along the exponent's binary digits after the first: a square for each, and times
    the base for each 1."""
    value, steps = base, []
    for digit in f"{exponent:b}"[1:]:
        value = value * value % modulus
        steps.append(Step("square", value))
        if digit == "1":
            value = value * base % modulus
            steps.append(Step("times", value))
    return tuple(steps)


def figures(p: int, q: int, m: int) -> Figures:
    """Everything the page shows of one lock and one number."""
    if p not in PRIMES or q not in PRIMES or p == q:
        raise ValueError(f"the lock needs two different primes from {PRIMES[0]} to {PRIMES[-1]}")
    n = p * q
    _whole(m, 0, n - 1, "the number to lock up")
    around = period(p, q)
    d = inverse(E, around)
    lock_steps = power_steps(m, E, n)
    c = lock_steps[-1].value
    open_steps = power_steps(c, d, n)
    return Figures(
        n=n,
        c=c,
        period=around,
        d=d,
        opened=open_steps[-1].value,
        twice=power_steps(c, E, n)[-1].value,
        lock_steps=lock_steps,
        open_steps=open_steps,
    )


def contest(digits: int) -> Contest:
    """The lock of so many digits, and what it costs its owner to open and the burglar to break."""
    _whole(digits, min(RACE_PRIMES), max(RACE_PRIMES), "the digits of the burglar's lock")
    p, q = RACE_PRIMES[digits]
    d = inverse(E, period(p, q))
    binary = f"{d:b}"
    return Contest(
        p=p,
        q=q,
        n=p * q,
        d=d,
        steps=len(binary) - 1 + binary.count("1") - 1,
        # By 2, then by 3, 5, 7 and so on up to p.
        divisions=1 + (p - 1) // 2,
    )


def long_lock(length: int) -> LongLock:
    """The work at a lock of ``length`` digits, ``n`` taken as ``10^length``."""
    _whole(length, LEAST_LENGTH, MOST_LENGTH, "the digits of the long lock")
    ln_n = length * math.log(10)
    divisions = length / 2 - math.log10(2)
    paper = math.sqrt(ln_n * math.log(ln_n)) / math.log(10)
    return LongLock(
        most_steps=math.floor(2 * length * math.log2(10)),
        divisions_log10=divisions,
        division_years_log10=divisions - math.log10(DIVISIONS_PER_S * YEAR_S),
        paper_log10=paper,
        paper_years_log10=paper - math.log10(PAPER_PER_S * YEAR_S),
    )


def round_trip(count: int) -> tuple[int, ...]:
    """The trick's powers ``2¹, 2², …`` modulo 143, ``count`` of them."""
    _whole(count, 1, 1_000, "the powers shown")
    powers = [ROUND_BASE]
    while len(powers) < count:
        powers.append(powers[-1] * ROUND_BASE % ROUND_N)
    return tuple(powers)
