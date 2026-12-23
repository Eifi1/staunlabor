"""Seven bridges, one walk, checked: Euler's own sums for Königsberg and for his example
of fifteen bridges; the forty-four ways to draw the house from one corner; the walks over
the five-pointed star in its pentagon; the walks over the five bridges of today, and the
round trip that crosses two of the seven twice, by hand.

The task's references were written from memory. What did not hold: Euler *shows* only
that no walk exists where more than two places are odd; that one exists otherwise he
states, and Hierholzer proved it (1873). Of the seven bridges two are gone, but two more
were replaced by an elevated road, so "five of the old bridges stand" would be wrong:
five of the seven *sites* are still bridged (English Wikipedia after P. Taylor 2000).

The page runs the browser port (``simulate/bridges.ts``), held to this engine by
``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import euler_bridges as engine

_EULER_URL = "https://www.cantab.net/users/michael.behrend/repubs/maze_maths/pages/euler_en.html"
_LETTERS = Source(
    cite="L. Euler, Solutio problematis ad geometriam situs pertinentis, Commentarii 8 (1736), §14, "
    "translated by M. Behrend",
    url=_EULER_URL,
    quote="Therefore, since the result is more than 8, such a crossing cannot be made at all.",
)
_FIFTEEN = Source(
    cite="L. Euler, Solutio problematis ad geometriam situs pertinentis, Commentarii 8 (1736), §15, "
    "translated by M. Behrend",
    url=_EULER_URL,
    quote="Since this is equal to the number 16 placed at the top, it follows that the crossing can be made "
    "in the desired way, provided that the walk starts either from from region D or from E",
)
_HOUSE = Source(
    cite="T. Sillke, Counting Eulerian Circuits and Tours (1999–2004), Problem Nikolaus, Solution II",
    url="https://www.math.uni-bielefeld.de/~sillke/PUZZLES/nikolaus",
    quote="In total these are 44 possibilities. (control calculation (4+2+2)*(4+2+2) - 4*2 - 2*2 - 2*4 = 44)",
)
_NIKOLAUS = Source(
    cite="Wikipedia (deutsch), „Haus vom Nikolaus“, Mathematikbezug",
    url="https://de.wikipedia.org/wiki/Haus_vom_Nikolaus",
    quote="Wird vorausgesetzt, dass man im Knoten 1 anfängt, existieren 44 Lösungen",
)
_STAR = Source(
    cite="OEIS A135388, “Number of (directed) Eulerian circuits on the complete graph K_{2n+1}” (n = 1, 2, …)",
    url="https://oeis.org/A135388",
    quote="2,264,129976320,911520057021235200",
)
_TODAY = Source(
    cite="Wikipedia, “Seven Bridges of Königsberg”, §Present state of the bridges",
    url="https://en.wikipedia.org/wiki/Seven_Bridges_of_K%C3%B6nigsberg",
    quote="These changes leave five bridges existing at the same sites that were involved in Euler's problem. "
    "In terms of graph theory, two of the nodes now have degree 2, and the other two have degree 3. "
    "Therefore, an Eulerian path is now possible, but it must begin on one island and end on the other.",
)
_POSTMAN = Source(
    cite="Wikipedia, “Chinese postman problem”, §Undirected solution and T-joins",
    url="https://en.wikipedia.org/wiki/Chinese_postman_problem",
    quote="For any T, a smallest T-join (when it exists) necessarily consists of ½|T| paths that join the "
    "vertices of T in pairs.",
)


def _round_trip(name: str) -> float:
    net = engine.net_of(name)
    return float(len(net.bridges) + len(engine.twice(net, round_trip=True)))


CASES: tuple[Case, ...] = (
    Case(
        key="letters",
        unit="",
        expected=lambda: 3.0 + 2 + 2 + 2,
        measured=lambda: float(engine.letters(engine.net_of("old"))),
        tolerance=0.0,
        sources=(_LETTERS,),
        setting={"net": "old"},
    ),
    Case(
        key="fifteen",
        unit="",
        expected=lambda: 4.0 + 2 + 2 + 2 + 3 + 3,
        measured=lambda: float(engine.letters(engine.net_of("euler"))),
        tolerance=0.0,
        sources=(_FIFTEEN,),
        setting={"net": "euler"},
    ),
    Case(
        key="house",
        unit="",
        expected=lambda: (4.0 + 2 + 2) * (4 + 2 + 2) - 4 * 2 - 2 * 2 - 2 * 4,
        measured=lambda: float(engine.ways(engine.net_of("house"))[0]),
        tolerance=0.0,
        sources=(_HOUSE, _NIKOLAUS),
        setting={"net": "house"},
    ),
    Case(
        key="star",
        unit="",
        expected=lambda: 264.0 * 10,
        measured=lambda: float(sum(engine.ways(engine.net_of("star")))),
        tolerance=0.0,
        sources=(_STAR,),
        setting={"net": "star"},
        derived=True,
    ),
    Case(
        key="today",
        unit="",
        expected=lambda: 2.0 * 3 * 2 * 1,
        measured=lambda: float(sum(engine.ways(engine.net_of("today")))),
        tolerance=0.0,
        sources=(_TODAY,),
        setting={"net": "today"},
        derived=True,
    ),
    Case(
        key="round",
        unit="",
        expected=lambda: 7.0 + 4 / 2,
        measured=lambda: _round_trip("old"),
        tolerance=0.0,
        sources=(_POSTMAN,),
        setting={"net": "old"},
        derived=True,
    ),
)
