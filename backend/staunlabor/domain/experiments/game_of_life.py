"""The Game of Life (the page ``conway``): a field of cells, each alive or dead,
and John Horton Conway's four rules, applied to every cell at once, generation
after generation; and what becomes of a pattern under them.

**The rules** (English Wikipedia, "Conway's Game of Life", §Rules; Gardner,
"Mathematical Games", *Scientific American* 223, October 1970, pp. 120–123,
read from the transcription Stanford keeps). Every cell has eight neighbours,
the cells beside it orthogonally and diagonally. A live cell with fewer than two
live neighbours dies, with two or three lives on, with more than three dies; a
dead cell with exactly three live neighbours comes alive: the rule string
B3/S23. "All births and deaths occur simultaneously" (Gardner): every cell
counts its neighbours as they were before the step (:func:`step`).

**The field.** The game is played on an infinite plane; a computer's field is
finite, and Wikipedia (§Simulation) names the ways round that: every cell
outside the field dead, the edges stitched into a torus, or a list of the live
cells, which lets a pattern move about unhindered. The page has the two that
keep the rules exact: the open plane, kept as the set of its live cells, of
which the page shows a window of :data:`FIELD_W` × :data:`FIELD_H` cells while
cells beyond it go on living and count; and a torus of that size, the right
edge joined to the left and the bottom to the top. 112 × 56, because the
R-pentomino's ash, 109 × 51 cells once it has settled (computed here, its
gliders gone), fits it with a cell or two to spare.

**The patterns** (:data:`SHAPES`), small, named and drawn after a source: the
glider, five cells, "after two more moves the glider has righted itself and
moved one cell diagonally" (Gardner); the heptomino Gardner's column says grows
into the pulsar "CP 48-56-72" in 32 moves, a row of five with a cell under each
end; the R-pentomino and diehard as Wikipedia's drawings of them (Wikimedia
Commons, "Game of life fpento.svg" and "Game of life diehard.svg"); pi,
Gardner's H "with its centre counter moved up", which "not until after 173
moves has … settled down to five blinkers, six blocks and two ponds"; Gosper's
glider gun as Wikipedia's drawing ("Game of life glider gun.svg", 36 cells),
which "produces its first glider on the 15th generation, and another glider
every 30th generation". Each is placed on the field where it stays in sight
longest (:data:`PLACES`). The soup: every cell of the field alive with a
chance, 0.3 at first as in Cornu & Hilhorst (*J. Stat. Mech.* 2019, 013212,
arXiv:1809.03266), whose soups on tori settle at a density of 0.02872 of live
cells; the draws are Mulberry32's from a seed (written again here, as the sorting
exhibit's, so a change there unchecks nothing here), 1970 at first, the year of
Gardner's column.

**What becomes of a pattern** (:func:`fate`, :func:`figures`), judged from its
history as it runs, the page's own rule (assumed, no source states it): it
*dies* when its last cell does; it *repeats* when a generation is the same as
one of the :data:`LONGEST_PERIOD` before it, shifted on the open plane, as it
stands on the torus: a *still life* for one generation, an *oscillator* for
more, a *spaceship* when shifted, with a speed in cells a generation (the
"speed of light" a cell a generation, Gardner's "a fourth the speed of light"
the glider's); it *settles* when its count of live cells has come back with a
period of at most :data:`LONGEST_PERIOD` for :data:`HOLD` generations, which
holds once only still lifes, oscillators and spaceships flying apart are left
(the earliest such generation, the shortest such period); it *grows* when its
count has grown by the same number every such period for as long. A repeat is
certain; a settling or growing count is a judgement on what is seen, which a
glider still on its way to the ash could overturn: the page says so. The rule
gives the R-pentomino's 1103 (Wikipedia: "it takes 1103 generations to
stabilize, by which time it has a population of 116"), pi's 173 and the gun's 30
exactly.

**How it is computed.** One generation on the open plane: every live cell adds
one to its eight neighbours' counts, then the rule is read off the counts, so
the work goes with the live cells (:func:`step`). On the torus the field is one
whole number, a bit a cell, and a generation is some sixty operations on it:
the eight neighbours as the field shifted, summed bit by bit, two bits and a
flag for four or more (:func:`run`; the same as :func:`step`, which the tests
hold).

**What it leaves out.** Other rules (HighLife, Seeds) and other grids; faster
methods for huge patterns (Hashlife); a field bigger than the page's; and the
constructions that make Life a universal computer (logic gates from gliders, a
sliding block as memory; Wikipedia, citing Berlekamp, Conway and Guy, *Winning
Ways*), which the page describes but does not run.

Costs: no route; the dearest call, a run of :data:`MOST_GENERATIONS` on the open
plane at :data:`MOST_CELLS` live cells, counts some 450 million neighbours (some
minutes in CPython); a torus generation of the page's field takes some tens of
microseconds.
"""

