"""How the satnav reckons (the page ``routefinder``): two ways to search a town for the quickest route, crossing by crossing.

**The plan.** ``COLUMNS`` by ``ROWS`` crossings in a square net, ``BLOCK_M`` from one to the next. Side streets are driven at
``SLOW_KMH``; three through roads (``FAST_ROWS``, ``FAST_COLUMNS``) at a speed the visitor chooses. A river may cut the
town in two, with bridges at ``BRIDGES`` only, and the visitor closes streets. A street costs the seconds it takes. All
speeds divide the block's length into whole half seconds, so every sum here is exact and equal routes are truly equal.

**The search** (Dijkstra, *Numerische Mathematik* 1 (1959) 269-271): crossings are settled in the order of their time from
the start, each new one offering its neighbours a way, until the goal itself is settled. **With an aim** (A*, Hart, Nilsson
and Raphael 1968, as Bast and others tell it, arXiv:1504.05140, §2.2) the order is by the time so far plus a guess for the
rest: the blocks still to go, driven at a guessed speed. Guessed at the highest speed on the plan, the guess is never too
long and the route is the quickest; guessed at the side streets' (``hasty``) the search is shorter still, and the route may
be up to ``fast / SLOW_KMH`` times as long. Of equals the goal goes first, then the crossing nearest to it, then the first
in the order of the plan.

Left out: one-way streets, lights and turns, jams that change on the way, roads that are not a net, and what real route
planners do beforehand (contraction hierarchies and their like): only their measured numbers stand here (``SURVEY``).
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from typing import Literal, get_args

Method = Literal["even", "aimed", "hasty"]
METHODS: tuple[Method, ...] = get_args(Method)

COLUMNS = 21
ROWS = 17
BLOCK_M = 500.0
SLOW_KMH = 30.0
#: What the through roads may be driven at: the page offers these four.
FAST_KMH = (30.0, 50.0, 80.0, 120.0)
FAST_ROWS = (2,)
FAST_COLUMNS = (4, 16)
#: The river runs below this row; only at these columns does a street cross it.
RIVER_ROW = 7
BRIDGES = (4, 11, 16)
#: So many streets may be closed at once.
MOST_CLOSED = 40
#: The averages are taken over so many trips.
TRIPS = 60

#: Western Europe's roads in Bast and others, §3.1.1 and Table 1: the crossings, and for Dijkstra's search and for one with
#: shortcuts worked out beforehand (contraction hierarchies) the crossings looked at and the milliseconds, on average.
SURVEY = {
    "crossings": 18_000_000.0,
    "even_looked": 9_326_696.0,
    "even_ms": 2195.08,
    "shortcuts_looked": 280.0,
    "shortcuts_ms": 0.11,
}


@dataclass(frozen=True)
class Setup:
    """The trip: start and goal as crossings (row times ``COLUMNS`` plus column), the through roads' speed, whether the river
    is there, how it is searched, and the closed streets (:func:`street`)."""

    start: int = 13 * COLUMNS + 6
    goal: int = 4 * COLUMNS + 13
    fast_kmh: float = 80.0
    river: bool = True
    method: Method = "even"
    closed: tuple[int, ...] = ()

    def __post_init__(self) -> None:
        if not all(_whole(cell, COLUMNS * ROWS) for cell in (self.start, self.goal)):
            raise ValueError("start and goal must be crossings of the plan")
        if self.start == self.goal:
            raise ValueError("start and goal must be two crossings")
        if self.fast_kmh not in FAST_KMH:
            raise ValueError("the through roads' speed must be 30, 50, 80 or 120 km/h")
        if self.method not in METHODS:
            raise ValueError(f"the search must be one of {', '.join(METHODS)}")
        if len(self.closed) > MOST_CLOSED or not all(_whole(s, 2 * COLUMNS * ROWS) for s in self.closed):
            raise ValueError(f"closed must name at most {MOST_CLOSED} streets of the plan")


@dataclass(frozen=True)
class Search:
    """What a search did: the crossings in the order they were settled, and the route, empty if none leads there."""

    looked: tuple[int, ...]
    route: tuple[int, ...]
    time_s: float


@dataclass(frozen=True)
class Trip:
    """One search in numbers: the crossings looked at, and its route's time, s, and length, km."""

    looked: int
    time_s: float
    length_km: float


