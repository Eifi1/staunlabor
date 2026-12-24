"""The heap that gets no steeper (the page ``sandpile``): the slope of a poured
heap, dry and wet, and the grid of grains on which slides of every size start.

**The slope** (:func:`friction`, :func:`figures`). A layer on a slope is pulled
down by ``m·g·sin θ`` and held by at most ``µ·m·g·cos θ``; the mass cancels, and
it stays up to ``tan φ = µ``, the angle of repose (Wikipedia, "Angle of
repose"). A dry heap is a cone of that slope, however high.

**Wet sand** (:func:`slope_deg`). Water between the grains adds a grip that does
not grow with the weight on it, the cohesion ``c``: ``τ ≤ µ·σ + c`` (Richefeu,
El Youssoufi and Radjaï 2006 measured 600 Pa and 33° in a wet sand). T. C.
Halsey and A. J. Levine ("How Sandcastles Fall", 1998, eq. (12)) let the sand
fail at its depth ``D`` under the slope: ``µ = tan θ/(1 + s/(ρ·g·D·cos θ))``,
``s = c/µ``. **This page's own choice** is ``D = h·cos θ``, the way from the
middle of a heap's foot square to its flank. Then ``tan θ = µ + κ·(1 + tan² θ)``
with ``κ = c/(ρ·g·h)``, a quadratic; the lower root is the slope a growing heap
keeps to. Where it has none the sand stands as a wall: up to the height
``2c·cos φ/((1 − sin φ)·ρ·g)`` (:func:`upright_m`), which is also where an upright
column's foot fails by Mohr and Coulomb.

**The grid** (:class:`Grid`). P. Bak, C. Tang and K. Wiesenfeld's model of 1987,
as D. Dhar tells it ("Studying self-organized criticality with exactly solved
models", 1999): a grain falls on a random cell; a cell with four gives one to
each neighbour, over the edge they are lost, and so on until all is still. The
cells hold 0 to 3 here, Dhar's heights less one. The cells are drawn by
Mulberry32 from a seed. The grid starts empty; from three grains a cell on
(:data:`FILL`) its slides are counted. How many topplings a grain sets off on
average is exact (:func:`mean_topplings`): Dhar's eq. (16), the inverse of the
grid's Laplacian, summed here by its sine waves.

**Left out.** The grain's shape and size; that a real heap starts to slide at a
slightly steeper angle than it comes to rest at, a couple of degrees, which is
why real sand slides in large, nearly regular slides and not in the grid's
(Dhar, §2); packing the sand, with which real sandcastles stand metres high;
water that drains or dries. The density, 1600 kg/m³, is the page's own round
number. The grid's cells are no heights of a real heap.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

G0 = 9.81
#: Loose sand's density, the page's own round number.
SAND_KG_M3 = 1600.0
#: Dry sand's angle of repose in Wikipedia's table (Glover, Pocket Ref, 1995).
SAND_DEG = 34.0
#: The cohesion of Richefeu et al.'s wet sand once more water adds none, Pa.
WET_PA = 600.0

#: A cell with so many grains topples; the grid is full after so many grains a cell.
FULL = 4
FILL = 3
#: The mean number of grains in a cell of an endless grid in its steady state (Levine and Peres 2011).
ENDLESS_LEVEL = 17 / 8
#: The slides' exponent on an endless grid (Lübeck and Usadel 1997: 1.293 ± 0.009).
ENDLESS_TAU = 1.293
#: The slides are fitted once so many are counted, up to this share of the cells.
FIT_SLIDES = 1000
FIT_SHARE = 0.25
#: Dhar's worked example, his heights less one, and the row and column of the grain.
EXAMPLE = (3, 1, 3, 2, 1, 2, 3, 3, 3, 0, 1, 1, 2, 0, 2, 3)
EXAMPLE_AT = (1, 2)
#: What the page can ask.
MOST_SIDE = 60
FLATTEST_DEG = 15.0
STEEPEST_DEG = 45.0
LOWEST_M = 0.02
HIGHEST_M = 100.0
MOST_PA = 5000.0

#: The page's grid.
EXHIBIT_SIDE = 30
EXHIBIT_SEED = 1987

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
#: Slides of 2^k to 2^(k+1) − 1 topplings are counted together, k from 0.
_BINS = 24


@dataclass(frozen=True)
class Heap:
    """A heap: its dry sand's angle of repose, how high it is, the water's grip."""

    repose_deg: float = SAND_DEG
    height_m: float = 0.5
    cohesion_pa: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.repose_deg) and FLATTEST_DEG <= self.repose_deg <= STEEPEST_DEG):
            raise ValueError(f"the angle of repose is {FLATTEST_DEG:g} to {STEEPEST_DEG:g} degrees")
        if not (math.isfinite(self.height_m) and LOWEST_M <= self.height_m <= HIGHEST_M):
            raise ValueError(f"the heap is {LOWEST_M:g} to {HIGHEST_M:g} m high")
        if not (math.isfinite(self.cohesion_pa) and 0 <= self.cohesion_pa <= MOST_PA):
            raise ValueError(f"the water's grip is naught to {MOST_PA:g} Pa")


def friction(repose_deg: float) -> float:
    """``µ = tan φ``."""
    return math.tan(math.radians(repose_deg))


def upright_m(heap: Heap) -> float:
    """``2c·cos φ/((1 − sin φ)·ρ·g)``: up to this height the wet sand stands as a wall; naught if dry."""
    phi = math.radians(heap.repose_deg)
    return 2 * heap.cohesion_pa * math.cos(phi) / ((1 - math.sin(phi)) * SAND_KG_M3 * G0)


def slope_deg(heap: Heap) -> float:
    """The steepest slope the heap keeps: the lower root of ``κ·t² − t + µ + κ = 0``,
    written so that it is ``µ`` itself for dry sand; 90 where the sand stands as a wall."""
    if heap.height_m <= upright_m(heap):
        return 90.0
    k = heap.cohesion_pa / (SAND_KG_M3 * G0 * heap.height_m)
    hold = friction(heap.repose_deg) + k
    return math.degrees(math.atan(2 * hold / (1 + math.sqrt(max(0.0, 1 - 4 * k * hold)))))


@dataclass(frozen=True)
class HeapFigures:
    friction: float
    slope_deg: float
    upright: bool
    upright_m: float
    #: The heap's width at its foot and its sand; None for a wall, whose width is the builder's.
    width_m: float | None
    sand_m3: float | None


def figures(heap: Heap) -> HeapFigures:
    """The page's numbers for a heap: a cone ``w = 2h/tan θ`` wide, ``V = π·h³/(3·tan² θ)`` of sand."""
    slope = slope_deg(heap)
    upright = slope == 90.0
    t = math.tan(math.radians(slope))
    return HeapFigures(
        friction=friction(heap.repose_deg),
        slope_deg=slope,
        upright=upright,
        upright_m=upright_m(heap),
        width_m=None if upright else 2 * heap.height_m / t,
        sand_m3=None if upright else math.pi * heap.height_m**3 / (3 * t * t),
    )


