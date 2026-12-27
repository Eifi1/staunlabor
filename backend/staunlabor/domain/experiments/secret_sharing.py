"""Three of five open the safe (the page ``secretshare``): a safe's number is dealt out to
five people so that any three of them find it and any two know nothing at all.

**The way** is Adi Shamir's ("How to share a secret", *Commun. ACM* 22, 612, 1979; read in
Benny Chor's copy at cs.tau.ac.il). The number ``S`` is where a curve starts:
``f(x) = S + a₁x + a₂x²`` with two coefficients drawn by chance, and person ``x`` gets the
point ``f(x)``. Three points fix such a curve and with it ``f(0) = S`` (:func:`opened`,
Lagrange's formula at nought). Two do not: through them and **every** number at nought goes
exactly one curve.

**With remainders.** All of it is reckoned modulo a prime ``p`` larger than every number and
every person. Then a division always comes out, each of the ``p`` numbers is met by equally
many curves, and two shares say nothing. Wikipedia ("Shamir's secret sharing") shows on an
example what goes wrong without: a share in plain whole numbers tells whether the number is
even. :func:`possible` lists what is left after some shares are known, for both ways of
reckoning. In plain numbers the coefficients are whole numbers from 0 to ``p − 1``, and the
people know that; the bound is this page's, so that the two ways differ in nothing else.

**With padlocks** the same needs one lock for every group that must not get in
(:func:`cabinet`): Shamir's paper has the example, eleven scientists of whom six open the
cabinet, 462 locks and 252 keys each.

**What it leaves out:** that nobody notices a wrong share when only three come (the safe's
number then comes out wrong), that the number stands in one place when it is dealt out and
again when it is put together, and how real programs draw their chance and cut a long key
into pieces. The primes here are small enough to try every number.
"""

from __future__ import annotations

import math
from collections.abc import Mapping
from dataclasses import dataclass, replace
from itertools import combinations
from typing import Literal

#: The people, who are the places on the curve, and how many of them open the safe.
PEOPLE = (1, 2, 3, 4, 5)
NEEDED = 3
#: The primes: the page's, for the numbers from 0 to 100, and that of Wikipedia's example.
PRIMES = (101, 1613)
#: The first of the page's draws and the most.
MOST_SEED = 9999
#: The cabinet with padlocks: the people it may have, and the fewest who open it.
CABINET_PEOPLE = (3, 11)
LEAST_NEEDED = 2

#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF

Reckoning = Literal["remainders", "plain"]


@dataclass(frozen=True)
class Safe:
    """The safe's number, the curve's two coefficients, the prime, how it is reckoned, who has come,
    and the number that is tried."""

    secret: int = 37
    a1: int = 71
    a2: int = 18
    prime: int = 101
    reckoning: Reckoning = "remainders"
    present: tuple[int, ...] = (2, 4)
    guess: int = 60


@dataclass(frozen=True)
class Trial:
    """The curve from the tried number through the first two shares there are, its coefficients (with
    remainders the nearest to nought, in plain numbers fractions too), whether it is one the
    dealer may have drawn, and who of those present it misses."""

    a1: float
    a2: float
    fits: bool
    missed: tuple[int, ...]


@dataclass(frozen=True)
class SafeFigures:
    """Everybody's share, the number the shares there are open the safe with (none with too few),
    the numbers still possible, and the curve tried."""

    shares: tuple[int, ...]
    opened: int | None
    possible: tuple[int, ...]
    trial: Trial


@dataclass(frozen=True)
class Cabinet:
    """A cabinet with padlocks: how many, the keys each person carries, and for every lock who lacks its key."""

    locks: int
    keys: int
    without: tuple[tuple[int, ...], ...]


def _whole(value: int, least: int, most: int, what: str) -> None:
    if int(value) != value or not least <= value <= most:
        raise ValueError(f"{what}: a whole number from {least} to {most}")


def _check(safe: Safe) -> None:
    if safe.prime not in PRIMES:
        raise ValueError(f"the prime is one of {PRIMES[0]} and {PRIMES[1]}")
    if safe.reckoning not in ("remainders", "plain"):
        raise ValueError("reckoned with remainders or in plain numbers")
    for value, what in (
        (safe.secret, "the safe's number"),
        (safe.a1, "the first coefficient"),
        (safe.a2, "the second coefficient"),
        (safe.guess, "the number tried"),
    ):
        _whole(value, 0, safe.prime - 1, what)
    if any(x not in PEOPLE for x in safe.present) or list(safe.present) != sorted(set(safe.present)):
        raise ValueError("those present: the numbers of different people, in order")


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def coefficients(seed: int, prime: int) -> tuple[int, int]:
    """The curve's two coefficients drawn from ``seed``, each from 0 to ``prime − 1`` with the same chance."""
    _whole(seed, 0, MOST_SEED, "a seed is")
    return math.floor(_draw(seed, 0) * prime), math.floor(_draw(seed, 1) * prime)


def _inverse(value: int, prime: int) -> int:
    """The number that times ``value`` leaves the remainder 1: ``value^(p−2)``, by Fermat's little theorem."""
    return pow(value % prime, prime - 2, prime)


