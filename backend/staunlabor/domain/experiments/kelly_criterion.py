"""Good odds, too much staked (the page ``howmuchbet``): a coin that falls one's way more often than not, even money, and a player who
stakes the same share of what he has at every toss.

After ``W`` tosses won and ``L`` lost he has ``(1 + f)**W * (1 - f)**L`` times what he began with (J. L. Kelly 1956; E. O. Thorp 2006,
section 2). The average over all players there could be grows with the share staked, up to staking everything; the player in the middle
grows fastest at ``f = p - q`` and shrinks beyond about twice that.

* :func:`tosses_won` and :func:`table` — a hundred players from a seed (Mulberry32, any draw at once: written again here as in
  ``st_petersburg.py``, so that a change there unchecks nothing here). The draws depend neither on the share nor on the chance, so
  another share is the same luck with another stake.
* :func:`figures` — the same without drawing: the share of fastest growth, the share from which the middle shrinks, the growth a toss,
  Kelly's bits, and, summed over the binomial distribution, the middle, the average and who is left with under a franc.

Left out: a smallest stake (the money is divided without end, so only who stakes everything ever has naught), a ceiling to the winnings,
a chance one does not know exactly, stakes that change with the course of the game, other odds than even money, and what the money is
worth to its owner.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: What every player begins with, and under how much this page calls him broke, francs.
START = 100
BROKE = 1
PLAYERS = 100
#: The most tosses: about what the thirty minutes of Haghani and Dewey's experiment allowed.
MOST_TOSSES = 300
#: The bounds of the chance to win a toss, per cent.
CHANCE_LOW = 51
CHANCE_HIGH = 65
#: Haghani and Dewey 2016: who played with a coin that fell heads in 60 of 100 tosses, how many per cent of them ended broke (under 2 of
#: 25 dollars) and at the ceiling of 250 dollars, and how many staked everything on one toss.
SUBJECTS = 61
WENT_BUST_PCT = 28
REACHED_PCT = 21
STAKED_ALL = 18


@dataclass(frozen=True)
class Setup:
    """The page's start: the chance to win a toss and the share staked, both in per cent, the tosses played, and the seed of the
    players' luck."""

    chance_pct: int = 60
    share_pct: int = 50
    tosses: int = 0
    seed: int = 1956


@dataclass(frozen=True)
class Table:
    """The hundred players after the tosses: how many have more than they began with, how many are broke, the middle one's
    money, francs, and the richest one's share of all the money, per cent."""

    ahead: int
    broke: int
    middle: float
    richest_pct: float


@dataclass(frozen=True)
class Figures:
    """Without drawing: the share of fastest growth and the share from which the middle shrinks, per cent; the growth a toss of the
    middle and of the average, per cent; the fastest growth in bits a toss; and after the tosses the middle and the average money,
    francs, and the chances to be ahead and to be broke, per cent."""

    best_pct: float
    even_pct: float
    growth_pct: float
    average_growth_pct: float
    bits: float
    middle: float
    average: float
    ahead_pct: float
    broke_pct: float


def _check(setup: Setup) -> None:
    whole = all(value == math.floor(value) for value in (setup.chance_pct, setup.share_pct, setup.tosses, setup.seed))
    if not whole:
        raise ValueError("whole numbers only")
    if not CHANCE_LOW <= setup.chance_pct <= CHANCE_HIGH:
        raise ValueError(f"a chance of {CHANCE_LOW} to {CHANCE_HIGH} %")
    if not 0 <= setup.share_pct <= 100:
        raise ValueError("a share of 0 to 100 %")
    if not 0 <= setup.tosses <= MOST_TOSSES:
        raise ValueError(f"0 to {MOST_TOSSES} tosses")
    if not 0 <= setup.seed <= 0xFFFFFFFF:
        raise ValueError("a seed of 32 bits")


def _draw(seed: int, index: int) -> int:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, 32 bits."""
    state = (seed + (index + 1) * 0x6D2B79F5) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return t ^ (t >> 14)


def money(share_pct: float, won: int, lost: int) -> float:
    """What a player has after so many tosses won and lost, francs. Their order does not matter."""
    share = share_pct / 100
    return START * (1 + share) ** won * (1 - share) ** lost


def tosses_won(seed: int, chance_pct: int) -> list[list[int]]:
    """For each player how many tosses he has won after 0, 1, 2 … :data:`MOST_TOSSES` tosses."""
    _check(Setup(chance_pct=chance_pct, seed=seed))
    below = chance_pct / 100 * 2**32
    players = []
    for player in range(PLAYERS):
        won = [0]
        for toss in range(MOST_TOSSES):
            won.append(won[-1] + (_draw(seed, player * MOST_TOSSES + toss) < below))
        players.append(won)
    return players


def table(setup: Setup) -> Table:
    """The players of :func:`tosses_won` after ``setup``'s tosses with its share staked."""
    _check(setup)
    n = setup.tosses
    players = tosses_won(setup.seed, setup.chance_pct)
    purses = sorted(money(setup.share_pct, won[n], n - won[n]) for won in players)
    total = sum(purses)
    half = PLAYERS // 2
    return Table(
        ahead=sum(purse > START for purse in purses),
        broke=sum(purse < BROKE for purse in purses),
        middle=(purses[half - 1] + purses[half]) / 2,
        richest_pct=100 * purses[-1] / total if total > 0 else 0.0,
    )


def _growth(chance: float, share: float) -> float:
    """The growth rate of the middle, a toss: the average of the logarithm of the money's factor."""
    if share == 1:
        return -math.inf
    return chance * math.log1p(share) + (1 - chance) * math.log1p(-share)


def _even(chance: float) -> float:
    """The share at which the middle neither grows nor shrinks, halved down to it above the share of fastest growth."""
    low, high = 2 * chance - 1, 1.0
    for _ in range(60):
        half = (low + high) / 2
        if _growth(chance, half) > 0:
            low = half
        else:
            high = half
    return low


def figures(setup: Setup) -> Figures:
    """What the chance, the share and the tosses come to over all the players there could be."""
    _check(setup)
    p, f, n = setup.chance_pct / 100, setup.share_pct / 100, setup.tosses
    q, edge = 1 - p, (2 * setup.chance_pct - 100) / 100
    ahead = broke = below = 0.0
    middle = -1.0
    # The logarithm of the number of ways to win ``won`` of the tosses.
    ways = 0.0
    for won in range(n + 1):
        if won:
            ways += math.log((n - won + 1) / won)
        chance = math.exp(ways + won * math.log(p) + (n - won) * math.log(q))
        purse = money(setup.share_pct, won, n - won)
        below += chance
        if middle < 0 and below >= 0.5:
            middle = purse
        if purse > START:
            ahead += chance
        if purse < BROKE:
            broke += chance
    return Figures(
        best_pct=2.0 * setup.chance_pct - 100,
        even_pct=100 * _even(p),
        growth_pct=100 * math.expm1(_growth(p, f)),
        average_growth_pct=100 * f * edge,
        bits=1 + p * math.log2(p) + q * math.log2(q),
        middle=middle,
        average=START * (1 + f * edge) ** n,
        ahead_pct=min(100.0, 100 * ahead),
        broke_pct=min(100.0, 100 * broke),
    )
