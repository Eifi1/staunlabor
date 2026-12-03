"""The dice snake (the Kruskal count): paths that start apart in a row of dice
and almost always end on the same die.

The exhibit is a long row of dice, thrown and laid out as a snake. Start on any
of the first dice, read its eyes and step on by as many dice, again and again,
until the next step would leave the row: where you stand is your last die.
Someone who started on another of the first dice almost always ends on the
same one.

**Why.** Two paths that land on the same die read the same eyes from then on,
and so go on together to the same last die. Until they meet, the one behind
steps next, onto one of the ``s`` dice ahead of it (``s`` the die's faces),
each as likely as any other, and the one in front stands on one of them: so
each step of the one behind lands on the other's die with the chance ``1/s``,
whatever the dice before. A path steps ``(s + 1)/2`` dice on average, 3.5 for
a six-sided die, so the two together make about ``2N/3.5`` steps in a row of
``N`` dice and stay apart with a chance that falls exponentially with the
row's length.

**How it is computed.** Exactly, by the Markov chain of the gaps between the
paths (J. C. Lagarias, E. Rains and R. J. Vanderbei, "The Kruskal Count",
arXiv math/0110143, their leapfrog chain, written here for any number of
paths): the state is where the paths stand behind the front one, as offsets
from the last one, and how many dice the front one has ahead of it. The last
one steps by ``a`` from 1 to ``s``, each ``1/s``: onto another path's die (they
are one path from then on), between them, or past the front one, which then
has fewer dice ahead; a step past the row's end leaves that path apart for
good. A die the paths have not stood on is a fresh, fair throw, so the chain is
exact for dice thrown independently. The chance to stay apart is computed as
itself, not as one minus the chance to meet, so a row long enough to make it
1e-12 keeps its digits. A path's chance to land on a given die is the renewal
sequence ``u_n = (1/s)·Σ u_(n−a)``, which tends to ``2/(s + 1)``, two dice in
seven for a six-sided die.

The rows are thrown from a generator of this module's own, Mulberry32 (galton's,
decay's and dice's, written again here so a change there unchecks nothing
here), whose 32-bit integer steps a browser repeats bit for bit: die ``i``
shows ``⌊s·u_i⌋ + 1`` for the ``i``-th draw ``u_i``; row ``k`` of a run is
thrown from the seed ``seed + k``.

**What it leaves out.** Dice that are not fair or that a hand lays out of
order; a visitor who miscounts; a real deck of cards, whose cards are not
independent (the paper's simulations put that effect under one per cent for
52 cards). The magician of the card trick may give face cards a value of
their own; here every die is plain.
"""

from __future__ import annotations

import math
from collections.abc import Iterator, Sequence

#: The dice the page offers, by their faces.
DICE = (4, 6, 8, 10, 12)
#: The exhibit's row: sixty six-sided dice; the page starts with paths from
#: the first die and the fifth. Its first row's seed: the year Martin Gardner
#: and Karl Fulves published Kruskal's trick (Wikipedia, "Kruskal count").
EXHIBIT_DICE = 60
EXHIBIT_SIDES = 6
EXHIBIT_STARTS = (1, 5)
EXHIBIT_SEED = 1975
#: The longest row, and the most rows of one run.
MOST_DICE = 200
MOST_ROWS = 10_000
#: The row's length at which :func:`fade` reads the chance to stay apart
#: falling: by 150 dice the ratio from one die to the next has settled to
#: every printed digit for every die offered.
FADE_AT = 150

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


def _sided(sides: int) -> None:
    if sides not in DICE:
        raise ValueError(f"a die has {', '.join(str(s) for s in DICE)} faces")


def _row(dice: int) -> None:
    if not 1 <= dice <= MOST_DICE:
        raise ValueError(f"a row holds 1 to {MOST_DICE} dice")


def _starts(starts: Sequence[int], sides: int) -> tuple[int, ...]:
    """The starts, each on one of the first ``sides`` dice, in order, each once."""
    if not starts:
        raise ValueError("at least one start")
    if any(not 1 <= s <= sides for s in starts):
        raise ValueError(f"a start is one of the first {sides} dice")
    return tuple(sorted(set(starts)))


def mean_step(sides: int) -> float:
    """How far a path steps on average: the mean face, ``(s + 1)/2``."""
    _sided(sides)
    return (sides + 1) / 2


def landing(die: int, sides: int) -> float:
    """The chance a path from the first die lands on die ``die``: the renewal
    sequence ``u_1 = 1``, ``u_n = (1/s)·Σ_(a=1..s) u_(n−a)``."""
    _sided(sides)
    if not 1 <= die <= MOST_DICE:
        raise ValueError(f"a die of the row is one of 1 to {MOST_DICE}")
    u = [1.0]
    for n in range(2, die + 1):
        u.append(sum(u[n - 1 - a] for a in range(1, sides + 1) if n - a >= 1) / sides)
    return u[die - 1]


def _top(mask: int) -> int:
    """The farthest offset in ``mask``: bit ``k − 1`` is the offset ``k``."""
    return mask.bit_length()


def _moves(mask: int, sides: int) -> list[tuple[int, int]]:
    """Where the last path's step by ``a = 1 … s`` takes the paths standing at
    the offsets in ``mask``: how many dice the front one gains (``0`` when the
    step stays behind it) and the offsets after it, from the new last one (``0``
    when every path is one)."""
    top = _top(mask)
    out = []
    for a in range(1, sides + 1):
        grow = max(0, a - top)
        stand = mask | (1 << (a - 1))
        low = (stand & -stand).bit_length()
        out.append((grow, (stand & ~(1 << (low - 1))) >> low))
    return out