from __future__ import annotations

from collections import Counter, deque
from dataclasses import dataclass, field

#: The rule string B3/S23: born with three live neighbours, surviving with two or three.
BIRTH = (3,)
SURVIVE = (2, 3)

#: The page's field, cells across and down: the R-pentomino's 109 × 51 cells of ash fit it.
FIELD_W = 112
FIELD_H = 56
#: A torus's sides, cells (the engine's bounds; the page uses the field).
SIDE = (8, 256)

#: The patterns the page offers, in its order; "soup" is drawn at random, "empty" is nothing.
PATTERNS = ("glider", "pulsar", "rpentomino", "pi", "diehard", "gun", "soup", "empty")
#: Each pattern's cells, a row a string, "O" alive: after the sources the module names.
SHAPES: dict[str, tuple[str, ...]] = {
    "glider": (".O.", "..O", "OOO"),
    "pulsar": ("OOOOO", "O...O"),
    "rpentomino": (".OO", "OO.", ".O."),
    "pi": ("OOO", "O.O", "O.O"),
    "diehard": ("......O.", "OO......", ".O...OOO"),
    "gun": (
        "........................O...........",
        "......................O.O...........",
        "............OO......OO............OO",
        "...........O...O....OO............OO",
        "OO........O.....O...OO..............",
        "OO........O...O.OO....O.O...........",
        "..........O.....O.......O...........",
        "...........O...O....................",
        "............OO......................",
    ),
}
#: Where each pattern's top left cell goes on the field: the glider and the gun at the
#: top left, sending gliders down to the right; the pulsar, pi and diehard about the
#: middle of all they grow to; the R-pentomino where its ash fits the field.
PLACES: dict[str, tuple[int, int]] = {
    "glider": (1, 1),
    "pulsar": (54, 28),
    "rpentomino": (42, 20),
    "pi": (55, 26),
    "diehard": (53, 21),
    "gun": (2, 2),
}

#: The page's start: the R-pentomino on the open plane; the soup's seed (the year of
#: Gardner's column) and its density (Cornu & Hilhorst's).
START_PATTERN = "rpentomino"
SOUP_SEED = 1970
SOUP_DENSITY = 0.3

#: The longest period looked for, a generation's history kept for it: the gun's 30.
LONGEST_PERIOD = 30
#: How many generations a count must keep its period (or its growth) to be judged
#: settled (or growing): four of the longest periods.
HOLD = 120
#: The most generations a run takes, and the most live cells the open plane steps on.
MOST_GENERATIONS = 10_000
MOST_CELLS = 5_000
#: How far from the field's corner a cell given to the open plane may lie, cells: with
#: :data:`MOST_GENERATIONS` at a cell a generation, no cell gets past 14,096.
REACH = 4096
#: The densities Cornu & Hilhorst's soups settle at on tori of 128 cells and more,
#: extrapolated to an infinite one (their eq. 2.1).
SETTLED_DENSITY = 0.02872

#: Mulberry32's step and the 32 bits kept (as the sorting exhibit's, written again).
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF
#: The eight neighbours' offsets.
_AROUND = tuple((dx, dy) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dx or dy)

Cell = tuple[int, int]


