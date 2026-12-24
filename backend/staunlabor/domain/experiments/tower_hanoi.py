"""The tower of Hanoi: discs moved one at a time between three pegs, never a
larger one on a smaller, and why each disc more doubles the moves.

The exhibit is three pegs and five discs, stacked on one peg by size; the
visitor moves the tower to another peg, one disc at a time, each disc on an
empty peg or on a larger one. Édouard Lucas sold it in 1883 as a game of
"N. Claus (of Siam)", with eight discs and the legend of a tower of sixty-four
in a temple at Benares (his instructions in P. K. Stockmeyer's translation;
English Wikipedia's "Tower of Hanoi", German Wikipedia's "Türme von Hanoi").

**A position** is one peg per disc (:data:`PEGS` pegs, discs counted from the
smallest, 1, to the largest, ``n``): the rule keeps every peg ordered, so the
pegs alone say where each disc lies, and every one of the ``3ⁿ`` choices is a
position (German Wikipedia: "die Anzahl möglicher Spielstellungen – ist 3ⁿ").

**The fewest moves** (:func:`least_moves`). The largest disc can only move
when every smaller one stands on the third peg; so the tower of ``n − 1`` moves
away, the largest moves once, and the tower of ``n − 1`` moves back onto it:
``T(n) = 2·T(n − 1) + 1``, ``T(n) = 2ⁿ − 1``, and that way is the only one
with so few moves (English Wikipedia: "the produced solution is the only one
with this minimum number of moves"). Lucas: "in augmenting the tower by one
disk, the number of moves is doubled, plus one".

**Which disc, from where, to where** (:func:`move_of`, :func:`pegs_after`).
At the shortest way's move ``m`` the disc that moves is one more than the times
``m`` can be halved, the lowest set bit of ``m``; it goes from peg
``(m & (m − 1)) mod 3`` to ``((m | (m − 1)) + 1) mod 3`` for an odd ``n``, the
middle and the right peg swapped for an even one (English Wikipedia, "Binary
solution"). Disc ``k`` moves ``2ⁿ⁻ᵏ`` times, first at move ``2ᵏ⁻¹``, then
every ``2ᵏ`` moves (German Wikipedia), and always one peg on round the circle
of the three, the largest backwards (from the left to the right peg), each
smaller one the other way from the one below it (English Wikipedia: "Disks
whose ordinals have even parity move in the same sense as the smallest disk"):
so after ``m`` moves disc ``k`` has moved ``⌊(m + 2ᵏ⁻¹)/2ᵏ⌋`` times, and where
it lies follows from ``m`` alone, written out from these two statements
(derived). Counted in the Gray code, ``m ⊕ ⌊m/2⌋``, one bit changes a move,
the moving disc's.

**From any position** (:func:`moves_left`, :func:`best_move`). The fewest
moves to the whole tower on a goal peg, derived from the same step: walk down
from the largest disc; a disc already on its peg needs nothing, a disc on
another must move once, its smaller discs first gathered on the third peg and
then carried after it, ``2ᵏ⁻¹`` moves for disc ``k`` with the goal of the
smaller ones switched to that third peg. No source states the sum; English
Wikipedia states that from every position "there is exactly one shortest way
to move all disks onto one of the three pegs". The visitor's goal is the
nearer of the two other pegs, the right one on a tie (:func:`goal_of`); a
position on the shortest way from the start is as far from the start as the
way has come (:func:`step_of`).

**How long** (:func:`count`). At one move a second, ``2ⁿ − 1`` seconds: eight
discs 4.25 minutes (Lucas: "more than four minutes"), sixty-four 584.5 billion
Julian years of 365.25 days (English Wikipedia: "585 billion years"), 42.4
times the age of the universe, 13.787 billion years (English Wikipedia, "Age
of the universe", after Planck 2018). Fifty-nine discs already take longer.

**What it leaves out.** The hands: a move takes the time it takes to lift a
disc and set it down, here one second. More pegs (Dudeney's four), other rules
(moves only between neighbouring pegs, or only one way round), the legend's
places and dates, and a visitor's mistakes, which the page counts but does not
model. Nothing here is random and nothing is stepped in time: every number is
an exact count of whole moves.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The pegs, left to right: the start, the middle and the right peg.
PEGS = 3
START_PEG = 0
#: The exhibit's five discs, Lucas's eight (1883) and the legend's sixty-four.
START_DISCS = 5
LUCAS_DISCS = 8
LEGEND_DISCS = 64
#: The most discs counted, and the most played: 3¹⁰ positions, 1023 moves at the least.
MOST_DISCS = 64
MOST_PLAYED = 10
#: A Julian year, 365.25 days of 86 400 s, and the age of the universe (Planck 2018), in years.
YEAR_S = 365.25 * 86_400
UNIVERSE_A = 13.787e9
#: The spans a time is said in, each from its first whole one: a second, a minute,
#: an hour, a day, a year and a billion years.
SPANS = (
    ("seconds", 1.0),
    ("minutes", 60.0),
    ("hours", 3600.0),
    ("days", 86_400.0),
    ("years", YEAR_S),
    ("billion_years", 1e9 * YEAR_S),
)
#: The spans the chart marks, in seconds: a minute, an hour, a day, a year, the universe's age.
MARKS = (
    ("minute", 60.0),
    ("hour", 3600.0),
    ("day", 86_400.0),
    ("year", YEAR_S),
    ("universe", UNIVERSE_A * YEAR_S),
)


def _is_whole(x: object) -> bool:
    return isinstance(x, int) and not isinstance(x, bool)


def _counted(n: int) -> None:
    if not (_is_whole(n) and 1 <= n <= MOST_DISCS):
        raise ValueError(f"a tower counts 1 to {MOST_DISCS} whole discs")


def _played(n: int) -> None:
    if not (_is_whole(n) and 1 <= n <= MOST_PLAYED):
        raise ValueError(f"a tower played has 1 to {MOST_PLAYED} whole discs")


def _peg(p: int) -> None:
    if not (_is_whole(p) and 0 <= p < PEGS):
        raise ValueError("a peg is 0, 1 or 2")


def _position(pegs: tuple[int, ...]) -> None:
    _played(len(pegs))
    for p in pegs:
        _peg(p)


def _step(n: int, m: int) -> None:
    if not (_is_whole(m) and 0 <= m <= 2**n - 1):
        raise ValueError("the shortest way has naught to 2ⁿ − 1 whole moves")


@dataclass(frozen=True)
class Tower:
    """The page's start: the tower played, the exhibit's five discs, and the
    tower counted, the legend's sixty-four."""

    discs: int = START_DISCS
    count: int = LEGEND_DISCS

    def __post_init__(self) -> None:
        _played(self.discs)
        _counted(self.count)