def opened(points: Mapping[int, int], prime: int | None) -> int:
    """The number three shares open the safe with: Lagrange's formula at nought,
    ``Σ yⱼ Π xₘ/(xₘ − xⱼ)``; with remainders for a ``prime``, in plain numbers without."""
    if len(points) != NEEDED:
        raise ValueError(f"the safe takes {NEEDED} shares")
    top, below = 0, 1
    for x, y in points.items():
        over = math.prod(m for m in points if m != x)
        under = math.prod(m - x for m in points if m != x)
        top, below = top * under + y * over * below, below * under
        if prime is not None:
            top, below = top % prime, below % prime
    return top // below if prime is None else top * _inverse(below, prime) % prime


def _nearest(value: int, prime: int) -> int:
    """The remainder of ``value`` that lies nearest to nought: 71 of 101 is −30, the same place on the roll."""
    rest = value % prime
    return rest - prime if 2 * rest > prime else rest


def _curve(safe: Safe, points: list[tuple[int, int]], guess: int) -> tuple[float, float]:
    """The coefficients of the curve from ``guess`` through at most two points; with fewer, the straightest."""
    plain = safe.reckoning == "plain"
    if not points:
        return 0, 0
    x1, r1 = points[0][0], points[0][1] - guess
    if len(points) == 1:
        if plain:
            return _plain_through_one(x1, r1, safe.prime)
        return _nearest(r1 * _inverse(x1, safe.prime), safe.prime), 0
    x2, r2 = points[1][0], points[1][1] - guess
    below = x1 * x2 * (x2 - x1)
    first, second = r1 * x2 * x2 - r2 * x1 * x1, r2 * x1 - r1 * x2
    if plain:
        return first / below, second / below
    back = _inverse(below, safe.prime)
    return _nearest(first * back, safe.prime), _nearest(second * back, safe.prime)


def _plain_through_one(x: int, rise: int, prime: int) -> tuple[float, float]:
    """Plain coefficients with ``a₁x + a₂x² = rise``: the least ``a₂`` that keeps ``a₁`` below the
    prime; if ``x`` does not go into the rise there are no whole ones, and it is the straight line."""
    if rise % x:
        return rise / x, 0
    slope = rise // x
    a2 = max(0, -(-(slope - (prime - 1)) // x))
    return slope - a2 * x, a2


def _drawable(value: float, prime: int) -> bool:
    """Whether the dealer may have drawn it as a plain coefficient."""
    return value == math.floor(value) and 0 <= value < prime


def _trial(safe: Safe, points: list[tuple[int, int]], guess: int) -> Trial:
    a1, a2 = _curve(safe, points[:2], guess)
    plain = safe.reckoning == "plain"
    missed = []
    # The first two are on the curve by its making; asked again, a fraction's rounding would miss them.
    for x, y in points[2:]:
        off = guess + a1 * x + a2 * x * x - y
        if abs(off) > 1e-6 if plain else off % safe.prime:
            missed.append(x)
    whole = not plain or (_drawable(a1, safe.prime) and _drawable(a2, safe.prime))
    return Trial(a1=a1, a2=a2, fits=whole and not missed, missed=tuple(missed))


def possible(safe: Safe) -> tuple[int, ...]:
    """Every number of the safe for which the dealer may have drawn a curve that gives the shares there are."""
    points = _points(safe)
    return tuple(guess for guess in range(safe.prime) if _trial(safe, points, guess).fits)


def _shares(safe: Safe) -> tuple[int, ...]:
    plain = tuple(safe.secret + safe.a1 * x + safe.a2 * x * x for x in PEOPLE)
    return plain if safe.reckoning == "plain" else tuple(y % safe.prime for y in plain)


def _points(safe: Safe) -> list[tuple[int, int]]:
    shares = _shares(safe)
    return [(x, shares[x - 1]) for x in safe.present]


def figures(safe: Safe) -> SafeFigures:
    """Everything the page shows of one safe."""
    _check(safe)
    points = _points(safe)
    prime = None if safe.reckoning == "plain" else safe.prime
    return SafeFigures(
        shares=_shares(safe),
        opened=opened(dict(points[:NEEDED]), prime) if len(points) >= NEEDED else None,
        possible=possible(safe),
        trial=_trial(safe, points, safe.guess),
    )


def fan(safe: Safe, guesses: tuple[int, ...]) -> tuple[Trial, ...]:
    """The trick's curves: from each of the numbers through the first two shares, in plain numbers, fractions allowed."""
    plain = replace(safe, reckoning="plain")
    _check(plain)
    return tuple(_trial(plain, _points(plain), guess) for guess in guesses)


def cabinet(people: int, needed: int) -> Cabinet:
    """The padlocks that let any ``needed`` of the ``people`` in and no fewer: every group of
    ``needed − 1`` must lack a key that everybody else has, so each such group has a lock of its own."""
    _whole(people, *CABINET_PEOPLE, "the people at the cabinet")
    _whole(needed, LEAST_NEEDED, people, "those who open it")
    without = tuple(combinations(range(1, people + 1), needed - 1))
    return Cabinet(locks=len(without), keys=sum(1 not in group for group in without), without=without)
