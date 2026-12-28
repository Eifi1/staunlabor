"""Seventeen numbers are enough, checked: the 20 cells one cell sees, the number of fillings left in P. Norvig's second puzzle and the 25
digits his program tries there, his first puzzle solved without a guess, the first row of the puzzle Wikipedia shows against backtracking, and
G. McGuire's theorem on the 17 puzzles of 16 clues that are left when one clue of a puzzle with 17 is taken away.

All six expected values stand in the sources; none is derived. The theorem itself is not checked here: it took its authors a search through
every completed grid. What is checked is that the engine's count of solutions agrees with it on 17 puzzles, none of which may have exactly one.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sudoku_search as engine

_URL_NORVIG = "https://norvig.com/sudoku.html"
_CITE_NORVIG = "P. Norvig, “Solving Every Sudoku Puzzle”"
_URL_WIKI = "https://en.wikipedia.org/wiki/Sudoku_solving_algorithms"

_PEERS = Source(
    cite=f"{_CITE_NORVIG}, §Sudoku Notation and Preliminary Notions",
    url=_URL_NORVIG,
    quote="Every square has exactly 3 units and 20 peers.",
)
_RULE = Source(
    cite="Wikipedia, “Sudoku solving algorithms”, introduction",
    url=_URL_WIKI,
    quote="Each cell may contain a number from one to nine, and each number can only occur once in each row, column, and box.",
)
_FILLINGS = Source(
    cite=f"{_CITE_NORVIG}, §Search",
    url=_URL_NORVIG,
    quote="Consider that in the grid2 above, A2 has 4 possibilities (1679) and A3 has 5 possibilities (12679); together that's 20, and if we "
    "keep multiplying, we get 4.62838344192 × 10³⁸ possibilities for the whole puzzle.",
)
_GUESSES = Source(
    cite=f"{_CITE_NORVIG}, §Search",
    url=_URL_NORVIG,
    quote="In fact, it turns out that to solve this particular puzzle we need to look at only 25 possibilities and we only have to explicitly "
    "search through 9 of the 61 unfilled squares; constraint propagation does the rest.",
)
_EASY = Source(
    cite=f"{_CITE_NORVIG}, §Constraint Propagation",
    url=_URL_NORVIG,
    quote="In this case, the puzzle was completely solved by rote application of strategies (1) and (2)!",
)
_TRAP = Source(
    cite="Wikipedia, “Sudoku solving algorithms”, §Backtracking",
    url=_URL_WIKI,
    quote="Assuming the solver works from top to bottom (as in the animation), a puzzle with few clues (17), no clues in the top row, and has "
    'a solution "987654321" for the first row, would work in opposition to the algorithm.',
)
_SIXTEEN = Source(
    cite="G. McGuire, B. Tugemann, G. Civario, “There is no 16-Clue Sudoku: Solving the Sudoku Minimum Number of Clues Problem via Hitting Set "
    "Enumeration”, abstract; Experimental Mathematics 23, 190 (2014)",
    url="https://arxiv.org/abs/1201.0749",
    quote="We have performed an exhaustive computer search for 16-clue sudoku puzzles, and did not find any, thus proving that the answer is "
    "indeed 17.",
)

_HARD = engine.PUZZLES["hard"]


def _solved(puzzle: str) -> engine.Search:
    return engine.leap(engine.new_search(engine.Setup(engine.PUZZLES[puzzle], "think")))


def _without(clue: int) -> str:
    """The hard puzzle without its clue at this cell."""
    return f"{_HARD[:clue]}.{_HARD[clue + 1 :]}"


def _proper_of_sixteen() -> float:
    counts = [engine.solutions(_without(cell)) for cell in range(engine.CELLS) if _HARD[cell] != "."]
    return float(sum(count.found == 1 for count in counts))


CASES: tuple[Case, ...] = (
    Case(
        key="peers",
        unit="",
        expected=lambda: 20.0,
        measured=lambda: sum(len(peers) for peers in engine.PEERS) / engine.CELLS,
        tolerance=1e-12,
        sources=(_PEERS, _RULE),
        setting={"clues": _HARD, "way": "think", "until": "start", "cell": 40},
    ),
    Case(
        key="fillings",
        unit="",
        expected=lambda: 4.62838344192e38,
        measured=lambda: engine.fillings(_HARD),
        tolerance=1e-11,
        sources=(_FILLINGS,),
        setting={"clues": _HARD, "way": "think", "until": "start"},
    ),
    Case(
        key="guesses",
        unit="",
        expected=lambda: 25.0,
        measured=lambda: float(_solved("hard").tries),
        tolerance=1e-12,
        sources=(_GUESSES,),
        setting={"clues": _HARD, "way": "think", "until": "end"},
    ),
    Case(
        key="easy",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: float(_solved("easy").tries),
        tolerance=1e-12,
        sources=(_EASY,),
        setting={"clues": engine.PUZZLES["easy"], "way": "think", "until": "end"},
    ),
    Case(
        key="trap",
        unit="",
        expected=lambda: 987_654_321.0,
        measured=lambda: float("".join(map(str, _solved("trap").grid[:9]))),
        tolerance=1e-12,
        sources=(_TRAP,),
        setting={"clues": engine.PUZZLES["trap"], "way": "think", "until": "end"},
    ),
    Case(
        key="sixteen",
        unit="",
        expected=lambda: 0.0,
        measured=_proper_of_sixteen,
        tolerance=1e-12,
        sources=(_SIXTEEN,),
        setting={"clues": _without(0), "way": "think", "until": "start"},
    ),
)
