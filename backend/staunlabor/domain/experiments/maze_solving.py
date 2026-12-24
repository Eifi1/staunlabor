"""A hand on the wall (the page ``maze``): seeded mazes and five ways through them.

**The maze** is a square of cells, and between two neighbours stands a wall or a passage
leads. Without loops it is a spanning tree of the cells ("perfect"), grown in one of three
ways: depth first (long corridors), Kruskal's shuffled walls (many short dead ends) or
Wilson's loop-erased walks, by which every maze is equally likely. In a perfect maze all
walls hang together with the outer one. Every wall taken out of it afterwards makes one
loop, and the walls inside the loop stand free: **an island**. No post is ever left bare,
so whoever walks has a wall at hand everywhere.

**The ways**, each a list of cells: the right hand on the wall; the hand with Pledge's
counter of turns; Trémaux's marks after Tarry's rule; a drunkard who draws every step; and
water that spreads cell by cell, which finds the shortest way.

From: Wikipedia, "Maze-solving algorithm" and "Maze generation algorithm"; W. D. Pullen,
"Think Labyrinth: Maze algorithms" (the ways, the islands, the counter, the share of dead
ends); G. Tarry, "Le problème des labyrinthes" (1895, M. Behrend's translation): every
alley once each way; OEIS A007341: how many perfect mazes there are; the commute time
formula of arXiv:1612.00731, eq. 1.9: the drunkard's mean.
Mulberry32 draws, as in the site's other exhibits.

Left out: wide places and crooked walls, bridges and tunnels, what one sees over a hedge or
hears, other people, tiredness, and the time a turn or a mark takes. One step is one cell.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise
from typing import Literal

Kind = Literal["long", "short", "even"]
Way = Literal["out", "in", "through"]
Method = Literal["hand", "pledge", "marks", "drunk", "water"]

KINDS: tuple[Kind, ...] = ("long", "short", "even")
WAYS: tuple[Way, ...] = ("out", "in", "through")
METHODS: tuple[Method, ...] = ("hand", "pledge", "marks", "drunk", "water")

#: The square's side in cells, and the islands at most.
LEAST_SIDE = 4
MOST_SIDE = 20
MOST_ISLANDS = 8
#: The mazes the page compares, and the steps after which a drunkard is given up.
COMPARED = 50
MOST_STEPS = 1_000_000
#: The share of dead ends among the cells of a boundless maze of equal chances: 8/π²·(1 − 2/π).
ENDLESS_DEAD_ENDS = 8 / math.pi**2 * (1 - 2 / math.pi)
#: The page's own maze.
EXHIBIT_SEED = 20

_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF
#: North, east, south, west: the row's and the column's change.
_ROWS = (-1, 0, 1, 0)
_COLUMNS = (0, 1, 0, -1)


@dataclass(frozen=True)
class Plan:
    """What the page sets: the way asked, how the maze is grown, its side, the islands, the seed."""

    way: Way = "out"
    kind: Kind = "long"
    side: int = 14
    islands: int = 6
    seed: int = EXHIBIT_SEED


@dataclass(frozen=True)
class Maze:
    """A maze: its side, for every cell the open sides as bits (1 north, 2 east, 4 south, 8 west),
    and the columns of the door below and, for the way through, of the one above."""

    side: int
    open: tuple[int, ...]
    door: int
    far_door: int


@dataclass(frozen=True)
class Walk:
    """One way walked: the cells, the counter after every step (left turns less right turns, in
    quarters; empty where nobody counts) and whether the goal was reached."""

    cells: tuple[int, ...]
    turns: tuple[int, ...]
    arrived: bool


@dataclass(frozen=True)
class Facts:
    """The maze itself: its cells, passages, islands and dead ends; the shortest way; once round
    with the hand, in steps and in turns; the drunkard's mean out and back (none with a loop); the
    decimal logarithm of the number of perfect mazes of this side."""

    cells: int
    passages: int
    islands: int
    dead_ends: int
    shortest: int
    lap_steps: int
    lap_turns: int
    drunk_mean: float | None
    drunk_back: float | None
    log10_mazes: float


@dataclass(frozen=True)
class Tally:
    """Of the mazes compared: how many a way got through, and the median of its steps there."""

    arrived: int
    median: float | None


class _Draws:
    """Mulberry32 from a seed: whole numbers below ``n``."""

    def __init__(self, seed: int) -> None:
        self.state = seed

    def below(self, n: int) -> int:
        s = self.state = (self.state + _STEP) & _MASK
        t = ((s ^ (s >> 15)) * (s | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return (((t ^ (t >> 14)) & _MASK) * n) >> 32

    def shuffled(self, items: list[int]) -> list[int]:
        for i in range(len(items) - 1, 0, -1):
            j = self.below(i + 1)
            items[i], items[j] = items[j], items[i]
        return items


def most_islands(side: int) -> int:
    """The islands that always fit into a maze of this side."""
    return min(MOST_ISLANDS, side // 2 - 1)


def _check(plan: Plan) -> None:
    if plan.way not in WAYS or plan.kind not in KINDS:
        raise ValueError(f"the way is one of {WAYS}, the maze one of {KINDS}")
    if not LEAST_SIDE <= plan.side <= MOST_SIDE:
        raise ValueError(f"the maze is {LEAST_SIDE} to {MOST_SIDE} cells wide")
    if not 0 <= plan.islands <= most_islands(plan.side):
        raise ValueError("so many islands do not fit into the maze")
    if not 0 <= plan.seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def _beside(side: int, cell: int, way: int) -> int:
    """The neighbour that way, or −1 beyond the edge."""
    row, column = cell // side + _ROWS[way], cell % side + _COLUMNS[way]
    return row * side + column if 0 <= row < side and 0 <= column < side else -1


def _join(side: int, sides: list[int], cell: int, way: int) -> None:
    sides[cell] |= 1 << way
    sides[_beside(side, cell, way)] |= 1 << (way + 2) % 4


def _long(side: int, draws: _Draws) -> list[int]:
    """Depth first: on to a neighbour not yet reached, back when there is none."""
    sides = [0] * side**2
    trail = [draws.below(side**2)]
    reached = {trail[0]}
    while trail:
        fresh = [w for w in range(4) if (n := _beside(side, trail[-1], w)) >= 0 and n not in reached]
        if not fresh:
            trail.pop()
            continue
        way = fresh[draws.below(len(fresh))]
        _join(side, sides, trail[-1], way)
        trail.append(_beside(side, trail[-1], way))
        reached.add(trail[-1])
    return sides


def _short(side: int, draws: _Draws) -> list[int]:
    """Kruskal: the walls in a drawn order, each taken out if it still parts two regions."""
    sides = [0] * side**2
    region = list(range(side**2))

    def root(cell: int) -> int:
        while region[cell] != cell:
            region[cell] = region[region[cell]]
            cell = region[cell]
        return cell

    for wall in draws.shuffled([4 * c + w for c in range(side**2) for w in (1, 2) if _beside(side, c, w) >= 0]):
        cell, way = wall // 4, wall % 4
        one, other = root(cell), root(_beside(side, cell, way))
        if one != other:
            region[one] = other
            _join(side, sides, cell, way)
    return sides


def _even(side: int, draws: _Draws) -> list[int]:
    """Wilson: from every cell a random walk to the maze so far; the last way out of each cell counts."""
    sides = [0] * side**2
    inside = [False] * side**2
    inside[draws.below(side**2)] = True
    last = [0] * side**2
    for start in range(side**2):
        cell = start
        while not inside[cell]:
            ways = [w for w in range(4) if _beside(side, cell, w) >= 0]
            last[cell] = ways[draws.below(len(ways))]
            cell = _beside(side, cell, last[cell])
        cell = start
        while not inside[cell]:
            inside[cell] = True
            _join(side, sides, cell, last[cell])
            cell = _beside(side, cell, last[cell])
    return sides


def _posts(side: int, wall: int) -> tuple[int, int]:
    """The two posts a wall stands between, of the ``side + 1`` by ``side + 1``: that east or south of a cell."""
    cell, way = wall // 4, wall % 4
    row, column = cell // side, cell % side
    far = (row + 1) * (side + 1) + column + 1
    return (far - side - 1, far) if way == 1 else (far - 1, far)


def _walls(side: int, sides: list[int] | tuple[int, ...]) -> list[int]:
    """The walls inside the maze, as ``4·cell + way`` with the way east or south."""
    return [4 * c + w for c in range(side**2) for w in (1, 2) if _beside(side, c, w) >= 0 and not sides[c] >> w & 1]


def _break(side: int, sides: list[int], islands: int, draws: _Draws) -> None:
    """Takes out so many walls, none that would leave a post bare: each makes a loop and an island."""
    standing = _walls(side, sides)
    held = [0] * (side + 1) ** 2
    for wall in standing:
        for post in _posts(side, wall):
            held[post] += 1
    for post in range((side + 1) ** 2):
        # The outer wall holds its own posts.
        if post // (side + 1) in (0, side) or post % (side + 1) in (0, side):
            held[post] += 2
    left = islands
    for wall in draws.shuffled(standing):
        one, other = _posts(side, wall)
        if left == 0:
            return
        if held[one] > 1 and held[other] > 1:
            held[one] -= 1
            held[other] -= 1
            left -= 1
            _join(side, sides, wall // 4, wall % 4)


def maze(plan: Plan) -> Maze:
    """The maze of a plan. The way asked changes nothing in it."""
    _check(plan)
    draws = _Draws(plan.seed)
    sides = {"long": _long, "short": _short, "even": _even}[plan.kind](plan.side, draws)
    _break(plan.side, sides, plan.islands, draws)
    return Maze(plan.side, tuple(sides), draws.below(plan.side), draws.below(plan.side))


def ends(m: Maze, way: Way) -> tuple[int, int]:
    """The first and the last cell of a way: the heart, the door below, the door above."""
    heart = m.side // 2 * (m.side + 1)
    door = (m.side - 1) * m.side + m.door
    return {"out": (heart, door), "in": (door, heart), "through": (door, m.far_door)}[way]


def wall_groups(m: Maze) -> list[int]:
    """For every post the lowest post its walls hang together with: 0 is the outer wall."""
    wide = m.side + 1
    group = list(range(wide**2))

    def root(post: int) -> int:
        while group[post] != post:
            group[post] = group[group[post]]
            post = group[post]
        return post

    def tie(one: int, other: int) -> None:
        low, high = sorted((root(one), root(other)))
        group[high] = low

    for k in range(m.side):
        tie(k, k + 1)
        tie(m.side * wide + k, m.side * wide + k + 1)
        tie(k * wide, (k + 1) * wide)
        tie(k * wide + m.side, (k + 1) * wide + m.side)
    for wall in _walls(m.side, m.open):
        tie(*_posts(m.side, wall))
    return [root(post) for post in range(wide**2)]


def _is_open(m: Maze, cell: int, way: int) -> bool:
    return bool(m.open[cell] >> way % 4 & 1)


def _along(m: Maze, cell: int, heading: int) -> tuple[int, int, int]:
    """One step with the right hand on the wall: right if one can, else on, else left, else back.
    The next cell, the heading there and the turn in quarters, left counted up."""
    for turn in (-1, 0, 1, 2):
        way = (heading - turn) % 4
        if _is_open(m, cell, way):
            return _beside(m.side, cell, way), way, turn
    raise ValueError("a cell without a way out")


def hand(m: Maze, start: int, goal: int) -> Walk:
    """The right hand on the wall, first facing north, until the goal or once round: when the first
    step would come again. The counter then stands at the turns of the whole round. With the goal
    −1 it is always a whole round."""
    if start == goal:
        return Walk((start,), (0,), True)
    cell, first, turned = _along(m, start, 0)
    cells, turns = [start, cell], [0, turned]
    heading = first
    while cell != goal:
        cell, way, turn = _along(m, cell, heading)
        if cells[-1] == start and way == first:
            # The round's own turns: the first one came from facing north, not from the round.
            turns[-1] += turn - turned
            return Walk(tuple(cells), tuple(turns), False)
        heading = way
        cells.append(cell)
        turns.append(turns[-1] + turn)
    return Walk(tuple(cells), tuple(turns), True)


def pledge(m: Maze, start: int, goal: int) -> Walk:
    """Pledge's way: north as long as nothing is there, then the hand on the wall and every quarter
    turn counted, until the counter is back at naught. Given up once the hand has been round a wall
    without that: the counter only runs on."""
    cell, heading, count = start, 0, 0
    cells, turns = [start], [0]
    since: set[tuple[int, int]] = set()
    while cell != goal:
        if count == 0:
            since.clear()
        if count == 0 and _is_open(m, cell, 0):
            heading = 0
        else:
            if count == 0:
                heading, count = 3, 1
            if (cell, heading) in since:
                return Walk(tuple(cells), tuple(turns), False)
            since.add((cell, heading))
            _, heading, turn = _along(m, cell, heading)
            count += turn
        cell = _beside(m.side, cell, heading)
        cells.append(cell)
        turns.append(count)
    return Walk(tuple(cells), tuple(turns), True)


def marks(m: Maze, start: int, goal: int) -> Walk:
    """Trémaux's marks under Tarry's rule: into a passage without a mark, the rightmost first; from a
    place already known straight back; and by the passage that led here first only when nothing else is left."""
    walked: set[tuple[int, int]] = set()
    first: dict[int, int | None] = {start: None}
    cell, heading, cells = start, 0, [start]
    turn_back = False
    while cell != goal:
        fresh = [w for t in (1, 0, -1, 2) if _is_open(m, cell, w := (heading + t) % 4) and (cell, w) not in walked]
        unmarked = [w for w in fresh if (_beside(m.side, cell, w), (w + 2) % 4) not in walked]
        if turn_back:
            way = (heading + 2) % 4
        elif unmarked:
            way = unmarked[0]
        else:
            home = first[cell]
            if home is None:
                return Walk(tuple(cells), (), False)
            way = home
        walked.add((cell, way))
        cell, heading = _beside(m.side, cell, way), way
        # A new passage into a known place is a dead end.
        turn_back = cell in first and (cell, (way + 2) % 4) not in walked
        first.setdefault(cell, (way + 2) % 4)
        cells.append(cell)
    return Walk(tuple(cells), (), True)


def drunk(m: Maze, start: int, goal: int, seed: int) -> Walk:
    """The drunkard: every open side is as likely as the others, the one he came by too."""
    draws = _Draws(seed)
    cells = [start]
    while cells[-1] != goal and len(cells) <= MOST_STEPS:
        ways = [w for w in range(4) if _is_open(m, cells[-1], w)]
        cells.append(_beside(m.side, cells[-1], ways[draws.below(len(ways))]))
    return Walk(tuple(cells), (), cells[-1] == goal)


def flood(m: Maze, start: int) -> list[int]:
    """How many steps every cell is from the start: water that goes one cell a step, everywhere at once."""
    far = [-1] * m.side**2
    far[start] = 0
    front = [start]
    while front:
        after = []
        for cell in front:
            for way in range(4):
                if _is_open(m, cell, way) and far[n := _beside(m.side, cell, way)] < 0:
                    far[n] = far[cell] + 1
                    after.append(n)
        front = after
    return far


def water(m: Maze, start: int, goal: int) -> Walk:
    """The shortest way: from the goal back, always to where the water was a step earlier."""
    far = flood(m, start)
    cells = [goal]
    while cells[-1] != start:
        at = cells[-1]
        cells.append(
            next(n for w in range(4) if _is_open(m, at, w) and far[n := _beside(m.side, at, w)] == far[at] - 1)
        )
    return Walk(tuple(reversed(cells)), (), True)


def walk(plan: Plan, method: Method) -> Walk:
    """The plan's maze by one of the ways."""
    m = maze(plan)
    return _walk(m, *ends(m, plan.way), method, plan.seed)


