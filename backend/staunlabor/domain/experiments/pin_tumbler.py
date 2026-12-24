"""The pin tumbler lock: five little pins stand in the way, and only a key that lifts
every one of them to exactly the right height lets the cylinder turn (the page ``lock``).

In the cylinder's housing sits a plug that turns; pins under springs reach from the
housing into it. Each pin is cut through once. A key lifts the pins, and where all the
cuts lie at the plug's edge, the shear line, nothing reaches across it any more and the
plug turns. The source is M. Blaze, "Cryptology and Physical Security: Rights
Amplification in Master-Keyed Mechanical Locks" (preprint of 2003, the paper in *IEEE
Security & Privacy* 1(2)), read here **for the counting only**: what the paper does with
a lock and its key is not modelled, and nothing here says how to open a lock without one.

**The key** is a row of cuts, one for each pin, each one of ``D`` standard depths; depth
1 lifts its pin highest, ``D`` least (Blaze's notation). "Typically, the number of pins
is in the range of four to seven, and the number of possible depths ranges from four to
ten": the bounds here.

**How many keys** (:func:`count`). Without any restriction ``D^P``. Makers do restrict
neighbouring cuts: a very high one next to a very low one leaves the key no room for the
flank between them, so two neighbours may differ by at most ``m`` steps (Maximum Adjacent
Cut Specification). Counted exactly, pin by pin: ``w_1(a) = 1`` and
``w_{i+1}(b) = Σ w_i(a)`` over all ``a`` with ``|a − b| ≤ m``. No source fetched gives
the recursion or its counts; it is derived and held to a count by trying every key.

**Which keys turn it** (:func:`figures`). Every pin has to have a cut at the shear line,
all at once, or the plug stays blocked. In a master-keyed lock each pin is cut through
twice, once for the tenant's key and once for the master key; the pins do not know of
each other, so every mixture of the two rows turns the lock too, ``2^P`` of them if all
pins are cut twice, less those that break the makers' rule. The chance that a randomly
cut key fits is the keys that turn it over all the keys the rule allows; its binary
logarithm says how many yes-or-no questions the lock asks at once.

**A lock drawn at random** (:func:`drawn`). Every allowed row is as likely as any other:
drawn pin by pin, weighted by the number of rows each depth still leaves, from Mulberry32,
the site's generator. The master key is drawn among the rows that differ from the
tenant's at every pin, as in the scheme Blaze calls Total Position Progression.

**The exhibit's lock** (:class:`Lock`): five pins, seven depths and at most four steps
between neighbours, the example Blaze gives for the rule. The rows themselves are made up.

**What it leaves out.** Every tolerance: a pin here is at the line or it is not, while a
real lock has some play and a key wears. The keyway's profile, which keeps most foreign
keys out before a pin is touched. Makers do not use all allowed rows (hardly a key with
five equal cuts), nor each equally often. Anything but a key.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: How many pins and how many depths locks typically have (Blaze, section 2.2).
LEAST_PINS = 4
MOST_PINS = 7
LEAST_DEPTHS = 4
MOST_DEPTHS = 10
#: The tightest rule for neighbouring cuts; from ``depths − 1`` on it forbids nothing.
LEAST_STEP = 2

#: Mulberry32's step, added to the state for every draw, and the 32 bits kept.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Lock:
    """A lock and the key in it."""

    #: D: how many standard depths a cut can have; 1 lifts its pin highest.
    depths: int = 7
    #: m: by how many steps two neighbouring cuts may differ.
    step: int = 4
    #: The tenant's key, the master key, and whether the pins are cut for it too.
    code: tuple[int, ...] = (2, 5, 3, 6, 4)
    master: tuple[int, ...] = (4, 2, 5, 3, 6)
    mastered: bool = False
    #: The visitor's key: at first two of its five cuts are wrong.
    key: tuple[int, ...] = (3, 5, 3, 2, 4)

    def __post_init__(self) -> None:
        _check_size(len(self.code), self.depths, self.step)
        for row in (self.code, self.master, self.key):
            if len(row) != len(self.code):
                raise ValueError("every key has a cut for every pin")
            if any(isinstance(a, bool) or not isinstance(a, int) or not 1 <= a <= self.depths for a in row):
                raise ValueError(f"a cut is a whole depth from 1 to {self.depths}")
        if steep_at(self.code, self.step) is not None or steep_at(self.master, self.step) is not None:
            raise ValueError("the lock's own keys keep the rule for neighbouring cuts")


def _whole(value: int, least: int, most: int) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and least <= value <= most


def _check_size(pins: int, depths: int, step: int) -> None:
    if not _whole(pins, LEAST_PINS, MOST_PINS):
        raise ValueError(f"a lock has {LEAST_PINS} to {MOST_PINS} pins")
    if not _whole(depths, LEAST_DEPTHS, MOST_DEPTHS):
        raise ValueError(f"a cut has {LEAST_DEPTHS} to {MOST_DEPTHS} depths")
    if not _whole(step, LEAST_STEP, MOST_DEPTHS - 1):
        raise ValueError(f"neighbouring cuts differ by up to {LEAST_STEP} to {MOST_DEPTHS - 1} steps")


def steep_at(row: Sequence[int], step: int) -> int | None:
    """The first cut whose next neighbour is more than ``step`` away; ``None`` if the row keeps the rule."""
    return next((i for i in range(len(row) - 1) if abs(row[i] - row[i + 1]) > step), None)


def _left(choices: Sequence[Sequence[int]], step: int) -> list[list[int]]:
    """For every pin and each of its ``choices``, how many allowed rows go on from there to the last pin."""
    table = [[1] * len(choices[-1])]
    for i in range(len(choices) - 2, -1, -1):
        after = table[0]
        table.insert(
            0,
            [sum(w for b, w in zip(choices[i + 1], after, strict=True) if abs(a - b) <= step) for a in choices[i]],
        )
    return table


def count(choices: Sequence[Sequence[int]], step: int) -> int:
    """How many rows take one of its ``choices`` at every pin and keep the rule."""
    return sum(_left(choices, step)[0])


def allowed(pins: int, depths: int, step: int) -> int:
    """N: how many different keys the rule leaves of the ``depths ** pins``."""
    _check_size(pins, depths, step)
    return count([range(1, depths + 1)] * pins, step)


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return (t ^ (t >> 14)) / 4294967296


def _row(choices: Sequence[Sequence[int]], step: int, seed: int, first: int) -> tuple[int, ...]:
    """One allowed row, each as likely as any other, from the draws ``first`` on, one a pin."""
    table = _left(choices, step)
    row: list[int] = []
    for i, (depths, left) in enumerate(zip(choices, table, strict=True)):
        open_ = [(a, w) for a, w in zip(depths, left, strict=True) if not row or abs(a - row[-1]) <= step]
        at = math.floor(_draw(seed, first + i) * sum(w for _, w in open_))
        for a, w in open_:
            if at < w:
                row.append(a)
                break
            at -= w
    return tuple(row)


def drawn(pins: int, depths: int, step: int, seed: int) -> Lock:
    """A lock from ``seed``: the tenant's key, a master key that differs from it at every pin, and
    a stranger's key, each drawn evenly among the allowed ones."""
    _check_size(pins, depths, step)
    if not _whole(seed, 0, _MASK):
        raise ValueError("a seed is a whole number of 32 bits")
    every = [range(1, depths + 1)] * pins
    code = _row(every, step, seed, 0)
    others = [[a for a in range(1, depths + 1) if a != c] for c in code]
    return Lock(
        depths=depths,
        step=step,
        code=code,
        master=_row(others, step, seed, pins),
        key=_row(every, step, seed, 2 * pins),
    )


