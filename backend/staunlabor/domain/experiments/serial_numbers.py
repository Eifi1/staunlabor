"""How many are there, if one saw five? The page ``taxinumbers``.

A town's taxis are numbered 1 to N without a gap, and every taxi is as likely to be seen as any other; the numbers of a few that
were seen, all different, are what one has to tell N from. This is the taxicab or German tank problem.

* :func:`reading` — what the numbers seen say: the largest, the mean gap below it (the numbers passed over, shared out over the
  sightings), the largest plus that gap, and the largest fleet that would still show so small a largest number once in twenty
  times. The rule is ``m + m/k - 1`` (R. W. Johnson, "Estimating the Size of a Population", Teaching Statistics 16, 1994;
  Wikipedia, "German tank problem").
* :func:`exact` — for a known fleet, the mean and the typical miss (root mean square) of four rules: the largest number alone,
  twice the mean less one, largest and smallest less one, largest plus the mean gap (Johnson's table 1; the largest alone from
  its expectation there and the variance of the fourth rule, scaled).
* :func:`trial` — the same four rules in a thousand towns of one size, drawn from a seed (Mulberry32, any draw at once: written
  again here as in ``sticker_album.py``, so that a change there unchecks nothing here).
* :data:`HISTORY` — tanks built in Germany in three months: serial numbers, usual intelligence, the records found after the war
  (R. Ruggles, H. Brodie 1947, as printed by C. M. Simon, arXiv:2301.00046, table 1).

Left out: numbers that do not begin at 1 or have gaps, taxis that stand at one rank all day, a taxi seen twice (it counts once),
and what one knows beforehand about towns (Bayes' way). The rules know nothing of the bounds the page draws its towns from.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: The page's towns: the fewest and the most taxis one is drawn with.
FLEET_LOW = 100
FLEET_HIGH = 999
#: The most taxis seen, and the largest number a reader may type.
MOST_SEEN = 10
MOST_NUMBER = 9999
#: The fleets the thousand towns may have.
TRIAL_LOW = 20
TRIAL_HIGH = 2000
#: How many towns are drawn, and the bars their guesses are counted in, from 0 to twice the fleet.
TOWNS = 1000
BINS = 40
#: The limit's chance: once in twenty times.
RARE = 0.05

#: Year, month, by serial numbers, by the usual intelligence, by the German records.
HISTORY = ((1940, 6, 169, 1000, 122), (1941, 6, 244, 1550, 271), (1942, 8, 327, 1550, 342))


@dataclass(frozen=True)
class Setup:
    """The page's start: the hidden town's seed, the taxis seen there and the reader's guess; the towns of the second play, their
    taxis and how many are met in each. The seed is the year of Johnson's article."""

    seed: int = 1994
    seen: int = 5
    guess: int = 900
    taxis: int = 500
    met: int = 5


@dataclass(frozen=True)
class Reading:
    """What the numbers seen say, ``gaps`` from below: the numbers passed over before each one."""

    largest: int
    gaps: list[int]
    gap: float
    estimate: float
    limit: int


@dataclass(frozen=True)
class Rule:
    """One rule over many towns: the mean of its guesses and their typical miss (root mean square)."""

    mean: float
    miss: float


@dataclass(frozen=True)
class Trial:
    """A thousand towns: the four rules, their guesses counted in bars, and how often twice the mean fell below a number seen."""

    rules: list[Rule]
    bars: list[list[int]]
    impossible: int


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * 0x6D2B79F5) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return (t ^ (t >> 14)) / 4294967296


def fleet(seed: int) -> int:
    """The hidden town's taxis: every size between the bounds as likely as any other."""
    return FLEET_LOW + math.floor(_draw(seed, 0) * (FLEET_HIGH - FLEET_LOW + 1))


def _sample(taxis: int, seen: int, seed: int, start: int) -> list[int]:
    """``seen`` different numbers from 1 to ``taxis``, in the order seen, from the draws ``start`` on: each one is a place among
    the numbers still free, so a further taxi leaves the ones before it as they were."""
    chosen: list[int] = []
    for j in range(seen):
        number = 1 + math.floor(_draw(seed, start + j) * (taxis - j))
        for taken in sorted(chosen):
            if taken <= number:
                number += 1
        chosen.append(number)
    return chosen