def _whole(value: int, lowest: int, highest: int, what: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not lowest <= value <= highest:
        raise ValueError(f"{what} is a whole number from {lowest} to {highest}")


@dataclass(frozen=True)
class World:
    """The open plane, or a torus of ``width`` × ``height`` cells."""

    torus: bool = False
    width: int = FIELD_W
    height: int = FIELD_H

    def __post_init__(self) -> None:
        _whole(self.width, *SIDE, "a torus's width")
        _whole(self.height, *SIDE, "a torus's height")


@dataclass(frozen=True)
class Setup:
    """What the page starts from: a pattern on the open plane or the torus; for the
    soup its seed and the share of cells alive."""

    pattern: str = START_PATTERN
    torus: bool = False
    seed: int = SOUP_SEED
    density: float = SOUP_DENSITY

    def __post_init__(self) -> None:
        if self.pattern not in PATTERNS:
            raise ValueError(f"a pattern is one of {', '.join(PATTERNS)}")
        _whole(self.seed, 0, _MASK, "a seed")
        if not 0.0 <= self.density <= 1.0:
            raise ValueError("a soup's density is a share from naught to one")


def shape(name: str) -> frozenset[Cell]:
    """A pattern's cells, its top left cell at (0, 0)."""
    if name not in SHAPES:
        raise ValueError(f"a shape is one of {', '.join(SHAPES)}")
    return frozenset((x, y) for y, row in enumerate(SHAPES[name]) for x, c in enumerate(row) if c == "O")


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def soup(seed: int, density: float, width: int = FIELD_W, height: int = FIELD_H) -> frozenset[Cell]:
    """Every cell of a field ``width`` × ``height`` alive if its draw is below
    ``density``, the cells taken row by row from the top left, draw ``y·width + x``."""
    Setup(pattern="soup", seed=seed, density=density)
    World(torus=True, width=width, height=height)
    return frozenset((x, y) for y in range(height) for x in range(width) if _draw(seed, y * width + x) < density)


def start(setup: Setup) -> frozenset[Cell]:
    """The page's first generation for ``setup``, on its field."""
    if setup.pattern == "soup":
        return soup(setup.seed, setup.density)
    if setup.pattern == "empty":
        return frozenset()
    x0, y0 = PLACES[setup.pattern]
    return frozenset((x0 + x, y0 + y) for x, y in shape(setup.pattern))


def _cells(cells: frozenset[Cell], world: World) -> frozenset[Cell]:
    for c in cells:
        if not (isinstance(c, tuple) and len(c) == 2 and all(type(v) is int for v in c)):
            raise ValueError("a cell is a pair of whole numbers")
        if world.torus and not (0 <= c[0] < world.width and 0 <= c[1] < world.height):
            raise ValueError("a torus's cells lie within its width and height")
        if not world.torus and max(abs(c[0]), abs(c[1])) > REACH:
            raise ValueError(f"a cell of the open plane lies within {REACH} cells of the field's corner")
    if not world.torus and len(cells) > MOST_CELLS:
        raise ValueError(f"the open plane steps on at most {MOST_CELLS} live cells")
    return frozenset(cells)


def _ruled(cells: frozenset[Cell], counts: Counter[Cell]) -> frozenset[Cell]:
    return frozenset(c for c, k in counts.items() if k in BIRTH or (k in SURVIVE and c in cells))


def _plane_step(cells: frozenset[Cell]) -> frozenset[Cell]:
    return _ruled(cells, Counter((x + dx, y + dy) for x, y in cells for dx, dy in _AROUND))


def step(cells: frozenset[Cell], world: World) -> frozenset[Cell]:
    """One generation by the rule, from the live cells: each adds one to its
    eight neighbours' counts (on the torus taken round its edges), and a cell
    lives on if its count is in :data:`SURVIVE`, is born if in :data:`BIRTH`."""
    cells = _cells(cells, world)
    if not world.torus:
        return _plane_step(cells)
    w, h = world.width, world.height
    return _ruled(cells, Counter(((x + dx) % w, (y + dy) % h) for x, y in cells for dx, dy in _AROUND))


class _Torus:
    """The torus as one whole number, bit ``y·width + x`` a cell; a generation as
    shifts and bitwise sums of the whole field."""

    def __init__(self, cells: frozenset[Cell], world: World) -> None:
        w, h = world.width, world.height
        self.w, self.n = w, w * h
        self.full = (1 << self.n) - 1
        self.left = sum(1 << (y * w) for y in range(h))
        self.right = self.left << (w - 1)
        self.board = sum(1 << (y * w + x) for x, y in cells)

    def _sideways(self, b: int) -> tuple[int, int]:
        """The field with each row moved a cell right and a cell left, round its ends."""
        w, full = self.w, self.full
        east = ((b << 1) & full & ~self.left) | ((b >> (w - 1)) & self.left)
        west = (b >> 1) & ~self.right | ((b << (w - 1)) & self.right)
        return east, west

    def step(self) -> None:
        b, w, n, full = self.board, self.w, self.n, self.full
        down = ((b << w) & full) | (b >> (n - w))
        up = (b >> w) | ((b << (n - w)) & full)
        ones = twos = more = 0
        for i, row in enumerate((down, b, up)):
            east, west = self._sideways(row)
            # The row above and below count themselves; the cell's own row only its two sides.
            for k in (east, west) if i == 1 else (east, west, row):
                carry = ones & k
                ones ^= k
                more |= twos & carry
                twos ^= carry
        # Two or three neighbours: the twos' bit and nothing from four up; three, or two and alive.
        self.board = twos & ~more & (ones | b) & full

    def count(self) -> int:
        return self.board.bit_count()

    def key(self) -> tuple[object, int, int]:
        return (self.board, 0, 0)

    def cells(self) -> frozenset[Cell]:
        out, b, w = [], self.board, self.w
        while b:
            low = b & -b
            i = low.bit_length() - 1
            out.append((i % w, i // w))
            b ^= low
        return frozenset(out)


class _Plane:
    """The open plane as the set of its live cells."""

    def __init__(self, cells: frozenset[Cell]) -> None:
        self.live = cells

    def step(self) -> None:
        self.live = _plane_step(self.live)

    def count(self) -> int:
        return len(self.live)

    def key(self) -> tuple[object, int, int]:
        """The cells moved so the leftmost and topmost stand at naught, and by how much."""
        if not self.live:
            return (frozenset(), 0, 0)
        x0 = min(x for x, _ in self.live)
        y0 = min(y for _, y in self.live)
        return (frozenset((x - x0, y - y0) for x, y in self.live), x0, y0)

    def cells(self) -> frozenset[Cell]:
        return self.live


@dataclass(frozen=True)
class Verdict:
    """What a pattern was judged to do: ``dies`` (at ``start``), ``still``,
    ``oscillates`` or ``moves`` (repeating from ``start`` every ``period``
    generations, shifted ``dx``, ``dy`` cells each time), ``settles`` (its count
    of live cells repeating so from ``start``) or ``grows`` (by ``more`` cells
    every ``period``); ``seen`` the generation it was judged at."""

    kind: str
    start: int
    period: int
    seen: int
    dx: int = 0
    dy: int = 0
    more: int = 0


@dataclass
class _Watch:
    """A pattern's history as it runs: its counts, its last generations' shapes,
    and for each period where the current runs of a repeating count and a
    steady growth began."""

    board: _Torus | _Plane
    counts: list[int] = field(default_factory=list)
    shapes: deque[tuple[object, int, int]] = field(default_factory=lambda: deque(maxlen=LONGEST_PERIOD))
    repeats: list[int] = field(default_factory=lambda: [0] * (LONGEST_PERIOD + 1))
    growths: list[int] = field(default_factory=lambda: [0] * (LONGEST_PERIOD + 1))
    final: Verdict | None = None

    def __post_init__(self) -> None:
        self.counts.append(self.board.count())
        self.shapes.append(self.board.key())
        if self.counts[0] == 0:
            self.final = Verdict("dies", 0, 0, 0)

    def advance(self) -> None:
        """One generation on, and what it shows."""
        if isinstance(self.board, _Plane) and self.board.count() > MOST_CELLS:
            raise ValueError(f"the open plane steps on at most {MOST_CELLS} live cells")
        self.board.step()
        c = self.counts
        c.append(self.board.count())
        g = len(c) - 1
        for p in range(1, min(LONGEST_PERIOD, g) + 1):
            if c[g] != c[g - p]:
                self.repeats[p] = g - p + 1
            if g - p >= 1 and c[g] - c[g - p] != c[g - 1] - c[g - 1 - p]:
                self.growths[p] = g - p
        now = self.board.key()
        if self.final is None:
            self.final = self._exact(now, g)
        self.shapes.append(now)

    def _exact(self, now: tuple[object, int, int], g: int) -> Verdict | None:
        """Dead, or the same as a generation of the last :data:`LONGEST_PERIOD`."""
        if self.counts[g] == 0:
            return Verdict("dies", g, 0, g)
        for p in range(1, len(self.shapes) + 1):
            then = self.shapes[-p]
            # The counts first: comparing two shapes of different sizes would be wasted.
            if self.counts[g - p] == self.counts[g] and then[0] == now[0]:
                dx, dy = now[1] - then[1], now[2] - then[2]
                kind = "moves" if dx or dy else "still" if p == 1 else "oscillates"
                return Verdict(kind, g - p, p, g, dx, dy)
        return None

    def verdict(self) -> Verdict | None:
        """What the history shows now: a repeat or death once found, else a count
        that has kept its period (or its growth) for :data:`HOLD` generations."""
        if self.final is not None:
            return self.final
        c = self.counts
        g = len(c) - 1
        held = [(self.repeats[p], p) for p in range(1, LONGEST_PERIOD + 1) if g - self.repeats[p] >= HOLD]
        if held:
            start, p = min(held)
            return Verdict("settles", start, p, g)
        for p in range(1, LONGEST_PERIOD + 1):
            more = c[g] - c[g - p] if g >= p else 0
            if more > 0 and g - self.growths[p] >= HOLD:
                return Verdict("grows", self.growths[p], p, g, more=more)
        return None


def _watch(cells: frozenset[Cell], world: World) -> _Watch:
    cells = _cells(cells, world)
    return _Watch(_Torus(cells, world) if world.torus else _Plane(cells))


@dataclass(frozen=True)
class Run:
    """A run's last generation and the count of live cells at each, from the first."""

    cells: frozenset[Cell]
    counts: tuple[int, ...]


def run(cells: frozenset[Cell], world: World, generations: int) -> Run:
    """``generations`` generations on from ``cells``."""
    _whole(generations, 0, MOST_GENERATIONS, "the generations")
    w = _watch(cells, world)
    for _ in range(generations):
        w.advance()
    return Run(w.board.cells(), tuple(w.counts))


def fate(cells: frozenset[Cell], world: World, horizon: int = MOST_GENERATIONS) -> Verdict | None:
    """The first verdict a run from ``cells`` reaches by ``horizon``, none if it
    is still changing then."""
    _whole(horizon, 0, MOST_GENERATIONS, "the horizon")
    w = _watch(cells, world)
    seen = w.verdict()
    while seen is None and len(w.counts) <= horizon:
        w.advance()
        seen = w.verdict()
    return seen


@dataclass(frozen=True)
class Figures:
    """What the page shows ``generation`` generations after ``setup``'s start: the
    live cells, the most so far and when first, the share of the torus alive
    (none on the open plane), and the verdict as the history then shows it."""

    generation: int
    cells: int
    peak: int
    peak_at: int
    density: float | None
    verdict: Verdict | None


def figures(setup: Setup, generation: int) -> Figures:
    """The page's figures after ``generation`` generations of ``setup``."""
    _whole(generation, 0, MOST_GENERATIONS, "the generation")
    world = World(torus=setup.torus)
    w = _watch(start(setup), world)
    for _ in range(generation):
        w.advance()
    c = w.counts
    peak = max(c)
    density = c[-1] / (world.width * world.height) if world.torus else None
    return Figures(generation, c[-1], peak, c.index(peak), density, w.verdict())