@dataclass(frozen=True)
class Figures:
    """The three searches side by side; whether there is a way at all; the shortest way, km; and how many times the
    quickest route's time a hasty one may take at most."""

    found: bool
    trips: dict[str, Trip]
    shortest_km: float
    hasty_bound: float


def _whole(value: object, below: int) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and 0 <= value < below


def street(a: int, b: int) -> int:
    """The street between two neighbouring crossings: twice the first crossing's number, one more for a street downwards."""
    return 2 * min(a, b) + (1 if abs(a - b) == COLUMNS else 0)


def street_s(number: int, setup: Setup) -> float:
    """How long a street takes, s: for ever if it is closed, leads off the plan or into the river."""
    cell, down = divmod(number, 2)
    row, column = divmod(cell, COLUMNS)
    off = row == ROWS - 1 if down else column == COLUMNS - 1
    wet = setup.river and down == 1 and row == RIVER_ROW and column not in BRIDGES
    if off or wet or number in setup.closed:
        return math.inf
    fast = column in FAST_COLUMNS if down else row in FAST_ROWS
    return 3.6 * BLOCK_M / (setup.fast_kmh if fast else SLOW_KMH)


def _blocks(a: int, b: int) -> int:
    return abs(a // COLUMNS - b // COLUMNS) + abs(a % COLUMNS - b % COLUMNS)


def _guess_s(setup: Setup) -> float:
    """The guess for one block still to go, s: naught without an aim."""
    if setup.method == "even":
        return 0.0
    return 3.6 * BLOCK_M / (SLOW_KMH if setup.method == "hasty" else setup.fast_kmh)


def _neighbours(cell: int) -> list[int]:
    row, column = divmod(cell, COLUMNS)
    beside = [(row - 1, column), (row, column + 1), (row + 1, column), (row, column - 1)]
    return [r * COLUMNS + c for r, c in beside if 0 <= r < ROWS and 0 <= c < COLUMNS]


def search(setup: Setup) -> Search:
    """From the start outwards, always on from the open crossing with the least time so far plus guess."""
    guess, goal = _guess_s(setup), setup.goal
    time = {setup.start: 0.0}
    came: dict[int, int] = {}
    open_cells = {setup.start}
    looked: list[int] = []
    settled: set[int] = set()

    def rank(cell: int) -> tuple[float, bool, float, int]:
        ahead = guess * _blocks(cell, goal)
        return time[cell] + ahead, cell != goal, ahead, cell

    while open_cells:
        here = min(open_cells, key=rank)
        open_cells.remove(here)
        settled.add(here)
        looked.append(here)
        if here == goal:
            break
        for there in _neighbours(here):
            after = time[here] + street_s(street(here, there), setup)
            if there not in settled and after < time.get(there, math.inf):
                time[there], came[there] = after, here
                open_cells.add(there)
    if goal not in settled:
        return Search(tuple(looked), (), 0.0)
    route = [goal]
    while route[-1] != setup.start:
        route.append(came[route[-1]])
    return Search(tuple(looked), tuple(reversed(route)), time[goal])


def _trip(setup: Setup) -> Trip:
    run = search(setup)
    return Trip(len(run.looked), run.time_s, BLOCK_M / 1000 * max(0, len(run.route) - 1))


def figures(setup: Setup) -> Figures:
    trips = {method: _trip(replace(setup, method=method)) for method in METHODS}
    # With every street as slow as the others the quickest way is the shortest.
    shortest = _trip(replace(setup, method="aimed", fast_kmh=SLOW_KMH)).length_km
    return Figures(trips["even"].length_km > 0, trips, shortest, setup.fast_kmh / SLOW_KMH)


def average_percent(method: Method, fast_kmh: float) -> float:
    """The share of all crossings a search looks at, %, averaged over ``TRIPS`` trips strewn over the plan with its river."""
    cells = COLUMNS * ROWS
    looked = 0
    for k in range(TRIPS):
        start = 97 * k % cells
        goal = (start + 1 + 151 * k % (cells - 1)) % cells
        looked += len(search(Setup(start, goal, fast_kmh, True, method)).looked)
    return 100 * looked / (TRIPS * cells)
