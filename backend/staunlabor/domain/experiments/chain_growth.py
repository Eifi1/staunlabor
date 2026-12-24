"""A thread out of a beaker (the page ``polymer``): small molecules with a hook at each
end join hands at random, and only at the very end of it are the chains long.

The exhibit is a beaker of twelve hundred molecules of two kinds, as in nylon 6,6: red
ones and blue ones, each with an arm at either end, and a red arm only ever takes a blue
one. A glass rod dips in and is drawn up. The reader sets how far the joining has gone,
how evenly the two kinds are weighed in, and how many of the red arms sit on molecules
with three of them.

**Every join leaves one molecule fewer** (:func:`mean_length`). Of ``N0`` molecules,
``N = N0 − joins`` are left, so in an even mix the mean length is ``X = 1/(1 − p)``, ``p``
the share of arms joined: Carothers' equation (Wikipedia, "Carothers equation"). With
``r`` red arms for each blue one it is ``(1 + r)/(1 + r − 2rp)``, and never more than
``(1 + r)/(1 − r)`` (:func:`longest_mean`). With three-armed molecules the same count holds,
over their own number, as long as no molecule has closed on itself.

**How the lengths spread** (:func:`chains`). Each arm is joined with the same chance,
however long its chain already is: Flory's assumption. An even mix then holds chains of
``n`` in the share ``p^(n−1)·(1 − p)`` (Wikipedia, "Step-growth polymerization"). For an
uneven mix the same walk from a free arm to the next free arm, with the two kinds'
chances ``p`` and ``r·p`` in turn, gives the numbers here (derived; the first is its case
``r = 1``).

**The net** (:func:`gel_progress`). With the share ``ρ`` of the red arms on three-armed
molecules, one molecule without an end appears once ``p`` passes ``1/√(r·(1 + ρ))``
(Flory and Stockmayer; Wikipedia, "Gelation", for ``f = 3``). How much of the beaker it
holds beyond that (:func:`gel_share`) follows from the chance that the way out through an
arm comes to an end (derived).

**The beaker itself** (:func:`run`) is counted, not computed: the red arms in a shuffled
order take the blue ones in another (Mulberry32, the same draws in the browser). Two-armed
chains do not shut into rings, as Flory assumed: a red arm that would close one takes the
next blue arm instead. A molecule with a three-armed one in it may join itself, as it must
once it is the net.

**The mark for a thread** (:data:`THREAD_MASS`) is Wallace Carothers' own: his patent of
the "superpolymers" that can be drawn into fibres claims those "having an average
molecular weight not less than 10,000" (US 2,071,250), against the brittle waxes of some
3000 before. Taken here for nylon 6,6, whose molecules bring 113 each on average
(:data:`UNIT_MASS`), it is a mean of 88. It is a patent's bound, not a measured border:
in reality a melt draws better and better.

**What it leaves out.** Rings, which real chains form too; the way back, since water
cleaves the joins again and has to be drawn off; that the parts are not equally ready to
join once they are bulky or the melt is thick; how the chains tangle, which is what holds
a thread together; and any time: the page's film is not a clock.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

__all__ = [
    "BLUES",
    "LEAST_BALANCE",
    "MOST_PROGRESS",
    "THREAD_LENGTH",
    "THREAD_MASS",
    "UNIT_MASS",
    "Batch",
    "Beaker",
    "PolymerFigures",
    "chains",
    "figures",
    "gel_progress",
    "gel_share",
    "longest_mean",
    "mean_length",
    "progress_for",
    "run",
]

#: The beaker's blue molecules, each with two arms; the red ones follow from the mix.
BLUES = 600
#: The sliders' ends: the share of the red arms joined, and the red arms for each blue one.
MOST_PROGRESS = 0.999
LEAST_BALANCE = 0.5

#: Nylon 6,6: C12H22N2O2 for each pair of molecules, water gone (g/mol for one of the two).
UNIT_MASS = (12 * 12.011 + 22 * 1.008 + 2 * 14.007 + 2 * 15.999) / 2
#: Carothers' "not less than 10,000", g/mol, and the mean length that is in nylon 6,6.
THREAD_MASS = 10_000.0
THREAD_LENGTH = THREAD_MASS / UNIT_MASS

_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Batch:
    #: p: the share of the red arms joined.
    progress: float = 0.9
    #: r: red arms for each blue one.
    balance: float = 1.0
    #: ρ: the share of the red arms that sit on three-armed molecules.
    branched: float = 0.0
    #: Which draw: the order in which the arms meet.
    seed: int = 1

    def __post_init__(self) -> None:
        if not 0 <= self.progress <= MOST_PROGRESS:
            raise ValueError(f"the progress lies between 0 and {MOST_PROGRESS}")
        if not LEAST_BALANCE <= self.balance <= 1:
            raise ValueError(f"the balance lies between {LEAST_BALANCE} and 1")
        if not 0 <= self.branched <= 1:
            raise ValueError("the share on three-armed molecules lies between 0 and 1")
        if self.seed != int(self.seed) or not 0 <= self.seed <= _MASK:
            raise ValueError("a seed is a whole number from 0 to 2³² − 1")


@dataclass(frozen=True)
class Beaker:
    """The beaker as counted: who has how many arms, who holds whom, and the molecules."""

    #: Each small molecule's arms: the blue ones first, then the three-armed red ones, then the rest.
    arms: list[int]
    #: The joins made, as (red, blue).
    joins: list[tuple[int, int]]
    #: For each small molecule, the number of the molecule it is part of.
    part_of: list[int]
    #: The molecules' sizes, in small molecules.
    sizes: list[int]


@dataclass(frozen=True)
class PolymerFigures:
    """What the page shows beside the beaker."""

    #: Small molecules at the start, joins made, molecules now.
    start: int
    joins: int
    left: int
    #: The mean length as counted.
    mean: float
    #: The mean length once every red arm is joined (none if even, or if it becomes a net).
    at_most: float | None
    #: The largest molecule's length.
    largest: int
    #: Molecules still alone.
    alone: int
    #: Where one molecule without an end appears (none if never), and its share now.
    gel_at: float | None
    gel_share: float
    #: The mean mass, if this were nylon 6,6, g/mol.
    mass: float
    #: "short", "thread" or "net".
    state: str


def _reds(balance: float, branched: float) -> float:
    """Red molecules for each blue one: ``r·(1 − ρ/3)``, since three-armed ones are fewer."""
    return balance * (1 - branched / 3)


def gel_progress(balance: float, branched: float) -> float | None:
    """Where the net appears, ``1/√(r·(1 + ρ))``; None where even the last join brings none."""
    reach = balance * (1 + branched)
    return 1 / math.sqrt(reach) if branched > 0 and reach >= 1 else None


def mean_length(progress: float, balance: float = 1.0, branched: float = 0.0) -> float | None:
    """Molecules at the start over molecules left; None past the gel point, where joins
    inside the net no longer make fewer."""
    gel = gel_progress(balance, branched)
    if gel is not None and progress > gel:
        return None
    start = 1 + _reds(balance, branched)
    left = start - 2 * balance * progress
    return start / left if left > 1e-12 else None


def longest_mean(balance: float, branched: float = 0.0) -> float | None:
    """The mean length with every red arm joined: the excess's ceiling."""
    return mean_length(1.0, balance, branched)


