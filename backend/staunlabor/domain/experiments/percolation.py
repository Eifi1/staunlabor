"""When the water gets through (the page ``percolate``): a layer of grains and pores mixed by chance, water pressed onto it from
above, and how much of it flows out below.

The layer is a square of ``L × L`` cells. Each is a pore with the chance ``p``, whatever its neighbours are, or else a grain that
lets nothing through: site percolation on the square lattice (Wikipedia, "Percolation theory", whose question is the page's:
liquid poured on a porous material, does it make its way from hole to hole and reach the bottom?). The forest fire's page
(``forest_fire.py``) asks at which share of trees a fire crosses; this one asks what comes after: how much flows.

**Which pores get wet.** The water stands on the layer under pressure and goes from pore to neighbouring pore over a shared side,
downwards, sideways and up again; every pore joined to the top gets wet (:func:`soak`, a breadth-first search that counts the
steps). In an endless layer some water gets through above the share ``p_c = 0.592746`` and none below it.

**How much flows.** Two neighbouring pores are joined by a channel, all alike, whose flow is the difference of the two pressures
(slow flow, as in Ohm's law); the pressure is 1 above the layer and 0 below it. No water gathers in a pore, so what flows in flows
out: a linear equation a pore, solved by elimination (:func:`stream`). The outflow is told as a share of the outflow of a layer
without grains, ``L/(L + 1)``. This is P. Grassberger's "bus bar" lattice (arXiv:cond-mat/9808095), which gives the pores that
carry a current (the backbone) and the conductance at the threshold for sides from 2 to 4096; and the punched wire mesh whose
conductance B. P. Watson and P. L. Leath measured (Phys. Rev. B 9, 4893, 1974).

**By chance, but the same each time.** Cell ``i``, counted row by row from the top left, is a pore where the ``i``-th draw of
Mulberry32 lies below ``p``; so more pores in the same layer keep every pore that was there.

**What it leaves out.** The third dimension, in which water finds more ways round (threshold 0.3116 on the cubic lattice);
capillary forces, trapped air and the water's weight; pores of different widths; grains that swell or are washed along.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from functools import cache

#: The endless square lattice's threshold (Wikipedia, "Percolation threshold", site percolation on the square lattice).
THRESHOLD = 0.592746
#: The cells along a side, least and most.
SIDE = (3, 60)
MOST_SEED = 2**32 - 1
#: The chart: so many layers of so many cells a side, at each of these shares of pores.
CHART_SIDE = 24
CHART_LAYERS = 40
CHART_SHARES = (0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1.0)
#: A pore whose flow is a smaller part of the whole than this carries none: rounding, not water.
STILL = 1e-9


@dataclass(frozen=True)
class Setup:
    """The page's start: the pores' share, the cells a side, the draw (picked: at 59 % this layer holds, at 60 % it leaks)."""

    open: float = 0.59
    side: int = 40
    seed: int = 888


@dataclass(frozen=True)
class Soak:
    """The water's way in: each cell's step of getting wet, ``-1`` where it never does; the steps in all."""

    times: tuple[int, ...]
    steps: int
    #: Whether a pore of the bottom row got wet.
    through: bool


@dataclass(frozen=True)
class Stream:
    """The steady flow: through each cell, as a share of the whole outflow; and the outflow, as a share of the empty layer's."""

    through: tuple[float, ...]
    outflow: float


@dataclass(frozen=True)
class Figures:
    """The page's tiles, as shares: pores of the cells, wet of the pores, pores with a current of the pores, the outflow."""

    pores: float
    wet: float
    flowing: float
    outflow: float
    #: The lowest row the water reached, counted from 1; naught if it did not get in.
    depth: int


@dataclass(frozen=True)
class Average:
    """Many layers at one share of pores: how many let water through, the wet pores' share and the outflow, on average."""

    through: float
    wet: float
    outflow: float


