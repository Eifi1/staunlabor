"""The opponent who never loses, checked: every game of noughts and crosses counted, those the first player wins, and the
positions that differ, against published counts; the answers to a cross on an edge that hold the draw; and, on a board
with three empty squares, a tree small enough to walk by hand, with a branch cut in two places and a page that errs.

The page runs the browser port (``simulate/tictactoe.ts``), held to this engine by ``simulate/cases``. The expected values are
the sources' or worked by hand here.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import minimax as engine

_COMPLEXITY = "https://en.wikipedia.org/wiki/Game_complexity"
_GAMES = Source(
    cite="Wikipedia, “Game complexity”, §Example: tic-tac-toe (noughts and crosses)",
    url=_COMPLEXITY,
    quote="However, games may take less than 9 moves to resolve, and an exact enumeration gives 255,168 possible games.",
)
_FIRST = Source(
    cite="OEIS, A061527, “Number of complete games of n X n tic-tac-toe won by X”, third term",
    url="https://oeis.org/A061527",
    quote="1,24,131184,3225291101568,1785076390861215319123200",
)
_POSITIONS = Source(
    cite="Wikipedia, “Game complexity”, §Example: tic-tac-toe (noughts and crosses)",
    url=_COMPLEXITY,
    quote="A more careful count, removing these illegal positions, gives 5,478.",
)
_EDGE = Source(
    cite="Wikipedia, “Tic-tac-toe”, §Strategy",
    url="https://en.wikipedia.org/wiki/Tic-tac-toe",
    quote="An edge opening must be answered either with a center mark, a corner mark next to the X, or an edge mark opposite "
    "the X. Any other responses will allow X to force the win.",
)
_CUT = Source(
    cite="Wikipedia, “Alpha–beta pruning”, opening section",
    url="https://en.wikipedia.org/wiki/Alpha%E2%80%93beta_pruning",
    quote="It stops evaluating a move when at least one possibility has been found that proves the move to be worse than a "
    "previously examined move. Such moves need not be evaluated further.",
)
_BLOCK = Source(
    cite="Wikipedia, “Tic-tac-toe”, §Strategy",
    url="https://en.wikipedia.org/wiki/Tic-tac-toe",
    quote="Block: If the opponent has two in a row, the player must play the third themselves to block the opponent.",
)

_EDGE_BOARD = ".x......."
#: The trick's board: the noughts have two in the top row, the cross moves, squares 2, 4 and 6 are empty.
_THREE_LEFT = "o.o.x.xox"
_HALF = engine.Start(_THREE_LEFT, "x", 0.5)


def _setting(board: str, mistakes: float = 0.0) -> dict[str, float | str]:
    return {"board": board, "mistakes": mistakes}


def _drawn_answers() -> float:
    """The nought's answers to the cross on the upper edge that are worth a draw."""
    free = [k for k in range(engine.SQUARES) if _EDGE_BOARD[k] == "."]
    return float(sum(engine.value(engine.after(_EDGE_BOARD, k)) == 0 for k in free))


CASES: tuple[Case, ...] = (
    Case(
        key="games",
        unit="",
        expected=lambda: 255_168.0,
        measured=lambda: float(engine.figures(engine.EMPTY).games),
        tolerance=0.0,
        sources=(_GAMES,),
        setting=_setting(engine.EMPTY),
    ),
    Case(
        key="first",
        unit="",
        expected=lambda: 131_184.0,
        measured=lambda: float(engine.figures(engine.EMPTY).cross),
        tolerance=0.0,
        sources=(_FIRST,),
        setting=_setting(engine.EMPTY),
    ),
    Case(
        key="positions",
        unit="",
        expected=lambda: 5478.0,
        measured=lambda: float(engine.figures(engine.EMPTY).different),
        tolerance=0.0,
        sources=(_POSITIONS,),
        setting=_setting(engine.EMPTY),
    ),
    Case(
        key="edge",
        unit="",
        # The centre, the two corners beside the cross, the edge across.
        expected=lambda: 1.0 + 2.0 + 1.0,
        measured=_drawn_answers,
        tolerance=0.0,
        sources=(_EDGE,),
        setting=_setting(_EDGE_BOARD),
    ),
    Case(
        key="cut",
        unit="",
        # The board, its three moves, their six answers; four of these leave one square more to fill: 14. Each of the
        # two moves that do not block loses at the first answer, so the second one and what follows it are left out.
        expected=lambda: (1.0 + 3 + 6 + 4) - 2 * (1 + 1),
        measured=lambda: float(engine.figures(_THREE_LEFT).pruned),
        tolerance=0.0,
        sources=(_CUT,),
        setting=_setting(_THREE_LEFT),
        derived=True,
    ),
    Case(
        key="guess",
        unit="%",
        # Two of three guesses do not block. The page then wins, but for the half of its moves drawn by lot, of which
        # half again miss.
        expected=lambda: 100.0 * 2 / 3 * (1 - 0.5 * 0.5),
        measured=lambda: 100.0 * engine.chances(_HALF)[2],
        tolerance=1e-9,
        sources=(_BLOCK,),
        setting=_setting(_THREE_LEFT, 0.5),
        derived=True,
    ),
)
