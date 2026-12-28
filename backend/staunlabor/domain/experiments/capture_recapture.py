"""Counting fish without catching them all: mark some, let them mix, look how many of the next net wear a mark. The page ``capturefish``.

Of ``N`` fish in a lake ``M`` were caught once and marked. A second net brings up ``C``, of them ``R`` marked. If nothing sets the marked
fish apart, their share in the net is about their share in the lake, hence Petersen's estimate ``M·C/R`` (Krebs, "Ecological
Methodology", chapter 2; Wikipedia, "Mark and recapture").

* :func:`estimate` — that estimate; :func:`corrected` — Chapman's, ``(M + 1)(C + 1)/(R + 1) − 1``, which leans less and holds without a
  marked fish in the net; :func:`limits` — the range of 95 % around it, Sadinle's transformed logit, as Wikipedia writes it.
* :func:`haul` — one second net, drawn fish by fish, nobody twice.
* :func:`chances` — the chance of every number of marked fish in the net, exact; :func:`figures` — what follows for many such nets.

Chosen here: a marked fish is caught ``ready`` times as readily as another of those still in the lake, one fish after another (Wallenius'
noncentral hypergeometric distribution; at 1 the plain one); a given share of the marks is lost, and who lost one is caught like the other marked fish.

Left out: fish that die, hatch or swim off between the nets, fish that never go into a net (the estimate does not count them), marked
fish that have not yet mixed with the others, marks overlooked, and more than two nets.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: The bounds: the fish in the lake, those marked, those in the second net, how readily marked fish are caught, the marks lost, %.
FISH = (200, 2000)
MARKED = (20, 500)
CAUGHT = (20, 500)
READY = (0.25, 2.0)
LOST_PCT = (0.0, 50.0)
#: So many standard deviations either way hold 95 % of a bell curve; the rest is halved between the two sides.
Z95 = 1.96
TAIL = 0.025

#: The nets' dice are this far apart.
_NET_STEP = 7919


@dataclass(frozen=True)
class Setup:
    """The page's start: the lake, the marked, the second net, how readily marked fish are caught beside the others, the marks lost."""

    fish: int = 1000
    marked: int = 100
    caught: int = 100
    ready: float = 1.0
    lost_pct: float = 0.0
    seed: int = 22


@dataclass(frozen=True)
class Haul:
    """One second net: the fish with a mark in it, and those that had one and lost it."""

    marked: int
    lost: int


@dataclass(frozen=True)
class CapturefishFigures:
    """Many nets of one lake: the marked fish in a net on average, the estimate which that average gives, the ends of the middle 95 % of
    the estimates (none above, if a net without marks is among them), the corrected estimates' average, and of 100 nets, how many have
    the lake's true number in their range."""

    mean_marked: float
    centre: float
    low: float
    high: float | None
    corrected_mean: float
    held_pct: float


def _counted(marked: int, caught: int, found: int) -> None:
    if not (marked >= 1 and caught >= 1 and 0 <= found <= min(marked, caught)):
        raise ValueError("at least one fish marked and one caught, and no more marks found than either")


def _checked(s: Setup) -> int:
    """How many of the marks are lost, once the setup is within its bounds."""
    if not (
        FISH[0] <= s.fish <= FISH[1]
        and MARKED[0] <= s.marked <= min(MARKED[1], s.fish)
        and CAUGHT[0] <= s.caught <= min(CAUGHT[1], s.fish)
    ):
        raise ValueError(
            f"{FISH[0]} to {FISH[1]} fish, {MARKED[0]} to {MARKED[1]} of them marked and as many caught, no more than there are"
        )
    if not (READY[0] <= s.ready <= READY[1] and LOST_PCT[0] <= s.lost_pct <= LOST_PCT[1]):
        raise ValueError(
            f"marked fish caught {READY[0]} to {READY[1]} times as readily, {LOST_PCT[0]:g} to {LOST_PCT[1]:g} % of the marks lost"
        )
    return math.floor(s.marked * s.lost_pct / 100 + 0.5)


