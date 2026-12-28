"""Rock, paper, scissors, checked: the score of a game as Wang and others count it; no gain against a reader who draws lots; and derived:
how far luck carries, how often it alone puts the computer ahead, what a known habit is worth a round, and what learning costs against a
reader who is all habit.

The page draws the browser port (``simulate/rockpaper.ts``), held to this engine by ``simulate/cases``. The expected values are worked
from the sources' numbers and formulas, never the engine's.
"""

from __future__ import annotations

import math
from fractions import Fraction

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rock_paper_scissors as engine

_SCORE = Source(
    cite="L. Wang, W. Huang, Y. Li, J. Evans, S. He, Multi-AI competing and winning against humans in iterated Rock-Paper-Scissors game, "
    "Scientific Reports 10, 13873 (2020), Results",
    url="https://doi.org/10.1038/s41598-020-70544-7",
    quote="Against one player, multi-AI with a combination of 5 models had a score of 151 (i.e., 198 wins, 55 draws and only 47 losses).",
)
_NO_GAIN = Source(
    cite='Wikipedia, "Rock paper scissors", Strategies',
    url="https://en.wikipedia.org/wiki/Rock_paper_scissors",
    quote="It is impossible to gain an advantage over an opponent that chooses their move uniformly at random. However, it is possible "
    "to gain a significant advantage over a non-random player by predicting their move",
)
_VARIANCE = Source(
    cite='Wikipedia, "Variance", Sum of uncorrelated variables',
    url="https://en.wikipedia.org/wiki/Variance",
    quote="One reason for the use of the variance in preference to other measures of dispersion is that the variance of the sum (or the "
    "difference) of uncorrelated random variables is the sum of their variances",
)
_THIRDS = Source(
    cite="B. J. Dyson, J. M. P. Wilbiks, R. Sandhu, G. Papanicolaou, J. Lintag, Negative outcomes evoke cyclic irrational decisions in "
    "Rock, Paper, Scissors, Scientific Reports 6, 20479 (2016)",
    url="https://doi.org/10.1038/srep20479",
    quote="In other words, each of the three items should be played with random distribution but equal probability (33.33%).",
)
_BEST_REPLY = Source(
    cite="B. J. Dyson and others, Scientific Reports 6, 20479 (2016), quoting an earlier paper",
    url="https://doi.org/10.1038/srep20479",
    quote="a best reply being a strategy that maximizes a player’s payoff, given the strategy chosen by the other player",
)


def _throws(wins: int, draws: int, losses: int) -> int:
    """The engine's score of a game with so many rounds won, drawn and lost by the computer: paper, rock and scissors against rock."""
    return engine.lead((0,) * (wins + draws + losses), (1,) * wins + (0,) * draws + (2,) * losses)


def _luck_ahead(rounds: int) -> float:
    """How often thirds alone put one side ahead, %: all courses counted, the level ones left out, half of the rest."""
    ways = {0: 1}
    for _ in range(rounds):
        after: dict[int, int] = {}
        for at, count in ways.items():
            for step in (-1, 0, 1):
                after[at + step] = after.get(at + step, 0) + count
        ways = after
    return float(50 * (1 - Fraction(ways[0], 3**rounds)))


def _all_habit() -> float:
    """The lead after the statistics' rounds against pure habit: the computer wins every round but those in a situation new to it.

    The first round is drawn, and so is the first after each result; a drawn round ends each way with a third. ``known(k)`` drawn rounds
    are still to come if the reader has lost before and ``k`` of the two other results are new, ``unknown(k)`` if he has not.
    """
    third = Fraction(1, 3)

    def known(k: int) -> Fraction:
        return Fraction(0) if k == 0 else k * third * (1 + known(k - 1))

    def unknown(k: int) -> Fraction:
        lost_or_met = (1 + (2 - k)) * third * (1 + known(k))
        return lost_or_met + (k * third * (1 + unknown(k - 1)) if k else 0)

    return float(30 - (1 + unknown(2)))


def _setting(habit_pct: int) -> dict[str, float | str]:
    return {"habit_pct": habit_pct, "seed": engine.Setup().seed}


CASES: tuple[Case, ...] = (
    Case(
        key="score",
        unit="",
        expected=lambda: 151,
        measured=lambda: _throws(198, 55, 47),
        tolerance=1e-9,
        sources=(_SCORE,),
        # Nothing to set: another computer's game.
        setting={},
    ),
    Case(
        key="nogain",
        unit="",
        expected=lambda: 0,
        measured=lambda: engine.figures(engine.Setup(habit_pct=0)).lead,
        # Absolute: the mean of 2000 games scatters by √20/√2000 = 0.1.
        tolerance=0.3,
        sources=(_NO_GAIN,),
        setting=_setting(0),
    ),
    Case(
        key="ahead",
        unit="%",
        expected=lambda: _luck_ahead(30),
        measured=lambda: 100 * engine.figures(engine.Setup(habit_pct=0)).computer_ahead,
        # The share of 2000 games scatters by 1.1 points of 45.6.
        tolerance=0.05,
        sources=(_THIRDS,),
        derived=True,
        setting=_setting(0),
    ),
    Case(
        key="luck",
        unit="",
        expected=lambda: math.sqrt(80),
        measured=lambda: engine.luck(30),
        tolerance=1e-9,
        sources=(_THIRDS, _VARIANCE),
        derived=True,
        setting=_setting(0),
    ),
    Case(
        key="known",
        unit="",
        expected=lambda: 0.5,
        # Half habit, half lot: of six steps after a win, four stay, one goes up, one down.
        measured=lambda: max(engine.points((4, 1, 1))) / 6,
        tolerance=1e-9,
        sources=(_BEST_REPLY, _THIRDS),
        derived=True,
        setting=_setting(50),
    ),
    Case(
        key="allhabit",
        unit="",
        expected=_all_habit,
        measured=lambda: engine.figures(engine.Setup(habit_pct=100)).lead,
        # The mean of 2000 games scatters by about 0.03.
        tolerance=0.005,
        sources=(_BEST_REPLY, _THIRDS),
        derived=True,
        setting=_setting(100),
    ),
)
