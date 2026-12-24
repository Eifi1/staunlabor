"""Who steers a flock of birds (the page ``flock``): four hundred birds, each of which
takes over the mean heading of the birds it watches, a little wrongly, and nothing else.

From T. Vicsek, A. Czirók, E. Ben-Jacob, I. Cohen and O. Shochet, "Novel type of phase
transition in a system of self-driven particles" (*Phys. Rev. Lett.* 75 (1995) 1226,
arXiv:cond-mat/0611743), the rule, the measure of order and the size of the flock; A.
Czirók, H. E. Stanley and T. Vicsek (1997, arXiv:cond-mat/0611741), the speed; M. Ballerini
and others, "Interaction ruling animal collective behavior depends on topological rather
than metric distance" (*PNAS* 105 (2008) 1232, arXiv:0709.1916), for starlings that watch
six or seven neighbours however far off they are, and for the same rule with a fixed number
of neighbours; F. Ginelli, "The physics of the Vicsek model" (2016, arXiv:1511.01451), for
the order that chance leaves. C. Reynolds' boids (1987) have two rules more, keeping apart
and staying together; the leaner model is taken because the one rule answers the question.

**The flock** (:class:`Flock`). Lengths are in spacings, the side of the square each bird
has to itself on average, and times in steps. The birds fly over a square field, 20
spacings a side and closed in itself: who leaves on the right comes in on the left. All
are equally fast. ``spacing`` says how many ranges of sight a spacing is: a flock pulled
apart is, in its own spacings, one that sees less far.

**A step** (:func:`step`), all birds at once: each adds up its own heading and those of the
birds it watches, as arrows; turns to where the sum points; errs by an angle drawn evenly
from ``±error_deg``; and flies on. It watches those within one range of sight
(``sight="distance"``) or its seven nearest (``"seven"``). Under the second rule no length
is left but the spacing itself, so pulled apart the flock flies the very same way: "In the
absence of an interaction range, it is indeed possible to rescale lengths" (Ginelli).

**The order** (:func:`order`). The length of the mean of all headings, taken as arrows of
length one: 1 where all fly the same way, about ``√(π/4N)`` where chance decides
(:func:`chance_order`). If all neighbours agreed, the error alone would leave
``sin a / a`` (:func:`ceiling`).

**The same bits.** A run is chaotic: one rounded digit, and after some hundred steps the
flock is another. So headings are kept as arrows and turned by this module's own series
(:func:`_turned`): with sums, products, quotients and square roots alone, which every
machine rounds alike, the browser's port flies the same flock to the last digit.

**The long run** (:func:`long_run`) is read from a table, not computed on the page (the
test's ``_long_order`` is how it was written): thousands of steps of four hundred birds are
too much for a slider.

**What it leaves out.** Keeping apart and staying together (the closed field does that),
speeds that differ, height, wind and the falcon. A real flock's turn starts from a few birds
at its edge and runs through it like a sound wave (A. Attanasi and others,
arXiv:1410.3330 and 1303.7097); in this model it spreads more slowly and blurs.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: N: as many as in the third series of Vicsek and others' figure 2a.
BIRDS = 400
#: How many a bird watches under the rule of the nearest: Ballerini and others find 6.5 ± 0.9.
NEAREST = 7
#: The field's side, spacings.
SIDE = 20.0
#: The way flown in a step, spacings. At a spacing of 0.5 that is a tenth of the range of
#: sight, as Czirók, Stanley and Vicsek have it.
SPEED = 0.2

#: The spacing, ranges of sight: 0.5 is Vicsek and others' figure 2a.
LEAST_SPACING = 0.5
MOST_SPACING = 2.0
#: The error reaches from minus to plus this at most, degrees: then it decides alone.
MOST_ERROR_DEG = 180.0
#: The ways of choosing whom to watch.
SIGHTS = ("seven", "distance")

#: The seed of the page's flock: the year of Ballerini and others' paper.
EXHIBIT_SEED = 2008

#: The settings the page's sliders have: the errors, degrees, and the spacings.
LONG_ERRORS_DEG = tuple(10.0 * k for k in range(19))
LONG_SPACINGS = (0.5, 1.0, 1.5, 2.0)
#: The order in the long run at those errors (to four digits; the mean over 8000
#: steps after the first 400, all flying the same way at the start): watching the seven
#: nearest, at any spacing; and all within a distance, a row for each spacing.
LONG_SEVEN = (
    1.0,
    0.9549,
    0.9055,
    0.8459,
    0.7521,
    0.5781,
    0.4473,
    0.3455,
    0.2521,
    0.1836,
    0.1337,
    0.1077,
    0.0794,
    0.0632,
    0.0563,
    0.0497,
    0.0465,
    0.0446,
    0.0438,
)
LONG_DISTANCE = (
    (
        1.0,
        0.993,
        0.9726,
        0.9393,
        0.8937,
        0.837,
        0.7719,
        0.6927,
        0.6015,
        0.5094,
        0.3999,
        0.2629,
        0.1519,
        0.0924,
        0.0664,
        0.0548,
        0.048,
        0.0451,
        0.0439,
    ),
    (
        1.0,
        0.9796,
        0.9329,
        0.8593,
        0.7715,
        0.57,
        0.4003,
        0.278,
        0.1916,
        0.1204,
        0.0934,
        0.0712,
        0.0604,
        0.0528,
        0.0496,
        0.0467,
        0.045,
        0.0443,
        0.0445,
    ),
    (
        1.0,
        0.9608,
        0.8889,
        0.7749,
        0.5624,
        0.3012,
        0.1818,
        0.1217,
        0.0901,
        0.0707,
        0.061,
        0.055,
        0.0507,
        0.0483,
        0.0467,
        0.0454,
        0.0448,
        0.0447,
        0.0441,
    ),
    (
        1.0,
        0.9454,
        0.848,
        0.6737,
        0.3284,
        0.1632,
        0.1057,
        0.0825,
        0.0663,
        0.0594,
        0.0532,
        0.0499,
        0.0476,
        0.0465,
        0.0454,
        0.0448,
        0.0441,
        0.0445,
        0.0441,
    ),
)

#: The field's cells a side in which neighbours are looked for. Within a range of sight a
#: cell must be at least that wide; for the nearest, some five birds a cell.
_MOST_CELLS = 20
_NEAREST_CELLS = 9

#: Mulberry32's step, added to the state for every draw, and the 32 bits kept.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Flock:
    #: a: the error reaches from minus to plus this, degrees.
    error_deg: float = 20.0
    #: The birds' mean spacing, ranges of sight.
    spacing: float = 1.0
    #: Whom a bird watches: its ``"seven"`` nearest, or all within a ``"distance"``.
    sight: str = "seven"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.error_deg) and 0 <= self.error_deg <= MOST_ERROR_DEG):
            raise ValueError(f"the error is naught to {MOST_ERROR_DEG:g} degrees")
        if not (math.isfinite(self.spacing) and LEAST_SPACING <= self.spacing <= MOST_SPACING):
            raise ValueError(f"the spacing is {LEAST_SPACING:g} to {MOST_SPACING:g} ranges of sight")
        if self.sight not in SIGHTS:
            raise ValueError("a bird watches its seven nearest or all within a distance")

    @property
    def reach(self) -> float:
        """The range of sight, spacings."""
        return 1 / self.spacing


@dataclass(frozen=True)
class Birds:
    """The flock after ``steps`` steps: where each bird is, and its heading as an arrow of
    length one."""

    steps: int
    x: tuple[float, ...]
    y: tuple[float, ...]
    east: tuple[float, ...]
    north: tuple[float, ...]


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return (t ^ (t >> 14)) / 4294967296


def _checked(seed: int) -> int:
    if not isinstance(seed, int) or isinstance(seed, bool) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    return seed


def _turned(east: float, north: float, angle: float) -> tuple[float, float]:
    """The arrow turned by ``angle`` (at most π either way), by the series of cosine and
    sine: their terms, not the machine's library, so that the port gets the same bits."""
    square = angle * angle
    cosine = even = 1.0
    sine = odd = angle
    for k in range(1, 15):
        even = -even * square / ((2 * k - 1) * (2 * k))
        odd = -odd * square / ((2 * k) * (2 * k + 1))
        cosine += even
        sine += odd
    return east * cosine - north * sine, north * cosine + east * sine