@dataclass(frozen=True)
class Slide:
    """What one grain set off: how often cells toppled, which, in how many sweeps, and the grains lost."""

    size: int
    cells: tuple[int, ...]
    sweeps: int
    lost: int


def _side(side: int) -> None:
    if isinstance(side, bool) or not isinstance(side, int) or not 1 <= side <= MOST_SIDE:
        raise ValueError(f"the grid is 1 to {MOST_SIDE} cells wide")


class Grid:
    """A square grid of cells, its generator, and the count of its slides since it was full."""

    def __init__(self, side: int, seed: int, cells: Sequence[int] | None = None) -> None:
        _side(side)
        if not 0 <= seed <= _MASK:
            raise ValueError("a seed is a whole number from 0 to 2³² − 1")
        if cells is not None and (len(cells) != side * side or not all(0 <= z < FULL for z in cells)):
            raise ValueError(f"every cell holds 0 to {FULL - 1} grains")
        self.side = side
        self.state = seed
        self.cells = list(cells) if cells is not None else [0] * (side * side)
        self.sand = sum(self.cells)
        self.grains = 0
        self.counted = 0
        self.topplings = 0
        self.largest = 0
        self.level_sum = 0
        #: Grains that moved nothing, and the slides by doublings of their size.
        self.still = 0
        self.bins = [0] * _BINS

    def _draw(self) -> int:
        """Mulberry32's next draw as a cell's index."""
        s = self.state = (self.state + _STEP) & _MASK
        t = ((s ^ (s >> 15)) * (s | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return (((t ^ (t >> 14)) & _MASK) * self.side * self.side) >> 32

    def drop(self, at: int | None = None) -> Slide:
        """One grain on the cell ``at``, or on a drawn one, and the slide it sets off, sweep by sweep."""
        n, z = self.side, self.cells
        k = self._draw() if at is None else at
        if not 0 <= k < n * n:
            raise ValueError("the grain falls on a cell of the grid")
        z[k] += 1
        front = [k] if z[k] >= FULL else []
        size = sweeps = lost = 0
        touched: set[int] = set()
        while front:
            sweeps += 1
            size += len(front)
            touched.update(front)
            after: list[int] = []
            for i in front:
                z[i] -= FULL
                column = i % n
                for j, inside in (
                    (i - n, i >= n),
                    (i + n, i < n * n - n),
                    (i - 1, column > 0),
                    (i + 1, column < n - 1),
                ):
                    if not inside:
                        lost += 1
                        continue
                    z[j] += 1
                    if z[j] == FULL:
                        after.append(j)
                if z[i] >= FULL:
                    after.append(i)
            front = after
        self.sand += 1 - lost
        self._count(size)
        return Slide(size, tuple(sorted(touched)), sweeps, lost)

    def _count(self, size: int) -> None:
        full = self.grains >= FILL * self.side * self.side
        self.grains += 1
        if not full:
            return
        self.counted += 1
        self.topplings += size
        self.level_sum += self.sand
        self.largest = max(self.largest, size)
        if size:
            self.bins[size.bit_length() - 1] += 1
        else:
            self.still += 1

    def pour(self, grains: int) -> Slide:
        """So many grains one after another; the last one's slide."""
        if isinstance(grains, bool) or not isinstance(grains, int) or not 1 <= grains <= 1_000_000:
            raise ValueError("one to a million grains at a time")
        for _ in range(grains - 1):
            self.drop()
        return self.drop()

    def level(self) -> float:
        """The grains in a cell now, on average."""
        return self.sand / (self.side * self.side)


def share_at(bins: Sequence[int], k: int) -> tuple[float, float] | None:
    """The slides of 2^k to 2^(k+1) − 1 topplings as a point: their middle size (geometric)
    and the share of all slides per size; None where there was none."""
    if bins[k] == 0:
        return None
    least = 2**k
    return math.sqrt(least * (2 * least - 1)), bins[k] / (least * sum(bins))


def fitted(bins: Sequence[int], side: int) -> tuple[float, float] | None:
    """``ln p = a − τ·ln s`` by least squares over the doublings up to a quarter of the
    cells: ``(τ, a)``. None before :data:`FIT_SLIDES` slides or with fewer than three points."""
    if sum(bins) < FIT_SLIDES:
        return None
    most = FIT_SHARE * side * side
    points = [share_at(bins, k) for k in range(len(bins)) if 2 ** (k + 1) <= most]
    logs = [(math.log(p[0]), math.log(p[1])) for p in points if p is not None]
    if len(logs) < 3:
        return None
    mx = sum(x for x, _ in logs) / len(logs)
    my = sum(y for _, y in logs) / len(logs)
    slope = sum((x - mx) * (y - my) for x, y in logs) / sum((x - mx) ** 2 for x, _ in logs)
    return -slope, my - slope * mx


def mean_topplings(side: int) -> float:
    """How many topplings a grain sets off on average on a full grid: ``(1/N²)·Σ_ij (Δ⁻¹)_ij``,
    over the odd sine waves of the grid, which alone have a mean."""
    _side(side)
    n = side + 1
    waves = [(1 / math.tan(a * math.pi / (2 * n)) ** 2, 2 * math.cos(a * math.pi / n)) for a in range(1, n, 2)]
    total = sum(p * q / (4 - x - y) for p, x in waves for q, y in waves)
    return total * 4 / (n * n * side * side)