@dataclass(frozen=True)
class Move:
    #: The disc that moves, 1 the smallest; the peg it leaves and the peg it goes to.
    disc: int
    source: int
    target: int


def least_moves(n: int) -> int:
    """``T(n) = 2·T(n − 1) + 1 = 2ⁿ − 1``: the fewest moves for a tower of ``n``, exact."""
    _counted(n)
    return 2**n - 1


def positions(n: int) -> int:
    """``3ⁿ``: every disc on any of the three pegs, each peg ordered by size."""
    _counted(n)
    return 3**n


def moves_of_disc(n: int, k: int) -> int:
    """``2ⁿ⁻ᵏ``: how often disc ``k`` moves on the shortest way of ``n`` discs."""
    _counted(n)
    if not (_is_whole(k) and 1 <= k <= n):
        raise ValueError("a disc is 1 to n")
    return 2 ** (n - k)


def disc_of_move(m: int) -> int:
    """The disc the shortest way moves at its move ``m``: one more than the
    times ``m`` can be halved, the place of its lowest set bit."""
    if not (_is_whole(m) and 1 <= m <= 2**MOST_PLAYED - 1):
        raise ValueError(f"a move played is 1 to {2**MOST_PLAYED - 1}")
    return (m & -m).bit_length()


def move_of(n: int, m: int) -> Move:
    """Move ``m`` of the shortest way of ``n`` discs from the left to the right
    peg: from ``(m & (m − 1)) mod 3`` to ``((m | (m − 1)) + 1) mod 3`` for an odd
    ``n``; for an even one the middle and the right peg change places."""
    _played(n)
    _step(n, m)
    if m == 0:
        raise ValueError("the shortest way's moves are counted from 1")
    source, target = (m & (m - 1)) % 3, ((m | (m - 1)) + 1) % 3
    if n % 2 == 0:
        source, target = -source % 3, -target % 3
    return Move(disc=disc_of_move(m), source=source, target=target)


