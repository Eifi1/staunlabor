"""How the satnav reckons, checked: how many crossings an evenly spreading search and an aimed one look at on a net of equal
streets, counted by hand; the detour round one closed street; the quickest route's time against another method that sorts
nothing (Bellman and Ford's); the aimed search against the plain one on changed street costs; and the half of all crossings
a search looks at on average, against the measurement on Western Europe's roads.

The task's two references, both encyclopaedia articles, hold; Dijkstra's note of 1959 and the survey of Bast and others were
read beside them. The page runs the browser port (``simulate/routefinder.ts``), held to this engine by ``simulate/cases``.
The expected values are worked by hand here.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import shortest_path as engine

_SURVEY = "https://arxiv.org/abs/1504.05140"
_BAST = "H. Bast et al., “Route Planning in Transportation Networks” (2015), arXiv:1504.05140"

_DIJKSTRA = Source(
    cite="E. W. Dijkstra, “A Note on Two Problems in Connexion with Graphs”, Numerische Mathematik 1 (1959), 269–271, "
    "Problem 2 (the copy of CWI Amsterdam)",
    url="https://ir.cwi.nl/pub/9256/9256D.pdf",
    quote="In the solution presented, the minimal paths from P to the other nodes are constructed in order of "
    "increasing length until Q is reached.",
)
_TAXICAB = Source(
    cite="Wikipedia, “Taxicab geometry”",
    url="https://en.wikipedia.org/wiki/Taxicab_geometry",
    quote="In taxicab geometry, the distance between any two points equals the length of their shortest grid path.",
)
_SPACE = Source(
    cite=f"{_BAST}, §2.2",
    url=_SURVEY,
    quote="Dijkstra’s algorithm scans all vertices with distances smaller than dist(s, t).",
)
_EXACT = Source(
    cite=f"{_BAST}, §2.2, A* Search",
    url=_SURVEY,
    quote="In particular, if π were an exact lower bound (π(u) = dist(u, t)), only vertices along shortest s–t paths "
    "would be scanned.",
)
_FORD = Source(
    cite=f"{_BAST}, §2.1",
    url=_SURVEY,
    quote="It uses no priority queue. Instead, it works in rounds, each scanning all vertices whose distance labels "
    "have improved.",
)
_REDUCED = Source(
    cite="Wikipedia, “A* search algorithm”, §Description",
    url="https://en.wikipedia.org/wiki/A*_search_algorithm",
    quote="With a consistent heuristic, A* is guaranteed to find an optimal path without processing any node more than "
    "once and A* is equivalent to running Dijkstra's algorithm with the reduced cost "
    "d'(x, y) = d(x, y) + h(y) − h(x).",
)
_ROADS = Source(
    cite=f"{_BAST}, §3.1.1",
    url=_SURVEY,
    quote="The most widely used instance has been the road network of Western Europe from PTV AG, with 18.0 million "
    "vertices and 42.5 million directed arcs.",
)
_TABLE = Source(
    cite=f"{_BAST}, Table 1, the row of Dijkstra’s algorithm: scanned vertices, time [µs]",
    url=_SURVEY,
    quote="Dijkstra [75] 0.4 – 9 326 696 2 195 080",
)

_WIDE = engine.COLUMNS
_CELLS = engine.COLUMNS * engine.ROWS
#: Five blocks to the right in the middle of the plan, every street as slow as the next, no river.
_PLAIN = engine.Setup(8 * _WIDE + 10, 8 * _WIDE + 15, 30.0, False)
_SHUT = replace(_PLAIN, closed=(engine.street(8 * _WIDE + 12, 8 * _WIDE + 13),))
_PAGE = engine.Setup()


def _street_s(here: int, there: int, fast_kmh: float) -> float:
    """The page's plan by hand: two through roads down, one across, a river with three bridges; 500 m a block."""
    (r1, c1), (r2, c2) = divmod(here, 21), divmod(there, 21)
    if {r1, r2} == {7, 8} and c1 not in (4, 11, 16):
        return math.inf
    fast = (c1 == c2 and c1 in (4, 16)) or r1 == r2 == 2
    return 3.6 * 500 / (fast_kmh if fast else 30.0)


