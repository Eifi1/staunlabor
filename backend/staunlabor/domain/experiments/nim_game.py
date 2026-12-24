"""Who takes the last match (the page ``nim``): heaps of matches, two players, and the rule that settles it.

**The game.** Up to four heaps of at most fifteen matches. A move takes as many as one likes, but
at least one, from a single heap. Whoever takes the last match wins, or, in the other way to
play it, loses.

**The rule** (Bouton, 1901). Every heap is written as a sum of eights, fours, twos and ones. A
position is *safe* for whoever leaves it if every one of these groups stands in an even number of
heaps; the number whose groups are the odd ones is the nim-sum, the heaps' bitwise "exclusive or".
From a safe position every move leads to one that is not, and from any other one move at least
leads back. If the last match loses, the rule changes only where no heap holds more than one: then
an odd number of them is safe.

**The page's play** (`reply`): the good move that takes the fewest matches, of the larger heap if
two do; without a good move one match from the largest heap, which keeps the game long. **Who only
guesses** (`guess_chance`): every move allowed is as likely as any other, against that play; exact,
summed over all games.

From: C. L. Bouton, "Nim, A Game with a Complete Mathematical Theory", Annals of Mathematics 3
(1901–1902), 35–39; Wikipedia, "Nim".

Left out: more heaps and larger ones (the rule is the same), games with a limit on what one may
take, and how people really play: nobody draws his moves by lot.
"""

from __future__ import annotations

from collections.abc import Iterator
from dataclasses import dataclass
from functools import cache
from typing import Literal

Last = Literal["wins", "loses"]
Heaps = tuple[int, int, int, int]
Move = tuple[int, int]

LASTS: tuple[Last, ...] = ("wins", "loses")
#: The groups a heap is laid out in, and the most a heap holds: one of each.
GROUPS = (8, 4, 2, 1)
MOST = 15
HEAPS = 4


@dataclass(frozen=True)
class Start:
    """The heaps the game begins with, the fourth one empty for a game with three, and what the last match does."""

    a: int = 3
    b: int = 4
    c: int = 5
    d: int = 0
    last: Last = "wins"


def _checked(heaps: Heaps, last: Last) -> None:
    if last not in LASTS:
        raise ValueError(f"the last match one of {', '.join(LASTS)}")
    if len(heaps) != HEAPS or any(int(h) != h or not 0 <= h <= MOST for h in heaps):
        raise ValueError(f"four heaps of 0 to {MOST} matches")


def heaps_of(start: Start) -> Heaps:
    """The start's four heaps; only the fourth may be empty."""
    heaps = (start.a, start.b, start.c, start.d)
    _checked(heaps, start.last)
    if min(heaps[:3]) < 1:
        raise ValueError("the first three heaps hold at least one match")
    return heaps


def nim_sum(heaps: Heaps) -> int:
    """The heaps added in the binary system without carrying."""
    a, b, c, d = heaps
    return a ^ b ^ c ^ d


def columns(heaps: Heaps) -> list[int]:
    """How many heaps hold an eight, a four, a two and a one."""
    return [sum(1 for h in heaps if h & group) for group in GROUPS]


def safe(heaps: Heaps, last: Last) -> bool:
    """Whether whoever leaves these heaps can win whatever the other does."""
    _checked(heaps, last)
    if last == "loses" and max(heaps) <= 1:
        return sum(heaps) % 2 == 1
    return nim_sum(heaps) == 0


def after(heaps: Heaps, move: Move) -> Heaps:
    """The heaps once ``move`` = (heap, matches taken) is made."""
    heap, take = move
    if not 0 <= heap < HEAPS or not 1 <= take <= heaps[heap]:
        raise ValueError("a move takes at least one match, and from one heap no more than it holds")
    a, b, c, d = (h - take if k == heap else h for k, h in enumerate(heaps))
    return (a, b, c, d)


def moves(heaps: Heaps) -> list[Move]:
    """Every move allowed: as many as there are matches."""
    return [(k, take) for k, h in enumerate(heaps) for take in range(1, h + 1)]


def good_moves(heaps: Heaps, last: Last) -> list[Move]:
    """The moves that leave a safe position."""
    _checked(heaps, last)
    return [move for move in moves(heaps) if safe(after(heaps, move), last)]


def reply(heaps: Heaps, last: Last) -> Move:
    """The page's move."""
    good = good_moves(heaps, last)
    if good:
        return min(good, key=lambda m: (m[1], -heaps[m[0]], m[0]))
    if max(heaps) == 0:
        raise ValueError("no match is left to take")
    return (heaps.index(max(heaps)), 1)


@cache
def _guess(heaps: Heaps, last: Last) -> float:
    total = 0.0
    allowed = moves(heaps)
    for move in allowed:
        left = after(heaps, move)
        if max(left) == 0:
            total += 1.0 if last == "wins" else 0.0
            continue
        left = after(left, reply(left, last))
        if max(left) == 0:
            total += 0.0 if last == "wins" else 1.0
        else:
            a, b, c, d = sorted(left)
            total += _guess((a, b, c, d), last)
    return total / len(allowed)


def guess_chance(heaps: Heaps, last: Last) -> float:
    """How likely one who is to move and draws every move by lot wins against `reply`."""
    _checked(heaps, last)
    if max(heaps) == 0:
        raise ValueError("no match is left to take")
    a, b, c, d = sorted(heaps)
    return _guess((a, b, c, d), last)


def partners(c: int, d: int, last: Last) -> list[int]:
    """For a first heap of 0 to 15 matches, the second heap that makes the four safe beside ``c`` and ``d``:
    there is exactly one."""
    return [next(b for b in range(MOST + 1) if safe((a, b, c, d), last)) for a in range(MOST + 1)]


def triples(below: int) -> Iterator[Heaps]:
    """Every start with three heaps of 1 to ``below`` − 1 matches, whatever their order."""
    for a in range(1, below):
        for b in range(a, below):
            for c in range(b, below):
                yield (a, b, c, 0)


def safe_starts(below: int, last: Last = "wins") -> tuple[int, int]:
    """How many of the `triples` are safe, so that the second player can win, and how many there are."""
    if int(below) != below or not 2 <= below <= MOST + 1:
        raise ValueError(f"heaps below 2 to {MOST + 1} matches")
    found = [safe(heaps, last) for heaps in triples(below)]
    return sum(found), len(found)