def _walk(m: Maze, start: int, goal: int, method: Method, seed: int) -> Walk:
    if method == "drunk":
        return drunk(m, start, goal, seed)
    ways = {"hand": hand, "pledge": pledge, "marks": marks, "water": water}
    if method not in ways:
        raise ValueError(f"the way is one of {METHODS}")
    return ways[method](m, start, goal)


def drunk_mean(m: Maze, start: int, goal: int) -> float:
    """The drunkard's mean steps in a maze without a loop: over every passage of the only way he needs
    twice the passages behind it, and one."""
    path = water(m, start, goal).cells
    total = 0
    behind = 0
    for here, on in pairwise(path):
        # The side branches of this cell, with the passage to each.
        branch, seen = [here], {here, on, *path}
        while branch:
            cell = branch.pop()
            for way in range(4):
                if _is_open(m, cell, way) and (n := _beside(m.side, cell, way)) not in seen:
                    seen.add(n)
                    branch.append(n)
                    behind += 1
        total += 2 * behind + 1
        behind += 1
    return float(total)


def log10_mazes(side: int) -> float:
    """The decimal logarithm of the number of perfect mazes of this side: the spanning trees of the grid."""
    total = -2 * math.log10(side)
    for i in range(side):
        for j in range(side):
            if i or j:
                total += math.log10(4 - 2 * math.cos(math.pi * i / side) - 2 * math.cos(math.pi * j / side))
    return total


