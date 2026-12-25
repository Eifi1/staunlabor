"""The dice nobody can know (the page ``quantumdice``): bits a computer reckons, bits a photon decides at a
half-silvered mirror, and a machine that bets on the next one.

**The computer's chance** (:func:`_step`) is the generator Park and Miller proposed in 1988 as a minimum standard,
``X ← 16807·X mod (2³¹ − 1)`` (English Wikipedia, "Lehmer random number generator"; the C++ standard keeps it as
``minstd_rand0`` and states its 10,000th number from the seed 1: 1043618065). Its bit is 1 when the number lies in
the upper half of its range. The first number after the seed is left out: a small seed's first number is small.

**The machine** (:func:`watch`) knows this rule and how long the seed is, ``k`` bits, and nothing else. It keeps every
seed from 1 to ``2^k`` whose bits agree with those that fell, and bets as the most of them say; if none is left it
bets on the last bit once more. A wrong seed survives each bit with one half (derived, the bits taken as even and
independent), so after ``n`` bits ``1 + (2^k − 1)·2⁻ⁿ`` are left on average, and the right one stands alone after
``Σ_{n≥0} 1 − (1 − 2⁻ⁿ)^{2^k−1}`` bits (:func:`_usual_bits`): some four thirds of a bit more than ``k``. How long
trying every seed takes at :data:`SEEDS_A_SECOND`, an assumed rate, is :func:`search_s`.

**The photon.** At a 50:50 beam splitter "each individual photon … has, for itself, equal probability to be found in
either output", and quantum theory "predicts … that the individual 'decisions' are truly random and independent of
each other" (T. Jennewein et al., Rev. Sci. Instrum. 71, 1675 (2000), arXiv:quant-ph/9912118). **There is no photon in
a computer**: the page plays one with a second generator, Mulberry32, whose draws have the theory's chances. What the
page shows about photons is therefore the theory's statement, not a proof of it.

**π.** The third source, the first :data:`MOST_BITS` binary digits of π: the hundred that NIST's worked examples use.

**The tests** (:func:`frequency_p`, :func:`runs_p`) are the first and the third of NIST's SP 800-22 Rev. 1a (2010):
how even ones and zeros are, and how often the row changes. A P-value under 0.01 calls the row not random; NIST asks
for at least 100 bits. The other thirteen tests are left out.

**The uneven mirror** (:func:`mirror`). A mirror that lets the share ``p`` through gives uneven bits. Von Neumann's
trick (1951; English Wikipedia, "Bernoulli process"): take them in pairs, drop 00 and 11, keep the first bit of the
others. 01 and 10 are equally likely, ``p(1 − p)`` each, so what is left is even; ``2p(1 − p)`` of the pairs yield a bit.

**What it leaves out.** Lost photons, dark counts and a detector's dead time, which make a real device's bits uneven or
hang together (von Neumann's trick needs independent ones); the generators computers use for secrets, which are far
stronger than this one and are fed from noise; Bell's experiments, the page of the entangled pairs' matter.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

#: Park and Miller's generator.
MODULUS = 2_147_483_647
MULTIPLIER = 16_807
SOURCES = ("computer", "photon", "pi")
#: The page's bounds: the seed's length in bits, the bits that fall, the share the uneven mirror lets through.
SEED_BITS = (4, 16)
MOST_BITS = 200
THROUGH = (0.1, 0.9)
#: Bets are counted from the bit after this one on: by then each of the 65,536 seeds stands alone (tried out, all of them).
LEARNING = 33
#: NIST's shortest row, and the P-value under which it calls a row not random.
TEST_BITS = 100
TEST_LEVEL = 0.01
#: The photons sent at the uneven mirror, and the pairs of them the page draws.
MIRROR_BITS = 2000
MIRROR_PAIRS = 16
#: An assumed computer's speed, for the times to try every seed.
SEEDS_A_SECOND = 1e9
#: The longest seed a search is timed for.
LONGEST_SEED = 256

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_DRAW_STEP = 0x6D2B79F5
#: The first 200 binary digits of π, 11.0010 0100 0011 …, read as one whole number.
_PI = 0xC90FDAA22168C234C4C6628B80DC1CD129024E088A67CC7402


@dataclass(frozen=True)
class Setup:
    """What the page sets: whose bits fall, the computer's seed and its length, the photons' draw, the bits so far,
    and the share the uneven mirror lets through."""

    source: str = "computer"
    seed_bits: int = 16
    seed: int = 1905
    photon_seed: int = 1900
    bits: int = 0
    through: float = 0.7


@dataclass(frozen=True)
class Turn:
    """One bit: what the machine bet, what fell, and how many seeds still fit after it."""

    bet: int
    bit: int
    left: int
    #: The one seed that still fits, or naught when there are more, or none.
    only: int


@dataclass(frozen=True)
class Figures:
    """What the page tells after ``setup.bits`` bits."""

    #: Seeds that still fit, and the only one, or ``None``.
    left: int
    only: int | None
    #: Bets counted and won, from the bit after :data:`LEARNING` on.
    counted: int
    won: int
    ones: int
    #: NIST's two P-values; ``None`` under :data:`TEST_BITS` bits.
    frequency_p: float | None
    runs_p: float | None
    #: Bits until the right seed stands alone, on average.
    usual_bits: float
    #: How long trying every seed once takes, s.
    search_s: float


@dataclass(frozen=True)
class Mirror:
    """The uneven mirror's bits, before and after von Neumann's trick."""

    raw: tuple[int, ...]
    raw_ones: int
    raw_p: float
    kept: int
    kept_ones: int
    kept_p: float


def _check(setup: Setup) -> None:
    if setup.source not in SOURCES:
        raise ValueError(f"the source is one of {', '.join(SOURCES)}")
    low, high = SEED_BITS
    for value, least, most, what in (
        (setup.seed_bits, low, high, "the seed's length, bits,"),
        (setup.seed, 1, 2**high, "the seed"),
        (setup.photon_seed, 0, _MASK, "the photons' draw"),
        (setup.bits, 0, MOST_BITS, "the bits so far"),
    ):
        if value != math.floor(value) or not least <= value <= most:
            raise ValueError(f"{what} is a whole number from {least} to {most}")
    if setup.seed > 2**setup.seed_bits:
        raise ValueError("the seed is no longer than its bits allow")
    if not THROUGH[0] <= setup.through <= THROUGH[1]:
        raise ValueError(f"the share let through is {THROUGH[0]} to {THROUGH[1]}")


def _step(state: int) -> int:
    return MULTIPLIER * state % MODULUS


def number_at(seed: int, index: int) -> int:
    """The generator's number ``index`` from ``seed``, which itself is number 0."""
    state = seed
    for _ in range(index):
        state = _step(state)
    return state


