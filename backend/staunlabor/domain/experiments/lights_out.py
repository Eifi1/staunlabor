"""All the lights on: seven lamps in a ring and seven keys, each key switching
its own lamp and the two beside it; which keys light every lamp, and why the
order in which they are pressed does not matter.

**Two values and adding** (:func:`press`). A lamp is on or off, 1 or 0, and a
key switches its lamps: what was on goes off, what was off goes on. Switching
is adding 1 and keeping the remainder of a division by two (``1 + 1 = 0``), so
a key adds its pattern to the lamps' and the lamps after a set of presses are
``s = s₀ + A·x`` (mod 2), ``x_j`` how often key ``j`` was pressed and ``A`` the
keys' patterns side by side. Two observations of Anderson and Feil ("Turning
Lights Out with Linear Algebra", *Mathematics Magazine* 71 (1998), 300–303):
"Pushing a button twice is equivalent to not pushing it at all", and "the order
in which the buttons are pushed is immaterial" (English Wikipedia, "Lights Out
(game)", §Mathematics, says the same). So only the set of keys pressed an odd
number of times counts.

**The boards** (:class:`Board`, :func:`reach`). A *ring* of ``n`` lamps, the
museum's seven: key ``j`` switches lamps ``j − 1``, ``j`` and ``j + 1``, round
the ring (three lamps when there are three). A square *grid* of ``n × n``, as
the 5 × 5 puzzle Anderson and Feil solve: key ``(r, c)`` switches its lamp and
those above, below, left and right of it. Either way ``A`` is symmetric: key
``j`` reaches lamp ``i`` exactly when key ``i`` reaches lamp ``j``.

**Solving** (:func:`reduce`, :func:`solve`). The keys that take the lamps ``s₀``
to the goal ``g`` (all on or all off) solve ``A·x = g + s₀`` (mod 2; minus is
plus). Gauss–Jordan elimination mod 2 on ``[A | I]`` gives ``R·A = E``, ``E``
reduced, ``R`` the row operations, ``r`` the rank (Anderson and Feil: "E is of
rank 23, with two free variables" for 5 × 5). The ``d = N − r`` free columns of
``E`` give the *quiet patterns*: sets of keys that switch every lamp an even
number of times and so change nothing. A start can be solved exactly when
``R·b`` is naught in the rows past the rank, which for a symmetric ``A`` is
Anderson and Feil's Theorem 1, ``b`` "perpendicular" to every quiet pattern;
one solution is ``R·b`` with the free keys unpressed, and adding any of the
``2^d`` combinations of quiet patterns gives all of them (their Theorem 2: "the
four winning strategies"). Of the ``2^N`` starts ``2^r`` can be solved, a share
``2^(−d)`` ("only one-fourth of them are winnable" for 5 × 5); every start can
be solved, in one way, when ``d = 0`` ("every configuration is winnable and the
solution unique"). The page names the fewest presses: every combination is
tried, at most ``2^8`` of them (9 × 9), the first with the fewest kept.

**The ring** (Sitaraman, "Symmetrizing elements of the kernel to characterize
the solvability of the σ+ Lights Out puzzle on various geometrical
arrangements", *Minnesota Journal of Undergraduate Mathematics* 2 (2016),
Lemma 3.4): "the ring is completely solvable iff n ≢ 0 (mod 3)"; otherwise its
quiet patterns are "1, 1, 0, 1, 1, 0, …" and its turns, ``d = 2``, a quarter of
the starts. Seven lamps: all 128 starts, each in one way. Pressing every key of
a ring switches every lamp three times, all of them, so a start's keys to all
off are the keys it does not press to all on (derived).

**The grid** (Anderson and Feil's table of ``dim Null(A_n)``; OEIS A159257):
``d`` = 0, 0, 4, 2, 0, 0, 0, 8 from 2 × 2 to 9 × 9. All on to all off takes at
fewest 4, 5, 4, 15, 28, 33, 40 and 25 presses (OEIS A075464, "the minimum number
of nontrivial switch flippings needed to solve the all-ones lights out problem
on an n X n square"; Jaap's Puzzle Page: "no position that needs more than 15
button presses" on 5 × 5). From all off, all on can always be reached
(Wikipedia: "if the action matrix is symmetric then its diagonal is always
solvable", after Minevich 2012; Sutner), so a start that reaches one goal
reaches the other.

**The starts** (:func:`deal`). Each lamp on or off with even chances, from
Mulberry32 (written again here) and a seed: every one of the ``2^N`` starts
equally likely, so on 5 × 5 about one in four can be solved.

**Bounds and cost.** A ring of 3 to 30 lamps, a grid of 2 × 2 to 9 × 9. The
dearest board, 9 × 9: the elimination of 81 rows of 162 bits (81 pivots, each
added to at most 80 rows), and a start's fewest presses over 2⁸ = 256
combinations of 81 keys.

**What it leaves out.** The museum's lamps and keys themselves (a key that
sticks, a lamp that fails); boards of other shapes (a torus, a hexagonal grid,
any graph), and lamps with more than two states. The fewest presses only as a
count over all solutions, not a strategy a person could follow ("light chasing",
Anderson and Feil's row by row).
"""