def sightings(seed: int, seen: int) -> list[int]:
    """The first ``seen`` taxis met in the hidden town of ``seed``."""
    if not 1 <= seen <= MOST_SEEN:
        raise ValueError(f"1 to {MOST_SEEN} taxis seen")
    return _sample(fleet(seed), seen, seed, 1)


def _limit(largest: int, seen: int) -> int:
    """The largest fleet in which all numbers seen are at most ``largest`` in one case of twenty or more: halved down to it
    between ``largest``, where that is certain, and twenty times as much, where it is at most that rare."""

    def chance(taxis: int) -> float:
        out = 1.0
        for i in range(seen):
            out *= (largest - i) / (taxis - i)
        return out

    low, high = largest, 20 * largest + 1
    while high - low > 1:
        middle = (low + high) // 2
        if chance(middle) >= RARE:
            low = middle
        else:
            high = middle
    return low


def reading(numbers: Sequence[int]) -> Reading:
    """What the numbers seen say about the fleet."""
    if not 1 <= len(numbers) <= MOST_SEEN:
        raise ValueError(f"1 to {MOST_SEEN} taxis seen")
    if any(number != math.floor(number) or not 1 <= number <= MOST_NUMBER for number in numbers):
        raise ValueError(f"whole numbers from 1 to {MOST_NUMBER}")
    if len(set(numbers)) != len(numbers):
        raise ValueError("every taxi once")
    ordered = sorted(numbers)
    seen, largest = len(ordered), ordered[-1]
    gaps = [number - below - 1 for number, below in zip(ordered, [0, *ordered[:-1]], strict=True)]
    gap = (largest - seen) / seen
    return Reading(largest, gaps, gap, largest + gap, _limit(largest, seen))


def _check_trial(taxis: int, seen: int) -> None:
    if not TRIAL_LOW <= taxis <= TRIAL_HIGH or taxis != math.floor(taxis):
        raise ValueError(f"a fleet of {TRIAL_LOW} to {TRIAL_HIGH}")
    if not 1 <= seen <= MOST_SEEN or seen != math.floor(seen):
        raise ValueError(f"1 to {MOST_SEEN} taxis seen")


def exact(taxis: int, seen: int) -> list[Rule]:
    """The four rules over all samples there are: largest alone, twice the mean, largest and smallest, largest plus gap."""
    _check_trial(taxis, seen)
    k = seen
    spread = (taxis - k) * (taxis + 1)
    largest = k * (taxis + 1) / (k + 1)
    short = taxis - largest
    return [
        Rule(largest, math.sqrt(k * spread / ((k + 1) * (k + 1) * (k + 2)) + short * short)),
        Rule(float(taxis), math.sqrt(spread / (3 * k))),
        Rule(float(taxis), math.sqrt(2 * spread / ((k + 1) * (k + 2)))),
        Rule(float(taxis), math.sqrt(spread / (k * (k + 2)))),
    ]


def trial(taxis: int, seen: int, seed: int) -> Trial:
    """A thousand towns of ``taxis`` taxis, ``seen`` met in each, and what the four rules guess."""
    _check_trial(taxis, seen)
    sums, squares = [0.0] * 4, [0.0] * 4
    bars = [[0] * BINS for _ in range(4)]
    impossible = 0
    for town in range(TOWNS):
        numbers = _sample(taxis, seen, seed, seen * town)
        largest = max(numbers)
        twice = 2 * sum(numbers) / seen - 1
        impossible += twice < largest
        for rule, guess in enumerate((largest, twice, largest + min(numbers) - 1, largest + (largest - seen) / seen)):
            sums[rule] += guess
            squares[rule] += (guess - taxis) * (guess - taxis)
            bars[rule][min(BINS - 1, math.floor(BINS * guess / (2 * taxis)))] += 1
    rules = [Rule(total / TOWNS, math.sqrt(square / TOWNS)) for total, square in zip(sums, squares, strict=True)]
    return Trial(rules, bars, impossible)
