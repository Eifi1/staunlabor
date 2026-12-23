"""Eight queens at peace, checked: the 4,426,165,368 ways to put them down; the 92
solutions from their twelve families; the whole search on a board of four rows, by
hand; the 2057 boards the search comes through and the 15,720 squares it tests; and
the 876 tests to the first solution, which Wirth's book counts.

The task's references were written from memory, and one figure had aged: 27 rows are
no longer the largest board counted. The On-Line Encyclopedia of Integer Sequences
gives 30 (read on 2026-12-23), so the page tells of 27 without calling it the record.
That Gauss solved the puzzle is a story; Bowtell and Keevash (arXiv:2109.08083), after
Campbell 1977, have him find 72 of the 92.

The page runs the browser port (``simulate/queens.ts``), held to this engine by
``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import eight_queens as engine

_WIKIPEDIA = "https://en.wikipedia.org/wiki/Eight_queens_puzzle"
_PLACEMENTS = Source(
    cite="Wikipedia, “Eight queens puzzle”, §Constructing and counting solutions when n = 8",
    url=_WIKIPEDIA,
    quote="there are 4,426,165,368 possible arrangements of eight queens on an 8×8 board, but only 92 solutions.",
)
_FAMILIES = Source(
    cite="Wikipedia, “Eight queens puzzle”, §Constructing and counting solutions when n = 8",
    url=_WIKIPEDIA,
    quote="Thus, the total number of distinct solutions is 11×8 + 1×4 = 92.",
)
_NODES = Source(
    cite="OEIS A319283, “Number of nodes of the backtrack tree for the n queens problem” (n = 0, 1, 2, …)",
    url="https://oeis.org/A319283",
    quote="1,2,3,6,17,54,153,552,2057,8394,35539,166926,856189",
)
_PROFILE = Source(
    cite="OEIS A319235, “The profile of the backtrack tree for the eight queens problem”",
    url="https://oeis.org/A319235",
    quote="1,8,42,140,344,568,550,312,92",
)
_TESTED = Source(
    cite="Wikipedia (deutsch), „Damenproblem“, Rekursives Backtracking",
    url="https://de.wikipedia.org/wiki/Damenproblem",
    quote="Insgesamt werden für das 8 × 8-Brett nur 15.720 Stellungen überprüft.",
)
_WIRTH = Source(
    cite="N. Wirth, Algorithms and Data Structures, Oberon version, §3.5 with Table 3.2 (first row: 0 4 7 5 2 6 1 3, 876)",
    url="https://people.inf.ethz.ch/wirth/AD.pdf",
    quote="The 12 solutions generated first are listed in Table 3.2. The numbers n to the right indicate the "
    "frequency of execution of the test for safe fields.",
)


def _setting(n: int, until: str) -> dict[str, float | str]:
    return {"n": float(n), "until": until}


def _end(n: int) -> engine.Search:
    return engine.to_the_end(engine.Search(n))


def _choose_eight_of_64() -> float:
    ways = 1.0
    for k in range(8):
        ways = ways * (64 - k) / (k + 1)
    return ways


CASES: tuple[Case, ...] = (
    Case(
        key="ways",
        unit="",
        expected=_choose_eight_of_64,
        measured=lambda: float(engine.placements(8).anywhere),
        tolerance=0.0,
        sources=(_PLACEMENTS,),
        setting=_setting(8, "empty"),
    ),
    Case(
        key="families",
        unit="",
        expected=lambda: 11.0 * 8 + 1 * 4,
        measured=lambda: float(sum(len(engine.turned(queens)) for queens in engine.forms(8))),
        tolerance=0.0,
        sources=(_FAMILIES,),
        setting=_setting(8, "end"),
    ),
    Case(
        key="four",
        unit="",
        expected=lambda: 1.0 + 4 + 6 + 4 + 2,
        measured=lambda: float(_end(4).boards),
        tolerance=0.0,
        sources=(_NODES,),
        setting=_setting(4, "end"),
    ),
    Case(
        key="nodes",
        unit="",
        expected=lambda: 1.0 + 8 + 42 + 140 + 344 + 568 + 550 + 312 + 92,
        measured=lambda: float(_end(8).boards),
        tolerance=0.0,
        sources=(_PROFILE,),
        setting=_setting(8, "end"),
    ),
    Case(
        key="tests",
        unit="",
        expected=lambda: 8.0 * (2057 - 92),
        measured=lambda: float(_end(8).tests),
        tolerance=0.0,
        sources=(_TESTED, _PROFILE),
        setting=_setting(8, "end"),
        derived=True,
    ),
    Case(
        key="first",
        unit="",
        expected=lambda: 876.0,
        measured=lambda: float(engine.next_solution(engine.Search(8)).tests),
        tolerance=0.0,
        sources=(_WIRTH,),
        setting=_setting(8, "first"),
    ),
)
