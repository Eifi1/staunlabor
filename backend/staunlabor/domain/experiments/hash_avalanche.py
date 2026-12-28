"""The fingerprint of a text (the page ``hashing``): SHA-256 round by round for two texts that differ by a letter, how the difference
spreads until half of all bits have flipped, and how long one searches for a second text with the same fingerprint, if it is cut short.

**The fingerprint** is SHA-256 (NIST, FIPS 180-4, § 6.2.2), written out here because its 64 rounds are what the page shows; the standard
library has only the end of them, and the test holds this one to it. A text has at most 55 bytes, so that it fills one block and one
sees the whole calculation; a longer one is worked in block after block.

**The rounds** (:func:`prints`). Eight words of 32 bits start at fixed numbers. Every round makes two of them new, called A and E, and
moves the others on; at the end the starting numbers are added. Stopped after ``r`` rounds and the starting numbers added all the same,
the page has a fingerprint "after r rounds": **ours**, as a way to look into the calculation; only the one after 64 is SHA-256.

**The avalanche** (:func:`look`, :func:`sweep`). Counted are the bits in which two fingerprints differ. If every one of the 256 flipped
with the chance ½ (the strict avalanche criterion, Webster and Tavares), there would be 128 on average, with a spread of
``√(256·½·½) = 8``. The sweep flips every single bit of the text once and counts anew.

**The search** (:func:`luck`). The fingerprint is cut to its first ``b`` bits, and the texts "1", "2", "3" … are tried: until one has the
short fingerprint of the reader's text (``2ᵇ`` tries on average, a geometric distribution), and until any two of them agree
(``1 + Q(2ᵇ)``, the birthday problem's average). Both averages take a fingerprint as drawn by lot.

**The sum of the letters** stands beside it as the simplest check there is: it does not notice two letters that change places.

**Left out**: texts of more than one block, that SHA-256's fingerprint can be carried on without knowing the text (length extension),
the slow fingerprints made for passwords, signatures, and every attack cleverer than trying.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

#: SHA-256's rounds.
ROUNDS = 64
#: The longest text that fits into one block with its end mark and its length, bytes.
MOST_BYTES = 55
#: How short the fingerprint may be cut, bits.
LEAST_SHORT, MOST_SHORT = 4, 12
_WORD = 0xFFFFFFFF


def _root(prime: int, power: int) -> int:
    """The first 32 bits of the fraction of a prime's square or cube root, in whole numbers."""
    whole = prime << (32 * power)
    low, high = 0, 1 << 40
    while high - low > 1:
        middle = (low + high) // 2
        low, high = (middle, high) if middle**power <= whole else (low, middle)
    return low & _WORD


#: The first 64 primes, whose roots are SHA-256's constants (FIPS 180-4, §§ 4.2.2 and 5.3.3).
_PRIMES = [n for n in range(2, 312) if all(n % d for d in range(2, math.isqrt(n) + 1))]
_ROUND = [_root(prime, 3) for prime in _PRIMES]
_START = tuple(_root(prime, 2) for prime in _PRIMES[:8])


@dataclass(frozen=True)
class Setup:
    """The text and the changed one, after how many rounds one looks, and to how many bits the fingerprint is cut for the search."""

    text: str = "Staunlabor"
    changed: str = "Staunlabos"
    rounds: int = ROUNDS
    short_bits: int = 12

    def __post_init__(self) -> None:
        if max(len(self.text.encode()), len(self.changed.encode())) > MOST_BYTES:
            raise ValueError(f"a text has at most {MOST_BYTES} bytes")
        if self.rounds not in range(ROUNDS + 1):
            raise ValueError(f"the rounds are a whole number from 0 to {ROUNDS}")
        if self.short_bits not in range(LEAST_SHORT, MOST_SHORT + 1):
            raise ValueError(f"the fingerprint is cut to a whole number of {LEAST_SHORT} to {MOST_SHORT} bits")


@dataclass(frozen=True)
class Look:
    """What one sees: both fingerprints after the rounds chosen, as words; in how many bits they differ after 0, 1, 2 … 64 rounds; for
    every round the bits in which the two new words A and E differ; and the sums of the letters."""

    first: list[int]
    second: list[int]
    course: list[int]
    trail: list[tuple[int, int]]
    first_sum: int
    second_sum: int


@dataclass(frozen=True)
class Sweep:
    """Every single bit of a text flipped once: how many there are, and in how many bits the fingerprint then differs, at the least, on
    average and at the most."""

    flips: int
    low: int
    mean: float
    high: int