def _headings(seed: int) -> tuple[tuple[float, ...], tuple[float, ...]]:
    """An arrow for each bird, any way."""
    arrows = [_turned(1.0, 0.0, (_draw(seed, 2 * BIRDS + k) - 0.5) * (2 * math.pi)) for k in range(BIRDS)]
    return tuple(east for east, _ in arrows), tuple(north for _, north in arrows)


def start(seed: int, aligned: bool = False) -> Birds:
    """The birds anywhere in the field, each flying any way, or all the same if ``aligned``."""
    _checked(seed)
    x = tuple(_draw(seed, k) * SIDE for k in range(BIRDS))
    y = tuple(_draw(seed, BIRDS + k) * SIDE for k in range(BIRDS))
    east, north = ((1.0,) * BIRDS, (0.0,) * BIRDS) if aligned else _headings(seed)
    return Birds(0, x, y, east, north)


def startled(birds: Birds, seed: int) -> Birds:
    """Every bird where it is, but flying any way."""
    return Birds(birds.steps, birds.x, birds.y, *_headings(_checked(seed)))


class _Field:
    """The birds sorted into cells, so that a bird looks for neighbours nearby only."""

    def __init__(self, birds: Birds, cells: int) -> None:
        self.x, self.y, self.cells = birds.x, birds.y, cells
        self.width = SIDE / cells
        self.column = [min(cells - 1, int(x / self.width)) for x in birds.x]
        self.row = [min(cells - 1, int(y / self.width)) for y in birds.y]
        self.inside: list[list[int]] = [[] for _ in range(cells * cells)]
        for k, (row, column) in enumerate(zip(self.row, self.column, strict=True)):
            self.inside[row * cells + column].append(k)

    def around(self, bird: int, reach: int) -> list[tuple[float, int]]:
        """The square of the distance to each bird up to ``reach`` cells away, and which
        bird; over the field's edge a bird is seen where its picture on this side is."""
        x, y, cells = self.x, self.y, self.cells
        found: list[tuple[float, int]] = []
        for a in range(self.row[bird] - reach, self.row[bird] + reach + 1):
            row, up = (a + cells, -SIDE) if a < 0 else (a - cells, SIDE) if a >= cells else (a, 0.0)
            from_y = up - y[bird]
            for b in range(self.column[bird] - reach, self.column[bird] + reach + 1):
                column, over = (b + cells, -SIDE) if b < 0 else (b - cells, SIDE) if b >= cells else (b, 0.0)
                from_x = over - x[bird]
                for k in self.inside[row * cells + column]:
                    if k != bird:
                        dx, dy = x[k] + from_x, y[k] + from_y
                        found.append((dx * dx + dy * dy, k))
        return found


