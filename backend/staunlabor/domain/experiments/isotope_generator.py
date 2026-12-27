"""Milking atoms (the page ``atommilk``): technetium-99m grows back in a column of molybdenum-99 and is washed out again.

A clinic's technetium lasts six hours, so nobody keeps a stock of it. It keeps the mother instead: molybdenum-99, which lasts
eleven times as long, sits in a small column, and what it decays to is washed out with salt water, every morning.

**The model.** The mother's decays a second fall as ``A(t) = A₀·2^(−t/T₁)``. Of a hundred of them 87.6 make technetium-99m,
the rest go straight to technetium-99. A milking takes all the technetium out, and from then on the column holds, ``w`` hours
later and with ``A`` the mother's decays at the milking,

    ``B(w) = p·A·λ₂/(λ₂ − λ₁)·(e^(−λ₁w) − e^(−λ₂w))``,

the solution of ``dN₂/dt = p·λ₁N₁ − λ₂N₂`` with ``B = λ₂N₂``. It is fullest where as many are born as die, after
``ln(λ₂/λ₁)/(λ₂ − λ₁)``, 22.8 hours, whatever the mother has left. Everything is told in GBq, a billion decays a second.

**The atoms.** ``kinds`` follows four hundred single atoms: two draws of Mulberry32 (``decay``'s, written again here so that a
change there unchecks nothing here) give each its hour of decay, a third says whether it becomes technetium-99m. They show the
chance behind the curve; no figure is counted from them.

**Sources**, read on 2026-12-26: the half-lives, NUBASE2020 (its data file); the share 87.6(19) %, the LNHB's table for Mo-99;
the equations, Lamson, Hotte and Ice, "Practical Generator Kinetics", J. Nucl. Med. Technol. 4, 21 (1976).

**Left out:** that a real wash brings only part of the technetium (that paper reckons with 95 per cent), the time the wash
takes, traces of molybdenum in the flask, and the technetium-99's own decay (half-life 211 100 years).
"""

from __future__ import annotations

import math
from collections.abc import Iterator, Sequence
from dataclasses import dataclass
from itertools import pairwise

#: Half-lives, h: molybdenum-99 and technetium-99m (NUBASE2020).
MOTHER_H = 65.932
DAUGHTER_H = 6.0066
#: The share of the mother's decays that make technetium-99m (LNHB).
SHARE = 0.876
#: The mother's decays at the start, GBq; assumed, as the examples of Morrissey's letter.
START_GBQ = 100.0
#: A column stays a week, h.
WEEK_H = 168.0
#: The longest wait between two milkings by the clock, h.
MOST_EVERY_H = 72.0
#: How many single atoms are followed.
ATOMS = 400
#: The course has a point at least every so many hours.
STEP_H = 1.0

_MOTHER_RATE = math.log(2) / MOTHER_H
_DAUGHTER_RATE = math.log(2) / DAUGHTER_H

#: What an atom is just now: the mother; technetium-99m or spent technetium in the column; the same in the last flask; gone
#: with an earlier flask.
MOTHER, FRESH, SPENT, FLASK_FRESH, FLASK_SPENT, GONE = range(6)

_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Cow:
    """The column at a moment of its week."""

    #: Milked by the clock every so many hours; 0 is never.
    every: float = 24.0
    #: Hours since the week began, the column freshly washed.
    hours: float = 30.0


@dataclass(frozen=True)
class CowFigures:
    """What there is at that moment; decays in GBq."""

    mother: float
    #: Technetium-99m in the column.
    column: float
    #: That, as a share of the most this round can reach.
    fullness: float
    #: Hours since the last milking, or since the start.
    since: float
    #: How often it was milked.
    count: int
    #: What the last milking brought, and what of it is left now.
    portion: float
    flask: float
    #: All portions together, each at its own milking.
    total: float


@dataclass(frozen=True)
class Moment:
    """A point of the course."""

    hours: float
    mother: float
    column: float


def _check(every: float, hours: float, by_hand: Sequence[float]) -> None:
    if not (every == 0 or 1 <= every <= MOST_EVERY_H):
        raise ValueError(f"milked every 1 to {MOST_EVERY_H:.0f} hours, or never")
    if not all(0 <= t <= WEEK_H for t in (hours, *by_hand)):
        raise ValueError(f"the week has 0 to {WEEK_H:.0f} hours")


