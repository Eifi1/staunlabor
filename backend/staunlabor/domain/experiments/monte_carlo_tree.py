"""The computer that plays by dice (the page ``randomplayer``): four in a row on seven columns and six rows, played by a page that
knows the rules and nothing else. Before each move it plays the game to its end many times, every move drawn by lot, and
takes the column these games speak for.

**Two ways to share the games out** (:func:`search`). *Even*: every open column gets the same number of games, and the one with
the best share of wins is taken (Wikipedia, "Monte Carlo tree search", §Pure Monte Carlo game search). *Tree*: the games
grow a tree of the positions they began with. From the position on the board a game goes down to the move with the greatest

    w/n + c·√(ln N / n),   c = √2,

``w`` of the ``n`` games through it won by the one who makes it, ``N`` those through the position before; it adds one new
position, is played to its end by lot, and its result is counted on every position it came through, each time for the one
who moved there (UCT, Kocsis and Szepesvári 2006, as Wikipedia gives it). A draw counts a half. The column with the most
games is taken. A tie is broken by lot.

**What even dice cannot see** (:func:`endless`, :data:`TRAP`). Even games reckon with an opponent who draws his moves by lot.
With few squares left the share they would tend to can be counted out exactly: in the trap it is highest for a column that
loses at once to the right answer, so more games only make the page surer of the wrong move. :data:`RIGHT` counts how
often a hundred searches found the right column, by both ways.

**How sure a share is** (:func:`scatter`): the binomial's ``√(p(1 − p)/n)``, for the even way alone; the games of the tree
are not drawn alike.

**What it leaves out.** Any knowledge of the game (winning at once, blocking), playouts that are more than a lot, a tree kept
from one move to the next, and the neural networks that took the place of the lots in AlphaZero.

The lots are Mulberry32's, the site's generator. A game is the string of its columns, "1" to "7". Pure functions over
numbers and strings, the standard library only.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from functools import cache

COLUMNS = 7
ROWS = 6
#: A column's bits: its squares from below, and one that stays empty, so no line runs over the top.
_STRIDE = ROWS + 1
#: Upwards, to the side, and the two diagonals, in bits.
_WAYS_ON = (1, _STRIDE, _STRIDE - 1, _STRIDE + 1)

WAYS = ("even", "tree")
SIDES = ("first", "second")
#: How many games a move may cost.
FEWEST_GAMES = 10
MOST_GAMES = 10_000
#: The exploration parameter: "theoretically equal to √2".
EXPLORE = math.sqrt(2)
#: The most empty squares :func:`endless` counts out.
MOST_EMPTY = 10

#: Ten squares are left, the first player moves: column 4 has the best share and loses at once, column 6 wins.
TRAP = "77776765663373336242422321211111"
#: The games a search has in the trick's chart, and how many of a hundred searches (seeds 1 to 100) took column 6.
BUDGETS = (10, 30, 100, 300, 1000)
RIGHT = {"even": (17, 14, 4, 0, 0), "tree": (14, 46, 100, 100, 100)}

#: The stones of the one to move, and of the other.
Position = tuple[int, int]
START: Position = (0, 0)


@dataclass(frozen=True)
class Setup:
    """A position and how the page thinks about it: the game so far, which side the reader has, how many games a move costs, how
    they are shared out, and the seed of the lots."""

    moves: str = ""
    you: str = "first"
    way: str = "tree"
    games: int = 1000
    seed: int = 1

    def __post_init__(self) -> None:
        if self.way not in WAYS:
            raise ValueError("the games are shared out evenly or along a tree")
        if self.you not in SIDES:
            raise ValueError("the reader has the first or the second move")
        if not (isinstance(self.games, int) and FEWEST_GAMES <= self.games <= MOST_GAMES):
            raise ValueError("a move costs 10 to 10000 games")
        if not (isinstance(self.seed, int) and 0 <= self.seed <= 0xFFFFFFFF):
            raise ValueError("the seed is a whole number of 32 bits")
        board(self.moves)


@dataclass(frozen=True)
class Column:
    """What the lots say about one open column: how many games began there, the share the one to move won (a draw a half; none
    without a game), and how far the share scatters, for even games."""

    column: int
    games: int
    share: float | None
    scatter: float | None


@dataclass(frozen=True)
class Search:
    """The open columns from left to right, the one taken, and how many moves deep the tree is (even games: one)."""

    columns: tuple[Column, ...]
    chosen: int
    deepest: int


def won(stones: int) -> bool:
    """Whether four of these stones stand in a line."""
    for way in _WAYS_ON:
        pairs = stones & (stones >> way)
        if pairs & (pairs >> 2 * way):
            return True
    return False


def open_columns(at: Position) -> list[int]:
    """The columns, from 0, whose uppermost square is empty."""
    filled = at[0] | at[1]
    return [column for column in range(COLUMNS) if not filled >> (column * _STRIDE + ROWS - 1) & 1]


def drop(at: Position, column: int) -> Position:
    """The position once the one to move has dropped a stone: the other is to move."""
    mine, theirs = at
    # Adding the column's lowest bit carries over its stones to the first empty square.
    square = ((mine | theirs) + (1 << column * _STRIDE)) & (0b111111 << column * _STRIDE)
    return theirs, mine | (square & ~(mine | theirs))


def is_over(at: Position) -> bool:
    """Four in a line, or no square left."""
    return won(at[1]) or not open_columns(at)


def board(moves: str) -> Position:
    """The position these moves lead to."""
    at = START
    for move in moves:
        if move not in "1234567" or int(move) - 1 not in open_columns(at):
            raise ValueError("a move names an open column, 1 to 7")
        if won(at[1]):
            raise ValueError("the game ends with the first four in a line")
        at = drop(at, int(move) - 1)
    return at


def _mulberry(seed: int) -> Callable[[], float]:
    """The site's generator, mulberry32: numbers from 0 to below 1."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return (t ^ (t >> 14)) / 4294967296

    return draw


