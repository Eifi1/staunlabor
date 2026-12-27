"""Three coins against three: name any three, and the other names three that come first more often. The page ``threeflips``.

Two players each name a row of three heads or tails. A coin is tossed until one of the rows stands there as the last three tosses;
whoever named it wins. Walter Penney described the game in 1969 (Wikipedia, "Penney's game"). Whoever names second can always have
the better chances, so no row is the best one.

* :func:`answer` — the second player's rule: the opposite of the first row's middle coin, then the first row's first two.
* :func:`leading` — John Conway's leading number of two rows: how far the end of the one is the beginning of the other, read as a
  binary number (Y. Nishiyama, "Pattern matching probabilities and paradoxes", Osaka Keidai Ronshu 63 (4), 2012, §3).
* :func:`duel` — from the four leading numbers the odds (Conway's formula), the tosses until each row comes by itself (S. Collings'
  theorem X there: twice the leading number of the row with itself) and the tosses a game takes (J. B. Miller, "Penney's Game Odds
  From No-Arbitrage", arXiv:1904.09888, equation 10, whose payments ``R`` are twice the leading numbers).
* :func:`tosses` and :func:`match` — games drawn from a seed (Mulberry32, any draw at once: written again here as in
  ``st_petersburg.py``, so that a change there unchecks nothing here). Every game has tosses of its own, which do not depend on the
  rows named: with another answer the same tosses are judged anew.

Left out: a coin that falls on one side more often (the first player can then have the better chances, Miller §4.2), rows of
another length, and the game with a deck of cards.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: Every row of three, H for heads and T for tails.
TRIPLES = ("HHH", "HHT", "HTH", "HTT", "THH", "THT", "TTH", "TTT")
#: The most games played in a row.
MOST_GAMES = 100_000
#: The numbers of games at which the count is kept: ten to every tenfold.
STEPS = tuple(sorted({round(10 ** (j / 10)) for j in range(51)}))
#: The draws of 32 tosses between one game's first and the next one's. A game that takes more than their 256 tosses, fewer than
#: one in a million million, goes on into the next one's.
APART = 8


@dataclass(frozen=True)
class Setup:
    """The page's start: the seed of the tosses, the games played, the first player's row and the second's. The seed is the year
    of Penney's problem."""

    seed: int = 1969
    games: int = 1
    first: str = "HHT"
    second: str = "THH"


@dataclass(frozen=True)
class Duel:
    """Two rows against each other: the odds for the second in the smallest whole numbers, its chance, the tosses a game takes on
    average, and the tosses until the first row and the second come if nobody names the other."""

    odds: tuple[int, int]
    chance: float
    length: float
    wait_first: int
    wait_second: int


@dataclass(frozen=True)
class Match:
    """Games in a row: how many the second player won, all their tosses, and the games won after some of the games, the last one
    among them."""

    won: int
    tosses: int
    trail: list[tuple[int, int]]


def _check(first: str, second: str) -> None:
    if first not in TRIPLES or second not in TRIPLES:
        raise ValueError("a row is three of H and T")
    if first == second:
        raise ValueError("two different rows")


def answer(first: str) -> str:
    """The row to name against ``first``."""
    if first not in TRIPLES:
        raise ValueError("a row is three of H and T")
    return ("T" if first[1] == "H" else "H") + first[:2]


def leading(row: str, other: str) -> int:
    """Conway's leading number: 4 if the rows are the same, 2 if the last two of ``row`` are the first two of ``other``, 1 if its
    last coin is the first of ``other``, added up."""
    return 4 * (row == other) + 2 * (row[1:] == other[:2]) + (row[2] == other[0])


def duel(first: str, second: str) -> Duel:
    """What two rows come to over all games there are."""
    _check(first, second)
    aa, ab = leading(first, first), leading(first, second)
    bb, ba = leading(second, second), leading(second, first)
    pro, contra = aa - ab, bb - ba
    shared = math.gcd(pro, contra)
    return Duel(
        odds=(pro // shared, contra // shared),
        chance=pro / (pro + contra),
        length=2 * (aa * bb - ab * ba) / (pro + contra),
        wait_first=2 * aa,
        wait_second=2 * bb,
    )


def _draw(seed: int, index: int) -> int:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, 32 bits."""
    state = (seed + (index + 1) * 0x6D2B79F5) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return t ^ (t >> 14)


def _coins(seed: int, game: int) -> Iterator[str]:
    """The tosses of game ``game`` (from 1), one after the other: the draws' bits from the top, one for heads, naught for tails."""
    index = (game - 1) * APART
    while True:
        bits = _draw(seed, index)
        for place in range(31, -1, -1):
            yield "H" if bits >> place & 1 else "T"
        index += 1


def tosses(seed: int, game: int, first: str, second: str) -> str:
    """The tosses of game ``game`` (from 1), up to the one that ends it."""
    _check(first, second)
    row = ""
    for coin in _coins(seed, game):
        row += coin
        if row[-3:] in (first, second):
            break
    return row


def match(seed: int, games: int, first: str, second: str) -> Match:
    """The first ``games`` games of ``seed``."""
    if not 1 <= games <= MOST_GAMES or games != math.floor(games):
        raise ValueError(f"1 to {MOST_GAMES} games")
    trail: list[tuple[int, int]] = []
    won = thrown = at = 0
    for game in range(1, games + 1):
        row = tosses(seed, game, first, second)
        won += row.endswith(second)
        thrown += len(row)
        if game == STEPS[at] or game == games:
            trail.append((game, won))
            at += 1
    return Match(won, thrown, trail)