def pegs_after(n: int, m: int) -> tuple[int, ...]:
    """Each disc's peg after the shortest way's first ``m`` moves, the smallest
    first: disc ``k`` has moved ``⌊(m + 2ᵏ⁻¹)/2ᵏ⌋`` times, one peg on round the
    circle each time, the largest backwards (left to right) and each smaller
    one the other way from the one below it."""
    _played(n)
    _step(n, m)
    out = []
    for k in range(1, n + 1):
        times = (m + 2 ** (k - 1)) >> k
        way = -1 if (n - k) % 2 == 0 else 1
        out.append(way * times % PEGS)
    return tuple(out)


def gray(m: int) -> int:
    """``m ⊕ ⌊m/2⌋``: the Gray code of ``m``, which changes one bit a step."""
    if not (_is_whole(m) and 0 <= m <= 2**MOST_PLAYED - 1):
        raise ValueError(f"a step played is naught to {2**MOST_PLAYED - 1}")
    return m ^ (m >> 1)


def top_of(pegs: tuple[int, ...], peg: int) -> int | None:
    """The smallest disc on ``peg``, the one on top; ``None`` on an empty peg."""
    _position(pegs)
    _peg(peg)
    return next((k for k, p in enumerate(pegs, start=1) if p == peg), None)


def refusal(pegs: tuple[int, ...], source: int, target: int) -> str | None:
    """Why the top disc of ``source`` may not go to ``target``: ``"same"`` (no
    move), ``"empty"`` (nothing to lift) or ``"larger"`` (onto a smaller disc);
    ``None`` where it may."""
    top, under = top_of(pegs, source), top_of(pegs, target)
    if source == target:
        return "same"
    if top is None:
        return "empty"
    if under is not None and under < top:
        return "larger"
    return None


def moved(pegs: tuple[int, ...], source: int, target: int) -> tuple[int, ...]:
    """The position after the top disc of ``source`` goes to ``target``."""
    why = refusal(pegs, source, target)
    if why is not None:
        raise ValueError(f"no such move: {why}")
    disc = top_of(pegs, source)
    assert disc is not None
    return tuple(target if k == disc else p for k, p in enumerate(pegs, start=1))


def moves_left(pegs: tuple[int, ...], goal: int) -> int:
    """The fewest moves from ``pegs`` to the whole tower on ``goal`` (derived):
    from the largest disc down, each disc off its peg moves once, ``2ᵏ⁻¹``
    moves with its smaller discs, whose peg is then the third one."""
    _position(pegs)
    _peg(goal)
    total, target = 0, goal
    for k in range(len(pegs), 0, -1):
        peg = pegs[k - 1]
        if peg != target:
            total += 2 ** (k - 1)
            target = PEGS - peg - target
    return total


def best_move(pegs: tuple[int, ...], goal: int) -> Move | None:
    """The first move of the one shortest way from ``pegs`` to the tower on
    ``goal``: the smallest disc off its peg in the walk of :func:`moves_left`,
    whose smaller discs all stand on the third peg already. ``None`` where the
    tower stands on ``goal``."""
    _position(pegs)
    _peg(goal)
    best, target = None, goal
    for k in range(len(pegs), 0, -1):
        peg = pegs[k - 1]
        if peg != target:
            best = Move(disc=k, source=peg, target=target)
            target = PEGS - peg - target
    return best


def goal_of(pegs: tuple[int, ...]) -> int:
    """The peg the tower is nearer to, of the two away from the start: the
    middle one where it is nearer, else the right one."""
    return 1 if moves_left(pegs, 1) < moves_left(pegs, 2) else 2


def step_of(pegs: tuple[int, ...], goal: int) -> int | None:
    """How far the shortest way from the start to ``goal`` has come at
    ``pegs``: its moves from the start, where the moves from the start and
    the moves left add up to ``2ⁿ − 1``; ``None`` off that way."""
    done = moves_left(pegs, START_PEG)
    return done if done + moves_left(pegs, goal) == least_moves(len(pegs)) else None


