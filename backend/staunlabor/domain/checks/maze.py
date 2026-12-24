"""A hand on the wall, checked: how many mazes of four by four cells there are, against
Kirchhoff's determinant and the list of whole numbers that names mazes; one round with the
hand through a maze without islands, every passage once each way as Tarry has it; the
counter after a round about an island, against the outer angles of a polygon; the
drunkard's mean out and back against the commute time formula; the share of dead ends
among mazes of equal chances against the boundless grid's; and the only way through a
maze without loops against filling up its dead ends.

The task's references were written from memory. Abelson and diSessa's book, in which the
encyclopaedia finds Pledge's way, was not read: the way is taken from the encyclopaedia and
from W. D. Pullen's page, which both spell it out.

The page runs the browser port (``simulate/maze.ts``), held to this engine by
``engine-cases.json``. The expected values are worked by hand here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import maze_solving as engine

_SOLVING = "https://en.wikipedia.org/wiki/Maze-solving_algorithm"

_COUNT = Source(
    cite="OEIS A007341, “Number of spanning trees in n X n grid” (n = 1, 2, …)",
    url="https://oeis.org/A007341",
    quote="1, 4, 192, 100352, 557568000, … a(n) is the number of perfect mazes made from a grid of n X n cells.",
)
_KIRCHHOFF = Source(
    cite="Wikipedia, “Kirchhoff's theorem”",
    url="https://en.wikipedia.org/wiki/Kirchhoff%27s_theorem",
    quote="Kirchhoff's theorem states that the number of spanning trees of the graph is equal to any cofactor of "
    "the graph's Laplacian matrix.",
)
_TARRY = Source(
    cite="G. Tarry, “Le problème des labyrinthes”, Nouvelles Annales de Mathématiques, ser. 3, 14 (1895), 187–190, "
    "translated by M. Behrend",
    url="https://www.cantab.net/users/michael.behrend/repubs/maze_maths/pages/tarry_lab_en.html",
    quote="Any labyrinth can be traversed in a single movement, passing twice in opposite directions over each of its "
    "alleys, without any need to know the plan of it.",
)
_HAND = Source(
    cite="Wikipedia, “Maze-solving algorithm”, §Hand-on-wall rule",
    url=_SOLVING,
    quote="otherwise, the algorithm will return to the entrance having traversed every corridor next to that connected "
    "section of walls at least once.",
)
_ANGLES = Source(
    cite="Wikipedia, “Total curvature”",
    url="https://en.wikipedia.org/wiki/Total_curvature",
    quote="the exterior angles of a triangle, or more generally any simple polygon, add up to 360° = 2π radians, "
    "corresponding to a turning number of 1.",
)
_COMMUTE = Source(
    cite="J. Sylvester, “Random walk hitting times and effective resistance in sparsely connected Erdős–Rényi random "
    "graphs” (2016), arXiv:1612.00731, eq. (1.9)",
    url="https://arxiv.org/abs/1612.00731",
    quote="The commute time κ(i, j) is symmetric and related to hitting times and effective resistances by the commute "
    "time formula κ(i, j) := h(i, j) + h(j, i) = 2m · R(i, j).",
)
_LEAVES = Source(
    cite="J. Hladký, A. Nachmias, T. Tran, “The local limit of the uniform spanning tree on dense graphs” (2017), "
    "arXiv:1711.09788, §5",
    url="https://arxiv.org/abs/1711.09788",
    quote="the proportion of leaves in a uniform spanning tree on an n × n torus is asymptotically almost surely "
    "(1 − 2/π) · 8/π² + o(1) ≈ 0.294",
)
_PULLEN = Source(
    cite="W. D. Pullen, “Think Labyrinth: Maze Algorithms”, table of the creation algorithms",
    url="https://www.astrolog.org/labyrnth/algrithm.htm",
    quote="Dead End: This is the approximate percentage of cells that are dead ends in a Maze created with this "
    "algorithm, when applied to an orthogonal 2D Maze. … Wilson's Algorithm 29",
)
_FILLING = Source(
    cite="Wikipedia, “Maze-solving algorithm”, §Dead-end filling",
    url=_SOLVING,
    quote="Thus if dead-end filling is done on a perfect maze (maze with no loops), then only the solution will remain.",
)


def _spanning_trees(side: int) -> float:
    """Kirchhoff by hand: the grid's Laplacian without its last row and column, eliminated in whole
    numbers (Bareiss), so that the determinant is exact."""
    n = side * side
    rows = [[0] * n for _ in range(n)]
    for cell in range(n):
        for on, there in ((cell + 1, (cell + 1) % side > 0), (cell + side, cell + side < n)):
            if there:
                rows[cell][cell] += 1
                rows[on][on] += 1
                rows[cell][on] = rows[on][cell] = -1
    size, last = n - 1, 1
    for k in range(size - 1):
        for i in range(k + 1, size):
            for j in range(k + 1, size):
                rows[i][j] = (rows[i][j] * rows[k][k] - rows[i][k] * rows[k][j]) // last
        last = rows[k][k]
    return float(rows[size - 1][size - 1])


def _plan(side: int = 14, islands: int = 0, kind: engine.Kind = "long") -> engine.Plan:
    return engine.Plan("out", kind, side, islands, engine.EXHIBIT_SEED)


def _filled(plan: engine.Plan) -> float:
    """The passages left once every dead end but the start and the goal is filled up, one cell at a time."""
    m = engine.maze(plan)
    kept = set(engine.ends(m, plan.way))
    step = {1: -m.side, 2: 1, 4: m.side, 8: -1}
    beside = {c: {c + step[bit] for bit in step if bits & bit} for c, bits in enumerate(m.open)}
    while blind := [c for c, on in beside.items() if len(on) == 1 and c not in kept]:
        for cell in blind:
            for on in beside.pop(cell):
                beside[on].discard(cell)
    return float(len(beside) - 1)


def _setting(plan: engine.Plan, method: engine.Method) -> dict[str, float | str]:
    return {
        "way": plan.way,
        "kind": plan.kind,
        "side": float(plan.side),
        "islands": float(plan.islands),
        "seed": float(plan.seed),
        "method": method,
    }


_SMALL = _plan(8)

CASES: tuple[Case, ...] = (
    Case(
        key="count",
        unit="",
        # The determinant of fifteen rows: 100,352.
        expected=lambda: _spanning_trees(4),
        measured=lambda: float(engine.mazes_of(4) or 0),
        # A count.
        tolerance=0.0,
        sources=(_COUNT, _KIRCHHOFF),
        setting=_setting(_plan(4), "water"),
    ),
    Case(
        key="round",
        unit="",
        # 196 cells hang together by 195 passages, each walked there and back: 390 steps.
        expected=lambda: 2.0 * (14 * 14 - 1),
        measured=lambda: float(engine.facts(_plan()).lap_steps),
        tolerance=0.0,
        sources=(_TARRY, _HAND),
        setting=_setting(_plan(), "hand"),
        derived=True,
    ),
    Case(
        key="turns",
        unit="",
        # Once round with the island at the right: 360° to the right, in quarters, right counted down.
        expected=lambda: -360.0 / 90,
        measured=lambda: float(engine.facts(_plan(islands=6)).lap_turns),
        tolerance=0.0,
        sources=(_ANGLES,),
        setting=_setting(_plan(islands=6), "hand"),
        derived=True,
    ),
    Case(
        key="drunk",
        unit="",
        # In a maze without loops the resistance is the number of passages of the only way: 2 · 63 · d.
        expected=lambda: 2.0 * 63 * _filled(_SMALL),
        measured=lambda: engine.facts(_SMALL).drunk_back or 0.0,
        tolerance=0.0,
        sources=(_COMMUTE,),
        setting=_setting(_SMALL, "drunk"),
        derived=True,
    ),
    Case(
        key="dead_ends",
        unit="",
        expected=lambda: 8 / math.pi**2 * (1 - 2 / math.pi),
        measured=lambda: engine.dead_end_share(_plan(20, kind="even")),
        # Fifty mazes of 400 cells scatter by about 1 %, and at their edge the share is another one.
        tolerance=0.03,
        sources=(_LEAVES, _PULLEN),
        setting=_setting(_plan(20, kind="even"), "water"),
    ),
    Case(
        key="filling",
        unit="",
        # Every dead end filled up, again and again, until nothing but the way is left.
        expected=lambda: _filled(_plan()),
        measured=lambda: float(engine.facts(_plan()).shortest),
        tolerance=0.0,
        sources=(_FILLING,),
        setting=_setting(_plan(), "water"),
    ),
)
