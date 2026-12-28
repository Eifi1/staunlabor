"""Names out of a hat (the page ``wrongpresent``): every guest writes the own name on a slip, all slips go into a hat, each guest
draws one and gives that person a present. The draw has worked if nobody drew the own name; mathematicians call such an order a
derangement.

**The chance** (:func:`chances`). Of the ``n!`` orders of ``n`` names, ``D(n, k) = n!/k! · Σ (−1)^i/i!``, i from 0 to n − k, leave
exactly ``k`` guests with their own (Wikipedia, "Rencontres numbers"); divided by ``n!`` that is the chance, every order being as
likely as any other. The sum is the beginning of the one for ``1/e``, whose terms shrink as fast as ``1/i!``, so the chance that
nobody draws the own name hardly depends on how many there are.

**On average** exactly one guest draws the own name, whatever their number: each does with the chance ``1/n``. The page takes the
average from the chances themselves, not from that argument.

**Until it works** a draw is repeated ``1/p`` times on average, the draws knowing nothing of one another (Wikipedia, "Geometric
distribution").

The names are shuffled with Mulberry32, so that the browser draws the same.

**Left out.** Who draws the own name and puts it back at once, instead of all beginning again; couples who must not draw each other;
slips that stick together and guests who peep."""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: How many guests may draw, and the highest seed.
GUESTS = (2, 10_000)
MOST_SEED = 2**32 - 1
#: So many own names and more share the last bar of the chart.
MANY = 6
#: So many rounds may be drawn at once.
MOST_ROUNDS = 1000
#: The sums' terms shrink as 1/i!; the ones after this are below a double's last digit.
_TERMS = 25


@dataclass(frozen=True)
class Setup:
    #: So many guests, and as many slips in the hat.
    guests: int = 12
    #: The slips' order is drawn from this number.
    seed: int = 1706

    def __post_init__(self) -> None:
        if not all(math.isfinite(value) and value == int(value) for value in (self.guests, self.seed)):
            raise ValueError("the guests and the seed are whole numbers")
        if not GUESTS[0] <= self.guests <= GUESTS[1]:
            raise ValueError(f"{GUESTS[0]} to {GUESTS[1]} guests draw")
        if not 0 <= self.seed <= MOST_SEED:
            raise ValueError("the seed is a whole number from 0 to 2³² − 1")


def draw(setup: Setup) -> list[int]:
    """The name each guest draws, the first guest's first; the names are the guests' numbers from 1 on (Fisher and Yates)."""
    names = list(range(1, setup.guests + 1))
    state = setup.seed
    for last in range(setup.guests - 1, 0, -1):
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        at = math.floor((t ^ (t >> 14)) / 2**32 * (last + 1))
        names[at], names[last] = names[last], names[at]
    return names


def own(names: list[int]) -> list[int]:
    """The guests who drew their own name, by their numbers."""
    return [guest for guest, name in enumerate(names, start=1) if guest == name]


def _exactly(guests: int, k: int) -> float:
    """How likely it is that exactly ``k`` guests draw their own name: the source's sum, its smallest terms first."""
    terms = range(min(guests - k, _TERMS), -1, -1)
    return sum((-1) ** i / math.factorial(i) for i in terms) / math.factorial(k)


def chances(guests: int) -> list[float]:
    """How likely it is that 0, 1 … guests draw their own name, %, and last that :data:`MANY` or more do."""
    each = [100 * _exactly(guests, k) for k in range(min(guests, _TERMS) + 1)]
    each += [0.0] * (MANY + 1 - len(each))
    return [*each[:MANY], sum(each[MANY:])]


@dataclass(frozen=True)
class DrawFigures:
    #: How likely it is that nobody draws the own name, %,
    nobody_pct: float
    #: and that a certain guest does, %.
    each_pct: float
    #: How many draw their own name on average,
    average: float
    #: and how many draws it takes on average until nobody does.
    draws: float


def figures(guests: int) -> DrawFigures:
    """The page's numbers for so many guests, over all orders of the slips."""
    nobody = _exactly(guests, 0)
    return DrawFigures(
        nobody_pct=100 * nobody,
        each_pct=100 / guests,
        average=sum(k * _exactly(guests, k) for k in range(min(guests, _TERMS), 0, -1)),
        draws=1 / nobody,
    )


def rounds(setup: Setup, count: int) -> list[int]:
    """How many guests draw their own name in each of the next ``count`` draws, those of the seeds that follow."""
    if count != int(count) or not 1 <= count <= MOST_ROUNDS:
        raise ValueError(f"1 to {MOST_ROUNDS} rounds at a time")
    seeds = ((setup.seed + k) % (MOST_SEED + 1) for k in range(1, count + 1))
    return [len(own(draw(replace(setup, seed=seed)))) for seed in seeds]
