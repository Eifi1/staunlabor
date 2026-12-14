"""The forest fire: trees planted at random, a fire lit along one edge, and the
density from which it crosses the whole forest (site percolation).

The exhibit is a forest seen from above, each place of a grid holding a tree
or not, at random. A fire is lit along the left edge and spreads from tree to
neighbouring tree, one step at a time; a burning tree is ash after its step. In
a thin forest the fire stops after a few trees; from one density on it runs
through to the far edge.

**Why a sharp density.** A forest crosses when a chain of neighbouring trees
joins the two edges. In an endless forest such a chain exists above one
density and not below it, the percolation threshold ``p_c``: for the square
grid, where each place has four neighbours, ``p_c = 0.59274621`` (M. E. J.
Newman and R. M. Ziff, *Phys. Rev. Lett.* 85, 4104, 2000, from wrapping
probabilities on periodic grids; later work agrees to the sixth digit). On a
grid whose places have six neighbours, the triangular lattice, ``p_c = 1/2``
exactly. A finite forest crosses with a chance that rises along an S-curve
around ``p_c``, steeper the larger the forest; at ``p_c`` a square forest
crosses with a chance that tends to one half as it grows (Cardy's formula for
a square, as Langlands, Pouliot and Saint-Aubin measured it for this very
grid, *Bull. Amer. Math. Soc.* 30, 1994).

**How it is computed.** The forest is planted from a generator of this
module's own, Mulberry32 (galton's, snake's, written again here so a change
there unchecks nothing here): place ``i``, counted row by row from the top
left, takes the ``i``-th draw ``u_i`` and holds a tree where ``u_i < p``. So a
denser forest of the same seed keeps every tree of the thinner one and adds
others. The fire is a breadth-first search from the trees of the left column:
a tree catches in the step after its first neighbour does. The density at
which a seeded forest first crosses, its own threshold, is the least ``u`` a
chain from edge to edge can keep every tree below: invaded from the left
column, always into the neighbouring place with the lowest draw (invasion
percolation, Prim's way to that bottleneck), it is the largest draw taken by
the time the right column is reached. Below that density the forest does
not cross, from just above it does; so the share of many forests crossing at
``p`` is the share of their thresholds below ``p``, for every ``p`` at once.
Small forests (up to 4 × 4) are counted exactly over all ``2^(L²)`` plantings.

The triangular lattice is drawn as rows of cells shifted half a cell each
row down, a rhombus: place ``(r, c)`` touches ``(r, c ± 1)``, ``(r − 1, c)``,
``(r − 1, c + 1)``, ``(r + 1, c − 1)`` and ``(r + 1, c)``. On that board (the
board of the game Hex) a forest crosses from left to right exactly when the
gaps do not join top and bottom, and the board looks the same turned over its
long diagonal; so at ``p = 1/2`` it crosses with exactly one chance in two,
whatever its size.

**What it leaves out.** Wind, slopes, and trees that burn for longer than a
step or catch from farther than a neighbour; a fire that dies in a tree
rather than burning it; trees that regrow (the Drossel–Schwabl forest-fire
model, which this is not); the time a real fire takes, which the page counts
in steps.
"""

from __future__ import annotations

import heapq
import math
from collections.abc import Sequence
from dataclasses import dataclass
from functools import cache

#: The two grids the page offers: four neighbours, or six.
LATTICES = ("square", "triangular")
#: The percolation thresholds of the endless grids: the square's from Newman
#: and Ziff (2000), the triangular one's exact.
THRESHOLDS = {"square": 0.59274621, "triangular": 0.5}
#: The exhibit's forest: fifty by fifty places on the square grid, planted a
#: little too thin to cross, from the seed of the year Broadbent and
#: Hammersley named percolation (1957).
EXHIBIT_LATTICE = "square"
EXHIBIT_SIZE = 50
EXHIBIT_DENSITY = 0.55
EXHIBIT_SEED = 1957
#: The largest forest, the most forests of one run, the largest counted exactly.
MOST_SIZE = 100
MOST_FORESTS = 10_000
MOST_EXACT = 4
#: The chart of the crossing chance: four forest sizes, each doubling the one
#: before, so many forests each.
CHART_SIZES = (8, 16, 32, 64)
CHART_FORESTS = 400
#: The fire against the density: forests of 32 × 32, fifty at each density.
SWEEP_SIZE = 32
SWEEP_FORESTS = 50

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
#: Each lattice's neighbours, as (row, column) offsets.
_OFFSETS = {
    "square": ((0, -1), (0, 1), (-1, 0), (1, 0)),
    "triangular": ((0, -1), (0, 1), (-1, 0), (1, 0), (-1, 1), (1, -1)),
}