def _checked(setup: Setup) -> None:
    if not 0 <= setup.open <= 1:
        raise ValueError("the pores' share lies between 0 and 1")
    if not SIDE[0] <= setup.side <= SIDE[1]:
        raise ValueError(f"a layer is {SIDE[0]} to {SIDE[1]} cells a side")
    if not 0 <= setup.seed <= MOST_SEED:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def layer(setup: Setup) -> tuple[bool, ...]:
    """The cells row by row, true for a pore: cell ``i`` where Mulberry32's ``i``-th draw lies below the pores' share."""
    _checked(setup)
    state = setup.seed
    cells = []
    for _ in range(setup.side**2):
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        cells.append(((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296 < setup.open)
    return tuple(cells)


@cache
def _beside(side: int) -> tuple[tuple[int, ...], ...]:
    """The cells that share a side with each cell."""
    return tuple(
        tuple(
            (r + dr) * side + c + dc
            for dr, dc in ((-1, 0), (0, -1), (0, 1), (1, 0))
            if 0 <= r + dr < side and 0 <= c + dc < side
        )
        for r in range(side)
        for c in range(side)
    )


def soak(side: int, cells: Sequence[bool], *, below: bool = False) -> Soak:
    """The water spreading from the top row's pores (with ``below``, from the bottom row's), a neighbour further each step."""
    beside = _beside(side)
    times = [-1] * side**2
    first = side * (side - 1) if below else 0
    front = [i for i in range(first, first + side) if cells[i]]
    for i in front:
        times[i] = 0
    steps = 0
    while front:
        steps += 1
        following = []
        for i in front:
            for j in beside[i]:
                if cells[j] and times[j] < 0:
                    times[j] = steps
                    following.append(j)
        front = following
    far = 0 if below else side * (side - 1)
    return Soak(times=tuple(times), steps=steps, through=any(times[i] >= 0 for i in range(far, far + side)))


def _pressures(side: int, inside: Sequence[int]) -> list[float]:
    """The pressure in each of the pores ``inside``, which join top and bottom: what flows into each flows out of it.

    A symmetric system whose entries lie within a layer's side of the diagonal, so elimination without pivoting, row by row."""
    beside = _beside(side)
    place = {cell: k for k, cell in enumerate(inside)}
    rows: list[list[float]] = []
    right = []
    for k, cell in enumerate(inside):
        ways = [place[j] - k for j in beside[cell] if j in place]
        top, bottom = cell < side, cell >= side * (side - 1)
        row = [0.0] * (max([0, *ways]) + 1)
        row[0] = float(len(ways) + top + bottom)
        for way in ways:
            if way > 0:
                row[way] = -1.0
        rows.append(row)
        right.append(1.0 if top else 0.0)
    for k, row in enumerate(rows):
        for way in range(1, len(row)):
            if row[way] == 0:
                continue
            factor = row[way] / row[0]
            below = rows[k + way]
            below.extend([0.0] * (len(row) - way - len(below)))
            for j in range(way, len(row)):
                below[j - way] -= factor * row[j]
            right[k + way] -= factor * right[k]
    pressures = [0.0] * len(rows)
    for k in range(len(rows) - 1, -1, -1):
        rest = right[k]
        for way in range(1, len(rows[k])):
            rest -= rows[k][way] * pressures[k + way]
        pressures[k] = rest / rows[k][0]
    return pressures


def stream(side: int, cells: Sequence[bool]) -> Stream:
    """The steady flow through the layer, the pressure 1 above it and 0 below."""
    down, up = soak(side, cells).times, soak(side, cells, below=True).times
    inside = [i for i in range(side**2) if down[i] >= 0 and up[i] >= 0]
    through = [0.0] * side**2
    if not inside:
        return Stream(through=tuple(through), outflow=0.0)
    pressure = dict(zip(inside, _pressures(side, inside), strict=True))
    outflow = sum(pressure[i] for i in inside if i >= side * (side - 1))
    for i in inside:
        flows = [abs(pressure[i] - pressure[j]) for j in _beside(side)[i] if j in pressure]
        if i < side:
            flows.append(1 - pressure[i])
        if i >= side * (side - 1):
            flows.append(pressure[i])
        # What flows in flows out again: half of all that passes the pore's sides.
        share = sum(flows) / 2 / outflow
        through[i] = share if share > STILL else 0.0
    return Stream(through=tuple(through), outflow=outflow * (side + 1) / side)


def figures(side: int, cells: Sequence[bool], wet: Soak, flow: Stream) -> Figures:
    """The page's tiles for a layer that has taken all the water it takes."""
    pores = sum(cells)
    reached = [i // side + 1 for i in range(side**2) if wet.times[i] >= 0]
    return Figures(
        pores=pores / side**2,
        wet=len(reached) / pores if pores else 0.0,
        flowing=sum(share > 0 for share in flow.through) / pores if pores else 0.0,
        outflow=flow.outflow,
        depth=max(reached, default=0),
    )


def average(share: float, side: int, layers: int, seed: int) -> Average:
    """``layers`` layers from the seeds ``seed``, ``seed + 1``, …, each with this share of pores."""
    if layers < 1 or seed + layers - 1 > MOST_SEED:
        raise ValueError("at least one layer, and no seed past 2³² − 1")
    through, wet, outflow = 0, 0.0, 0.0
    for k in range(layers):
        cells = layer(Setup(open=share, side=side, seed=seed + k))
        soaked, flow = soak(side, cells), stream(side, cells)
        shown = figures(side, cells, soaked, flow)
        through += soaked.through
        wet += shown.wet
        outflow += shown.outflow
    return Average(through=through / layers, wet=wet / layers, outflow=outflow / layers)
