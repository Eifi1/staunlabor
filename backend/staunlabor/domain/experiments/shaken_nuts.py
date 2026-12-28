"""The Brazil nut comes to the top (the page ``brazilnut``): one big disc at the bottom of a hundred small ones, thrown up a little and
let fall again and again; small ones get into the gaps that open under the big one, and it cannot fall back.

**The model** is the one of A. Rosato, K. J. Strandburg, F. Prinz and R. H. Swendsen (*Physical Review Letters* 58, 1038, 1987; read in
its abstract), as A. Kudrolli's review describes it (*Reports on Progress in Physics* 67, 209, 2004; read as arXiv:cond-mat/0402205,
section 4.3.1). A shake lifts everything by the same height. Then one disc after another, drawn by lot, tries to move by a random piece
sideways and downwards, never upwards; it does so if it would overlap no other disc and no wall. That goes on until hardly anything
falls. No forces, no speeds: only who finds room.

**What is this site's own**, since the review does not give it: a jar :data:`BOX` wide with :data:`GRAINS` grains, a try's reach
(:data:`REACH`), when a fall counts as over (:data:`CALM`), and what counts as lying on top (:func:`figures`). With tries half as long,
or with an end called sooner, the nut takes more shakes; it comes up all the same.

**Lengths** are in grain widths. **The draws** are Mulberry32's, as elsewhere on the site, written again here so that a change there
unchecks nothing here. Only sums, products and comparisons decide a try, so the port follows every heap to the last bit.

**The survey** (:data:`SHAKES_TO_TOP`) is ten heaps, seeds 1 to 10, for each size and each of two lifts; :data:`EQUAL_TO_TOP` the same
for a marked grain of the others' size. Run once; the unit test runs some of it again, the port's another part.

**What it leaves out.** Weight: a disc counts by its size alone, a hollow nut as a solid one. Friction at the walls, and with it the
slow rolling of the whole heap that carries big grains up in many real jars (J. B. Knight, H. M. Jaeger and S. R. Nagel 1993); air
between the grains; the third dimension; a nut's long shape, which matters (P. Gajjar and others 2021: :data:`SCAN_CYCLES`).
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

#: The jar's width, in grain widths, and how many small grains are in it.
BOX = 10.0
GRAINS = 100
#: The bounds: the nut's width and how high a shake lifts, in grain widths.
SIZE = (1.0, 4.0)
LIFT = (0.25, 2.0)
#: The farthest a try goes to either side, and down.
REACH = 0.5
#: A fall is over once a round of tries lowers the discs by less than this on average.
CALM = 0.003
#: The heap's surface is the mean upper edge of so many grains, the highest ones.
SURFACE = 10

#: The survey: the nut's widths, the lifts, and the shakes until ten nuts lay on top for the first time.
SIZES = (1.5, 2.0, 2.5, 3.0, 3.5, 4.0)
LIFTS = (0.5, 1.0)
SHAKES_TO_TOP: tuple[tuple[tuple[int, ...], ...], ...] = (
    (
        (115, 120, 163, 152, 127, 138, 138, 191, 135, 213),
        (117, 90, 87, 84, 75, 54, 70, 96, 148, 97),
        (66, 74, 79, 57, 73, 59, 45, 61, 66, 96),
        (49, 47, 53, 63, 63, 57, 67, 50, 74, 64),
        (56, 52, 55, 48, 43, 48, 56, 50, 54, 54),
        (38, 52, 43, 46, 47, 48, 51, 58, 53, 53),
    ),
    (
        (49, 91, 89, 92, 84, 94, 59, 91, 73, 117),
        (47, 51, 42, 31, 36, 39, 48, 61, 46, 45),
        (39, 38, 35, 36, 45, 35, 40, 40, 44, 44),
        (35, 30, 32, 32, 42, 33, 39, 33, 30, 43),
        (25, 23, 28, 30, 21, 23, 24, 34, 30, 22),
        (25, 28, 23, 25, 28, 26, 23, 25, 33, 26),
    ),
)
#: A marked grain as big as the others, lift 1, followed for 400 shakes: when it was on top for the first time, if at all.
EQUAL_SHAKES = 400
EQUAL_TO_TOP: tuple[int | None, ...] = (None, None, None, None, None, 278, None, None, 265, None)

#: Told beside the model: after so many cycles of a sheared mix of nuts and peanuts the first Brazil nut, and the two after it, were in
#: the top tenth; the others had stayed below (Gajjar and others 2021, by X-ray tomography).
SCAN_CYCLES = (70, 150)
#: Another geometric model, of 1992 (R. Jullien, P. Meakin and A. Pavlovitch; in Kudrolli's review, section 4.3.2), lets a big disc
#: rise only from this width on; the review says that experiments have seen smaller ones rise.
OTHER_MODEL_SIZE = 2.8

#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
_COLUMNS = int(BOX)


@dataclass(frozen=True)
class Setup:
    """The nut's width and the height of a shake, in grain widths, and the draw."""

    size: float = 3.0
    lift: float = 1.0
    seed: int = 1

    def __post_init__(self) -> None:
        if not SIZE[0] <= self.size <= SIZE[1]:
            raise ValueError("the nut is 1 to 4 grains wide")
        if not LIFT[0] <= self.lift <= LIFT[1]:
            raise ValueError("a shake lifts by 0.25 to 2 grain widths")
        if not isinstance(self.seed, int) or not 0 <= self.seed < 2**32:
            raise ValueError("the seed is a whole number from 0 to 4294967295")


