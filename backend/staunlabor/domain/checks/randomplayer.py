"""The computer that plays by dice, checked: the value that leads down the tree against its published formula; the rules against
the published number of positions; the opening against the solved game; the trap against a search of every game that is left;
a share counted out by hand; and the scatter of a share against four hundred searches.

The page runs the browser port (``simulate/randomplayer.ts``), held to this engine by ``simulate/cases``. The expected values are
the sources' or worked out here, without the engine's search.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import monte_carlo_tree as engine

_MCTS = "https://en.wikipedia.org/wiki/Monte_Carlo_tree_search"
_UCT = Source(
    cite="Wikipedia, “Monte Carlo tree search”, §Exploration and exploitation",
    url=_MCTS,
    quote="Kocsis and Szepesvári recommend to choose in each node of the game tree the move for which the expression "
    "w_i/n_i + c √(ln N_i / n_i) has the highest value.",
)
_ROOT_TWO = Source(
    cite="Wikipedia, “Monte Carlo tree search”, §Exploration and exploitation",
    url=_MCTS,
    quote="c is the exploration parameter—theoretically equal to √2; in practice usually chosen empirically",
)
_POSITIONS = Source(
    cite="OEIS, A212693, “Number of legal 7 X 6 Connect-Four positions after n plies”",
    url="https://oeis.org/A212693",
    quote="1, 7, 49, 238, 1120, 4263, 16422, 54859, 184275",
)
_SOLVED = Source(
    cite="Wikipedia, “Connect Four”, §Mathematical solution",
    url="https://en.wikipedia.org/wiki/Connect_Four",
    quote="With perfect play, the first player can force a win, on or before the 41st move by starting in the middle column.",
)
_MINIMAX = Source(
    cite="Wikipedia, “Monte Carlo tree search”, §Advantages and disadvantages",
    url=_MCTS,
    quote="Although it has been proven that the evaluation of moves in Monte Carlo tree search converges to minimax when using "
    "UCT, the basic version of Monte Carlo tree search converges only in so called “Monte Carlo Perfect” games.",
)
_PURE = Source(
    cite="Wikipedia, “Monte Carlo tree search”, §Pure Monte Carlo game search",
    url=_MCTS,
    quote="k random games are played out to the very end, and the scores are recorded. The move leading to the best score is "
    "chosen.",
)
_BINOMIAL = Source(
    cite="Wikipedia, “Binomial proportion confidence interval”, §Wilson score interval",
    url="https://en.wikipedia.org/wiki/Binomial_proportion_confidence_interval",
    quote="The analytic formula for a binomial sample standard deviation is σ_n = √(p(1 − p)/n)",
)

#: Six squares left, three each in columns 4 and 5; the first player moves.
_SIX_LEFT = engine.TRAP + "5456"


def _setting(moves: str, way: str, games: int) -> dict[str, float | str]:
    return {"moves": moves, "way": way, "games": games}


def _positions(plies: int) -> float:
    """Every position so many moves can lead to, no game going on after four in a line."""
    reached = {engine.START}
    for _ in range(plies):
        reached = {
            engine.drop(at, column) for at in reached if not engine.won(at[1]) for column in engine.open_columns(at)
        }
    return float(len(reached))


def _worth(at: engine.Position) -> int:
    """What the position is worth to the one to move if neither errs: every game that is left is looked at."""
    if engine.won(at[1]):
        return -1
    return max((-_worth(engine.drop(at, column)) for column in engine.open_columns(at)), default=0)


def _winning_column() -> float:
    at = engine.board(engine.TRAP)
    winning = [column + 1 for column in engine.open_columns(at) if _worth(engine.drop(at, column)) == -1]
    return float(winning[0]) if len(winning) == 1 else math.nan


def _fourth(columns: tuple[engine.Column, ...]) -> float:
    return next(c.share or 0.0 for c in columns if c.column == 4)


def _spread() -> float:
    """How far column 4's share strays over four hundred searches of 100 games: 34 of them begin there."""
    shares = [
        _fourth(engine.search(engine.Setup(engine.TRAP, "second", "even", 100, seed)).columns) for seed in range(400)
    ]
    mean = sum(shares) / len(shares)
    return math.sqrt(sum((share - mean) ** 2 for share in shares) / (len(shares) - 1))


CASES: tuple[Case, ...] = (
    Case(
        key="bonus",
        unit="",
        # Six of ten games won, a hundred games through the position before.
        expected=lambda: 6 / 10 + math.sqrt(2) * math.sqrt(math.log(100) / 10),
        measured=lambda: engine.upper(0.6, 10, 100),
        tolerance=1e-9,
        sources=(_UCT, _ROOT_TWO),
        setting=_setting("", "tree", 100),
    ),
    Case(
        key="positions",
        unit="",
        expected=lambda: 184_275.0,
        measured=lambda: _positions(8),
        tolerance=0.0,
        sources=(_POSITIONS,),
        setting=_setting("", "tree", 1000),
    ),
    Case(
        key="opening",
        unit="",
        expected=lambda: 4.0,
        measured=lambda: float(engine.search(engine.Setup()).chosen),
        tolerance=0.0,
        sources=(_SOLVED,),
        setting=_setting("", "tree", 1000),
    ),
    Case(
        key="trap",
        unit="",
        expected=_winning_column,
        measured=lambda: float(engine.search(engine.Setup(engine.TRAP, "second")).chosen),
        tolerance=0.0,
        sources=(_MINIMAX,),
        setting=_setting(engine.TRAP, "tree", 1000),
        derived=True,
    ),
    Case(
        key="chance",
        unit="",
        # After column 5 the other wins with one of his two moves. If he misses it, one of two moves wins.
        expected=lambda: 1 / 2 * 1 / 2,
        measured=lambda: next(c.share or 0.0 for c in engine.endless(_SIX_LEFT) if c.column == 5),
        tolerance=1e-9,
        sources=(_PURE,),
        setting=_setting(_SIX_LEFT, "even", 10_000),
        derived=True,
    ),
    Case(
        key="scatter",
        unit="",
        expected=lambda: engine.scatter(_fourth(engine.endless(engine.TRAP)), 34),
        measured=_spread,
        # Four hundred searches give the spread to about 1/√800 = 3.5 %; three times that is allowed.
        tolerance=0.11,
        sources=(_BINOMIAL,),
        setting=_setting(engine.TRAP, "even", 100),
        derived=True,
    ),
)
