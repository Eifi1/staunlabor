"""Chance in heredity (the page ``drift``): in small populations a gene variant
that helps nobody and harms nobody is lost or takes over, by chance alone.

Peter Buri kept 107 bottles of fruit flies, eight males and eight females to a
bottle, each fly with one gene for white and one for red-orange eyes (*bw* and
*bw75*), drew 16 flies of the young for the next generation and counted the genes,
19 generations long (*Evolution* 10, 367, 1956, his series I; the paper was read).
What the module keeps of it: the bottles without the variant (:data:`BURI_LOST`)
and with nothing else (:data:`BURI_TAKEN`), his table 13; the variant's mean share
(:data:`BURI_SHARE`), his table 7; and how mixed the bottles were
(:data:`BURI_MIXED`), worked out here from table 13, bottle by bottle.

**The model** (:func:`breed`) is Wright and Fisher's: ``N`` animals carry ``2N``
copies of the gene, and each copy of the next generation is drawn at random from
all copies of the last, whatever it is. So ``k`` copies of ``2N`` become ``j`` with
the binomial probability of ``2N`` draws at ``k/2N``. At 0 and at ``2N`` nothing
is left to draw: the variant is lost, or has taken over. The dice are Mulberry32's
from a seed, one throw a copy; a fly's two copies are drawn one after the other,
and :func:`flies` tells its eyes by them.

**Without a throw** (:func:`outlook`, :func:`figures`): the whole distribution over
the copies handed on from generation to generation, and the mean times until a
bottle is decided by elimination, all exact for this model. The mean share stays
where it began; the mixedness, the chance that two copies drawn from a bottle
differ, falls by ``1 − 1/2N`` a generation; the chance to take over is the share
at the start.

**Sixteen flies that drift like nine.** The model with ``N`` = 16 leaves 82 of 107
bottles undecided after 19 generations, Buri 49; with 9 it leaves 50. Not every fly
has as many young as the model lets it: Buri estimates 17.86 effective copies for
his 32.

Left out: selection (Buri found none), new mutations, flies that come from outside,
populations that grow or shrink, the two sexes, and that a fly's two genes come
from two parents (Buri's own reckoning keeps a generation's lag for that).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Buri's bottles, his flies to a bottle and his last generation.
BOTTLES = 107
BURI_ANIMALS = 16
BURI_GENERATIONS = 19
#: His series I by generation from 0: the bottles that had lost *bw75* …
BURI_LOST = (0, 0, 0, 0, 0, 0, 1, 3, 5, 5, 7, 11, 12, 12, 15, 18, 23, 26, 27, 30)
#: … those that had nothing else …
BURI_TAKEN = (0, 0, 0, 0, 1, 2, 3, 3, 5, 6, 8, 10, 17, 18, 21, 23, 25, 26, 28, 28)
#: … its mean share in all bottles …
BURI_SHARE = (0.5, 0.506, 0.494, 0.495, 0.49, 0.494, 0.469, 0.482, 0.48, 0.476)
BURI_SHARE += (0.484, 0.492, 0.499, 0.495, 0.493, 0.5, 0.505, 0.49, 0.481, 0.472)
#: … and the mean of ``2x(1 − x)`` over the bottles.
BURI_MIXED = (0.5, 0.487, 0.455, 0.438, 0.418, 0.401, 0.389, 0.377, 0.356, 0.334)
BURI_MIXED += (0.321, 0.292, 0.279, 0.257, 0.23, 0.204, 0.192, 0.183, 0.173, 0.162)

MOST_ANIMALS = 100
MOST_GENERATIONS = 2_000
#: The page's dice at the start: the year of Buri's paper.
EXHIBIT_SEED = 1956

_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Population:
    #: N: the animals of a bottle, two copies of the gene each.
    animals: int = BURI_ANIMALS
    #: The variant's share at the start, taken to the nearest whole copy.
    share: float = 0.5

    def __post_init__(self) -> None:
        if isinstance(self.animals, bool) or not isinstance(self.animals, int) or not 2 <= self.animals <= MOST_ANIMALS:
            raise ValueError(f"a bottle holds 2 to {MOST_ANIMALS} animals")
        if not (math.isfinite(self.share) and 0 < self.share < 1):
            raise ValueError("the variant's share lies between 0 and 1")

    @property
    def copies(self) -> int:
        """2N."""
        return 2 * self.animals

    @property
    def start(self) -> int:
        """The variant's copies in every bottle at generation 0: at least one, at most all but one."""
        return min(self.copies - 1, max(1, math.floor(self.share * self.copies + 0.5)))


@dataclass(frozen=True)
class Run:
    """The bottles' story: the variant's copies in each, generation by generation."""

    seed: int
    history: tuple[tuple[int, ...], ...]


@dataclass(frozen=True)
class Tally:
    """What a generation's bottles add up to."""

    lost: int
    taken: int
    both: int
    #: The means over all bottles of the variant's share and of ``2x(1 − x)``.
    share: float
    mixed: float


@dataclass(frozen=True)
class Outlook:
    """What the model expects, generation by generation from 0: the share of
    bottles that still hold both, and the mean of ``2x(1 − x)``."""

    both: tuple[float, ...]
    mixed: tuple[float, ...]


