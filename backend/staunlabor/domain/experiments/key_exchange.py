"""A secret agreed in public (the page ``keys``): the key exchange Diffie and
Hellman published in 1976, in numbers small enough to follow, with the
listener who tries every exponent, the shorter way she has, and somebody in
the middle who does more than listen.

**The exchange.** Public are a prime ``p`` and a base ``g``. Anna keeps a
secret exponent ``a`` and calls ``A = g^a mod p``, Ben keeps ``b`` and calls
``B = g^b mod p``; both then hold ``K = B^a = A^b = g^(ab) mod p`` (Diffie and
Hellman, "New Directions in Cryptography", 1976, eqs. 4 and 8 to 12; the small
numbers after Wikipedia, "Diffie-Hellman key exchange"). Everybody else has
heard ``p``, ``g``, ``A`` and ``B``.

**The way there** (:func:`power`): squaring and multiplying along the
exponent's binary digits, one squaring for every digit after the first and
one multiplication for every further 1, so at most ``2·log₂ p`` in all (their
own count; Wikipedia, "Exponentiation by squaring").

**The way back** has no such shortcut known. The listener multiplies by ``g``
until ``A`` comes up (:func:`tries`), up to ``p − 1`` times; or she keeps a
table of ``⌈√(p − 1)⌉`` powers and leaps back from ``A`` by as many at once
until she lands in it (:func:`leaps`: Shanks' baby steps and giant steps), a
work of some ``√p`` (:func:`work`, as Diffie and Hellman estimate it). Any
exponent that gives ``A`` gives her the key, also if it is not Anna's own.

**The base** (:func:`order`): the powers of ``g`` come round to 1 after
``ord(g)`` steps, a divisor of ``p − 1``. Only a primitive root (order
``p − 1``) reaches every number, a base of a small order leaves few keys.

**Somebody in the middle** who can also change what is called keeps a third
exponent ``m`` and hands both of them ``M = g^m``: Anna then shares
``g^(am)`` with her, Ben ``g^(bm)``, and neither can tell.

**The contest** (:func:`duel`): the largest safe prime (``(p − 1)/2`` prime
too) of 5 to 26 binary digits with its least primitive root, the two secrets
from Mulberry32. The tries are then the secret itself, so they are given
without trying. 26 digits is as far as a browser's whole numbers carry the
products.

Left out: the number field sieve, by far the best method known for a large
prime (``√p`` is no measure there: a prime of 795 binary digits has fallen to
it, Boudot et al. 2020); Pohlig and Hellman's way through the divisors of
``p − 1``; elliptic curves; signatures; what is then done with the key. These
numbers are for looking at, not for keeping secrets.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The primes the play offers, and the products' limit: ``(p − 1)²`` stays below 2⁵³.
LEAST_PRIME = 5
MOST_PRIME = 101
MOST_MODULUS = 94_906_265

#: The contest's primes: for 5 to 26 binary digits the largest safe prime and its least primitive root.
DUEL_PRIMES: dict[int, tuple[int, int]] = {
    5: (23, 5),
    6: (59, 2),
    7: (107, 2),
    8: (227, 2),
    9: (503, 5),
    10: (1_019, 2),
    11: (2_039, 7),
    12: (4_079, 11),
    13: (8_147, 2),
    14: (16_223, 5),
    15: (32_603, 2),
    16: (65_267, 2),
    17: (130_787, 2),
    18: (262_127, 5),
    19: (524_243, 2),
    20: (1_048_343, 5),
    21: (2_097_143, 5),
    22: (4_194_287, 5),
    23: (8_388_287, 5),
    24: (16_776_899, 2),
    25: (33_553_799, 11),
    26: (67_108_187, 2),
}

#: The lengths of ``p`` the chart covers, in binary digits.
LEAST_BITS = 5
MOST_DUEL_BITS = 26
MOST_BITS = 256
#: The contest the page opens with: 16 binary digits, the secrets from the year of the paper.
EXHIBIT_BITS = 16
EXHIBIT_SEED = 1976
#: What the page gives the listener: a billion tries a second.
TRIES_PER_S = 1e9
YEAR_S = 365.25 * 86_400

_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Exchange:
    """The public prime and base, the two secrets, and the secret of somebody in the middle."""

    p: int = 23
    g: int = 5
    a: int = 6
    b: int = 15
    m: int = 9


@dataclass(frozen=True)
class Power:
    """A power modulo ``p`` and the work it took."""

    value: int
    squarings: int
    multiplications: int


@dataclass(frozen=True)
class Leaps:
    """Baby steps and giant steps: the exponent found, the table's length, the leaps, the place in the table."""

    exponent: int
    table: int
    leaps: int
    place: int


@dataclass(frozen=True)
class Figures:
    #: What Anna and Ben call, and what both then hold.
    call_a: int
    call_b: int
    key: int
    #: After how many steps the base's powers come round, and how many bases reach every number.
    order: int
    roots: int
    #: Anna's squarings and multiplications for ``A``.
    steps: int
    #: The listener's: the least exponent that gives ``A``, and the shorter way to it.
    tries: int
    leaps: Leaps
    #: With somebody in the middle: what both are handed, and what each shares with her.
    call_m: int
    key_a: int
    key_b: int


@dataclass(frozen=True)
class Duel:
    """One exchange with a larger prime: Anna's work against the listener's."""

    p: int
    g: int
    a: int
    b: int
    call_a: int
    call_b: int
    key: int
    steps: int
    tries: int
    leaps: Leaps