@dataclass(frozen=True)
class Span:
    #: A time in the largest of :data:`SPANS` it is at least one of.
    value: float
    unit: str


def span(seconds: float) -> Span:
    """``seconds`` in seconds, minutes, hours, days, years or billions of
    years: the largest of them it is at least one of."""
    if not (isinstance(seconds, (int, float)) and math.isfinite(seconds) and seconds >= 0):
        raise ValueError("a time is naught or more")
    unit, size = SPANS[0]
    for name, length in SPANS:
        if seconds >= length:
            unit, size = name, length
    return Span(value=seconds / size, unit=unit)


def first_longer(seconds: float) -> int | None:
    """The fewest discs whose fewest moves, one a second, take longer than
    ``seconds``; ``None`` where even :data:`MOST_DISCS` do not."""
    if not (isinstance(seconds, (int, float)) and seconds >= 0):
        raise ValueError("a time is naught or more")
    return next((n for n in range(1, MOST_DISCS + 1) if least_moves(n) > seconds), None)


@dataclass(frozen=True)
class Mark:
    #: A span the chart marks, its length in seconds, and the fewest discs that take longer.
    name: str
    seconds: float
    discs: int | None


def marks() -> tuple[Mark, ...]:
    """The spans the page marks: a minute, an hour, a day, a year and the age
    of the universe, each with the first tower that takes longer."""
    return tuple(Mark(name=name, seconds=s, discs=first_longer(s)) for name, s in MARKS)


@dataclass(frozen=True)
class HanoiCount:
    #: n, and its fewest moves, the smallest disc's moves and the positions, exact.
    discs: int
    moves: int
    smallest: int
    positions: int
    #: At one move a second: seconds, Julian years, ages of the universe, and the span said.
    seconds: float
    years: float
    universes: float
    span: Span
    #: The marked spans, and the longest of them this tower takes longer than.
    marks: tuple[Mark, ...]
    beyond: str | None


def count(n: int) -> HanoiCount:
    """How long a tower of ``n`` takes at one move a second."""
    moves = least_moves(n)
    seconds = float(moves)
    marked = marks()
    return HanoiCount(
        discs=n,
        moves=moves,
        smallest=moves_of_disc(n, 1),
        positions=positions(n),
        seconds=seconds,
        years=seconds / YEAR_S,
        universes=seconds / YEAR_S / UNIVERSE_A,
        span=span(seconds),
        marks=marked,
        beyond=next((m.name for m in reversed(marked) if m.discs is not None and n >= m.discs), None),
    )


@dataclass(frozen=True)
class HanoiFigures:
    #: n, its fewest moves from the start and its positions.
    discs: int
    least: int
    positions: int
    #: The peg the tower is nearer to, and the fewest moves left to it.
    goal: int
    left: int
    #: Whether the whole tower stands on a peg away from the start.
    solved: bool
    #: How far the shortest way from the start has come, and its Gray code; None off it.
    step: int | None
    gray: int | None
    #: The binary rule's next move, its pegs swapped where the goal is the middle
    #: peg; None off the way or once solved.
    counted: Move | None
    #: The first move of the shortest way from here; None once solved.
    best: Move | None


def _mirrored(move: Move, goal: int) -> Move:
    """The binary rule's move towards the right peg, made towards ``goal``: the
    way to the middle peg is the way to the right one with the two swapped."""
    if goal == 2:
        return move
    return Move(disc=move.disc, source=-move.source % PEGS, target=-move.target % PEGS)


def figures(pegs: tuple[int, ...]) -> HanoiFigures:
    """The page's numbers for a position."""
    n = len(pegs)
    goal = goal_of(pegs)
    left = moves_left(pegs, goal)
    step = step_of(pegs, goal)
    on_way = step is not None and left > 0
    return HanoiFigures(
        discs=n,
        least=least_moves(n),
        positions=positions(n),
        goal=goal,
        left=left,
        solved=left == 0,
        step=step,
        gray=None if step is None else gray(step),
        counted=_mirrored(move_of(n, step + 1), goal) if on_way and step is not None else None,
        best=best_move(pegs, goal),
    )