@dataclass(frozen=True)
class DriftFigures:
    #: The chance that the variant takes the bottle over in the end.
    takes_over: float
    #: The mean number of generations until it has or is lost …
    decided: float
    #: … of the bottles it takes over, and of those that lose it.
    decided_taken: float
    decided_lost: float
    #: ``1 − 1/2N``: what is left of the mixedness, a generation.
    kept: float


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _is_variant(p: Population, run_seed: int, generation: int, bottle: int, copy: int, parents: int) -> bool:
    """Whether a copy of ``generation`` was drawn from the ``parents`` variant copies of the one before."""
    index = ((generation - 1) * BOTTLES + bottle) * p.copies + copy
    return _draw(run_seed, index) * p.copies < parents


def begin(p: Population, seed: int) -> Run:
    """Generation 0: every bottle alike."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    return Run(seed, ((p.start,) * BOTTLES,))


def breed(p: Population, run: Run, generations: int) -> Run:
    """The run gone on by ``generations``: every copy drawn from the generation
    before. It stops where every bottle is decided, and at ``MOST_GENERATIONS``."""
    if generations < 0:
        raise ValueError("generations go forward")
    m = p.copies
    history = list(run.history)
    for _ in range(generations):
        last = history[-1]
        if len(history) > MOST_GENERATIONS or all(k in (0, m) for k in last):
            break
        g = len(history)
        history.append(
            tuple(
                k if k in (0, m) else sum(_is_variant(p, run.seed, g, i, j, k) for j in range(m))
                for i, k in enumerate(last)
            )
        )
    return Run(run.seed, tuple(history))


def flies(p: Population, run: Run, bottle: int) -> tuple[int, ...]:
    """One bottle's animals in the run's last generation by how many copies of the
    variant each carries: 0, 1 or 2. At the start the copies are dealt out one to
    an animal before any gets two, as Buri began with flies that had one of each."""
    if not 0 <= bottle < BOTTLES:
        raise ValueError(f"one of the {BOTTLES} bottles")
    g = len(run.history) - 1
    if g == 0:
        k = run.history[0][bottle]
        return tuple((i < k) + (i < k - p.animals) for i in range(p.animals))
    parents = run.history[g - 1][bottle]
    return tuple(
        sum(_is_variant(p, run.seed, g, bottle, 2 * i + half, parents) for half in (0, 1)) for i in range(p.animals)
    )


def tally(p: Population, counts: tuple[int, ...]) -> Tally:
    """The bottles of one generation counted."""
    m = p.copies
    lost = sum(k == 0 for k in counts)
    taken = sum(k == m for k in counts)
    return Tally(
        lost=lost,
        taken=taken,
        both=len(counts) - lost - taken,
        share=sum(counts) / (m * len(counts)),
        mixed=sum(2 * k * (m - k) for k in counts) / (m * m * len(counts)),
    )


def _handed_on(m: int) -> list[list[float]]:
    """Row ``k``: the chances of 0, 1, … ``m`` variant copies after ``k`` of ``m``."""
    ways = [1.0]
    for j in range(m):
        ways.append(ways[j] * (m - j) / (j + 1))
    rows = []
    for k in range(m + 1):
        x = k / m
        rows.append([ways[j] * x**j * (1 - x) ** (m - j) for j in range(m + 1)])
    return rows


def outlook(p: Population, generations: int) -> Outlook:
    """The distribution over the copies handed on ``generations`` times."""
    if not 0 <= generations <= MOST_GENERATIONS:
        raise ValueError(f"0 to {MOST_GENERATIONS} generations")
    m = p.copies
    rows = _handed_on(m)
    held = [0.0] * (m + 1)
    held[p.start] = 1.0
    both, mixed = [], []
    for g in range(generations + 1):
        if g > 0:
            after = [0.0] * (m + 1)
            for k, chance in enumerate(held):
                row = rows[k]
                for j in range(m + 1):
                    after[j] += chance * row[j]
            held = after
        between = differ = 0.0
        for k in range(1, m):
            between += held[k]
            differ += held[k] * 2 * k * (m - k)
        both.append(between)
        mixed.append(differ / (m * m))
    return Outlook(tuple(both), tuple(mixed))


def figures(p: Population) -> DriftFigures:
    """The page's numbers for ``p``, each the sum over all generations to come.

    With ``Q`` the chances from undecided to undecided: ``(I − Q)·t = 1`` for the
    mean time ``t``, ``(I − Q)·a = P(·, 2N)`` for the chance ``a`` to take over, and
    ``(I − Q)·w = a`` for the time of those that do, ``w/a``, with ``a = k/2N``.
    The diagonals outweigh the rest, so no rows are swapped."""
    m = p.copies
    chances = _handed_on(m)
    n = m - 1
    rows = [
        [(1.0 if i == j else 0.0) - chances[i][j] for j in range(1, m)] + [1.0, chances[i][m], i / m]
        for i in range(1, m)
    ]
    for k in range(n):
        for i in range(k + 1, n):
            factor = rows[i][k] / rows[k][k]
            for j in range(k, n + 3):
                rows[i][j] -= factor * rows[k][j]
    solved = []
    for column in range(n, n + 3):
        x = [0.0] * n
        for k in range(n - 1, -1, -1):
            rest = rows[k][column]
            for j in range(k + 1, n):
                rest -= rows[k][j] * x[j]
            x[k] = rest / rows[k][k]
        solved.append(x[p.start - 1])
    time, taken, weighted = solved
    return DriftFigures(
        takes_over=taken,
        decided=time,
        decided_taken=weighted / taken,
        decided_lost=(time - weighted) / (1 - taken),
        kept=1 - 1 / m,
    )