def mother(hours: float) -> float:
    """The molybdenum's decays, GBq."""
    return START_GBQ * 2 ** (-hours / MOTHER_H)


def born(hours: float) -> float:
    """How many atoms of technetium-99m are born, a billion a second."""
    return SHARE * mother(hours)


def regrown(milked: float, hours: float) -> float:
    """The technetium-99m in the column at ``hours``, last washed out at ``milked``, GBq."""
    wait = hours - milked
    grown = math.exp(-_MOTHER_RATE * wait) - math.exp(-_DAUGHTER_RATE * wait)
    return born(milked) * _DAUGHTER_RATE / (_DAUGHTER_RATE - _MOTHER_RATE) * grown


def best_wait() -> float:
    """After so many hours the column is at its fullest."""
    return math.log(_DAUGHTER_RATE / _MOTHER_RATE) / (_DAUGHTER_RATE - _MOTHER_RATE)


def milkings(every: float, by_hand: Sequence[float] = ()) -> list[float]:
    """The hours of the week at which the column is milked, by the clock and by hand."""
    _check(every, 0, by_hand)
    by_clock = [k * every for k in range(1, math.floor(WEEK_H / every) + 1)] if every else []
    return sorted({*by_clock, *by_hand})


def figures(cow: Cow, by_hand: Sequence[float] = ()) -> CowFigures:
    """What there is at a moment, with the milkings done by then."""
    _check(cow.every, cow.hours, by_hand)
    done = [0.0, *(t for t in milkings(cow.every, by_hand) if t <= cow.hours)]
    portions = [regrown(before, at) for before, at in pairwise(done)]
    last = done[-1]
    since = cow.hours - last
    column = regrown(last, cow.hours)
    portion = portions[-1] if portions else 0.0
    return CowFigures(
        mother=mother(cow.hours),
        column=column,
        fullness=column / regrown(last, last + best_wait()),
        since=since,
        count=len(portions),
        portion=portion,
        flask=portion * 2 ** (-since / DAUGHTER_H),
        total=math.fsum(portions),
    )


def course(every: float, by_hand: Sequence[float] = ()) -> list[Moment]:
    """The whole week as it will go: at a milking two points, before and after it."""
    moments: list[Moment] = []
    last = 0.0
    for end in (*milkings(every, by_hand), WEEK_H):
        # None after a milking at the very end: one point, the empty column.
        steps = math.ceil((end - last) / STEP_H)
        for k in range(steps + 1):
            at = last + (end - last) * k / max(1, steps)
            moments.append(Moment(at, mother(at), regrown(last, at)))
        last = end
    return moments


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32: the same numbers from 0 to 1 here and in a browser."""
    state = seed & _MASK
    while True:
        state = (state + 0x6D2B79F5) & _MASK
        z = state
        z = ((z ^ (z >> 15)) * (z | 1)) & _MASK
        z ^= (z + ((z ^ (z >> 7)) * (z | 61) & _MASK)) & _MASK
        yield ((z ^ (z >> 14)) & _MASK) / 2**32


def _kind(leaves: float, dies: float, times: Sequence[float], hours: float) -> int:
    """``MOTHER`` to ``GONE`` for one atom, from its two hours of decay and the milkings done by now."""
    if hours < leaves:
        return MOTHER
    fresh = hours < dies
    washed = next((t for t in times if t >= leaves), None)
    if washed is None:
        return FRESH if fresh else SPENT
    if washed != times[-1]:
        return GONE
    return FLASK_FRESH if fresh else FLASK_SPENT


def kinds(cow: Cow, by_hand: Sequence[float], seed: int) -> list[int]:
    """What each of the four hundred atoms is just now; the same seed is the same week."""
    _check(cow.every, cow.hours, by_hand)
    times = [t for t in milkings(cow.every, by_hand) if t <= cow.hours]
    draws = _draws(seed)
    found = []
    for _ in range(ATOMS):
        leaves = -math.log(1 - next(draws)) / _MOTHER_RATE
        lasts = -math.log(1 - next(draws)) / _DAUGHTER_RATE
        # The rest of the mother's decays skip the technetium that lasts six hours.
        dies = leaves + lasts if next(draws) < SHARE else leaves
        found.append(_kind(leaves, dies, times, cow.hours))
    return found
