"""Efron's dice: four dice, each beaten by another two times in three, so whoever picks second wins.

The exhibit is four dice with odd faces: A shows a 4 on four faces and a 0 on
two, B a 3 on every face, C a 6 on two and a 2 on four, D a 5 on three and a 1
on three. Two players take a die each, both roll, the higher number wins. Let
the other player choose first, then choose yours: whichever die they took,
you win two games in three.

**Why.** No two of the dice share a number, so a game never ends in a draw.
Each of a die's six faces is as likely as any other and the two dice fall
independently, so each of the 36 pairs of faces is as likely as any other,
and a die's chance against another is the pairs it wins, over 36. A beats B
on the 24 pairs where it shows its 4; B beats C on the 24 where C shows a 2;
C beats D on the 12 where it shows a 6 and the 12 more where it shows a 2 and
D a 1; D beats A on the 18 where it shows a 5 and the 6 where it shows a 1
and A a 0. Each is 24 of 36, two thirds, and they go round in a circle: there
is no best die, so the second to choose takes the die before the first one's
in the circle, its ``counter``. Across the circle, C beats A on 20 of the 36
pairs, 5/9, and B and D win half the games each.

**Two of each.** Rolled two at a time and added up, the same dice make no
circle: B and D beat A, C beats each of the other three, and A against C and
B against D now end level at times. The engine counts the pairs of sums the
same way, ``6ⁿ·6ⁿ`` of them for ``n`` dice each.

**How it is computed.** The chances by counting pairs, in whole numbers, so a
chance is an exact fraction until it is divided out. The games are drawn from
a generator of this module's own, Mulberry32 (galton's and decay's, written
again here so a change there unchecks nothing here), whose 32-bit integer
steps a browser repeats bit for bit: game ``i`` takes the draws ``2i`` and
``2i + 1``, the first for the first die and the second for the other, and a
draw ``u`` shows the face at place ``⌊6u⌋`` of the die's six. The share of
games the second die wins scatters about its chance ``p`` by the binomial
distribution's ``√(p·(1 − p)/N)`` after ``N`` games.

**What it leaves out.** Dice that are not fair, and a hand that rolls them
unevenly. Which die a player should take when both choose at once, not one
after the other: a game of strategy of its own (Rump, *Mathematics Magazine*
2001), not this exhibit's.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: The four dice, by their names, and their six faces each (Efron's, as
#: Wikipedia's "Intransitive dice" lists them).
FACES: dict[str, tuple[int, ...]] = {
    "A": (4, 4, 4, 4, 0, 0),
    "B": (3, 3, 3, 3, 3, 3),
    "C": (6, 6, 2, 2, 2, 2),
    "D": (5, 5, 5, 1, 1, 1),
}
NAMES = tuple(FACES)
#: The faces of one die.
SIDES = 6
#: The most dice each player rolls and adds up: the page's one and two.
MOST_DICE = 2
#: The die the page starts with, and its first games' seed: the year Martin
#: Gardner described the dice in *Scientific American* (December 1970).
EXHIBIT_DIE = "A"
EXHIBIT_SEED = 1970
#: The most games of one run.
MOST_GAMES = 1000

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Odds:
    """How a game of two dice ends, counted over every pair of faces (or sums)."""

    #: The pairs on which the first die shows more, less, the same.
    wins: int
    losses: int
    draws: int
    #: All the pairs, ``6ⁿ·6ⁿ`` for ``n`` dice each.
    pairs: int


@dataclass(frozen=True)
class Duel:
    """Games of two dice from one seed, one die each."""

    #: Each die's face, game by game.
    first: tuple[int, ...]
    second: tuple[int, ...]
    #: The second die's wins after each game: ``won[k]`` after game ``k + 1``.
    won: tuple[int, ...]


def _die(name: str) -> tuple[int, ...]:
    faces = FACES.get(name)
    if faces is None:
        raise ValueError(f"a die is one of {', '.join(NAMES)}")
    return faces


def _pair(first: str, second: str) -> tuple[tuple[int, ...], tuple[int, ...]]:
    a, b = _die(first), _die(second)
    if first == second:
        raise ValueError("a game takes two different dice")
    return a, b


def _sums(faces: tuple[int, ...], dice: int) -> dict[int, int]:
    """The ways ``dice`` rolls of one die add up to each sum: one die's faces
    counted, then each further die's added to every sum so far."""
    ways = {0: 1}
    for _ in range(dice):
        nxt: dict[int, int] = {}
        for total, n in ways.items():
            for face in faces:
                nxt[total + face] = nxt.get(total + face, 0) + n
        ways = nxt
    return ways


def odds(first: str, second: str, dice: int = 1) -> Odds:
    """Every pair of ``first``'s and ``second``'s faces (their sums, with
    ``dice`` each), counted by who shows more."""
    a, b = _pair(first, second)
    if not 1 <= dice <= MOST_DICE:
        raise ValueError(f"each player rolls 1 to {MOST_DICE} dice")
    mine, theirs = _sums(a, dice), _sums(b, dice)
    wins = losses = draws = 0
    for x, m in mine.items():
        for y, n in theirs.items():
            if x > y:
                wins += m * n
            elif x < y:
                losses += m * n
            else:
                draws += m * n
    return Odds(wins=wins, losses=losses, draws=draws, pairs=SIDES ** (2 * dice))


def chance(first: str, second: str, dice: int = 1) -> float:
    """The chance ``first`` shows more than ``second`` in one game: the pairs it
    wins over all of them."""
    o = odds(first, second, dice)
    return o.wins / o.pairs


def counter(name: str) -> str:
    """The die to take against ``name``: the one that beats it most often, one
    die each (the first of equals, in the dice's order)."""
    _die(name)
    others = [other for other in NAMES if other != name]
    return max(others, key=lambda other: (chance(other, name), -NAMES.index(other)))


def average(name: str) -> float:
    """The mean of a die's faces: what it shows on average."""
    faces = _die(name)
    return sum(faces) / len(faces)


def standard_error(p: float, games: int) -> float:
    """How far the share of ``games`` won scatters about the chance ``p`` of
    one: ``√(p·(1 − p)/N)``, the binomial distribution's spread over ``N``."""
    if not 0 <= p <= 1:
        raise ValueError("a chance lies between 0 and 1")
    if games < 1:
        raise ValueError("at least one game")
    return math.sqrt(p * (1 - p) / games)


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


def duel(first: str, second: str, games: int, seed: int) -> Duel:
    """``games`` games of ``first`` against ``second`` from ``seed``: game ``i``
    rolls the first die with draw ``2i``, the second with draw ``2i + 1``."""
    a, b = _pair(first, second)
    if not 1 <= games <= MOST_GAMES:
        raise ValueError(f"a run is 1 to {MOST_GAMES} games")
    _seeded(seed)
    draws = _draws(seed)
    ones: list[int] = []
    twos: list[int] = []
    won: list[int] = []
    so_far = 0
    for _ in range(games):
        x = a[int(next(draws) * SIDES)]
        y = b[int(next(draws) * SIDES)]
        ones.append(x)
        twos.append(y)
        if y > x:
            so_far += 1
        won.append(so_far)
    return Duel(first=tuple(ones), second=tuple(twos), won=tuple(won))