def _in_rounds(fast_kmh: float, guess_s: float) -> float:
    """The quickest time from the page's start to its goal, s, by rounds over all streets until nothing improves; with
    ``guess_s`` for a block still to go every street costs what it brings the traveller nearer less."""

    def ahead(cell: int) -> float:
        return guess_s * (abs(cell // 21 - 4) + abs(cell % 21 - 13))

    time = [math.inf] * _CELLS
    time[13 * 21 + 6] = ahead(13 * 21 + 6)
    better = True
    while better:
        better = False
        for a in range(_CELLS):
            beside = [a + 1] if a % 21 < 20 else []
            beside += [a + 21] if a + 21 < _CELLS else []
            for b in beside:
                for here, there in ((a, b), (b, a)):
                    after = time[here] + _street_s(a, b, fast_kmh) + ahead(there) - ahead(here)
                    if after < time[there]:
                        time[there], better = after, True
    return time[4 * 21 + 13]


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "start": float(setup.start),
        "goal": float(setup.goal),
        "fast_kmh": setup.fast_kmh,
        "river": float(setup.river),
        "method": setup.method,
        "closed": float(setup.closed[0]) if setup.closed else -1.0,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="ink",
        unit="",
        # The start, 4 crossings one block off, 8 two, 12 three, 16 four, and the goal.
        expected=lambda: 1.0 + sum(4 * d for d in range(1, 5)) + 1,
        measured=lambda: float(engine.figures(_PLAIN).trips["even"].looked),
        # A count.
        tolerance=0.0,
        sources=(_SPACE, _TAXICAB),
        setting=_setting(_PLAIN),
        derived=True,
    ),
    Case(
        key="line",
        unit="",
        # Where the guess is exact only the way itself is looked at: five blocks have six crossings.
        expected=lambda: 5.0 + 1,
        measured=lambda: float(engine.figures(_PLAIN).trips["aimed"].looked),
        tolerance=0.0,
        sources=(_EXACT, _TAXICAB),
        setting=_setting(replace(_PLAIN, method="aimed")),
        derived=True,
    ),
    Case(
        key="closed",
        unit="s",
        # Round one closed street of a straight way it is two blocks more: 7 blocks of 500 m at 30 km/h.
        expected=lambda: (5 + 2) * 500 * 3.6 / 30,
        measured=lambda: engine.figures(_SHUT).trips["even"].time_s,
        tolerance=1e-12,
        sources=(_TAXICAB,),
        setting=_setting(_SHUT),
        derived=True,
    ),
    Case(
        key="rounds",
        unit="s",
        expected=lambda: _in_rounds(80.0, 0.0),
        measured=lambda: engine.figures(_PAGE).trips["even"].time_s,
        tolerance=0.0,
        sources=(_DIJKSTRA, _FORD),
        setting=_setting(_PAGE),
    ),
    Case(
        key="reduced",
        unit="s",
        # The guess: every block still to go as if at 120 km/h, 15 s.
        expected=lambda: _in_rounds(120.0, 15.0),
        measured=lambda: engine.figures(replace(_PAGE, fast_kmh=120.0)).trips["aimed"].time_s,
        tolerance=0.0,
        sources=(_REDUCED,),
        setting=_setting(replace(_PAGE, fast_kmh=120.0, method="aimed")),
    ),
    Case(
        key="europe",
        unit="%",
        expected=lambda: 100 * engine.SURVEY["even_looked"] / engine.SURVEY["crossings"],
        measured=lambda: engine.average_percent("even", 80.0),
        # Sixty trips scatter, and a small square town is not a continent.
        tolerance=0.1,
        sources=(_ROADS, _TABLE),
        setting=_setting(_PAGE),
    ),
)
