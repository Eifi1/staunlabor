"""Rock, paper, scissors against a reader of habits (the page ``rockpaper``): the computer notes what you throw after a win, a draw and a
loss, and bets on your next throw.

**The computer.** The three throws stand in a circle, each beating the one before it, so a throw is the last one plus a step: the same
again, the one that would have beaten it (*up*), or the one it would have beaten (*down*). After every round the computer enters your
step in a notebook of nine numbers, in the row of how the round before had ended for you. That is a Markov chain whose state is the
result (L. Wang and others, Sci. Rep. 10, 13873, 2020, read people with Markov chains of one to ten of their last throws; the results as
states are B. J. Dyson and others', Sci. Rep. 6, 20479, 2016). For its next throw it takes the row that applies and plays the best reply
to it: the throw that would have won most points against the steps noted there. Where the notebook does not decide, it draws a lot. It
chooses before the reader throws.

**The stand-in** throws in the reader's place, for the page's ten rounds at once and for the statistics: in a share ``habit_pct`` of
its rounds it follows the habit Dyson's participants leaned to (stay after a win, up after a draw, down after a loss), in the others it
draws a lot. Its share is the page's to set and no measurement: in Dyson's experiment the leanings were small.

**The statistics** (:func:`figures`) are drawn, :data:`GAMES` games of :data:`ROUNDS` rounds each; what luck alone does is exact: a
round adds +1, 0 or -1 with a third each, a variance of 2/3, and the variances add up.

**What it leaves out**: patterns longer than one round, a liking for one of the three throws by itself, readers who change their habit
because they are being read, and forgetting: an old round counts as much as the last.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The three throws, each beating the one before it, the first the last.
ITEMS = ("rock", "paper", "scissors")
#: How a round ends for the reader, by (reader's throw - computer's) modulo 3.
RESULTS = ("draw", "win", "loss")
#: A throw after another, by their difference modulo 3.
STEPS = ("same", "up", "down")
#: The stand-in's habitual step after a draw, a win and a loss.
HABIT = (1, 0, 2)
#: The share of rounds in which the stand-in follows its habit, %.
HABIT_PCT = (0, 100)
#: The rounds of a game in the statistics, and the games drawn for them.
ROUNDS = 30
GAMES = 2000
#: Mulberry32's step and range.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF

Throws = tuple[int, ...]
Row = tuple[int, int, int]


@dataclass(frozen=True)
class Setup:
    """The stand-in's habit, %, and the seed of all lots."""

    habit_pct: int = 50
    #: Chosen among a hundred: its first game ends near the mean of the many (10 points; other seeds' end anywhere from 0 to 22).
    seed: int = 2018

    def __post_init__(self) -> None:
        if not isinstance(self.habit_pct, int) or not HABIT_PCT[0] <= self.habit_pct <= HABIT_PCT[1]:
            raise ValueError("the habit is a whole number from 0 to 100 %")
        if not isinstance(self.seed, int) or not 0 <= self.seed <= _MASK:
            raise ValueError("a seed is a whole number from 0 to 2^32 - 1")


@dataclass(frozen=True)
class GameFigures:
    """What :data:`GAMES` games of :data:`ROUNDS` rounds come to: the computer's mean lead, and the shares in which it and the stand-in lead."""

    lead: float
    computer_ahead: float
    you_ahead: float


def _lot(seed: int, index: int) -> float:
    """The lot with this number, from 0 to under 1: mulberry32, jumped to its place."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def result(you: int, computer: int) -> int:
    """How a round ends for the reader, a place in :data:`RESULTS`."""
    return (you - computer) % 3


def notebook(you: Throws, computer: Throws) -> tuple[Row, Row, Row]:
    """How often each step came after a draw, a win and a loss."""
    book = [[0, 0, 0] for _ in RESULTS]
    for n in range(1, len(you)):
        book[result(you[n - 1], computer[n - 1])][(you[n] - you[n - 1]) % 3] += 1
    draw, win, loss = ((row[0], row[1], row[2]) for row in book)
    return draw, win, loss


def points(row: Row) -> Row:
    """What the computer would have won against the steps in ``row`` with the reader's last throw, the one up from it, and the one down."""
    same, up, down = row
    return down - up, same - down, up - same


def _choose(row: Row, last: int, lot: float) -> int:
    won = points(row)
    best = [step for step in range(len(STEPS)) if won[step] == max(won)]
    return (last + best[int(lot * len(best))]) % 3


def reply(you: Throws, computer: Throws, seed: int) -> int:
    """The computer's next throw, chosen from the rounds so far alone."""
    lot = _lot(seed, 2 * len(you))
    if not you:
        return int(len(ITEMS) * lot)
    return _choose(notebook(you, computer)[result(you[-1], computer[-1])], you[-1], lot)


def stand_in(you: Throws, computer: Throws, setup: Setup) -> int:
    """The stand-in's next throw."""
    lot, habit = _lot(setup.seed, 2 * len(you) + 1), setup.habit_pct / 100
    if you and lot < habit:
        return (you[-1] + HABIT[result(you[-1], computer[-1])]) % 3
    # What is left of the lot decides; in the first round, before any result, all of it.
    return int(3 * lot) if not you else min(2, int(3 * (lot - habit) / (1 - habit)))


def lead(you: Throws, computer: Throws) -> int:
    """The rounds the computer has won, less those the reader has."""
    ends = [result(y, c) for y, c in zip(you, computer, strict=True)]
    return ends.count(2) - ends.count(1)


def luck(rounds: int) -> float:
    """Two standard deviations of the lead after so many rounds of pure chance."""
    return 2 * math.sqrt(2 * rounds / 3)


def figures(setup: Setup) -> GameFigures:
    """The stand-in against the computer, many games, each on the lots of a seed of its own."""
    leads = []
    for game in range(GAMES):
        lots = Setup(setup.habit_pct, (setup.seed + game) & _MASK)
        you: Throws = ()
        computer: Throws = ()
        for _ in range(ROUNDS):
            # Both choose before either sees the other's throw.
            throws = stand_in(you, computer, lots), reply(you, computer, lots.seed)
            you, computer = (*you, throws[0]), (*computer, throws[1])
        leads.append(lead(you, computer))
    return GameFigures(
        lead=sum(leads) / GAMES,
        computer_ahead=sum(end > 0 for end in leads) / GAMES,
        you_ahead=sum(end < 0 for end in leads) / GAMES,
    )
