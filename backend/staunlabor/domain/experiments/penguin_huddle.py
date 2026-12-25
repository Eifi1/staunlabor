"""The penguins' huddle: birds that each look only after themselves, a wind, and who gets how much of the cold.

After A. Waters, F. Blanchette and A. D. Kim, "Modeling Huddling Penguins", PLoS ONE 7 (2012) e50277: the birds stand on a
hexagonal grid, seen from above. The wind blows round the huddle, the air beside the birds is warm and is carried off; a
bird loses heat through every side that has no neighbour. Turn by turn the bird that loses the most walks to the place at
the huddle's edge where it would lose the least; nobody plans and nobody pushes.

**The wind** (:func:`_flow`). Two dimensions, no friction and no eddies: the wind is the gradient of a potential ``phi``
whose Laplacian is naught and which does not enter the huddle. The paper maps the outline onto a circle
(Schwarz-Christoffel); here ``phi`` is relaxed on the birds' own grid, a cell a bird (derived).

**The air's warmth** (:func:`_warmth`). ``T`` is 1 at a bird and 0 far off, and steady: what the wind carries and what
spreads balance, ``w * grad(phi) . grad(T) = Laplacian(T)``, ``w = U*a/D`` the wind's speed times the birds' distance
over how readily the moving air mixes. Upwind on the grid (derived). The paper's Péclet number takes the huddle's radius
``L`` for ``a`` (:func:`peclet`).

**A bird's loss** is the sum of ``1 - T`` over its open sides, naught inside, as in the paper. The page gives it as a
share of what one bird alone would lose in the same wind.

**The whim** (``whim``, the paper's beta): what a bird feels is its loss plus ``whim * r * mean``, ``r`` drawn evenly from
-0.5 to 0.5 and ``mean`` the loss of the birds at the edge. The paper takes the mean of a round huddle.

**What it leaves out.** The heat lost upwards and through feet and eyes, which the paper holds to be alike for all; the
small steps that run through a real huddle every 30 to 60 seconds (Zitterbart et al. 2011) and stir its inside; gusts and
a wind that turns; that it grows too warm inside and huddles break up; what a turn lasts in minutes. A layer of air
thinner than a bird is not resolved: beyond ``w`` of 4 the huddle no longer grows longer with the wind as the paper's does,
so the page stops there. In still air the steady loss depends on where the air is held cold: a grid of 100 by 61 cells
gives 60 birds 4.1 instead of 5.6 per cent of a lone bird's loss, and the page says so below ``w`` of 0.5; from 0.5 on the
two grids are within 8 per cent of each other. The walk's own cost is naught.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The bounds of the page: birds, wind, whim, seed.
BIRDS = (20, 100)
WIND = (0.0, 4.0)
WHIM = (0.0, 1.0)
SEEDS = 1_000_000
#: The grid, columns along the wind and rows, and the cell round which the birds gather at first.
COLUMNS = 44
ROWS = 27
MIDDLE = (17, 13)
#: Over-relaxation of the wind and of the warmth, and when a relaxation stops: at the start, and after each move.
OVER_FLOW = 1.75
OVER_WARMTH = 1.3
FINE = 1e-9
COARSE = 1e-3
#: Birds on a square metre of a huddle: "as high as 10 birds/m²" (Waters et al.).
DENSITY = 10.0
#: The birds' distance on a hexagonal grid of that density, m.
SPACING_M = math.sqrt(2 / (math.sqrt(3) * DENSITY))
#: From row to row, in birds' distances.
ROW = math.sqrt(3) / 2
#: The most turns of a run.
MOST_TURNS = 2000
#: What each of 60 birds has lost after this many turns, over the mean and from the coldest to the warmest: by the engine
#: itself, set down so that the page need not run it (the tests run it again).
LONG_TURNS = 300
# fmt: off
#: Nobody moves, wind 2.
LONG_STILL = (
    4.548, 4.384, 4.357, 3.389, 3.343, 2.707, 2.692, 2.666, 2.659, 2.654, 2.59, 2.581, 2.538, 2.53, 2.491, 2.417,
    2.302, 1.745, 1.54, 1.453, 1.356, 1.145, 1.08, 0.83, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
    0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
    0.0, 0.0,
)
#: The coldest moves, wind 2.
LONG_WIND = (
    1.846, 1.543, 1.465, 1.462, 1.448, 1.427, 1.392, 1.392, 1.374, 1.361, 1.323, 1.317, 1.299, 1.294, 1.276, 1.257,
    1.249, 1.237, 1.192, 1.157, 1.155, 1.146, 1.12, 1.089, 1.085, 1.069, 1.065, 1.065, 1.057, 1.054, 1.047, 1.025,
    1.019, 1.01, 1.008, 0.993, 0.98, 0.955, 0.914, 0.905, 0.799, 0.77, 0.761, 0.758, 0.753, 0.743, 0.736, 0.68,
    0.678, 0.674, 0.572, 0.526, 0.521, 0.483, 0.465, 0.425, 0.42, 0.408, 0.387, 0.367,
)
#: The coldest moves, no wind.
LONG_CALM = (
    3.968, 3.963, 3.815, 3.779, 3.465, 2.633, 2.61, 2.561, 2.52, 2.458, 2.434, 2.345, 2.303, 2.234, 2.233, 2.06,
    2.059, 1.992, 1.988, 1.973, 1.972, 1.925, 1.922, 0.229, 0.213, 0.184, 0.153, 0.007, 0.0, 0.0, 0.0, 0.0, 0.0,
    0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
    0.0, 0.0, 0.0, 0.0, 0.0,
)
# fmt: on


@dataclass(frozen=True)
class Setup:
    """How many ``birds``; the ``wind`` ``U*a/D``; the ``whim``; the ``seed`` of the whims."""

    birds: int = 60
    wind: float = 2.0
    whim: float = 0.25
    seed: int = 7

    def __post_init__(self) -> None:
        if not BIRDS[0] <= self.birds <= BIRDS[1] or self.birds != int(self.birds):
            raise ValueError("a huddle has 20 to 100 birds")
        if not WIND[0] <= self.wind <= WIND[1]:
            raise ValueError("the wind is 0 to 4")
        if not WHIM[0] <= self.whim <= WHIM[1]:
            raise ValueError("the whim is 0 to 1")
        if not 0 <= self.seed < SEEDS or self.seed != int(self.seed):
            raise ValueError("the seed is a whole number under a million")


@dataclass(frozen=True)
class Huddle:
    """The huddle after ``turn`` turns: each bird's ``cells``, its ``losses`` now and their ``sums`` over the turns, this
    one included; how often it has moved (``moves``), when last (``last``), and whether it ever stood at the edge
    (``out``); the finished ``waits`` between two moves of a bird; ``phi`` and ``warmth`` on the grid; the grid's shift
    over the ground in columns and rows; the ``random`` state; the last ``mover`` (-1: none) and the cell it left; and
    what a bird ``alone`` would lose."""

    setup: Setup
    turn: int
    cells: tuple[int, ...]
    losses: tuple[float, ...]
    sums: tuple[float, ...]
    moves: tuple[int, ...]
    last: tuple[int, ...]
    out: tuple[bool, ...]
    waits: tuple[int, ...]
    phi: tuple[float, ...]
    warmth: tuple[float, ...]
    shift: tuple[int, int]
    random: int
    mover: int
    left: int
    alone: float


@dataclass(frozen=True)
class HuddleFigures:
    """The page's figures: birds at the edge and those never there; the open share of all sides; a bird's mean loss now,
    the coldest's and the warmest's sums over the mean; fewest and most moves; the mean wait between two moves, turns,
    its spread over the number of birds (None: no bird has moved twice) and the spread if chance chose; the huddle's
    length and breadth and its drift, m; and the paper's Péclet number."""

    edge: int
    never_out: int
    open_share: float
    loss: float
    coldest: float
    warmest: float
    fewest: int
    most: int
    wait: float | None
    spread: float | None
    chance: float
    length_m: float
    breadth_m: float
    drift_m: float
    peclet: float