@dataclass
class Heap:
    """The discs' centres, the nut first; what the draws stand at; and what has happened since the start."""

    x: list[float]
    y: list[float]
    state: int
    calm: bool = False
    shakes: int = 0
    #: The shake after which the nut lay on top for the first time.
    top: int | None = None
    #: After the start and after every shake: how high the nut's lowest point lies, and the surface.
    under: list[float] = field(default_factory=list)
    surface: list[float] = field(default_factory=list)
    #: Tries and moves since the first shake: the nut's, then all the grains'.
    tries: list[int] = field(default_factory=lambda: [0, 0])
    moves: list[int] = field(default_factory=lambda: [0, 0])


@dataclass(frozen=True)
class HeapFigures:
    """The heap as it lies, or as it was when last at rest."""

    #: The nut's lowest point above the floor.
    under: float
    #: Grains whose middle is deeper than that.
    below: int
    #: Whether the nut's upper edge is as high as the surface.
    on_top: bool
    #: Of a hundred tries to sink, how many the nut and a grain succeeded in; ``None`` before the first shake.
    nut_of_100: float | None
    grain_of_100: float | None


def _draw(heap: Heap) -> float:
    """The next of Mulberry32's draws, in ``[0, 1)``."""
    heap.state = s = (heap.state + _STEP) & 0xFFFFFFFF
    t = ((s ^ (s >> 15)) * (s | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296


def start(setup: Setup) -> Heap:
    """The nut on the floor in the middle, the grains in loose rows round and over it, all of it fallen to rest."""
    r = setup.size / 2
    x, y = [BOX / 2], [r]
    row = 0
    while len(x) <= GRAINS:
        for column in range(9):
            gx, gy = 0.5 + column * 1.125, 0.5 + row * 1.01
            dx, dy = gx - x[0], gy - y[0]
            if dx * dx + dy * dy >= (r + 0.5) * (r + 0.5) and len(x) <= GRAINS:
                x.append(gx)
                y.append(gy)
        row += 1
    heap = Heap(x, y, setup.seed)
    while not heap.calm:
        _round(heap, setup)
    heap.tries, heap.moves = [0, 0], [0, 0]
    return heap


def _cell(x: float, y: float) -> tuple[int, int]:
    return min(int(x), _COLUMNS - 1), int(y)


def is_free(heap: Heap, size: float, i: int, x: float, y: float, cells: dict[tuple[int, int], list[int]]) -> bool:
    """Whether disc ``i`` could lie at ``(x, y)`` without overlapping another; ``cells`` holds the grains by unit squares."""
    apart = (size + 1) / 2
    if i == 0:
        near = range(1, len(heap.x))
        least = apart * apart
    else:
        dx, dy = heap.x[0] - x, heap.y[0] - y
        if dx * dx + dy * dy < apart * apart:
            return False
        column, row = _cell(x, y)
        near = [
            j for c in range(column - 1, column + 2) for r in range(row - 1, row + 2) for j in cells.get((c, r), ())
        ]
        least = 1.0
    for j in near:
        dx, dy = heap.x[j] - x, heap.y[j] - y
        if j != i and dx * dx + dy * dy < least:
            return False
    return True


def _round(heap: Heap, setup: Setup) -> None:
    """As many tries as there are discs, each by one drawn by lot; and whether that lowered them by next to nothing."""
    n = len(heap.x)
    cells: dict[tuple[int, int], list[int]] = {}
    for i in range(1, n):
        cells.setdefault(_cell(heap.x[i], heap.y[i]), []).append(i)
    fallen = 0.0
    for _ in range(n):
        i = int(_draw(heap) * n)
        x = heap.x[i] + (2 * _draw(heap) - 1) * REACH
        y = heap.y[i] - _draw(heap) * REACH
        kind, r = (1, 0.5) if i else (0, setup.size / 2)
        heap.tries[kind] += 1
        if x < r or x > BOX - r or y < r or not is_free(heap, setup.size, i, x, y, cells):
            continue
        heap.moves[kind] += 1
        fallen += heap.y[i] - y
        if i:
            cells[_cell(heap.x[i], heap.y[i])].remove(i)
            cells.setdefault(_cell(x, y), []).append(i)
        heap.x[i], heap.y[i] = x, y
    heap.calm = fallen < CALM * n
    if heap.calm:
        _rest(heap, setup)


def _rest(heap: Heap, setup: Setup) -> None:
    """What is kept of a heap at rest: where the nut and the surface are, and whether the nut is on top for the first time."""
    highest = sorted(heap.y[1:], reverse=True)[:SURFACE]
    # Added up one by one: Python's own sum() carries the rounding along, which the browser's does not.
    total = 0.0
    for y in highest:
        total += y
    heap.under.append(heap.y[0] - setup.size / 2)
    heap.surface.append(total / len(highest) + 0.5 if highest else 0.0)
    if heap.top is None and heap.under[-1] + setup.size >= heap.surface[-1]:
        heap.top = heap.shakes


def advance(heap: Heap, setup: Setup, rounds: int) -> None:
    """So many rounds of tries on; a heap at rest is shaken first."""
    for _ in range(rounds):
        if heap.calm:
            heap.y = [y + setup.lift for y in heap.y]
            heap.shakes += 1
        _round(heap, setup)


def shake(heap: Heap, setup: Setup) -> None:
    """One whole shake: up, and down until all is at rest."""
    advance(heap, setup, 1)
    while not heap.calm:
        advance(heap, setup, 1)


def figures(heap: Heap, setup: Setup) -> HeapFigures:
    """The page's numbers. Under way the nut's height and whether it is on top are those of the last rest."""
    lowest = heap.y[0] - setup.size / 2
    nut, grain = (100 * m / t if t else None for m, t in zip(heap.moves, heap.tries, strict=True))
    return HeapFigures(
        under=heap.under[-1],
        below=sum(y < lowest for y in heap.y[1:]),
        on_top=heap.under[-1] + setup.size >= heap.surface[-1],
        nut_of_100=nut,
        grain_of_100=grain,
    )


def held(size: float, aside: float) -> float:
    """How high above the floor a nut is held by a single grain lying on the floor, whose middle is ``aside`` of the nut's."""
    apart = (size + 1) / 2
    if not 0 <= aside <= math.sqrt(size):
        raise ValueError("beyond where the two touch on the floor the grain does not hold the nut")
    return 0.5 + math.sqrt(apart * apart - aside * aside) - size / 2


def sieve_size() -> float:
    """From this width on grains fit through the gap between three nuts that touch."""
    return math.sqrt(3) / (2 - math.sqrt(3))


def mean(shakes: tuple[int, ...]) -> float:
    return sum(shakes) / len(shakes)


def scatter(shakes: tuple[int, ...]) -> float:
    """The standard deviation of a survey's ten."""
    middle = mean(shakes)
    return math.sqrt(sum((n - middle) ** 2 for n in shakes) / (len(shakes) - 1))