def _upper(state: int) -> int:
    """The bit of a number: 1 in the upper half of the range."""
    return 1 if 2 * state >= MODULUS else 0


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _DRAW_STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _photons(seed: int, count: int, through: float) -> tuple[int, ...]:
    """``count`` photons at a mirror that lets the share ``through`` pass: 1 behind it, 0 thrown back."""
    return tuple(1 if _draw(seed, i) < through else 0 for i in range(count))


def _fallen(setup: Setup) -> tuple[int, ...]:
    """The :data:`MOST_BITS` bits of the setup's source."""
    if setup.source == "photon":
        return _photons(setup.photon_seed, MOST_BITS, 0.5)
    if setup.source == "pi":
        return tuple(_PI >> (MOST_BITS - 1 - i) & 1 for i in range(MOST_BITS))
    state = number_at(setup.seed, 1)
    out = []
    for _ in range(MOST_BITS):
        state = _step(state)
        out.append(_upper(state))
    return tuple(out)


def watch(setup: Setup) -> tuple[Turn, ...]:
    """The machine at work over all :data:`MOST_BITS` bits of the source, whatever ``setup.bits`` says."""
    _check(setup)
    seeds = list(range(1, 2**setup.seed_bits + 1))
    states = [_step(_step(seed)) for seed in seeds]
    last = 1
    turns = []
    for bit in _fallen(setup):
        ones = sum(_upper(state) for state in states)
        bet = last if not states else 1 if 2 * ones >= len(states) else 0
        fits = [i for i, state in enumerate(states) if _upper(state) == bit]
        seeds = [seeds[i] for i in fits]
        states = [_step(states[i]) for i in fits]
        turns.append(Turn(bet=bet, bit=bit, left=len(seeds), only=seeds[0] if len(seeds) == 1 else 0))
        last = bit
    return tuple(turns)


