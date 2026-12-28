"""Why there are about as many males as females (the page ``evensexes``): Fisher's principle, in a herd that inherits how many sons a mother has.

**The argument.** Every young has one father and one mother, so the males of a generation together have exactly as many children as the
females together. Where males are few, each has more of them on the average; parents who have more sons then have more grandchildren, and the
tendency to have sons spreads, until a son is worth what he costs. R. A. Fisher printed it in 1930, Carl Düsing a similar argument by 1884
(Wikipedia, "Fisher's principle", with W. D. Hamilton's short form of 1967). Fisher speaks of the expenditure: with a son that costs ``k`` daughters the balance lies
at ``1/(1 + k)`` sons (Wikipedia, "Sex allocation": twice the cost, one male to two females).

**The herd** (:func:`course`). :data:`HERD` young a generation, each with a tendency: the share of sons among a mother's young. All begin with
the same one. A young takes its tendency from its mother or its father, by lot, and it changes a little at random; only a mother's
tendency counts for her own young. Every mother has the same means, so with dear sons she has fewer young the more sons she has. Only
a share of the males become fathers, drawn by lot in each generation, as in a harem: the others have no young, and the lucky ones all the more.

**One generation** (:func:`prospects`). What a son and a daughter bring on the average, from the shares alone.

**The exception** (:func:`fig_share`). Where the sons of a few mothers compete only with one another, as among wasps in a fig, fewer sons pay:
Hamilton's share for ``n`` wasp mothers with equal clutches, as Greeff and Kjellberg print it (Frontiers in Zoology 19, 2022, equation 1).

Left out: that the sexes die at different rates, generations that overlap, fathers who have a say in the sex of their young, sex chromosomes,
and a male's luck that runs in the family. The herd's size is held, whatever its shares. How strongly the tendency changes from parent to
young (:data:`CHANGE`) is this model's choice, and with it the pace; no animal's was measured.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

#: Young born in each generation.
HERD = 1000
#: The generations that are worked out.
GENERATIONS = 200
#: A young's tendency differs from its parent's by at most this, every value in between being as likely.
CHANGE = 0.08
#: The least tendency, and one less this is the greatest: no mother has sons alone or daughters alone.
EDGE = 0.02
#: The bounds: the sons of the first generation, %, the cost of a son in daughters, the males that become fathers, %.
START_PCT = (5, 95)
COST = (0.5, 3.0)
FATHERS_PCT = (2, 100)
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Setup:
    """The tendency at the start, % sons; what a son costs, in daughters; the share of the males that become fathers, %; the seed of all lots."""

    start_pct: int = 20
    cost: float = 1.0
    fathers_pct: int = 10
    #: Chosen among a few: exactly 200 of its first thousand young are males.
    seed: int = 1960

    def __post_init__(self) -> None:
        if not isinstance(self.start_pct, int) or not START_PCT[0] <= self.start_pct <= START_PCT[1]:
            raise ValueError("the sons at the start are a whole number from 5 to 95 %")
        if not COST[0] <= self.cost <= COST[1]:
            raise ValueError("a son costs from 0.5 to 3 daughters")
        if not isinstance(self.fathers_pct, int) or not FATHERS_PCT[0] <= self.fathers_pct <= FATHERS_PCT[1]:
            raise ValueError("the fathers are a whole number from 2 to 100 % of the males")
        if not isinstance(self.seed, int) or not 0 <= self.seed <= _MASK:
            raise ValueError("a seed is a whole number from 0 to 2^32 - 1")


@dataclass(frozen=True)
class Prospects:
    """What a generation with this share of males comes to, in a herd that keeps its size."""

    #: Young of a male, of a male that becomes a father, and of a female, on the average.
    son: float
    father: float
    daughter: float
    #: What a son brings for his cost, as a multiple of what a daughter brings for hers.
    worth: float
    #: The share of males at which the two are the same.
    balance: float
    #: The daughters the mothers could raise from their means, as a multiple of those at the balance: how fast the herd could grow.
    growth: float


def _lots(seed: int) -> Callable[[], float]:
    """Mulberry32: one lot after another, each from 0 to under 1."""
    state = seed

    def lot() -> float:
        nonlocal state
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return lot


def prospects(males: float, cost: float, fathers_pct: float) -> Prospects:
    """What a son and a daughter bring where ``males`` of the young, 0 to 1, are males."""
    if not 0 < males < 1:
        raise ValueError("there are males and females: a share between 0 and 1")
    son, daughter = 1 / males, 1 / (1 - males)
    return Prospects(
        son=son,
        father=son / (fathers_pct / 100),
        daughter=daughter,
        worth=son / cost / daughter,
        balance=1 / (1 + cost),
        growth=2 * (1 - males) / (1 - males + cost * males),
    )


def _born(
    mothers: list[float], fathers: list[float], cost: float, lot: Callable[[], float]
) -> tuple[list[float], list[float]]:
    """The next generation's tendencies, its males' and its females'."""
    males: list[float] = []
    females: list[float] = []
    cheapest = min(1.0, cost)
    while len(males) + len(females) < HERD:
        mother = mothers[int(lot() * len(mothers))]
        # A mother whose young cost more has fewer of them.
        if lot() * (1 - mother + mother * cost) >= cheapest:
            continue
        father = fathers[int(lot() * len(fathers))]
        taken = mother if lot() < 0.5 else father
        tendency = min(1 - EDGE, max(EDGE, taken + CHANGE * (2 * lot() - 1)))
        (males if lot() < mother else females).append(tendency)
    return males, females


def course(setup: Setup) -> tuple[float, ...]:
    """The share of males among the young, generation by generation, from the first, born to mothers who all have the tendency of the start."""
    lot = _lots(setup.seed)
    start = setup.start_pct / 100
    males, females = _born([start], [start], setup.cost, lot)
    shares = [len(males) / HERD]
    for _ in range(GENERATIONS):
        # The males stand in the order of their birth, which is by lot: the first ones are as good as any.
        few = max(1, int(len(males) * setup.fathers_pct / 100 + 0.5))
        males, females = _born(females, males[:few], setup.cost, lot)
        shares.append(len(males) / HERD)
    return tuple(shares)


def fig_share(mothers: int) -> float:
    """The share of sons that no other share beats among so many wasps in one fig, whose sons compete only with one another."""
    if mothers < 1:
        raise ValueError("at least one mother")
    return (mothers - 1) / mothers / 2 * (4 * mothers - 2) / (4 * mothers - 1)
