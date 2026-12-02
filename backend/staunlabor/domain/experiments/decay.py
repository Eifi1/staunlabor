"""Decay with dice: a box of dice thrown again and again, every six taken out, and the count falls as a radioactive sample's.

The exhibit is a box of a hundred dice. Throw them all, take out every die
that shows a six, throw the rest, and again: nobody can say which die goes
next, yet the count falls the same way every time, by about half every four
throws, as a radioactive sample does.

**Why exponential.** A die has no memory: however often it was thrown, its
next throw shows a six with the same chance ``p = 1/6``. So every throw takes
out, on average, the same share ``p`` of the dice still in, and ``N₀`` dice
leave ``N₀·(1 − p)ᵏ`` after ``k`` throws: the law of decay ``N₀·e^(−λk)`` at
whole throws, with ``λ = ln(1/(1 − p)) = ln(6/5)`` per throw. Half the dice
are gone, on average, after ``k½ = ln 2/λ = 3.80`` throws, a quarter left
after twice that, whatever the count. A die of ``s`` faces with ``m`` of them
taken out has ``p = m/s``.

**How wide it scatters.** One throw of ``N`` dice takes out a binomial number
of them, ``N·p`` on average, scattering by ``√(N·p·(1 − p))``. The count after
``k`` throws is binomial too: each die is still in with the chance
``qᵏ = (1 − p)ᵏ``, whatever the others do, so it scatters by
``√(N₀·qᵏ·(1 − qᵏ))``. The engine steps the mean and the variance throw by
throw, the variance by the law of total variance (the next throw's own
scatter, ``N·p·(1 − p)``, on top of what the count already scattered, shrunk
by ``q²``); the closed forms are the checks' (``domain/checks/decay.py``).

**How it is computed.** The dice are thrown, one draw each per throw, from a
generator of this module's own, Mulberry32 (galton's, written again here so a
change there unchecks nothing here), whose 32-bit integer steps a browser
repeats bit for bit: a seed is the same run in the engine, the tests and the
page. Throw after throw, the dice still in, in their places' order, take the
next draws; a draw ``u`` shows the face ``⌊u·s⌋ + 1``, and a die goes out when
its face is one of the ``m`` highest (the six, on the exhibit's die). The run
goes on until the box is empty.

**What it leaves out.** Dice that are not fair, or land on an edge; a hand
that miscounts. And the time between throws: a die can go only at a throw,
where an atom can go at any instant. That is why the dice's rate,
``ln(6/5) = 0.182`` per throw, is a little more than their chance ``1/6``:
taking ``1/6`` for the rate of ``dN/dt = −λN`` would give a half-life of
``6·ln 2 = 4.16`` throws, not the dice's 3.80. The smaller ``p``, the closer
the two.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: The exhibit's box: a hundred ordinary dice, the sixes taken out.
EXHIBIT_DICE = 100
EXHIBIT_SIDES = 6
EXHIBIT_MARKED = 1
#: The page's first run: the year Rutherford found the half-life's principle
#: (Wikipedia, "Half-life").
EXHIBIT_SEED = 1907
#: The dice the page offers, by their faces.
DICE = (4, 6, 8, 10, 12, 20)
#: The most dice in the box.
MOST_DICE = 1000
#: The most throws of one run: a die outlives them with the chance
#: (19/20)¹⁰⁰⁰ ≈ 5·10⁻²³ on the slowest die the page offers, so a run stops
#: here only in name.
MOST_THROWS = 1000

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Run:
    """One run of the box from one seed, throw after throw until it is empty."""

    #: The dice in the box before the first throw and after each one: ``N₀``
    #: first, ``0`` last.
    counts: tuple[int, ...]
    #: Each die's faces, by its place in the box, one per throw it took part
    #: in: the last one is the face that took it out.
    faces: tuple[tuple[int, ...], ...]
    #: Each die's throw on which it went out, ``1`` for the first.
    lifetimes: tuple[int, ...]


@dataclass(frozen=True)
class Curve:
    """What the box does on average, throw by throw: the mean count and its spread."""

    mean: tuple[float, ...]
    spread: tuple[float, ...]


@dataclass(frozen=True)
class Figures:
    """What a die of ``s`` faces, ``m`` of them taken out, does on average."""

    #: The chance a die goes out on one throw, ``m/s``.
    p: float
    #: The decay constant per throw, ``ln(1/(1 − p))``.
    rate: float
    #: The throws after which half the dice are gone on average, ``ln 2/λ``.
    half_life: float
    #: The half-life ``dN/dt = −p·N`` would give, taking the chance for the
    #: rate: ``ln 2/p``, longer than the dice's.
    continuous_half_life: float
    #: The throws a die stays on average, the one that takes it out counted: ``1/p``.
    mean_life: float
    #: The throws until the box is empty, on average, for ``N₀`` dice.
    empty_after: float


def _die(sides: int, marked: int) -> None:
    if sides not in DICE:
        raise ValueError(f"a die has one of {DICE} faces")
    if not 1 <= marked < sides:
        raise ValueError("at least one face is taken out, and at least one stays")


def _count(dice: int) -> None:
    if not 1 <= dice <= MOST_DICE:
        raise ValueError(f"a box holds 1 to {MOST_DICE} dice")


def _chance(p: float) -> None:
    if not 0 < p < 1:
        raise ValueError("a die goes out with a chance strictly between 0 and 1")


def _seeded(seed: int) -> None:
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def chance(sides: int, marked: int) -> float:
    """The chance a die of ``sides`` faces shows one of the ``marked`` taken out."""
    _die(sides, marked)
    return marked / sides


def rate(p: float) -> float:
    """The decay constant per throw, ``λ = ln(1/(1 − p))``: ``N₀·e^(−λk)`` is
    ``N₀·(1 − p)ᵏ`` at every whole throw ``k``."""
    _chance(p)
    return -math.log1p(-p)


def expected(dice: int, p: float, throws: float) -> float:
    """The decay law between the throws: ``N₀·e^(−λt)``, the curve through the
    mean count at every whole throw, drawn smooth."""
    _count(dice)
    if throws < 0:
        raise ValueError("no throws before the first")
    return dice * math.exp(-rate(p) * throws)


def continuous(dice: int, p: float, throws: float) -> float:
    """What ``dN/dt = −p·N`` would leave, taking the chance per throw for the
    rate: ``N₀·e^(−p·t)``, above the dice's curve, the more so the larger ``p``."""
    _count(dice)
    _chance(p)
    if throws < 0:
        raise ValueError("no throws before the first")
    return dice * math.exp(-p * throws)