@dataclass(frozen=True)
class Work:
    """For a ``p`` of so many binary digits: Anna's steps at most; the
    listener's tries and her shorter way, as powers of ten; the shorter way in
    years at a billion a second, as a power of ten too."""

    most_steps: int
    tries_log10: float
    leaps_log10: float
    years_log10: float


def _whole(value: int, least: int, most: int, what: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not least <= value <= most:
        raise ValueError(f"{what}: a whole number from {least} to {most}")


def is_prime(n: int) -> bool:
    _whole(n, 0, MOST_MODULUS, "a number to test")
    if n < 4:
        return n > 1
    if n % 2 == 0:
        return False
    return all(n % d for d in range(3, math.isqrt(n) + 1, 2))


def power(base: int, exponent: int, modulus: int) -> Power:
    """``base^exponent mod modulus`` along the exponent's binary digits, the highest first."""
    _whole(modulus, 2, MOST_MODULUS, "a modulus")
    _whole(base, 1, modulus - 1, "a base")
    _whole(exponent, 1, MOST_MODULUS, "an exponent")
    value, squarings, multiplications = base, 0, 0
    bit = 1
    while bit * 2 <= exponent:
        bit *= 2
    while bit > 1:
        bit //= 2
        value = value * value % modulus
        squarings += 1
        if exponent // bit % 2 == 1:
            value = value * base % modulus
            multiplications += 1
    return Power(value, squarings, multiplications)


def cycle(p: int, g: int) -> tuple[int, ...]:
    """The base's powers ``g¹, g² …`` until they come round to 1, the 1 the last."""
    _whole(g, 1, p - 1, "a base")
    out = [g]
    while out[-1] != 1:
        out.append(out[-1] * g % p)
    return tuple(out)


def order(p: int, g: int) -> int:
    """After how many steps the powers of ``g`` come round to 1."""
    return len(cycle(p, g))


def tries(p: int, g: int, call: int) -> int:
    """The listener's tries: the least exponent from 1 whose power is ``call``."""
    found = cycle(p, g)
    if call not in found:
        raise ValueError("no power of the base is this number")
    return found.index(call) + 1


def leaps(p: int, g: int, call: int) -> Leaps:
    """Baby steps and giant steps to the exponent: the table's powers, then leaps back from ``call``."""
    _whole(call, 1, p - 1, "a number called")
    table = math.isqrt(p - 2) + 1
    places: dict[int, int] = {}
    value = 1
    for j in range(table):
        places.setdefault(value, j)
        value = value * g % p
    # value is g^table; its inverse is value^(p − 2), after Fermat.
    back = power(value, p - 2, p).value
    at = call
    for i in range(table):
        if at in places:
            return Leaps(i * table + places[at], table, i, places[at])
        at = at * back % p
    raise ValueError("no power of the base is this number")


def check(e: Exchange) -> None:
    """The play's bounds: a prime it offers, a base from 2, exponents from 1 to ``p − 1``."""
    _whole(e.p, LEAST_PRIME, MOST_PRIME, "the prime")
    if not is_prime(e.p):
        raise ValueError(f"{e.p} is no prime")
    _whole(e.g, 2, e.p - 1, "the base")
    for value in (e.a, e.b, e.m):
        _whole(value, 1, e.p - 1, "a secret")


def figures(e: Exchange) -> Figures:
    """Everything the page shows of one exchange."""
    check(e)
    called = power(e.g, e.a, e.p)
    call_b = power(e.g, e.b, e.p).value
    call_m = power(e.g, e.m, e.p).value
    return Figures(
        call_a=called.value,
        call_b=call_b,
        key=power(call_b, e.a, e.p).value,
        order=order(e.p, e.g),
        roots=sum(1 for g in range(1, e.p) if order(e.p, g) == e.p - 1),
        steps=called.squarings + called.multiplications,
        tries=tries(e.p, e.g, called.value),
        leaps=leaps(e.p, e.g, called.value),
        call_m=call_m,
        key_a=power(call_m, e.a, e.p).value,
        key_b=power(call_m, e.b, e.p).value,
    )


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def secrets(p: int, seed: int) -> tuple[int, int]:
    """Two secrets drawn from 2 to ``p − 2``: 1 and ``p − 1`` would give themselves away."""
    _whole(p, LEAST_PRIME, MOST_MODULUS, "the prime")
    _whole(seed, 0, _MASK, "a seed")
    return 2 + math.floor(_draw(seed, 0) * (p - 3)), 2 + math.floor(_draw(seed, 1) * (p - 3))


def duel(bits: int, seed: int) -> Duel:
    """An exchange with the largest safe prime of ``bits`` binary digits."""
    _whole(bits, LEAST_BITS, MOST_DUEL_BITS, "the length of the prime")
    p, g = DUEL_PRIMES[bits]
    a, b = secrets(p, seed)
    called = power(g, a, p)
    call_b = power(g, b, p).value
    return Duel(
        p=p,
        g=g,
        a=a,
        b=b,
        call_a=called.value,
        call_b=call_b,
        key=power(call_b, a, p).value,
        steps=called.squarings + called.multiplications,
        # g is a primitive root, so no smaller exponent gives A.
        tries=a,
        leaps=leaps(p, g, called.value),
    )


def work(bits: int) -> Work:
    """Diffie and Hellman's estimate for a ``p`` just below ``2^bits``."""
    _whole(bits, LEAST_BITS, MOST_BITS, "the length of the prime")
    shorter = bits / 2 * math.log10(2)
    return Work(
        most_steps=2 * bits,
        tries_log10=bits * math.log10(2),
        leaps_log10=shorter,
        years_log10=shorter - math.log10(TRIES_PER_S * YEAR_S),
    )