@dataclass(frozen=True)
class LockFigures:
    #: For every pin, by how many steps the nearer of its cuts misses the shear line:
    #: above it positive (lifted too far), below it negative, at it naught.
    off: tuple[int, ...]
    #: How many pins have a cut at the line.
    at_line: int
    #: The first cut too far from its next neighbour, or None.
    steep: int | None
    #: Whether the key is one the rule allows and every pin is at the line.
    opens: bool
    #: D^P, and N, what the rule leaves of it.
    all_keys: int
    keys: int
    #: The mixtures of the lock's cuts, and K, those the rule allows.
    mixtures: int
    opening: int
    #: K/N: the chance that a randomly cut key fits, and log2(N/K).
    chance: float
    bits: float


def _cuts(lock: Lock) -> list[list[int]]:
    """The depths that bring a cut of each pin to the shear line: one, or two where it is mastered."""
    if not lock.mastered:
        return [[c] for c in lock.code]
    return [[c] if c == m else [c, m] for c, m in zip(lock.code, lock.master, strict=True)]


def figures(lock: Lock) -> LockFigures:
    """The page's numbers for ``lock`` with the visitor's key in it."""
    cuts = _cuts(lock)
    off = tuple(min((c - a for c in pin), key=abs) for pin, a in zip(cuts, lock.key, strict=True))
    at_line = off.count(0)
    steep = steep_at(lock.key, lock.step)
    keys = allowed(len(lock.code), lock.depths, lock.step)
    opening = count(cuts, lock.step)
    return LockFigures(
        off=off,
        at_line=at_line,
        steep=steep,
        opens=steep is None and at_line == len(off),
        all_keys=lock.depths ** len(lock.code),
        keys=keys,
        mixtures=math.prod(len(pin) for pin in cuts),
        opening=opening,
        chance=opening / keys,
        bits=math.log2(keys / opening),
    )


def by_pins(depths: int, step: int) -> list[tuple[int, int, int, float]]:
    """The trick's chart: for four to seven pins, ``D^P``, the keys the rule leaves, and those
    keys to each one that fits where every pin is cut twice and the rule allows all ``2^P`` mixtures."""
    return [
        (pins, depths**pins, allowed(pins, depths, step), allowed(pins, depths, step) / 2**pins)
        for pins in range(LEAST_PINS, MOST_PINS + 1)
    ]