@dataclass(frozen=True)
class Luck:
    """The search with a short fingerprint: the text's own; the number whose fingerprint is the text's, which is also the count of tries, and the mean of
    such counts; the first two numbers that agree, the second again the count, and its mean."""

    own: int
    match: int
    match_mean: int
    twin: int
    twins: int
    twins_mean: float


def _turn(x: int, by: int) -> int:
    return (x >> by | x << (32 - by)) & _WORD


def _schedule(data: bytes) -> list[int]:
    """The block as 64 words, one a round: the text, a one bit, zeros and the length, then each word mixed from earlier ones."""
    block = data + b"\x80" + bytes(MOST_BYTES - len(data)) + (8 * len(data)).to_bytes(8)
    w = [int.from_bytes(block[i : i + 4]) for i in range(0, 64, 4)]
    for t in range(16, ROUNDS):
        x, y = w[t - 15], w[t - 2]
        s0 = _turn(x, 7) ^ _turn(x, 18) ^ x >> 3
        s1 = _turn(y, 17) ^ _turn(y, 19) ^ y >> 10
        w.append((w[t - 16] + s0 + w[t - 7] + s1) & _WORD)
    return w


def _states(data: bytes) -> list[tuple[int, ...]]:
    """The eight words at the start and after every round."""
    state = _START
    out = [state]
    for k, w in zip(_ROUND, _schedule(data), strict=True):
        a, b, c, d, e, f, g, h = state
        one = h + (_turn(e, 6) ^ _turn(e, 11) ^ _turn(e, 25)) + (e & f ^ ~e & g) + k + w
        two = (_turn(a, 2) ^ _turn(a, 13) ^ _turn(a, 22)) + (a & b ^ a & c ^ b & c)
        state = ((one + two) & _WORD, a, b, c, (d + one) & _WORD, e, f, g)
        out.append(state)
    return out


def _print(state: tuple[int, ...]) -> list[int]:
    return [(start + word) & _WORD for start, word in zip(_START, state, strict=True)]


def _apart(first: list[int], second: list[int]) -> int:
    """In how many bits two fingerprints differ."""
    return sum((x ^ y).bit_count() for x, y in zip(first, second, strict=True))


def look(setup: Setup) -> Look:
    """Both texts, round by round."""
    first, second = setup.text.encode(), setup.changed.encode()
    ours, theirs = _states(first), _states(second)
    pairs = [(_print(x), _print(y)) for x, y in zip(ours, theirs, strict=True)]
    return Look(
        first=pairs[setup.rounds][0],
        second=pairs[setup.rounds][1],
        course=[_apart(x, y) for x, y in pairs],
        trail=[(x[0] ^ y[0], x[4] ^ y[4]) for x, y in zip(ours[1:], theirs[1:], strict=True)],
        first_sum=sum(first),
        second_sum=sum(second),
    )


def sweep(text: str) -> Sweep | None:
    """Every bit of ``text`` flipped in turn; nothing for a text without a letter."""
    data = Setup(text=text).text.encode()
    if not data:
        return None
    own = _print(_states(data)[-1])
    counts = []
    for at, bit in itertools.product(range(len(data)), range(8)):
        flipped = bytearray(data)
        flipped[at] ^= 1 << bit
        counts.append(_apart(own, _print(_states(bytes(flipped))[-1])))
    return Sweep(flips=len(counts), low=min(counts), mean=sum(counts) / len(counts), high=max(counts))


def _short(data: bytes, bits: int) -> int:
    """The first bits of a fingerprint."""
    return _print(_states(data)[-1])[0] >> (32 - bits)


def twins_mean(size: float) -> float:
    """How many draws from ``size`` equally likely values it takes on average until one comes twice: ``1 + Q(size)``."""
    total, term, k = 1.0, 1.0, 1
    while term > 1e-17 * total:
        total += term
        term *= (size - k) / size
        k += 1
    return total


def luck(setup: Setup) -> Luck:
    """The numbers 1, 2, 3 … as texts, searched for the short fingerprint of the reader's text and for two that agree."""
    bits = setup.short_bits
    own = _short(setup.text.encode(), bits)
    seen: dict[int, int] = {}
    match = twin = twins = 0
    for n in itertools.count(1):
        text = str(n)
        short = _short(text.encode(), bits)
        if not match and short == own and text != setup.text:
            match = n
        if not twins and short in seen:
            twin, twins = seen[short], n
        seen.setdefault(short, n)
        if match and twins:
            break
    return Luck(own=own, match=match, match_mean=2**bits, twin=twin, twins=twins, twins_mean=twins_mean(2**bits))