from __future__ import annotations

from dataclasses import dataclass

#: The boards' shapes and the goals.
SHAPES = ("ring", "grid")
GOALS = ("on", "off")
#: A ring's fewest and most lamps, a grid's narrowest and widest side.
RING_FEWEST = 3
RING_MOST = 30
GRID_FEWEST = 2
GRID_MOST = 9
#: The exhibit: seven lamps in a ring, all to be lit, the page's first start from this seed.
EXHIBIT_SHAPE = "ring"
EXHIBIT_SIZE = 7
EXHIBIT_GOAL = "on"
EXHIBIT_SEED = 5

#: Mulberry32's step, added to the state for every draw, and the 32 bits kept.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF


def _whole(value: int, lowest: int, highest: int, what: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not lowest <= value <= highest:
        raise ValueError(f"{what} is a whole number from {lowest} to {highest}")


@dataclass(frozen=True)
class Board:
    """``shape`` "ring", ``size`` lamps round it; or "grid", ``size × size`` lamps."""

    shape: str = EXHIBIT_SHAPE
    size: int = EXHIBIT_SIZE

    def __post_init__(self) -> None:
        if self.shape not in SHAPES:
            raise ValueError(f"a board is one of {', '.join(SHAPES)}")
        if self.shape == "ring":
            _whole(self.size, RING_FEWEST, RING_MOST, "a ring's lamps")
        else:
            _whole(self.size, GRID_FEWEST, GRID_MOST, "a grid's side")


def lamps(board: Board) -> int:
    """``N``: the board's lamps, as many as its keys."""
    return board.size if board.shape == "ring" else board.size * board.size


def _goal(goal: str) -> None:
    if goal not in GOALS:
        raise ValueError(f"a goal is one of {', '.join(GOALS)}")


def _key(board: Board, key: int) -> None:
    _whole(key, 0, lamps(board) - 1, "a key")


def _pattern(board: Board, pattern: tuple[int, ...]) -> list[int]:
    """``pattern`` as a list, checked: one 0 or 1 a lamp (or a key)."""
    if len(pattern) != lamps(board) or any(isinstance(v, bool) or v not in (0, 1) for v in pattern):
        raise ValueError(f"a pattern is {lamps(board)} values, each 0 or 1")
    return list(pattern)


def reach(board: Board, key: int) -> tuple[int, ...]:
    """The lamps ``key`` switches, ascending: on a ring its own and the two
    beside it, round the ring; on a grid its own and those above, below, left
    and right of it."""
    _key(board, key)
    n = board.size
    if board.shape == "ring":
        return tuple(sorted({(key - 1) % n, key, (key + 1) % n}))
    row, col = divmod(key, n)
    near = [(row - 1, col), (row, col - 1), (row, col), (row, col + 1), (row + 1, col)]
    return tuple(r * n + c for r, c in near if 0 <= r < n and 0 <= c < n)


def press(board: Board, pattern: tuple[int, ...], key: int) -> tuple[int, ...]:
    """The lamps after ``key`` is pressed once: each lamp it reaches switched."""
    out = _pattern(board, pattern)
    for lamp in reach(board, key):
        out[lamp] ^= 1
    return tuple(out)


def switched(board: Board, keys: tuple[int, ...]) -> tuple[int, ...]:
    """How often each lamp is switched when the keys marked 1 in ``keys`` are
    pressed once each: odd, it changes; even, it is as before."""
    marked = _pattern(board, keys)
    out = [0] * lamps(board)
    for key, pressed in enumerate(marked):
        if pressed:
            for lamp in reach(board, key):
                out[lamp] += 1
    return tuple(out)


def goal_pattern(board: Board, goal: str) -> tuple[int, ...]:
    """The lamps as the goal wants them: all 1, or all 0."""
    _goal(goal)
    return (1 if goal == "on" else 0,) * lamps(board)


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``: its
    state is the seed plus ``index + 1`` steps."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def deal(board: Board, seed: int) -> tuple[int, ...]:
    """A start: lamp ``i`` on when draw ``i`` from ``seed`` is under one half."""
    _whole(seed, 0, _MASK, "a seed")
    return tuple(1 if _draw(seed, i) < 0.5 else 0 for i in range(lamps(board)))


@dataclass(frozen=True)
class Reduction:
    """Gauss–Jordan mod 2 of ``[A | I]``: ``R·A = E``."""

    #: r, and the pivot's column in each of E's first r rows.
    rank: int
    pivots: tuple[int, ...]
    #: E, reduced, and R, the row operations, row by row.
    reduced: tuple[tuple[int, ...], ...]
    record: tuple[tuple[int, ...], ...]
    #: The quiet patterns, one a free column of E, in the columns' order.
    quiet: tuple[tuple[int, ...], ...]


def reduce(board: Board) -> Reduction:
    """Gauss–Jordan elimination mod 2 on the keys' patterns beside the identity:
    each column in turn, the first row from the current one down with a 1 there
    swapped up and added to every other row with a 1 there."""
    n = lamps(board)
    rows = [[0] * (2 * n) for _ in range(n)]
    for key in range(n):
        for lamp in reach(board, key):
            rows[lamp][key] = 1
        rows[key][n + key] = 1
    pivots: list[int] = []
    for col in range(n):
        top = len(pivots)
        found = next((i for i in range(top, n) if rows[i][col]), None)
        if found is None:
            continue
        rows[top], rows[found] = rows[found], rows[top]
        for i in range(n):
            if i != top and rows[i][col]:
                rows[i] = [a ^ b for a, b in zip(rows[i], rows[top], strict=True)]
        pivots.append(col)
    quiet = []
    for free in (c for c in range(n) if c not in pivots):
        pattern = [0] * n
        pattern[free] = 1
        for i, col in enumerate(pivots):
            pattern[col] = rows[i][free]
        quiet.append(tuple(pattern))
    return Reduction(
        rank=len(pivots),
        pivots=tuple(pivots),
        reduced=tuple(tuple(row[:n]) for row in rows),
        record=tuple(tuple(row[n:]) for row in rows),
        quiet=tuple(quiet),
    )


def _fewest(red: Reduction, aim: list[int]) -> tuple[int, ...] | None:
    """The keys, 1 a key to press, that switch exactly the lamps marked in
    ``aim``, the fewest of all; None where no keys do."""
    n = len(aim)
    c = [sum(r & b for r, b in zip(row, aim, strict=True)) % 2 for row in red.record]
    if any(c[i] for i in range(red.rank, n)):
        return None
    x = [0] * n
    for i, col in enumerate(red.pivots):
        x[col] = c[i]
    best = x
    for mask in range(1, 2 ** len(red.quiet)):
        y = list(x)
        for k, pattern in enumerate(red.quiet):
            if mask >> k & 1:
                y = [a ^ b for a, b in zip(y, pattern, strict=True)]
        if sum(y) < sum(best):
            best = y
    return tuple(best)


def solve(board: Board, pattern: tuple[int, ...], goal: str) -> tuple[int, ...] | None:
    """The fewest keys, 1 a key to press once, that take the lamps ``pattern``
    to ``goal``; None where no keys do."""
    start = _pattern(board, pattern)
    aim = [s ^ g for s, g in zip(start, goal_pattern(board, goal), strict=True)]
    return _fewest(reduce(board), aim)


def alone(board: Board, lamp: int) -> tuple[int, ...] | None:
    """The fewest keys that switch ``lamp`` and no other; None where none do."""
    _whole(lamp, 0, lamps(board) - 1, "a lamp")
    aim = [1 if i == lamp else 0 for i in range(lamps(board))]
    return _fewest(reduce(board), aim)


@dataclass(frozen=True)
class LightsFigures:
    #: N, the lamps on now.
    lamps: int
    lit: int
    #: r and d = N − r: the rank, the quiet patterns' count.
    rank: int
    quiet: int
    #: The share of all starts that can be solved, 2^(−d).
    share: float
    #: Whether this start can be solved; its ways, 2^d or naught.
    solvable: bool
    ways: int
    #: The keys to press, fewest, by number; and how many, to the goal and to the other.
    keys: tuple[int, ...] | None
    presses: int | None
    other_presses: int | None


def figures(board: Board, pattern: tuple[int, ...], goal: str) -> LightsFigures:
    """The page's numbers for the lamps ``pattern`` and ``goal``."""
    start = _pattern(board, pattern)
    red = reduce(board)
    other = "off" if goal == "on" else "on"
    best = _fewest(red, [s ^ g for s, g in zip(start, goal_pattern(board, goal), strict=True)])
    back = _fewest(red, [s ^ g for s, g in zip(start, goal_pattern(board, other), strict=True)])
    n, d = lamps(board), lamps(board) - red.rank
    return LightsFigures(
        lamps=n,
        lit=sum(start),
        rank=red.rank,
        quiet=d,
        share=2.0**-d,
        solvable=best is not None,
        ways=2**d if best is not None else 0,
        keys=None if best is None else tuple(k for k, v in enumerate(best) if v),
        presses=None if best is None else sum(best),
        other_presses=None if back is None else sum(back),
    )