def frequency_p(bits: tuple[int, ...]) -> float:
    """NIST's frequency (monobit) test: ``erfc(|S|/√(2n))``, ``S`` the ones less the zeros."""
    return math.erfc(abs(2 * sum(bits) - len(bits)) / math.sqrt(2 * len(bits)))


def runs_p(bits: tuple[int, ...]) -> float:
    """NIST's runs test: ``erfc(|V − 2nπ(1 − π)|/(2√(2n)·π(1 − π)))``, ``V`` the runs and ``π`` the ones' share;
    naught where the ones' share is ``2/√n`` or more from a half, as NIST has it."""
    n = len(bits)
    share = sum(bits) / n
    if abs(share - 0.5) >= 2 / math.sqrt(n):
        return 0.0
    runs = 1 + sum(1 for a, b in pairwise(bits) if a != b)
    even = share * (1 - share)
    return math.erfc(abs(runs - 2 * n * even) / (2 * math.sqrt(2 * n) * even))


def _usual_bits(seed_bits: int) -> float:
    """``Σ_{n≥0} 1 − (1 − 2⁻ⁿ)^{2^k−1}``: the bits until none of the ``2^k − 1`` wrong seeds is left, on average."""
    wrong = 2**seed_bits - 1
    total = 1.0
    for n in range(1, seed_bits + 60):
        total -= math.expm1(wrong * math.log1p(-(2.0**-n)))
    return total


def search_s(seed_bits: int) -> float:
    """Seconds to try every seed of ``seed_bits`` bits once, at :data:`SEEDS_A_SECOND`."""
    if not 1 <= seed_bits <= LONGEST_SEED:
        raise ValueError(f"a seed is 1 to {LONGEST_SEED} bits long")
    return 2.0**seed_bits / SEEDS_A_SECOND


def figures(setup: Setup, turns: tuple[Turn, ...]) -> Figures:
    """The page's figures after ``setup.bits`` bits of ``turns``, which :func:`watch` gave."""
    _check(setup)
    fell = turns[: setup.bits]
    counted = fell[LEARNING:]
    bits = tuple(turn.bit for turn in fell)
    tested = len(bits) >= TEST_BITS
    left = fell[-1].left if fell else 2**setup.seed_bits
    return Figures(
        left=left,
        only=fell[-1].only if left == 1 else None,
        counted=len(counted),
        won=sum(1 for turn in counted if turn.bet == turn.bit),
        ones=sum(bits),
        frequency_p=frequency_p(bits) if tested else None,
        runs_p=runs_p(bits) if tested else None,
        usual_bits=_usual_bits(setup.seed_bits),
        search_s=search_s(setup.seed_bits),
    )


def mirror(setup: Setup) -> Mirror:
    """:data:`MIRROR_BITS` photons at the uneven mirror, and what von Neumann's trick keeps of them."""
    _check(setup)
    raw = _photons(setup.photon_seed, MIRROR_BITS, setup.through)
    kept = tuple(a for a, b in zip(raw[::2], raw[1::2], strict=True) if a != b)
    return Mirror(
        raw=raw[: 2 * MIRROR_PAIRS],
        raw_ones=sum(raw),
        raw_p=frequency_p(raw),
        kept=len(kept),
        kept_ones=sum(kept),
        kept_p=frequency_p(kept) if kept else 0.0,
    )