@dataclass(frozen=True)
class Fire:
    """A fire lit along the left edge of a forest."""

    #: Each place's step of catching fire, row by row; ``-1`` where none burns.
    times: tuple[int, ...]
    #: The trees planted, and those that burnt.
    trees: int
    burnt: int
    #: The burnt trees' share of all trees, naught in a forest without any.
    share: float
    #: Whether a tree of the right column burnt.
    crossed: bool
    #: The steps the fire burnt: the last tree's step plus one.
    steps: int


@dataclass(frozen=True)
class Sweep:
    """Many fires at each of several densities: the mean steps and burnt share."""

    densities: tuple[float, ...]
    steps: tuple[float, ...]
    shares: tuple[float, ...]


def _lattice(lattice: str) -> None:
    if lattice not in LATTICES:
        raise ValueError(f"a forest grows on the {' or the '.join(LATTICES)} grid")


def _size(size: int, most: int = MOST_SIZE) -> None:
    if not 1 <= size <= most:
        raise ValueError(f"a forest is 1 to {most} places across")


def _density(density: float) -> None:
    if not 0 <= density <= 1:
        raise ValueError("the density lies between 0 and 1")


def _seeded(seed: int) -> None:
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def _forests(forests: int) -> None:
    if not 1 <= forests <= MOST_FORESTS:
        raise ValueError(f"a run is 1 to {MOST_FORESTS} forests")


def uniforms(seed: int, count: int) -> tuple[float, ...]:
    """``count`` draws in ``[0, 1)`` from Mulberry32 started at ``seed``: 32-bit
    integer steps, so a browser's ``Math.imul`` and ``>>>`` give the same
    numbers bit for bit."""
    _seeded(seed)
    if not 0 <= count <= MOST_SIZE * MOST_SIZE:
        raise ValueError("too many draws for one forest")
    state = seed
    out = []
    for _ in range(count):
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        out.append(((t ^ (t >> 14)) & _MASK) / 4294967296)
    return tuple(out)


@cache
def neighbours(size: int, lattice: str) -> tuple[tuple[int, ...], ...]:
    """Each place's neighbours inside the forest, places counted row by row."""
    _size(size)
    _lattice(lattice)
    return tuple(
        tuple((r + dr) * size + c + dc for dr, dc in _OFFSETS[lattice] if 0 <= r + dr < size and 0 <= c + dc < size)
        for r in range(size)
        for c in range(size)
    )


def plant(size: int, density: float, seed: int) -> tuple[bool, ...]:
    """The forest: place ``i`` holds a tree where its draw is below the density."""
    _size(size)
    _density(density)
    return tuple(u < density for u in uniforms(seed, size * size))


def _fire(size: int, lattice: str, trees: Sequence[bool]) -> Fire:
    """The fire from the left column's trees, step by step."""
    near = neighbours(size, lattice)
    times = [-1] * (size * size)
    front = [i for i in range(0, size * size, size) if trees[i]]
    for i in front:
        times[i] = 0
    step = 0
    while front:
        step += 1
        caught = [j for i in front for j in near[i] if trees[j] and times[j] < 0]
        for j in caught:
            times[j] = step
        # A tree two burning neighbours reach is listed twice; it burns once.
        front = list(dict.fromkeys(caught))
    count = sum(trees)
    burnt = sum(t >= 0 for t in times)
    return Fire(
        times=tuple(times),
        trees=count,
        burnt=burnt,
        share=burnt / count if count else 0.0,
        crossed=any(times[r * size + size - 1] >= 0 for r in range(size)),
        steps=step,
    )


def burn(size: int, lattice: str, density: float, seed: int) -> Fire:
    """The forest from ``seed`` at ``density``, set alight along its left edge."""
    _lattice(lattice)
    return _fire(size, lattice, plant(size, density, seed))


def threshold(size: int, lattice: str, seed: int) -> float:
    """The forest's own crossing density: the least density at which a chain
    of trees joins the left edge to the right. Found by invasion from the left
    column, always into the place next to the invaded ones with the lowest
    draw (Prim's way to the bottleneck path): the largest draw invaded by the
    time the right column is reached. The forest crosses at every density
    above it, at none up to it."""
    _lattice(lattice)
    u = uniforms(seed, size * size)
    near = neighbours(size, lattice)
    seen = bytearray(size * size)
    edge = []
    for i in range(0, size * size, size):
        seen[i] = 1
        edge.append((u[i], i))
    heapq.heapify(edge)
    top = 0.0
    while True:
        draw, i = heapq.heappop(edge)
        top = max(top, draw)
        if i % size == size - 1:
            return top
        for j in near[i]:
            if not seen[j]:
                seen[j] = 1
                heapq.heappush(edge, (u[j], j))


