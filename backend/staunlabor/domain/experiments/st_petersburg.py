"""What is this game worth? The page ``stpetersburg``.

Two francs lie in a pot. A coin is tossed: tails doubles the pot, heads ends the game and pays the pot out. A game of ``n`` tosses
pays ``2**n`` francs and comes with the chance ``1/2**n``, so every ``n`` brings one franc to the average and the average over all
games there are has no end: the St. Petersburg paradox (Wikipedia, "St. Petersburg paradox"; Stanford Encyclopedia of Philosophy,
"The St. Petersburg Paradox").

* :func:`tosses` and :func:`run` — games drawn from a seed (Mulberry32, any draw at once: written again here as in
  ``sticker_album.py``, so that a change there unchecks nothing here). One draw's 32 bits are one game's tosses; the average so
  far, game by game, creeps up about as ``log2`` of the games played (Feller's entrance fee, as John D. Norton derives it).
* :func:`covers` — the share of games that pay a stake back.
* :func:`bank_value` — the average payment of a bank that has only so much and pays all it has where the pot outgrows it
  (B. Y. Hayden, M. L. Platt 2009, §2, the truncated gamble, there with half the pot).
* :func:`price` — what Daniel Bernoulli's logarithm of one's wealth says one may pay at most, against an endless bank.
* :data:`BUFFON` — 2048 games tossed by a child for Buffon, as Poisson worked their lengths out.

Left out: the time the tosses take, a bank that fails to pay, borrowed stakes (:func:`price` begins at ten francs of wealth), and
every other rule for choosing, such as leaving rare events out.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The first pot, francs.
FIRST = 2
#: The most tosses of a game: a draw's 32 bits, and heads after them. It comes once in some four thousand million games.
MOST_TOSSES = 33
#: The most games played in a row, two to the twentieth.
MOST_GAMES = 1_048_576
#: The numbers of games at which the average is kept: eight to every doubling.
STEPS = tuple(sorted({round(2 ** (j / 8)) for j in range(161)}))
#: The bounds of the stake, the bank and the wealth, francs.
STAKE_HIGH = 100
BANK_LOW = 10
BANK_HIGH = 1e14
WEALTH_LOW = 10
WEALTH_HIGH = 1e9
#: How many of Buffon's 2048 games were over after one toss, two, and so on; none took more than nine.
BUFFON = (1061, 494, 232, 137, 56, 29, 25, 8, 6)
#: The gross domestic product of the world in 2020, dollars, as Wikipedia's table of banks has it.
WORLD = 83.8e12
#: The median that twenty people bid for one real game whose pot began at one dollar, dollars (Hayden and Platt 2009).
BID = 1.75


@dataclass(frozen=True)
class Setup:
    """The page's start: the seed of the tosses, the games played, the stake of a game; the bank's money and one's own wealth,
    francs. The seed is the year of Nicolas Bernoulli's letter."""

    seed: int = 1713
    games: int = 1
    stake: int = 20
    bank: float = 1_000_000
    wealth: float = 1_000


@dataclass(frozen=True)
class Run:
    """Games in a row: what they paid together, the largest payment, how many took one toss, two, and so on, and the average
    after some of the games, the last one among them."""

    total: int
    largest: int
    counts: list[int]
    trail: list[tuple[int, float]]


def _draw(seed: int, index: int) -> int:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, 32 bits."""
    state = (seed + (index + 1) * 0x6D2B79F5) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return t ^ (t >> 14)


def tosses(seed: int, game: int) -> int:
    """How many tosses game ``game`` (from 1) takes: the draw's bits from the top, naught for tails, one for heads."""
    return 33 - _draw(seed, game - 1).bit_length()


def run(seed: int, games: int) -> Run:
    """The first ``games`` games of ``seed``."""
    if not 1 <= games <= MOST_GAMES or games != math.floor(games):
        raise ValueError(f"1 to {MOST_GAMES} games")
    counts = [0] * MOST_TOSSES
    trail: list[tuple[int, float]] = []
    total = largest = 0
    at = 0
    for game in range(1, games + 1):
        took = tosses(seed, game)
        paid = 2**took
        counts[took - 1] += 1
        total += paid
        largest = max(largest, paid)
        if game == STEPS[at] or game == games:
            trail.append((game, total / game))
            at += 1
    return Run(total, largest, counts, trail)


def covers(stake: float) -> float:
    """The share of all games that pay at least ``stake`` francs."""
    if not 1 <= stake <= STAKE_HIGH:
        raise ValueError(f"a stake of 1 to {STAKE_HIGH} francs")
    share, pot = 1.0, FIRST
    while pot < stake:
        share /= 2
        pot *= 2
    return share


def bank_value(bank: float) -> float:
    """What a game pays on average if the bank has ``bank`` francs and pays them all where the pot would be more: a franc for
    every pot it can pay, and its own money for the games that go on."""
    if not BANK_LOW <= bank <= BANK_HIGH:
        raise ValueError("a bank of 10 to 100 million million francs")
    paid, power = 0, 1
    while 2 * power <= bank:
        power *= 2
        paid += 1
    return paid + bank / power


def price(wealth: float) -> float:
    """The most a player with ``wealth`` francs may pay for a game by Bernoulli's measure: the stake at which the logarithm of
    the wealth after the game is on average the logarithm of the wealth before it. Halved down to it."""
    if not WEALTH_LOW <= wealth <= WEALTH_HIGH:
        raise ValueError("a wealth of 10 to a thousand million francs")

    def gain(stake: float) -> float:
        out, share, pot = 0.0, 1.0, 1.0
        for _ in range(60):
            share /= 2
            pot *= 2
            out += share * math.log1p((pot - stake) / wealth)
        return out

    low, high = 0.0, min(wealth, 64.0)
    for _ in range(50):
        middle = (low + high) / 2
        if gain(middle) > 0:
            low = middle
        else:
            high = middle
    return low


def buffon_mean() -> float:
    """What Buffon's games paid on average, in écus: his pot began at one."""
    return sum(count * 2**i for i, count in enumerate(BUFFON)) / sum(BUFFON)
