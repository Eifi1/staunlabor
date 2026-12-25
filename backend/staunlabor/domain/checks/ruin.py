"""Whoever has less is likelier to lose, checked: Wikipedia's two purses of 8 and 5 pennies; Siegrist's 2500 rounds between
50 and 50 dollars; Grinstead and Snell's formula for an unfair coin with a wheel's 18 red pockets of 37; what Siegrist says
twice as many chips do to the chance; his bold player with an eighth of the money; and a thousand of the page's drawn games
against the share they should win.

The plan's row named Wikipedia's "Gambler's ruin", "Roulette" and "Martingale (betting system)", all read on 2026-12-25; the
rounds and the bold play are Kyle Siegrist's *Random*, chapter "Games of Chance", read there. The doubling player of
"Martingale" has no case: the page does not play him.

There is no time loop: the page draws the browser port (``simulate/ruin.ts``), held to this engine by ``simulate/cases``.
The expected values are worked out here from the sources' formulas, in fractions, never by the engine.
"""

from __future__ import annotations

from fractions import Fraction

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gamblers_ruin as engine

_PENNIES = Source(
    cite="Wikipedia, “Gambler's ruin”, §Fair coin flipping",
    url="https://en.wikipedia.org/wiki/Gambler%27s_ruin",
    quote="Consider a coin-flipping game with two players where each player has a 50% chance of winning with each flip of "
    "the coin. After each flip of the coin the loser transfers one penny to the winner. The game ends when one player has "
    "all the pennies. … In the first case say player one (P1) has 8 pennies and player two (P2) were to have 5 pennies then "
    "the probability of each losing is: P1 = 5/(8+5) = 5/13 = 0.3846 or 38.46%",
)
_TIMID_CITE = "K. Siegrist, “Random”, 12. Games of Chance, 10. Timid Play"
_TIMID_URL = "https://www.randomservices.org/random/games/Timid.html"
_ROUNDS = Source(
    cite=f"{_TIMID_CITE}, “The Expected Number of Trials”",
    url=_TIMID_URL,
    quote="For many parameter settings, the expected number of games is surprisingly large. For example, suppose that "
    r"\(p = \frac{1}{2}\) and the target fortune is 100. … If the initial fortune is 50, the expected number of games is 2500.",
)
_FINER = Source(
    cite=f"{_TIMID_CITE}, “Increasing the Bet”",
    url=_TIMID_URL,
    quote=r"The win probability functions are related as follows: \[ f(2 x, 2 a) = f(x, a) \frac{(q / p)^x + 1}{(q / p)^a + 1}, "
    r"\quad x \in \{0, 1, \ldots, a\} \] In particular \(f(2 x, 2 a) \lt f(x, a)\) if \(p \lt \frac{1}{2}\)",
)
_UNFAIR = Source(
    cite="C. M. Grinstead, J. L. Snell, “Introduction to Probability”, §12.2 Gambler's Ruin",
    url="https://stats.libretexts.org/Bookshelves/Probability_Theory/"
    "Introductory_Probability_(Grinstead_and_Snell)/12%3A_Random_Walks/12.02%3A_Gambler's_Ruin",
    quote=r"Therefore, \[\begin{aligned} q_z & =1-\frac{(q / p)^z-1}{(q / p)^M-1} \\ & =\frac{(q / p)^M-(q / p)^z}{(q / p)^M-1} "
    r". \end{aligned}\]",
)
_WHEEL = Source(
    cite="Wikipedia, “Roulette”, §House edge",
    url="https://en.wikipedia.org/wiki/Roulette",
    quote="Without details, for a bet, black (or red), the rule is determined as … and the profitability "
    r"\(M[\xi] = \frac{1}{37}(18 \cdot r - 18 \cdot r - r) = -\frac{r}{37}\).",
)
_BOLD = Source(
    cite="K. Siegrist, “Random”, 12. Games of Chance, 11. Bold Play",
    url="https://www.randomservices.org/random/games/Bold.html",
    quote="Recall that with the strategy of bold play in red and black, the gambler on each trial bets either her entire "
    "fortune or the amount needed to reach the target fortune, whichever is smaller. … In particular, "
    r"\(F_p\left(\frac{1}{8}\right) = p^3\)",
)

#: Red on a wheel with one zero, and the chance to lose over it.
_RED = Fraction(18, 37)
_RATIO = (1 - _RED) / _RED
#: The drawn games' number: enough that three standard errors are a sixth of the quarter, 75 rounds a game.
_GAMES = 1000


def _reach(mine: int, total: int) -> Fraction:
    """1 - q_z, by Grinstead and Snell's formula, one chip a round on red."""
    return (_RATIO**mine - 1) / (_RATIO**total - 1)


def _setting(mine: int, other: int, coin: str = "fair", stake: str = "one") -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"mine": float(mine), "other": float(other), "coin": coin, "stake": stake}


def _shown(mine: int, other: int, coin: str = "fair", stake: str = "one") -> engine.RuinFigures:
    return engine.figures(engine.Table(mine, other, coin, stake))


def _drawn() -> float:
    table = engine.Table(5, 15)
    return engine.games(table, engine.begin(table, engine.START_SEED), _GAMES).won / _GAMES


CASES: tuple[Case, ...] = (
    Case(
        key="pennies",
        unit="",
        # 8 pennies against 5, a fair coin: the 8 are gone first with 5/13 = 38.46 %.
        expected=lambda: 5 / 13,
        measured=lambda: _shown(8, 5).ruin,
        tolerance=1e-12,
        sources=(_PENNIES,),
        setting=_setting(8, 5),
    ),
    Case(
        key="long",
        unit="",
        # 50 against 50, a fair coin: 2500 rounds on average.
        expected=lambda: 2500.0,
        measured=lambda: _shown(50, 50).rounds,
        tolerance=1e-12,
        sources=(_ROUNDS,),
        setting=_setting(50, 50),
    ),
    Case(
        key="zero",
        unit="",
        # 10 against 30 on red, one zero: 9.32 %, not a quarter.
        expected=lambda: float(_reach(10, 40)),
        measured=lambda: _shown(10, 30, "zero").chance,
        tolerance=1e-12,
        sources=(_UNFAIR, _WHEEL),
        setting=_setting(10, 30, "zero"),
    ),
    Case(
        key="finer",
        unit="",
        # Every chip changed for two, 20 against 60: 9.32 % falls to 2.61 %.
        expected=lambda: float(_reach(10, 40) * (_RATIO**10 + 1) / (_RATIO**40 + 1)),
        measured=lambda: _shown(20, 60, "zero").chance,
        tolerance=1e-12,
        sources=(_FINER, _WHEEL),
        setting=_setting(20, 60, "zero"),
    ),
    Case(
        key="bold",
        unit="",
        # 1 against 7, everything on red each time: three wins in a row, (18/37)³ = 11.51 %.
        expected=lambda: float(_RED**3),
        measured=lambda: _shown(1, 7, "zero", "all").chance,
        tolerance=1e-12,
        sources=(_BOLD, _WHEEL),
        setting=_setting(1, 7, "zero", "all"),
    ),
    Case(
        key="drawn",
        unit="",
        # 5 against 15, a fair coin: a quarter of the page's first thousand games.
        expected=lambda: 5 / (5 + 15),
        measured=_drawn,
        # Drawn games scatter: three standard errors of a thousand are 0.041 of 0.25.
        tolerance=0.17,
        sources=(_PENNIES,),
        setting=_setting(5, 15),
    ),
)