def thresholds(size: int, lattice: str, forests: int, seed: int) -> tuple[float, ...]:
    """The crossing densities of ``forests`` forests, from the seeds ``seed``,
    ``seed + 1``, … (past 2³² − 1, from 0 again)."""
    _size(size)
    _lattice(lattice)
    _forests(forests)
    _seeded(seed)
    return tuple(threshold(size, lattice, (seed + k) & _MASK) for k in range(forests))


def crossing_share(values: Sequence[float], density: float) -> float:
    """The share of forests crossing at ``density``: those whose crossing
    density lies below it."""
    _density(density)
    if not values:
        raise ValueError("at least one forest")
    return sum(v < density for v in values) / len(values)


def half_point(values: Sequence[float]) -> float:
    """The density at which half the forests cross: the middle of their
    crossing densities (between the two middle ones of an even count)."""
    if not values:
        raise ValueError("at least one forest")
    ordered = sorted(values)
    mid = len(ordered) // 2
    return ordered[mid] if len(ordered) % 2 else (ordered[mid - 1] + ordered[mid]) / 2


def spread(values: Sequence[float]) -> float:
    """The standard deviation of the forests' crossing densities (over the
    forests, not over N − 1): the S-curve's width."""
    if not values:
        raise ValueError("at least one forest")
    mean = sum(values) / len(values)
    return math.sqrt(sum((v - mean) ** 2 for v in values) / len(values))


@cache
def _edges(size: int) -> tuple[int, int, int]:
    """Bit sets of a forest's places: all of them, the left column, the right."""
    left = sum(1 << (r * size) for r in range(size))
    return (1 << (size * size)) - 1, left, left << (size - 1)


def _spread_bits(x: int, size: int, lattice: str) -> int:
    """The places next to those in the bit set ``x`` (bit ``i``, place ``i``)."""
    full, left, right = _edges(size)
    out = ((x << 1) & ~left) | ((x >> 1) & ~right) | (x << size) | (x >> size)
    if lattice == "triangular":
        # Up and to the right, down and to the left.
        out |= ((x >> (size - 1)) & ~left) | ((x << (size - 1)) & ~right)
    return out & full


def _crosses(forest: int, size: int, lattice: str) -> bool:
    """Whether the trees in the bit set ``forest`` join the left column to the right."""
    _, left, right = _edges(size)
    reach = forest & left
    while True:
        grown = reach | (_spread_bits(reach, size, lattice) & forest)
        if grown == reach:
            return bool(reach & right)
        reach = grown


@cache
def crossing_counts(size: int, lattice: str) -> tuple[int, ...]:
    """How many of the plantings with ``k`` trees cross, ``k`` from 0 to
    ``L²``: every one of the ``2^(L²)`` plantings tried."""
    _size(size, MOST_EXACT)
    _lattice(lattice)
    n = size * size
    counts = [0] * (n + 1)
    for forest in range(1 << n):
        if _crosses(forest, size, lattice):
            counts[forest.bit_count()] += 1
    return tuple(counts)


def crossing_chance(size: int, lattice: str, density: float) -> float:
    """The exact chance that a forest of ``size × size`` places crosses:
    ``Σ A_k·p^k·(1 − p)^(L² − k)`` over the counts ``A_k``."""
    _density(density)
    counts = crossing_counts(size, lattice)
    n = size * size
    return sum(a * density**k * (1 - density) ** (n - k) for k, a in enumerate(counts))


def sweep(size: int, lattice: str, densities: Sequence[float], forests: int, seed: int) -> Sweep:
    """At each density, ``forests`` forests from the seeds ``seed``, ``seed +
    1``, … set alight: the mean steps the fire burnt and the mean share of the
    trees it burnt."""
    _size(size)
    _lattice(lattice)
    _forests(forests)
    _seeded(seed)
    steps, shares = [], []
    for p in densities:
        fires = [burn(size, lattice, p, (seed + k) & _MASK) for k in range(forests)]
        steps.append(sum(f.steps for f in fires) / forests)
        shares.append(sum(f.share for f in fires) / forests)
    return Sweep(densities=tuple(densities), steps=tuple(steps), shares=tuple(shares))