def curve(dice: int, p: float, throws: int) -> Curve:
    """The mean count and its spread before the first throw and after each of
    ``throws``, stepped as the dice are thrown: each throw takes out ``p`` of
    the mean, and adds its own binomial variance ``N·p·(1 − p)`` to what the
    count already scattered, shrunk by ``(1 − p)²``."""
    _count(dice)
    _chance(p)
    if not 0 <= throws <= MOST_THROWS:
        raise ValueError(f"0 to {MOST_THROWS} throws")
    q = 1 - p
    mean = [float(dice)]
    variance = [0.0]
    for _ in range(throws):
        variance.append(q * q * variance[-1] + p * q * mean[-1])
        mean.append(q * mean[-1])
    return Curve(mean=tuple(mean), spread=tuple(math.sqrt(v) for v in variance))


def empty_after(dice: int, p: float) -> float:
    """The throws until the last die is out, on average: ``Σₖ P(T > k)`` with
    ``P(T > k) = 1 − (1 − qᵏ)^N₀``, the chance that some die is still in after
    ``k`` throws, summed until it is too small to count."""
    _count(dice)
    _chance(p)
    q = 1 - p
    total = 1.0
    for k in range(1, 100 * MOST_THROWS):
        term = -math.expm1(dice * math.log1p(-(q**k)))
        total += term
        if term < 1e-16 * total:
            return total
    raise ValueError("the box does not empty")  # pragma: no cover - p > 0 always ends it


def figures(dice: int, sides: int, marked: int) -> Figures:
    p = chance(sides, marked)
    lam = rate(p)
    return Figures(
        p=p,
        rate=lam,
        half_life=math.log(2) / lam,
        continuous_half_life=math.log(2) / p,
        mean_life=1 / p,
        empty_after=empty_after(dice, p),
    )


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)``, one after the other."""
    state = seed
    while True:
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


def uniforms(seed: int, count: int) -> tuple[float, ...]:
    """The first ``count`` draws from ``seed``: the generator the page repeats."""
    _seeded(seed)
    if not 0 <= count <= 100 * MOST_DICE:
        raise ValueError("too many draws")
    draws = _draws(seed)
    return tuple(next(draws) for _ in range(count))


def throw(dice: int, sides: int, marked: int, seed: int) -> Run:
    """A run of the box from ``seed``: every die still in thrown, throw after
    throw, the ones showing a face taken out removed, until none is left."""
    _count(dice)
    _die(sides, marked)
    _seeded(seed)
    draws = _draws(seed)
    out_from = sides - marked
    faces: list[list[int]] = [[] for _ in range(dice)]
    lifetimes = [0] * dice
    inside = list(range(dice))
    counts = [dice]
    for k in range(1, MOST_THROWS + 1):
        if not inside:
            break
        staying = []
        for i in inside:
            face = int(next(draws) * sides) + 1
            faces[i].append(face)
            if face > out_from:
                lifetimes[i] = k
            else:
                staying.append(i)
        inside = staying
        counts.append(len(inside))
    return Run(counts=tuple(counts), faces=tuple(tuple(f) for f in faces), lifetimes=tuple(lifetimes))