def _play_out(at: Position, draw: Callable[[], float]) -> tuple[list[int], float]:
    """The game played to its end by lot: the columns, and what it brings the one who is to move at ``at``."""
    columns: list[int] = []
    while not won(at[1]):
        free = open_columns(at)
        if not free:
            return columns, 0.5
        columns.append(free[int(draw() * len(free))])
        at = drop(at, columns[-1])
    # The one who moved last has won: the one to move at the start, if the number of moves is odd.
    return columns, float(len(columns) % 2)


def playout(moves: str, seed: int) -> str:
    """One game by lot from where ``moves`` lead: its columns up to the end."""
    columns, _ = _play_out(board(moves), _mulberry(seed))
    return "".join(str(column + 1) for column in columns)


def upper(share: float, games: int, all_games: int) -> float:
    """What a move is taken for on the way down the tree: its share of wins and a bonus for having been tried seldom."""
    return share + EXPLORE * math.sqrt(math.log(all_games) / games)


def scatter(share: float, games: int) -> float:
    """How far a share of so many games strays from the true one, as a standard deviation."""
    return math.sqrt(share * (1 - share) / games)


class _Node:
    """A position in the tree: the games through it, and what they brought the one who moved here."""

    __slots__ = ("at", "children", "free", "games", "over", "wins")

    def __init__(self, at: Position) -> None:
        self.at = at
        self.over = is_over(at)
        self.free = [] if self.over else open_columns(at)
        self.children: list[_Node | None] = [None] * len(self.free)
        self.games = 0
        self.wins = 0.0


def _descend(root: _Node, draw: Callable[[], float]) -> list[_Node]:
    """From the root by the greatest upper value to the first position with an untried move, which is added."""
    path = [root]
    node = root
    while not node.over:
        untried = [k for k, child in enumerate(node.children) if child is None]
        if untried:
            k = untried[int(draw() * len(untried))]
            node.children[k] = _Node(drop(node.at, node.free[k]))
            path.append(node.children[k])
            return path
        node = max(node.children, key=lambda child: upper(child.wins / child.games, child.games, node.games))
        path.append(node)
    return path


def _by_lot(values: Sequence[float], draw: Callable[[], float]) -> int:
    """The place of the greatest value; among equals by lot."""
    best = [k for k, value in enumerate(values) if value == max(values)]
    return best[int(draw() * len(best))]


def _even(root: _Node, games: int, draw: Callable[[], float]) -> int:
    """The same number of games for every column, one after the other (the first ones get what is left over)."""
    root.children = [_Node(drop(root.at, column)) for column in root.free]
    for game in range(games):
        node = root.children[game % len(root.children)]
        node.games += 1
        node.wins += 1 - _play_out(node.at, draw)[1]
    return 1


def _tree(root: _Node, games: int, draw: Callable[[], float]) -> int:
    """Every game goes down the tree, adds a position and is counted on its way back; gives the longest way down."""
    deepest = 0
    for _ in range(games):
        path = _descend(root, draw)
        deepest = max(deepest, len(path) - 1)
        # What the game brings the one who moved to the last position, and in turn the other.
        brings = 1 - _play_out(path[-1].at, draw)[1]
        for node in reversed(path):
            node.games += 1
            node.wins += brings
            brings = 1 - brings
    return deepest


def search(s: Setup) -> Search:
    """What the page finds out about a position by lot, and the column it takes. The search with fewer games is the start of the one
    with more, lot for lot."""
    root = _Node(board(s.moves))
    if root.over:
        raise ValueError("the game is over")
    draw = _mulberry(s.seed)
    even = s.way == "even"
    deepest = (_even if even else _tree)(root, s.games, draw)
    columns = []
    for column, node in zip(root.free, root.children, strict=True):
        games = node.games if node else 0
        share = node.wins / games if node and games else None
        spread = scatter(share, games) if even and share is not None else None
        columns.append(Column(column + 1, games, share, spread))
    says = [(-1.0 if c.share is None else c.share) if even else float(c.games) for c in columns]
    return Search(tuple(columns), columns[_by_lot(says, draw)].column, deepest)


@cache
def _chance(at: Position) -> float:
    """What the one to move wins on average if both draw every move by lot."""
    if won(at[1]):
        return 0.0
    free = open_columns(at)
    if not free:
        return 0.5
    return sum(1 - _chance(drop(at, column)) for column in free) / len(free)


def endless(moves: str) -> tuple[Column, ...]:
    """The shares even games would tend to without end, counted out over every game that is left."""
    at = board(moves)
    if is_over(at) or COLUMNS * ROWS - len(moves) > MOST_EMPTY:
        raise ValueError("at most ten squares are left, and the game is not over")
    return tuple(Column(column + 1, 0, 1 - _chance(drop(at, column)), None) for column in open_columns(at))