def progress_for(length: float) -> float:
    """The share joined that an even mix of two-armed molecules needs for a mean length."""
    if length < 1:
        raise ValueError("a chain is at least one molecule long")
    return 1 - 1 / length


def chains(length: int, progress: float, balance: float = 1.0) -> float:
    """Two-armed molecules only: how many chains of ``length`` there are, for each small
    molecule at the start. An odd chain has both ends of one kind, an even one of each."""
    if length < 1:
        raise ValueError("a chain is at least one molecule long")
    red, blue = progress, balance * progress
    pairs = (red * blue) ** ((length - 1) // 2)
    if length % 2:
        count = pairs * (balance * (1 - red) ** 2 + (1 - blue) ** 2)
    else:
        count = pairs * 2 * balance * red * (1 - red) * (1 - blue)
    return count / (1 + balance)


def gel_share(progress: float, balance: float, branched: float) -> float:
    """The net's share of the small molecules: those from which some way out has no end.

    ``a`` is the chance that the way out through a red arm ends. Behind a joined arm stands
    a blue molecule and, if that is joined on, a red one with one more arm or two:
    ``a = 1 − q + q·(ρ·a² + (1 − ρ)·a)`` with ``q = r·p²``, whose root below 1 is
    ``(1 − q)/(q·ρ)``."""
    gel = gel_progress(balance, branched)
    if gel is None or progress <= gel:
        return 0.0
    q = balance * progress**2
    a = (1 - q) / (q * branched)
    behind = branched * a**2 + (1 - branched) * a
    b = 1 - balance * progress * (1 - behind)
    three, two = balance * branched * 2 / 3, balance * (1 - branched)
    return 1 - (three * a**3 + two * a**2 + b**2) / (three + two + 1)


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw


def _shuffled(owners: list[int], draw: Callable[[], float]) -> list[int]:
    """Fisher and Yates' shuffle, from the end."""
    out = list(owners)
    for i in range(len(out) - 1, 0, -1):
        j = math.floor(draw() * (i + 1))
        out[i], out[j] = out[j], out[i]
    return out


def _weighed(batch: Batch) -> list[int]:
    """Every small molecule's arms: 600 blue ones, then as many red ones as the mix wants."""
    wanted = 2 * BLUES * batch.balance
    three = math.floor(wanted * batch.branched / 3 + 0.5)
    two = math.floor((wanted - 3 * three) / 2 + 1e-9)
    return [2] * BLUES + [3] * three + [2] * two


class _Parts:
    """Who hangs together: union by size, and whether a three-armed molecule is among them."""

    def __init__(self, arms: list[int]) -> None:
        self.parent = list(range(len(arms)))
        self.size = [1] * len(arms)
        self.branched = [a > 2 for a in arms]

    def find(self, i: int) -> int:
        while self.parent[i] != i:
            self.parent[i] = self.parent[self.parent[i]]
            i = self.parent[i]
        return i

    def rings(self, i: int, j: int) -> bool:
        """Whether joining the two would shut a chain of two-armed molecules into a ring."""
        root = self.find(i)
        return root == self.find(j) and not self.branched[root]

    def join(self, i: int, j: int) -> None:
        a, b = self.find(i), self.find(j)
        if a == b:
            return
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.parent[b] = a
        self.size[a] += self.size[b]
        self.branched[a] = self.branched[a] or self.branched[b]


def run(batch: Batch) -> Beaker:
    """The beaker after its share of joins, arm by arm. The order does not depend on the
    share, so a further step only adds joins to those before."""
    arms = _weighed(batch)
    draw = _mulberry(int(batch.seed))
    reds = _shuffled([i for i in range(BLUES, len(arms)) for _ in range(arms[i])], draw)
    blues = _shuffled([i for i in range(BLUES) for _ in range(2)], draw)
    parts = _Parts(arms)
    joins: list[tuple[int, int]] = []
    for k in range(math.floor(len(reds) * batch.progress + 0.5)):
        other = k
        while other < len(blues) and parts.rings(reds[k], blues[other]):
            other += 1
        if other < len(blues):
            blues[k], blues[other] = blues[other], blues[k]
        parts.join(reds[k], blues[k])
        joins.append((reds[k], blues[k]))
    number: dict[int, int] = {}
    part_of = [number.setdefault(parts.find(i), len(number)) for i in range(len(arms))]
    sizes = [parts.size[root] for root in number]
    return Beaker(arms=arms, joins=joins, part_of=part_of, sizes=sizes)


def figures(batch: Batch) -> PolymerFigures:
    """The beaker's count and the formulas beside it."""
    beaker = run(batch)
    p, r, rho = batch.progress, batch.balance, batch.branched
    start, left = len(beaker.arms), len(beaker.sizes)
    mean = start / left
    gel_at = gel_progress(r, rho)
    net = gel_at is not None and p > gel_at
    # Thread or not goes by the formula, so that one draw's luck moves no mark.
    length = mean_length(p, r, rho)
    return PolymerFigures(
        start=start,
        joins=len(beaker.joins),
        left=left,
        mean=mean,
        at_most=longest_mean(r, rho),
        largest=max(beaker.sizes),
        alone=sum(1 for size in beaker.sizes if size == 1),
        gel_at=gel_at,
        gel_share=gel_share(p, r, rho),
        mass=mean * UNIT_MASS,
        state="net" if net else "thread" if length is not None and length >= THREAD_LENGTH else "short",
    )