def _table(start: int, sides: int, ahead: int) -> list[float]:
    """The chance the paths at the offsets ``start`` stay apart, for the front
    one ``0 … ahead`` dice from the row's end. Every state the chain can reach
    is filled in for each ``m`` in turn: a step behind the front one leaves
    ``m`` and lowers the farthest offset, so the states are taken in that
    order; a step past it lowers ``m``."""
    moves: dict[int, list[tuple[int, int]]] = {}
    todo = [start]
    while todo:
        mask = todo.pop()
        if mask in moves:
            continue
        moves[mask] = _moves(mask, sides)
        todo.extend(rest for _, rest in moves[mask] if rest and rest not in moves)
    order = sorted(moves, key=_top)
    rows: list[dict[int, float]] = []
    for m in range(ahead + 1):
        here: dict[int, float] = {}
        for mask in order:
            total = 0.0
            for grow, rest in moves[mask]:
                if grow > m:
                    total += 1.0
                elif rest:
                    total += (here if grow == 0 else rows[m - grow])[rest]
            here[mask] = total / sides
        rows.append(here)
    return [row[start] for row in rows]


def apart_curve(starts: Sequence[int], sides: int, most: int) -> tuple[float, ...]:
    """The chance the paths from ``starts`` do not all end on the same die, for
    every row from ``max(starts)`` to ``most`` dice (the first entry the row
    that ends at the farthest start)."""
    _sided(sides)
    s = _starts(starts, sides)
    if not s[-1] <= most <= MOST_DICE:
        raise ValueError(f"a row holds every start and at most {MOST_DICE} dice")
    if len(s) == 1:
        return (0.0,) * (most - s[-1] + 1)
    mask = 0
    for x in s[1:]:
        mask |= 1 << (x - s[0] - 1)
    return tuple(_table(mask, sides, most - s[-1]))


def apart(starts: Sequence[int], dice: int, sides: int) -> float:
    """The chance the paths from ``starts`` in a row of ``dice`` dice do not all
    end on the same die."""
    return apart_curve(starts, sides, dice)[-1]


def magician_misses(sides: int, most: int) -> tuple[float, ...]:
    """The card trick's chance of failing, for rows of ``sides`` to ``most``
    dice: the magician starts on the first die, the visitor on one of the first
    ``sides`` dice drawn at random (the first too, where the two are one path),
    and the magician names the visitor's last die by his own."""
    _sided(sides)
    if not sides <= most <= MOST_DICE:
        raise ValueError(f"a row holds every start, {sides} dice, and at most {MOST_DICE}")
    curves = [apart_curve((1, start), sides, most) for start in range(2, sides + 1)]
    # Each curve starts at its own farthest start; read them from `sides` dice on.
    return tuple(
        sum(c[n - start] for start, c in zip(range(2, sides + 1), curves, strict=True)) / sides
        for n in range(sides, most + 1)
    )


def magician_miss(dice: int, sides: int) -> float:
    """The card trick's chance of failing in a row of ``dice`` dice."""
    return magician_misses(sides, dice)[-1]


def fade(sides: int) -> float:
    """How fast the chance to stay apart falls with the row's length, per die:
    ``−ln(q_(N+1)/q_N)`` for two paths at :data:`FADE_AT` dice, where it no
    longer changes."""
    _sided(sides)
    q = apart_curve((1, 2), sides, FADE_AT + 1)
    return -math.log(q[-1] / q[-2])


def _seeded(seed: int) -> None:
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)``, one after the other."""
    state = seed
    while True:
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


def throw(dice: int, sides: int, seed: int) -> tuple[int, ...]:
    """A row of ``dice`` dice of ``sides`` faces from ``seed``: die ``i`` shows
    ``⌊s·u_i⌋ + 1`` for the ``i``-th draw."""
    _sided(sides)
    _row(dice)
    _seeded(seed)
    draws = _draws(seed)
    return tuple(int(next(draws) * sides) + 1 for _ in range(dice))


def path(faces: Sequence[int], start: int) -> tuple[int, ...]:
    """The dice a path from ``start`` lands on, counted from 1, up to its last
    die: the one whose eyes would take it past the row's end."""
    if not 1 <= start <= len(faces):
        raise ValueError("a start is a die of the row")
    out = [start]
    while out[-1] + faces[out[-1] - 1] <= len(faces):
        out.append(out[-1] + faces[out[-1] - 1])
    return tuple(out)


def meeting(faces: Sequence[int], starts: Sequence[int]) -> int | None:
    """The first die every path from ``starts`` lands on, or ``None`` where they
    do not all end on the same die. Paths that share a die share every die after
    it, so the first common die is where the last two of them met."""
    if not starts:
        raise ValueError("at least one start")
    common = set(path(faces, starts[0]))
    for start in starts[1:]:
        common &= set(path(faces, start))
    return min(common) if common else None


def tally(dice: int, sides: int, starts: Sequence[int], rows: int, seed: int) -> int:
    """In how many of ``rows`` rows, thrown from the seeds ``seed``,
    ``seed + 1``, … (past 2³² − 1, from 0 again), every path from ``starts``
    ends on the same die."""
    _sided(sides)
    _row(dice)
    s = _starts(starts, sides)
    if s[-1] > dice:
        raise ValueError("a row holds every start")
    _seeded(seed)
    if not 1 <= rows <= MOST_ROWS:
        raise ValueError(f"a run is 1 to {MOST_ROWS} rows")
    return sum(meeting(throw(dice, sides, (seed + k) & _MASK), s) is not None for k in range(rows))
