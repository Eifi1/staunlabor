"""Whoever has less is likelier to lose (the page ``ruin``): the gambler's ruin.

Two purses, ``mine`` chips here and ``other`` there. Each round a coin decides who pays whom, and it goes on until one
purse is empty. The coin is fair, or it is a roulette wheel's red against its black: 18 of 37 pockets with one zero, 18 of
38 with two (Wikipedia, "Roulette").

**One chip a round.** With the total ``N = mine + other`` the chance ``P`` to end with every chip is a random walk's between
two absorbing ends. Fair, it is the share ``mine/N``; else, with ``r = q/p``, it is ``(r^mine - 1)/(r^N - 1)`` (Grinstead
and Snell, *Introduction to Probability*, section 12.2; Siegrist, *Random*, "Timid Play"). The rounds to the end are
``mine*other`` on average for a fair coin, else ``(mine - N*P)/(q - p)`` (Siegrist). From the formula follows a ceiling:
``P < r^-other`` however many chips one brings, since ``(r^mine - 1)/(r^N - 1) < r^mine/r^N`` for ``r > 1``.

**Everything a round** (Siegrist's "Bold Play"): one stakes the whole purse, or what is missing to all the chips if that is
less. Then ``F(x) = p*F(2x)`` below a half and ``p + q*F(2x - 1)`` from a half on, ``x`` the share; only the share counts.
:func:`_all_in` follows that rule from round to round, the chance to be still at it as a weight.

**What every way of staking has in common**: a round costs ``q - p`` of its stake on average, 1/37 with one zero, so the
chips at the end are on average ``mine - (q - p)*staked``. With a fair coin that is ``mine``, whatever the stakes.

**The games** (:func:`toss`, :func:`games`) are drawn from one Mulberry32 stream, this module's own copy (as
``parrondo.py``'s: a change there unchecks nothing here), so a browser repeats them bit for bit. A round is won where the
draw lies below ``p``. No cap on the rounds: a game ends with the chance 1, and the longest table here on average after
10,000.

**What it leaves out**: a table's highest and lowest stake, the roulette's other bets and the rules that give half a stake
back at zero, doubling after a loss, a bank without end (named in words, its formula the limit of this one), and more than
two players.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: The coins' chance to win a round: fair, and red on a wheel with one zero and with two.
COINS = {"fair": 0.5, "zero": 18 / 37, "zeros": 18 / 38}
#: What is staked a round: one chip, or everything one has (at most what is missing to all the chips).
STAKES = ("one", "all")
#: The most chips in a purse.
MOST_CHIPS = 100
#: The chance to be still playing at which :func:`_all_in` stops counting: beyond a float's last digit.
NEGLIGIBLE = 1e-18
#: The page's games start from this seed.
START_SEED = 1657

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Table:
    """The page's setting: both purses, the coin, and what is staked a round."""

    mine: int = 10
    other: int = 30
    coin: str = "fair"
    stake: str = "one"

    def __post_init__(self) -> None:
        for chips in (self.mine, self.other):
            if isinstance(chips, bool) or not isinstance(chips, int) or not 1 <= chips <= MOST_CHIPS:
                raise ValueError(f"a purse holds 1 to {MOST_CHIPS} whole chips")
        if self.coin not in COINS:
            raise ValueError(f"the coin is one of {', '.join(COINS)}")
        if self.stake not in STAKES:
            raise ValueError(f"the stake is one of {', '.join(STAKES)}")


def _all_in(mine: int, total: int, p: float) -> tuple[float, float, float]:
    """Everything staked each round: the chance to end with every chip, the rounds and the chips staked, on average."""
    chance = 1.0 if mine == total else 0.0
    rounds = staked = 0.0
    weight, x = 1.0, mine
    while 0 < x < total and weight > NEGLIGIBLE:
        rounds += weight
        staked += weight * min(x, total - x)
        if 2 * x < total:  # a loss empties the purse, a win doubles it
            weight *= p
            x = 2 * x
        else:  # a win ends the game, a loss leaves what was not staked
            chance += weight * p
            weight *= 1 - p
            x = 2 * x - total
    return chance, rounds, staked


def chance(mine: int, other: int, coin: str, stake: str) -> float:
    """The chance to end with every chip; a purse may be empty here, for a curve's ends."""
    p, total = COINS[coin], mine + other
    if stake == "all":
        return _all_in(mine, total, p)[0]
    if coin == "fair":
        return mine / total
    log = math.log((1 - p) / p)
    return math.expm1(mine * log) / math.expm1(total * log)


@dataclass(frozen=True)
class RuinFigures:
    #: The chance to empty the other's purse, and that one's own is empty first.
    chance: float
    ruin: float
    #: The share of the chips that is one's own: the chance with a fair coin.
    share: float
    #: The rounds until a purse is empty and the chips staked in them, on average.
    rounds: float
    staked: float
    #: The chips one ends with on average, and what is missing to the start.
    kept: float
    lost: float
    #: What the bank keeps of a stake on average: q - p.
    edge: float
    #: One chip a round: the chance no purse of one's own gets beyond. None where everything is staked.
    ceiling: float | None


def figures(table: Table) -> RuinFigures:
    """The page's numbers for ``table``."""
    p, total = COINS[table.coin], table.mine + table.other
    edge = 1 - 2 * p
    won = chance(table.mine, table.other, table.coin, table.stake)
    if table.stake == "all":
        _, rounds, staked = _all_in(table.mine, total, p)
        ceiling = None
    else:
        rounds = table.mine * table.other if table.coin == "fair" else (table.mine - total * won) / edge
        staked = rounds
        ceiling = (p / (1 - p)) ** table.other
    return RuinFigures(
        chance=won,
        ruin=1 - won,
        share=table.mine / total,
        rounds=float(rounds),
        staked=float(staked),
        kept=total * won,
        lost=edge * staked,
        edge=edge,
        ceiling=ceiling,
    )


# ── the games ────────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Run:
    """The game going on, and the count of those that ended."""

    #: Mulberry32's state.
    state: int
    #: One's own chips now, and the rounds played in this game.
    chips: int
    rounds: int = 0
    #: The games that ended, those of them that emptied the other's purse, and their rounds.
    games: int = 0
    won: int = 0
    played: int = 0


def begin(table: Table, seed: int) -> Run:
    """The first game, before its first round."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² - 1")
    return Run(state=seed, chips=table.mine)


def _draw(state: int) -> tuple[int, float]:
    """Mulberry32's next state and its draw in ``[0, 1)``."""
    state = (state + _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return state, ((t ^ (t >> 14)) & _MASK) / 4294967296


def toss(table: Table, run: Run) -> Run:
    """One round; where the last one ended a game, the first of the next."""
    total = table.mine + table.other
    if not 0 < run.chips < total:
        run = replace(run, chips=table.mine, rounds=0)
    state, draw = _draw(run.state)
    stake = 1 if table.stake == "one" else min(run.chips, total - run.chips)
    chips = run.chips + (stake if draw < COINS[table.coin] else -stake)
    ended = not 0 < chips < total
    return Run(
        state=state,
        chips=chips,
        rounds=run.rounds + 1,
        games=run.games + ended,
        won=run.won + (chips == total),
        played=run.played + (run.rounds + 1 if ended else 0),
    )


def games(table: Table, run: Run, more: int) -> Run:
    """Rounds until ``more`` further games have ended, the one going on counted."""
    until = run.games + more
    while run.games < until:
        run = toss(table, run)
    return run