def dead_ends(m: Maze) -> int:
    """The cells with a single way out."""
    return sum(bits in (1, 2, 4, 8) for bits in m.open)


def facts(plan: Plan) -> Facts:
    """The figures of a plan's maze and of its way."""
    m = maze(plan)
    start, goal = ends(m, plan.way)
    passages = sum(bits.bit_count() for bits in m.open) // 2
    lap = hand(m, start, -1)
    perfect = passages == m.side**2 - 1
    out = drunk_mean(m, start, goal) if perfect else None
    return Facts(
        cells=m.side**2,
        passages=passages,
        islands=passages - m.side**2 + 1,
        dead_ends=dead_ends(m),
        shortest=flood(m, start)[goal],
        lap_steps=len(lap.cells) - 1,
        lap_turns=lap.turns[-1],
        drunk_mean=out,
        drunk_back=out + drunk_mean(m, goal, start) if out is not None else None,
        log10_mazes=log10_mazes(m.side),
    )


def _others(plan: Plan) -> list[Plan]:
    """The mazes compared: the same plan from the seeds 0 to 49."""
    return [Plan(plan.way, plan.kind, plan.side, plan.islands, seed) for seed in range(COMPARED)]


def tally(plan: Plan) -> dict[str, Tally]:
    """Every way through the same fifty mazes of the plan's sort, whatever its own seed."""
    _check(plan)
    steps: dict[str, list[int]] = {method: [] for method in METHODS}
    for other in _others(plan):
        m = maze(other)
        for method in METHODS:
            walked = _walk(m, *ends(m, plan.way), method, other.seed)
            if walked.arrived:
                steps[method].append(len(walked.cells) - 1)
    return {method: Tally(len(found), _median(found)) for method, found in steps.items()}


