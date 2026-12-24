"""How a protein finds its shape (the page ``folding``): a thread of beads on a grid that folds itself, and how long it
would take a real one to try every shape.

**The thread** is the hydrophobic-polar model proposed by Ken Dill in 1985 (English Wikipedia, "Hydrophobic-polar protein
folding model"): every amino acid is a bead, either one that shuns water (H) or one that does not (P), and a fold is a
walk on a square grid that never meets itself. Two H beads side by side that are not neighbours along the thread are a
contact, and each contact lowers the energy by one. The four threads and their best scores, 1, 3, 6 and 9 contacts, are
those of Yang and others, arXiv:2211.14939 (Fig. 4 and Table 1).

**Trying every shape** (:func:`shapes`). All walks of the thread are counted by their contacts, a shape and its mirror
image as one and turned ones as the same. Up to 13 beads that is done at once; the 41,889,578 shapes of the thread of 20
were counted once with the same function (:data:`COUNTED`). The sums agree with the numbers of self-avoiding walks in the
OEIS, A001411.

**Being pulled** (:func:`walk`). At each step one of three changes is drawn: all beads behind one turn by a quarter, one
bead flips over a corner, or two beads swing over like a crank. If the thread would cross itself nothing happens. A change
that loses no contact is taken; one that loses some is taken with the probability ``exp(−lost/T)`` (Metropolis). Every
change is as likely as its way back, so in the long run a shape is met in proportion to ``exp(contacts/T)`` (Boltzmann),
which :func:`share` sums from the counts.

**A real protein** (:func:`levinthal`): with two bond angles to an amino acid and three positions to an angle there are
``3^(2n)`` shapes (English Wikipedia, "Levinthal's paradox"); one is tried every picosecond.

**Left out:** the third dimension, the twenty kinds of amino acids and their side chains, the water itself, hydrogen
bonds, helices and sheets, the chaperones that help in the cell, and real time: a step here is no fixed time.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from functools import lru_cache

#: The threads of the page, by their number of beads: arXiv:2211.14939, Fig. 4 and Table 1 ("20mer-A").
THREADS = {4: "HPPH", 8: "HPPHHPPH", 13: "HPPHPHPHHPPHH", 20: "HPHPPHHPHPPHPHHPPHPH"}
#: A best fold of each, step by step: right, up, left, down.
BEST = {4: "RUL", 8: "RULLLDR", 13: "RDLDLLUUURDD", 20: "RDDLULDLLURURULURRD"}
#: The shapes of the thread of 20 beads with 0, 1, 2 … 9 contacts, counted once by :func:`shapes`.
COUNTED = (18_049_040, 15_828_467, 6_236_723, 1_471_987, 258_992, 38_540, 5_182, 597, 48, 2)
#: The longest thread whose shapes are counted while the reader waits.
LONGEST_COUNTED = 13

#: The page's bounds: the temperature in units of one contact's energy, and a real protein's amino acids.
COLDEST = 0.1
HOTTEST = 2.0
FEWEST = 20
MOST = 150
#: The most steps one call walks.
MOST_STEPS = 1_000_000
#: The share of steps that turn a whole end; the others are shared by the flip and the crank.
TURNS = 0.5

#: A real protein: bond angles to an amino acid, positions to an angle, and shapes tried in a second.
ANGLES = 2
POSITIONS = 3
TRIED_PER_S = 1e12
YEAR_S = 31_557_600.0
UNIVERSE_YEARS = 13.8e9

_WAYS = {"R": (1, 0), "U": (0, 1), "L": (-1, 0), "D": (0, -1)}
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF

Cell = tuple[int, int]
Cells = tuple[Cell, ...]


@dataclass(frozen=True)
class Setup:
    """What the reader sets."""

    #: Which thread: 4, 8, 13 or 20 beads.
    beads: int = 20
    #: The temperature, in units of one contact's energy.
    temperature: float = 0.45
    #: The draw of the steps.
    seed: int = 4
    #: The amino acids of the real protein whose shapes are tried one by one.
    residues: int = 100

    def __post_init__(self) -> None:
        if self.beads not in THREADS:
            raise ValueError("the threads have 4, 8, 13 or 20 beads")
        if not COLDEST <= self.temperature <= HOTTEST:
            raise ValueError(f"the temperature lies between {COLDEST:g} and {HOTTEST:g}")
        if self.seed != int(self.seed) or not 0 <= self.seed <= _MASK:
            raise ValueError("a seed is a whole number of 32 bits")
        if self.residues != int(self.residues) or not FEWEST <= self.residues <= MOST:
            raise ValueError(f"the protein has {FEWEST} to {MOST} amino acids")


@dataclass(frozen=True)
class Thread:
    """The thread as it lies, and what has happened to it."""

    cells: Cells
    contacts: int
    #: Steps drawn, those that changed nothing included.
    steps: int
    #: After how many of them the thread had its most contacts.
    folded: int
    #: At which step it first had them; None before.
    first: int | None
    #: Where the draw stands.
    draw: int


@dataclass(frozen=True)
class FoldingFigures:
    #: The most contacts the thread can have, all its shapes, and how many of them have the most.
    goal: int
    total: int
    best: int
    #: The shapes by their contacts, 0 first.
    counts: tuple[int, ...]
    #: How many shapes one looks at on average, in random order and none twice, until one is a best.
    blind: float
    #: The share of the time spent in a best shape in the long run, at this temperature.
    share: float
    #: The real protein: powers of ten of its shapes and of the years to try them all.
    log_shapes: float
    log_years: float
    #: From how many amino acids on that takes longer than the universe is old.
    outlasts: int


def contacts(beads: int, cells: Cells) -> int:
    """The pairs of H beads side by side that are not neighbours along the thread."""
    kinds = THREADS[beads]
    at = {cell: i for i, cell in enumerate(cells) if kinds[i] == "H"}
    count = 0
    for (x, y), i in at.items():
        for near in ((x + 1, y), (x, y + 1)):
            j = at.get(near)
            if j is not None and abs(i - j) > 1:
                count += 1
    return count


def laid(beads: int, ways: str = "") -> Cells:
    """The thread laid step by step (``R``, ``U``, ``L``, ``D``), or straight."""
    cells = [(0, 0)]
    for way in ways or "R" * (beads - 1):
        dx, dy = _WAYS[way]
        cells.append((cells[-1][0] + dx, cells[-1][1] + dy))
    return tuple(cells)


def begin(setup: Setup) -> Thread:
    """The thread stretched out, nothing drawn yet."""
    return Thread(laid(setup.beads), 0, 0, 0, None, setup.seed)


def turned(cells: Cells, bead: int, way: int) -> Cells | None:
    """All beads behind ``bead`` turned round it by a quarter, to the left (1) or to the right (−1); None if the thread
    would cross itself."""
    x, y = cells[bead]
    new = cells[: bead + 1] + tuple((x - way * (v - y), y + way * (u - x)) for u, v in cells[bead + 1 :])
    return new if len(set(new)) == len(new) else None


def flipped(cells: Cells, bead: int) -> Cells | None:
    """One bead at a corner flipped to the corner opposite; None where the thread runs straight, at an end, or if the
    place is taken."""
    if not 0 < bead < len(cells) - 1:
        return None
    (a, b), (x, y), (c, d) = cells[bead - 1 : bead + 2]
    new = (a + c - x, b + d - y)
    return None if new in cells else (*cells[:bead], new, *cells[bead + 1 :])


def _cranked(cells: Cells, bead: int) -> Cells | None:
    """``bead`` and the next swung to the other side of the two beads they hang between, if those lie side by side."""
    (a, b), (u, v), (x, y), (c, d) = cells[bead - 1 : bead + 3]
    if abs(a - c) + abs(b - d) != 1:
        return None
    first, second = (2 * a - u, 2 * b - v), (2 * c - x, 2 * d - y)
    if first in cells or second in cells:
        return None
    return (*cells[:bead], first, second, *cells[bead + 2 :])


def walk(setup: Setup, thread: Thread, steps: int, *, stop: bool = False) -> Thread:
    """The thread ``steps`` steps later; with ``stop`` only up to where it first has its most contacts."""
    if steps != int(steps) or not 0 <= steps <= MOST_STEPS:
        raise ValueError(f"0 to {MOST_STEPS} steps in one go")
    state = thread.draw

    def draw() -> float:
        # Mulberry32, as the site's other draws.
        nonlocal state
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    n, goal = setup.beads, len(_counts(setup.beads)) - 1
    cells, now, done, folded, first = thread.cells, thread.contacts, 0, thread.folded, thread.first
    while done < steps and not (stop and first is not None):
        done += 1
        kind = draw()
        if kind < TURNS:
            bead = 1 + int(draw() * (n - 2))
            new = turned(cells, bead, 1 if draw() < 0.5 else -1)
        elif kind < (1 + TURNS) / 2:
            new = flipped(cells, 1 + int(draw() * (n - 2)))
        else:
            new = _cranked(cells, 1 + int(draw() * (n - 3)))
        if new is not None:
            then = contacts(n, new)
            if then >= now or draw() < math.exp((then - now) / setup.temperature):
                cells, now = new, then
        if now == goal:
            folded += 1
            first = thread.steps + done if first is None else first
    return Thread(cells, now, thread.steps + done, folded, first, state)


def placed(setup: Setup, thread: Thread, cells: Cells) -> Thread:
    """The thread laid by hand: no step of the draw, but a best fold counts as found."""
    now = contacts(setup.beads, cells)
    found = now == len(_counts(setup.beads)) - 1 and thread.first is None
    return replace(thread, cells=cells, contacts=now, first=thread.steps if found else thread.first)


def shapes(beads: int) -> tuple[int, ...]:
    """How many shapes the thread has with 0, 1, 2 … contacts, every one laid bead by bead."""
    kinds = THREADS[beads]
    counts = [0] * (beads + 1)
    at = {(0, 0): 0, (1, 0): 1}

    def go_on(i: int, x: int, y: int, now: int, bent: bool) -> None:
        if i == beads:
            counts[now] += 1
            return
        for dx, dy in _WAYS.values():
            # The first bend goes up: its mirror image is the same shape.
            cell = (x + dx, y + dy)
            if (dy < 0 and not bent) or cell in at:
                continue
            more = 0
            if kinds[i] == "H":
                for ex, ey in _WAYS.values():
                    j = at.get((cell[0] + ex, cell[1] + ey))
                    more += j is not None and j < i - 1 and kinds[j] == "H"
            at[cell] = i
            go_on(i + 1, *cell, now + more, bent or dy != 0)
            del at[cell]

    go_on(2, 1, 0, 0, False)
    return tuple(counts[: max(k for k, count in enumerate(counts) if count) + 1])


@lru_cache
def _counts(beads: int) -> tuple[int, ...]:
    """The shapes by their contacts, each thread counted once; the longest from the table."""
    return shapes(beads) if beads <= LONGEST_COUNTED else COUNTED


def share(beads: int, temperature: float) -> float:
    """The share of the time in a best shape in the long run. Every shape but the straight one has a mirror image."""
    counts = _counts(beads)
    weights = [(2 * count - (k == 0)) * math.exp((k - len(counts) + 1) / temperature) for k, count in enumerate(counts)]
    return weights[-1] / sum(weights)


def levinthal(residues: int) -> tuple[float, float]:
    """A real protein: the powers of ten of its shapes, and of the years to try them all."""
    log_shapes = ANGLES * residues * math.log10(POSITIONS)
    return log_shapes, log_shapes - math.log10(TRIED_PER_S * YEAR_S)


def figures(setup: Setup) -> FoldingFigures:
    """The page's numbers for one thread and one real protein."""
    counts = _counts(setup.beads)
    log_shapes, log_years = levinthal(setup.residues)
    age = math.log10(UNIVERSE_YEARS)
    return FoldingFigures(
        goal=len(counts) - 1,
        total=sum(counts),
        best=counts[-1],
        counts=counts,
        blind=(sum(counts) + 1) / (counts[-1] + 1),
        share=share(setup.beads, setup.temperature),
        log_shapes=log_shapes,
        log_years=log_years,
        outlasts=next(n for n in range(FEWEST, MOST + 1) if levinthal(n)[1] > age),
    )