def estimate(marked: int, caught: int, found: int) -> float | None:
    """Petersen's ``M·C/R``; none without a marked fish in the net."""
    _counted(marked, caught, found)
    return marked * caught / found if found else None


def corrected(marked: int, caught: int, found: int) -> float:
    """Chapman's ``(M + 1)(C + 1)/(R + 1) − 1``."""
    _counted(marked, caught, found)
    return (marked + 1) * (caught + 1) / (found + 1) - 1


def limits(marked: int, caught: int, found: int) -> tuple[float, float]:
    """The range of 95 %: the fish seen, and those never seen as ``a·b/c`` times and by ``exp(1.96·σ)``."""
    _counted(marked, caught, found)
    a, b, c = caught - found + 0.5, marked - found + 0.5, found + 0.5
    spread = math.exp(Z95 * math.sqrt(1 / c + 1 / a + 1 / b + c / (a * b)))
    seen, unseen = marked + caught - found - 0.5, a * b / c
    return seen + unseen / spread, seen + unseen * spread


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32: the same numbers in [0, 1) here and in the browser."""
    state = seed & 0xFFFFFFFF
    while True:
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        yield (t ^ (t >> 14)) / 4294967296


def haul(s: Setup, number: int) -> Haul:
    """The second net of this number, fish by fish from those still in the lake."""
    bare = _checked(s)
    draws = _draws(s.seed * 1_000_003 + number * _NET_STEP)
    known, fresh, marked, lost = s.marked, s.fish - s.marked, 0, 0
    for _ in range(s.caught):
        if next(draws) * (s.ready * known + fresh) >= s.ready * known:
            fresh -= 1
            continue
        # One of those caught before: with its mark, or without.
        if next(draws) * known < bare - lost:
            lost += 1
        else:
            marked += 1
        known -= 1
    return Haul(marked, lost)


def chances(s: Setup) -> list[float]:
    """The chance of 0, 1, 2 … marked fish in the net: first of those caught before, fish by fish, then the lost marks taken off one by one."""
    bare = _checked(s)
    most, fresh = min(s.marked, s.caught), s.fish - s.marked
    odds = [1.0] + [0.0] * most
    for taken in range(s.caught):
        for k in range(min(taken, most), -1, -1):
            known = s.ready * (s.marked - k)
            left = fresh - (taken - k)
            share = known / (known + left) if left >= 0 and known + left > 0 else 0.0
            if k < most:
                odds[k + 1] += odds[k] * share
            odds[k] *= 1 - share
    for gone in range(bare):
        for k in range(most + 1):
            above = odds[k + 1] * (k + 1) / (s.marked - gone) if k < most else 0.0
            odds[k] = odds[k] * (1 - k / (s.marked - gone)) + above
    return odds


def _quantile(odds: list[float], share: float) -> int:
    """The first number of marked fish at which the chances so far pass the share."""
    total = 0.0
    for k, chance in enumerate(odds):
        total += chance
        if total > share:
            return k
    return len(odds) - 1


def figures(s: Setup) -> CapturefishFigures:
    """What many second nets do."""
    odds = chances(s)
    mean = sum(k * chance for k, chance in enumerate(odds))
    held = 0.0
    for k, chance in enumerate(odds):
        low, high = limits(s.marked, s.caught, k)
        held += chance if low <= s.fish <= high else 0.0
    fewest, most = _quantile(odds, TAIL), _quantile(odds, 1 - TAIL)
    return CapturefishFigures(
        mean_marked=mean,
        centre=s.marked * s.caught / mean,
        low=s.marked * s.caught / max(1, most),
        high=estimate(s.marked, s.caught, fewest),
        corrected_mean=sum(chance * corrected(s.marked, s.caught, k) for k, chance in enumerate(odds)),
        held_pct=100 * held,
    )