def _median(values: list[int]) -> float | None:
    if not values:
        return None
    ordered, half = sorted(values), len(values) // 2
    return float(ordered[half]) if len(values) % 2 else (ordered[half - 1] + ordered[half]) / 2


def hand_share(plan: Plan) -> list[float]:
    """In how many of the fifty mazes the hand gets there, as a share: with no island, with one and so on."""
    return [
        sum(_walk(m, *ends(m, plan.way), "hand", 0).arrived for m in map(maze, _others(p))) / COMPARED
        for p in (Plan(plan.way, plan.kind, plan.side, k) for k in range(most_islands(plan.side) + 1))
    ]


def dead_end_share(plan: Plan) -> float:
    """The share of dead ends among the cells of the fifty mazes."""
    _check(plan)
    return sum(dead_ends(maze(p)) for p in _others(plan)) / (COMPARED * plan.side**2)


def mazes_of(side: int) -> int | None:
    """The number of perfect mazes itself, where it stays below a million million."""
    exponent = log10_mazes(side)
    return round(10**exponent) if exponent < 12 else None


__all__ = [
    "COMPARED",
    "ENDLESS_DEAD_ENDS",
    "EXHIBIT_SEED",
    "KINDS",
    "LEAST_SIDE",
    "METHODS",
    "MOST_ISLANDS",
    "MOST_SIDE",
    "MOST_STEPS",
    "WAYS",
    "Facts",
    "Kind",
    "Maze",
    "Method",
    "Plan",
    "Tally",
    "Walk",
    "Way",
    "dead_end_share",
    "dead_ends",
    "drunk",
    "drunk_mean",
    "ends",
    "facts",
    "flood",
    "hand",
    "hand_share",
    "log10_mazes",
    "marks",
    "maze",
    "mazes_of",
    "most_islands",
    "pledge",
    "tally",
    "walk",
    "wall_groups",
    "water",
]
