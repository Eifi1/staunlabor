"""A hundred drawers (the page ``hundredprisoners``): a hundred players, a hundred numbered drawers with one player's number
in each. One after another they open half of them and close them again, without a word to those who wait. The team wins only
if every single one finds the own number.

**The two plans** (:func:`path`). *Blind*: every player opens drawers at random. *By the numbers*: the player begins with the
drawer of the own number, then opens the drawer whose number was in the last one. The slips form closed loops, and the own
slip lies in the last drawer of the own loop; so all win if and only if no loop is longer than what each may open. Eugene
Curtin and Max Warshauer, "The Locker Puzzle" (The Mathematical Intelligencer 28, 2006, 28–31), have both plans, the chance
of the second, 1 − (1/51 + … + 1/100) = 0.311828, and the proof that no plan does better; they tell it of wallets in lockers,
and name Sven Skyum as the one who found the plan for a problem of Peter Bro Miltersen and Anna Gál (2003).

**How many find theirs** (:func:`distribution`). Blind the players' finds are independent, a binomial distribution. By the
numbers a whole loop finds its slips or nobody of it does. The share of orders of s things without a loop longer than m is
``q(s) = (q(s − 1) + … + q(s − m))/s``, since the loop of any one thing has every length from 1 to s with the same chance; the
share with longer loops only follows likewise, and an order of n things splits into the two parts with ``q(s)·r(n − s)``.

**The swap** (:func:`slips`). Two slips swapped cut the longest loop into halves; with half the drawers to open nobody can
lose then (Uri Mendlovic, "The Prisoners and the Swap: Less than Half is Enough", arXiv 2407.07190, 2024).

The orders are drawn with Mulberry32, so that the browser draws the same.

**Left out.** Whoever fills the drawers does it at random: one who knows the plan can lay a single loop on purpose. No player
errs or tells, and nobody tires."""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass, replace

#: How many may play, and the two plans.
PEOPLE = (10, 100)
PLANS = ("numbers", "blind")
_SEEDS = 2**32


@dataclass(frozen=True)
class Setup:
    #: So many players and as many drawers;
    people: int = 100
    #: each may open so many of them,
    tries: int = 50
    #: by the numbers or blind.
    plan: str = "blind"
    #: The order of the slips, and what the blind ones open, are drawn from this number.
    seed: int = 8
    #: Two slips swapped before the first player comes, so that the longest loop falls into halves.
    swap: bool = False

    def __post_init__(self) -> None:
        if not all(math.isfinite(value) and value == int(value) for value in (self.people, self.tries, self.seed)):
            raise ValueError("players, drawers and the seed are whole numbers")
        if not PEOPLE[0] <= self.people <= PEOPLE[1]:
            raise ValueError(f"{PEOPLE[0]} to {PEOPLE[1]} people play")
        if not 1 <= self.tries <= self.people:
            raise ValueError("each opens at least one drawer and at most all of them")
        if self.plan not in PLANS:
            raise ValueError(f"the plan is one of {', '.join(PLANS)}")
        if not 0 <= self.seed < _SEEDS:
            raise ValueError("the seed is a whole number from 0 to 2³² − 1")


def _uniforms(setup: Setup, who: int) -> Iterator[float]:
    """Mulberry32, draws in [0, 1): a stream of its own for the slips (``who`` naught) and for every player."""
    state = (setup.seed * 101 + who) % _SEEDS
    while True:
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        yield (t ^ (t >> 14)) / _SEEDS


def _shuffled(setup: Setup, who: int) -> Iterator[int]:
    """The numbers from 1 on in a random order, one after another (Fisher and Yates)."""
    numbers = list(range(1, setup.people + 1))
    draws = _uniforms(setup, who)
    while numbers:
        at = math.floor(next(draws) * len(numbers))
        numbers[at], numbers[-1] = numbers[-1], numbers[at]
        yield numbers.pop()


def _loops(order: tuple[int, ...]) -> tuple[tuple[int, ...], ...]:
    """The closed loops of the slips, the longest first; each from its lowest drawer on, in the order they are opened."""
    seen: set[int] = set()
    loops = []
    for start in range(1, len(order) + 1):
        loop = []
        drawer = start
        while drawer not in seen:
            seen.add(drawer)
            loop.append(drawer)
            drawer = order[drawer - 1]
        if loop:
            loops.append(tuple(loop))
    return tuple(sorted(loops, key=len, reverse=True))