def _field(flock: Flock, birds: Birds) -> _Field:
    cells = _NEAREST_CELLS if flock.sight == "seven" else min(_MOST_CELLS, int(SIDE / flock.reach))
    return _Field(birds, cells)


def _watched(flock: Flock, field: _Field, bird: int) -> list[int]:
    """Whom ``bird`` watches; the seven nearest from the nearest on."""
    if flock.sight == "distance":
        furthest = flock.reach * flock.reach
        return [k for square, k in field.around(bird, 1) if square <= furthest]
    reach = 1
    while True:
        nearest = sorted(field.around(bird, reach))[:NEAREST]
        # Nobody outside the cells searched is nearer than `reach` cells; four either way are all nine.
        if reach == 4 or (len(nearest) == NEAREST and nearest[-1][0] <= (reach * field.width) ** 2):
            return [k for _, k in nearest]
        reach += 1


def watched(flock: Flock, birds: Birds, bird: int) -> list[int]:
    """Whom ``bird`` watches."""
    return _watched(flock, _field(flock, birds), bird)


def _wrapped(place: float) -> float:
    if place < 0:
        place += SIDE
    return place - SIDE if place >= SIDE else place


def step(flock: Flock, birds: Birds, seed: int) -> Birds:
    """One step on. Every bird has a draw of its own in every step, so a run is the same
    whether the page shows it fast or slowly."""
    _checked(seed)
    field = _field(flock, birds)
    first = (birds.steps + 3) * BIRDS
    widest = 2 * (flock.error_deg * math.pi / 180)
    x, y, easts, norths = [], [], [], []
    for bird in range(BIRDS):
        east, north = birds.east[bird], birds.north[bird]
        for k in _watched(flock, field, bird):
            east += birds.east[k]
            north += birds.north[k]
        length = math.sqrt(east * east + north * north)
        if length == 0:
            # Arrows that cancel point nowhere: the bird keeps its heading.
            east, north, length = birds.east[bird], birds.north[bird], 1.0
        east, north = _turned(east / length, north / length, (_draw(seed, first + bird) - 0.5) * widest)
        easts.append(east)
        norths.append(north)
        x.append(_wrapped(birds.x[bird] + SPEED * east))
        y.append(_wrapped(birds.y[bird] + SPEED * north))
    return Birds(birds.steps + 1, tuple(x), tuple(y), tuple(easts), tuple(norths))


def mean_heading(birds: Birds) -> tuple[float, float]:
    """The mean of all headings, as an arrow: where the flock flies, and how much as one."""
    east = north = 0.0
    for k in range(BIRDS):
        east += birds.east[k]
        north += birds.north[k]
    return east / BIRDS, north / BIRDS


def order(birds: Birds) -> float:
    """The length of the mean heading: 1 where all fly the same way."""
    east, north = mean_heading(birds)
    return math.sqrt(east * east + north * north)


def long_run(flock: Flock) -> float:
    """The order in the long run, from the table: the settings of the page's sliders only."""
    if flock.error_deg not in LONG_ERRORS_DEG or flock.spacing not in LONG_SPACINGS:
        raise ValueError("the long run is known in steps of 10 degrees and of half a range of sight")
    row = LONG_SEVEN if flock.sight == "seven" else LONG_DISTANCE[LONG_SPACINGS.index(flock.spacing)]
    return row[LONG_ERRORS_DEG.index(flock.error_deg)]


def ceiling(error_deg: float) -> float:
    """The order of a flock whose birds all aim the same way and only err: ``sin a / a``."""
    a = Flock(error_deg).error_deg * math.pi / 180
    return math.sin(a) / a if a > 0 else 1.0


def chance_order() -> float:
    """The order left on average where each flies any way: ``√(π/4N)``."""
    return math.sqrt(math.pi / (4 * BIRDS))


def seen_within(spacing: float) -> float:
    """How many birds are within a bird's range of sight on average, if they are anywhere."""
    reach = Flock(spacing=spacing).reach
    return (BIRDS - 1) * math.pi * (reach * reach) / (SIDE * SIDE)