def _neighbours(cell: int) -> tuple[int, ...]:
    """The six cells round one inside the grid; every other row stands half a bird to the right."""
    o = cell // COLUMNS % 2
    down, up = cell + COLUMNS + o, cell - COLUMNS + o
    return cell + 1, down, down - 1, cell - 1, up - 1, up


def _x(cell: int) -> float:
    return cell % COLUMNS + (cell // COLUMNS % 2) / 2


#: The cells that are worked out, all but the grid's rim, and their neighbours.
INNER = tuple(r * COLUMNS + c for r in range(1, ROWS - 1) for c in range(1, COLUMNS - 1))
ROUND = {cell: _neighbours(cell) for cell in INNER}


def _mulberry(state: int) -> tuple[int, float]:
    """The site's generator, mulberry32, as the browser has it: the next state and a number from 0 to 1."""
    a = (state + 0x6D2B79F5) & 0xFFFFFFFF
    t = ((a ^ (a >> 15)) * (1 | a)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return a, (t ^ (t >> 14)) / 4294967296


def _flow(phi: list[float], taken: set[int], tolerance: float) -> None:
    """The wind's potential, relaxed in place: every open cell the mean of its six neighbours. A bird's cell counts as
    the open cell itself: no wind through that side."""
    air = [(i, *(i if j in taken else j for j in ROUND[i])) for i in INNER if i not in taken]
    worst = tolerance
    while worst >= tolerance:
        worst = 0.0
        for i, a, b, c, d, e, f in air:
            step = OVER_FLOW * ((phi[a] + phi[b] + phi[c] + phi[d] + phi[e] + phi[f]) / 6 - phi[i])
            phi[i] += step
            if step > worst or -step > worst:
                worst = abs(step)


def _warmth(warmth: list[float], phi: list[float], taken: set[int], wind: float, tolerance: float) -> None:
    """The air's warmth, relaxed in place: every open cell the mean of its neighbours, each weighed with 1 for the
    spreading and with the wind that blows in from it."""
    air = []
    for i in INNER:
        if i in taken:
            continue
        weights = [1.0 if j in taken else 1 + max(0.0, wind * (phi[i] - phi[j])) for j in ROUND[i]]
        total = 0.0
        for weight in weights:
            total += weight
        air.append((i, *ROUND[i], *(weight / total for weight in weights)))
    worst = tolerance
    while worst >= tolerance:
        worst = 0.0
        for i, a, b, c, d, e, f, u, v, w, x, y, z in air:
            mean = u * warmth[a] + v * warmth[b] + w * warmth[c] + x * warmth[d] + y * warmth[e] + z * warmth[f]
            step = OVER_WARMTH * (mean - warmth[i])
            warmth[i] += step
            if step > worst or -step > worst:
                worst = abs(step)


def _loss(cell: int, warmth: list[float], taken: set[int]) -> float:
    """What a bird in ``cell`` loses: the cold at each of its open sides."""
    loss = 0.0
    for j in ROUND[cell]:
        if j not in taken:
            loss += 1 - warmth[j]
    return loss


def _settle(
    cells: list[int], phi: list[float], warmth: list[float], wind: float, tolerance: float
) -> tuple[float, ...]:
    """The wind and the warmth round the birds, in place, and each bird's loss."""
    taken = set(cells)
    _flow(phi, taken, tolerance)
    _warmth(warmth, phi, taken, wind, tolerance)
    return tuple(_loss(cell, warmth, taken) for cell in cells)


def _gather(birds: int) -> list[int]:
    """The ``birds`` cells nearest to the middle: the round huddle it begins with."""
    column, row = MIDDLE

    def away(cell: int) -> float:
        dx, dy = _x(cell) - column - (row % 2) / 2, cell // COLUMNS - row
        return 4 * dx * dx + 3 * dy * dy

    return sorted(INNER, key=lambda cell: (away(cell), cell))[:birds]


def _begin(birds: int, wind: float) -> tuple[list[int], list[float], list[float], tuple[float, ...]]:
    cells = _gather(birds)
    phi = [_x(i) for i in range(COLUMNS * ROWS)]
    warmth = [0.0] * (COLUMNS * ROWS)
    for cell in cells:
        warmth[cell] = 1.0
    return cells, phi, warmth, _settle(cells, phi, warmth, wind, FINE)


def begin(setup: Setup) -> Huddle:
    """The round huddle before anybody has moved."""
    alone = _begin(1, setup.wind)[3][0]
    cells, phi, warmth, losses = _begin(setup.birds, setup.wind)
    none = (0,) * setup.birds
    return Huddle(
        setup=setup,
        turn=0,
        cells=tuple(cells),
        losses=losses,
        sums=losses,
        moves=none,
        last=none,
        out=tuple(loss > 0 for loss in losses),
        waits=(),
        phi=tuple(phi),
        warmth=tuple(warmth),
        shift=(0, 0),
        random=setup.seed,
        mover=-1,
        left=-1,
        alone=alone,
    )


def _choose(h: Huddle) -> tuple[int, int, int]:
    """Who moves and where to: the bird that feels the greatest loss, and the open cell beside two birds or more where
    it feels it would lose the least. Returns the bird, the cell and the random state."""
    state, whim = h.random, h.setup.whim
    edge = [loss for loss in h.losses if loss > 0]
    total = 0.0
    for loss in edge:
        total += loss
    mean = total / len(edge)

    def felt(loss: float) -> float:
        nonlocal state
        if whim == 0:
            return loss
        state, r = _mulberry(state)
        return loss + whim * (r - 0.5) * mean

    mover, most = -1, -math.inf
    for bird, loss in enumerate(h.losses):
        if loss > 0:
            feels = felt(loss)
            if feels > most:
                mover, most = bird, feels
    taken = set(h.cells)
    taken.remove(h.cells[mover])
    warmth = list(h.warmth)
    place, least = -1, math.inf
    for cell in INNER:
        if cell in taken or cell == h.cells[mover] or sum(j in taken for j in ROUND[cell]) < 2:
            continue
        feels = felt(_loss(cell, warmth, taken))
        if feels < least:
            place, least = cell, feels
    return mover, place, state


def _recentre(
    cells: list[int], phi: list[float], warmth: list[float]
) -> tuple[list[int], list[float], list[float], tuple[int, int]]:
    """The grid moved along with the huddle, by whole columns and pairs of rows, so that the birds never reach its rim:
    new air comes in cold and in the even wind."""
    count = len(cells)
    column = sum(cell % COLUMNS for cell in cells) / count - MIDDLE[0]
    row = sum(cell // COLUMNS for cell in cells) / count - MIDDLE[1]
    dc = 1 if column >= 1 else -1 if column <= -1 else 0
    dr = 2 if row >= 2 else -2 if row <= -2 else 0
    if dc == 0 and dr == 0:
        return cells, phi, warmth, (0, 0)
    flow, heat = [_x(i) for i in range(COLUMNS * ROWS)], [0.0] * (COLUMNS * ROWS)
    for i in INNER:
        c, r = i % COLUMNS + dc, i // COLUMNS + dr
        if 0 < c < COLUMNS - 1 and 0 < r < ROWS - 1:
            flow[i] = phi[r * COLUMNS + c] - dc
            heat[i] = warmth[r * COLUMNS + c]
    return [cell - dr * COLUMNS - dc for cell in cells], flow, heat, (dc, dr)


def advance(h: Huddle, moving: bool = True) -> Huddle:
    """One turn: one bird moves and the wind and the warmth settle round the new huddle; or, not ``moving``, everybody
    stays and only the cold goes on."""
    if not moving:
        return _next(h, h.cells, h.losses, h.phi, h.warmth, h.shift, h.random, None)
    mover, place, state = _choose(h)
    left = h.cells[mover]
    cells = list(h.cells)
    cells[mover] = place
    phi, warmth = list(h.phi), list(h.warmth)
    warmth[place] = 1.0
    taken = set(cells)
    air = [phi[j] for j in ROUND[left] if j not in taken]
    if air:
        total = 0.0
        for value in air:
            total += value
        phi[left] = total / len(air)
    cells, phi, warmth, (dc, dr) = _recentre(cells, phi, warmth)
    losses = _settle(cells, phi, warmth, h.setup.wind, COARSE)
    moved = (mover, left - dr * COLUMNS - dc)
    shift = (h.shift[0] + dc, h.shift[1] + dr)
    return _next(h, tuple(cells), losses, tuple(phi), tuple(warmth), shift, state, moved)


def _next(
    h: Huddle,
    cells: tuple[int, ...],
    losses: tuple[float, ...],
    phi: tuple[float, ...],
    warmth: tuple[float, ...],
    shift: tuple[int, int],
    random: int,
    moved: tuple[int, int] | None,
) -> Huddle:
    """The books after a turn: the sums, the moves and the waits."""
    turn = h.turn + 1
    moves, last, waits = h.moves, h.last, h.waits
    mover, left = moved or (-1, -1)
    if moved:
        if moves[mover] > 0:
            waits = (*waits, turn - last[mover])
        moves = tuple(m + (bird == mover) for bird, m in enumerate(moves))
        last = tuple(turn if bird == mover else before for bird, before in enumerate(last))
    return Huddle(
        setup=h.setup,
        turn=turn,
        cells=cells,
        losses=losses,
        sums=tuple(a + b for a, b in zip(h.sums, losses, strict=True)),
        moves=moves,
        last=last,
        out=tuple(was or loss > 0 for was, loss in zip(h.out, losses, strict=True)),
        waits=waits,
        phi=phi,
        warmth=warmth,
        shift=shift,
        random=random,
        mover=mover,
        left=left,
        alone=h.alone,
    )


def run(setup: Setup, turns: int, moving: bool = True) -> Huddle:
    """The huddle after ``turns`` turns."""
    if not 0 <= turns <= MOST_TURNS or turns != int(turns):
        raise ValueError("a run has 0 to 2000 whole turns")
    h = begin(setup)
    for _ in range(turns):
        h = advance(h, moving)
    return h


def peclet(birds: int, wind: float) -> float:
    """The paper's ``U*L/D``, ``L`` the radius of a disc that holds the birds, each on ``ROW`` of the distance squared."""
    return wind * math.sqrt(birds * ROW / math.pi)


def _mean(values: list[float]) -> float:
    total = 0.0
    for value in values:
        total += value
    return total / len(values)


def _span(values: list[float]) -> float:
    return max(values) - min(values)


def figures(h: Huddle) -> HuddleFigures:
    """The page's figures of a huddle."""
    birds = h.setup.birds
    taken = set(h.cells)
    open_sides = sum(j not in taken for cell in h.cells for j in ROUND[cell])
    xs = [_x(cell) for cell in h.cells]
    ys = [cell // COLUMNS * ROW for cell in h.cells]
    mean = _mean(list(h.sums))
    wait = spread = None
    if h.waits:
        wait = _mean([float(w) for w in h.waits])
        spread = math.sqrt(_mean([(w - wait) * (w - wait) for w in h.waits])) / birds
    drift = _mean(xs) + h.shift[0] - _mean([_x(cell) for cell in _gather(birds)])
    return HuddleFigures(
        edge=sum(loss > 0 for loss in h.losses),
        never_out=sum(not was for was in h.out),
        open_share=open_sides / (6 * birds),
        loss=_mean(list(h.losses)) / h.alone,
        coldest=max(h.sums) / mean,
        warmest=min(h.sums) / mean,
        fewest=min(h.moves),
        most=max(h.moves),
        wait=wait,
        spread=spread,
        chance=math.sqrt((birds - 1) / birds),
        length_m=(_span(xs) + 1) * SPACING_M,
        breadth_m=(_span(ys) + 1) * SPACING_M,
        drift_m=drift * SPACING_M,
        peclet=peclet(birds, h.setup.wind),
    )
