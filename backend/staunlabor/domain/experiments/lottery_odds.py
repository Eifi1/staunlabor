"""Six numbers and a lucky one: one tip in the Swiss Lotto, played draw after draw until the jackpot comes.

**The game** as Swisslos's rules have it («Swiss Lotto, Spielregeln und Teilnahmebedingungen», version 3.6, art. 2, 6, 9, 10
and 11, read on 2026-12-25): six numbers out of 42 and one lucky number out of six, CHF 2.50 a tip, two draws a week, eight
ranks from "six and the lucky number" down to "three without it"; one tip wins in one rank only.

**The odds** (:func:`odds`). Of the ``C(42, 6)`` equally likely draws ``C(6, k)·C(36, 6 − k)`` hit ``k`` of the tip's numbers
(Wikipedia, "Lottery mathematics"); the lucky number is hit once in six, apart from them.

**The wait** (:func:`by_then`). Draws know nothing of one another, so a tip that wins with ``p`` has won at least once in ``n``
draws with ``1 − (1 − p)ⁿ``, and the first win comes after ``1/p`` draws on average.

**The play** (:func:`advance`) really draws: seven numbers of Mulberry32 a draw, six of them for the numbers by Floyd's way of
taking six out of 42 without a repeat, one for the lucky number. It stops at the jackpot.

**The money** (:func:`figures`). A win in ranks 3 to 8 counts as the average prize Swisslos expects, rank 2 as its highest sum,
one million. The jackpot's sum differs from draw to draw: it is not counted.

What it leaves out: the "Replay" number (one in 13 gives the stake back as new tips), the second tip every slip must have, who
else has the same tip and shares the prize, and that a prize depends on how many win it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: The balls in the drum, how many are drawn and marked, and the lucky numbers to choose one from.
POOL = 42
MARKS = 6
LUCKY = 6
#: Two draws a week, 52 weeks.
DRAWS_A_YEAR = 104
#: One tip in one draw.
TIP_CHF = 2.5
#: The ranks: how many numbers must be right, and whether the lucky one too.
RANKS = ((6, True), (6, False), (5, True), (5, False), (4, True), (4, False), (3, True), (3, False))
#: What a win counts here, rank by rank: the average Swisslos expects, for rank 2 the most, and naught for the jackpot.
PRIZES_CHF = (0, 1_000_000, 10_000, 1_000, 150, 75, 25, 10)

_MASK = 0xFFFFFFFF
#: Mulberry32's step.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Tip:
    """What is marked on the slip, and the seed the draws come from."""

    numbers: tuple[int, ...] = (3, 12, 17, 26, 34, 41)
    lucky: int = 5
    #: The page's preview: its third draw hits three numbers and the lucky one. The page itself takes a new seed each time.
    seed: int = 2349

    def __post_init__(self) -> None:
        if len(self.numbers) != MARKS or len(set(self.numbers)) != MARKS:
            raise ValueError("a tip has six different numbers")
        if not all(isinstance(n, int) and 1 <= n <= POOL for n in self.numbers):
            raise ValueError("the numbers are from 1 to 42")
        if not (isinstance(self.lucky, int) and 1 <= self.lucky <= LUCKY):
            raise ValueError("the lucky number is from 1 to 6")
        if not (isinstance(self.seed, int) and 0 <= self.seed <= _MASK):
            raise ValueError("the seed is a whole number of 32 bits")


@dataclass(frozen=True)
class Play:
    """How far the game has come: the draws, the wins in each rank, the last draw and where the random numbers stand."""

    draws: int
    hits: tuple[int, ...]
    #: The last draw's six numbers in order, and its lucky number; empty and 0 before the first.
    drawn: tuple[int, ...]
    drawn_lucky: int
    state: int


@dataclass(frozen=True)
class LotteryFigures:
    years: float
    #: What the tips cost, and what the wins counted; the jackpot is not among them.
    staked_chf: float
    won_chf: float
    #: What ranks 3 to 8 bring by then on average.
    expected_chf: float
    #: The chance to have had the jackpot by then.
    jackpot_chance: float


def fresh(tip: Tip) -> Play:
    return Play(0, (0,) * len(RANKS), (), 0, tip.seed)


def advance(tip: Tip, play: Play, draws: int) -> Play:
    """The play ``draws`` draws later, or at the jackpot, whichever comes first; after it nothing is drawn any more."""
    if not (isinstance(draws, int) and draws >= 0):
        raise ValueError("draws are counted in whole numbers")
    hits, state, done = list(play.hits), play.state, 0
    drawn, lucky = list(play.drawn), play.drawn_lucky
    while done < draws and hits[0] == 0:
        drawn = []
        for top in range(POOL - MARKS + 1, POOL + 1):
            state = (state + _STEP) & _MASK
            ball = 1 + math.floor(_share(state) * top)
            drawn.append(top if ball in drawn else ball)
        state = (state + _STEP) & _MASK
        lucky = 1 + math.floor(_share(state) * LUCKY)
        right = sum(ball in tip.numbers for ball in drawn)
        if right >= RANKS[-1][0]:
            hits[2 * (MARKS - right) + (lucky != tip.lucky)] += 1
        done += 1
    return replace(
        play, draws=play.draws + done, hits=tuple(hits), drawn=tuple(sorted(drawn)), drawn_lucky=lucky, state=state
    )


def _share(state: int) -> float:
    """Mulberry32's number in [0, 1) for a state."""
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + ((t ^ (t >> 7)) * (t | 61) & _MASK)) & _MASK
    return (t ^ (t >> 14)) / 4294967296


def odds() -> tuple[float, ...]:
    """For each rank, one tip in how many wins in it."""
    tips = math.comb(POOL, MARKS) * LUCKY
    return tuple(
        tips / (math.comb(MARKS, right) * math.comb(POOL - MARKS, MARKS - right) * (1 if lucky else LUCKY - 1))
        for right, lucky in RANKS
    )


def at_least(right: int) -> float:
    """One tip in how many has ``right`` numbers or more, whatever the lucky number."""
    return 1 / sum(1 / one_in for (needs, _), one_in in zip(RANKS, odds(), strict=True) if needs >= right)


def by_then(one_in: float, draws: float) -> float:
    """The chance that what happens once in ``one_in`` draws has happened at least once in ``draws``."""
    return -math.expm1(draws * math.log1p(-1 / one_in))


def figures(play: Play) -> LotteryFigures:
    chances = odds()
    back = sum(prize / one_in for prize, one_in in zip(PRIZES_CHF[2:], chances[2:], strict=True))
    return LotteryFigures(
        years=play.draws / DRAWS_A_YEAR,
        staked_chf=play.draws * TIP_CHF,
        won_chf=sum(count * prize for count, prize in zip(play.hits, PRIZES_CHF, strict=True)),
        expected_chf=play.draws * back,
        jackpot_chance=by_then(chances[0], play.draws),
    )