def swapped(setup: Setup) -> tuple[int, ...]:
    """The two drawers whose slips change places: half the longest loop apart. Nothing if none are swapped."""
    if not setup.swap:
        return ()
    longest = _loops(slips(replace(setup, swap=False)))[0]
    return (longest[len(longest) // 2 - 1], longest[-1]) if len(longest) > 1 else ()


def slips(setup: Setup) -> tuple[int, ...]:
    """The number in each drawer, the first drawer's first."""
    order = list(_shuffled(setup, 0))
    pair = swapped(setup)
    if pair:
        a, b = (drawer - 1 for drawer in pair)
        order[a], order[b] = order[b], order[a]
    return tuple(order)


def loops(setup: Setup) -> tuple[tuple[int, ...], ...]:
    """The loops the slips lie in, the longest first."""
    return _loops(slips(setup))


def _opened(setup: Setup, order: tuple[int, ...], person: int) -> tuple[int, ...]:
    path: list[int] = []
    if setup.plan == "numbers":
        drawer = person
        while len(path) < setup.tries:
            path.append(drawer)
            drawer = order[drawer - 1]
            if drawer == person:
                break
        return tuple(path)
    for drawer in _shuffled(setup, person):
        path.append(drawer)
        if order[drawer - 1] == person or len(path) == setup.tries:
            break
    return tuple(path)


def path(setup: Setup, person: int) -> tuple[int, ...]:
    """The drawers a player opens, one after another, until the own number turns up or no more may be opened."""
    if person != int(person) or not 1 <= person <= setup.people:
        raise ValueError("no such player")
    return _opened(setup, slips(setup), person)


def finders(setup: Setup) -> tuple[bool, ...]:
    """Whether each player finds the own number, the first player first."""
    order = slips(setup)
    return tuple(order[_opened(setup, order, person)[-1] - 1] == person for person in range(1, setup.people + 1))


def _without(people: int, lengths: range) -> list[float]:
    """The share of the orders of 0, 1 … ``people`` things that have loops of these lengths only."""
    share = [1.0]
    for size in range(1, people + 1):
        share.append(sum(share[size - length] for length in lengths if length <= size) / size)
    return share


def distribution(setup: Setup) -> tuple[float, ...]:
    """How likely it is that 0, 1 … all players find their number, %, over all orders of the slips. Without the swap."""
    people, tries = setup.people, setup.tries
    if setup.plan == "blind":
        p = tries / people
        return tuple(100 * math.comb(people, k) * p**k * (1 - p) ** (people - k) for k in range(people + 1))
    short = _without(people, range(1, tries + 1))
    long = _without(people, range(tries + 1, people + 1))
    return tuple(100 * short[k] * long[people - k] for k in range(people + 1))


@dataclass(frozen=True)
class DrawerFigures:
    #: How many find their number in this order of the slips,
    found: int
    #: its longest loop, and how many loops there are.
    longest: int
    loops: int
    #: The drawers whose slips were swapped.
    swapped: tuple[int, ...]
    #: Over all orders: how likely all find theirs by the numbers and blind, %,
    numbers_percent: float
    blind_percent: float
    #: and how many find theirs on average with the plan chosen.
    average: float


def figures(setup: Setup) -> DrawerFigures:
    """The page's numbers for one order of the slips, and for all."""
    lie = loops(setup)
    return DrawerFigures(
        found=sum(finders(setup)),
        longest=len(lie[0]),
        loops=len(lie),
        swapped=swapped(setup),
        numbers_percent=distribution(replace(setup, plan="numbers"))[-1],
        blind_percent=distribution(replace(setup, plan="blind"))[-1],
        average=sum(k * percent for k, percent in enumerate(distribution(setup))) / 100,
    )


def won(setup: Setup, rounds: int) -> int:
    """How many of the next ``rounds`` orders, those of the seeds that follow, the team wins."""
    if not 1 <= rounds <= 1000 or rounds != int(rounds):
        raise ValueError("1 to 1000 rounds at a time")
    return sum(all(finders(replace(setup, seed=(setup.seed + k) % _SEEDS))) for k in range(1, rounds + 1))
