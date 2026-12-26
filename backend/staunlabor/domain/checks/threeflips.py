"""Three coins against three, checked: the chances of the second row against three heads and against two heads and a tail, as Nishiyama
and Humble give them; two rows that stand even, by Wikipedia; the fourteen tosses until three heads come, by Nishiyama; the tosses a
game takes, by Miller's formula; and the games drawn from a seed.

What is measured is the engine's :func:`duel` and :func:`match`, which the browser port (``simulate/threeflips.ts``) is held to.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import penney_game as engine

_WIKI = "https://en.wikipedia.org/wiki/Penney%27s_game"
_ODDS = Source(
    cite="Y. Nishiyama, S. Humble, “Winning odds”, Plus Magazine 55, 2010",
    url="https://plus.maths.org/os/issue55/features/nishiyama/index",
    quote="Player B selecting THH in response to Player A's choice of HHH gives him a 7/8 or 87.5% chance of winning, selecting THH "
    "in response to HHT gives a 3/4 or 75% chance of winning",
)
_EVEN = Source(
    cite="Wikipedia, “Penney's game”, §Analysis using probability tree diagrams",
    url=_WIKI,
    quote="Thus, with “HTT” against “THT”, the probability for player 2 to win is 1/2.",
)
_WAIT = Source(
    cite="Y. Nishiyama, “Pattern matching probabilities and paradoxes”, Osaka Keidai Ronshu 63 (4), 2012, §4 (A is HHH, B is THH)",
    url="https://www.i-repository.net/il/user_contents/02/G0000031Repository/repository/keidaironshu_063_004_269-276.pdf",
    quote="doubling them we have average wait times of 14 and 8",
)
_LENGTH = Source(
    cite="J. B. Miller, “Penney's Game Odds From No-Arbitrage”, arXiv:1904.09888, §4.1",
    url="https://arxiv.org/abs/1904.09888",
    quote="the expected waiting time until pattern A or B occurs at trial τ, is given by … (R_A(A) × R_B(B) − R_A(B) × R_B(A)) / "
    "(R_A(A) + R_B(B) − [R_A(B) + R_B(A)])",
)
_TWO_TO_ONE = Source(
    cite="Wikipedia, “Penney's game”, §Analysis of the three-bit game",
    url=_WIKI,
    quote="1st player's choice: HTT; 2nd player's choice: HHT; odds in favour of 2nd player: 2 to 1",
)

_PAGE = engine.Setup()
_DRAWN = 4096


def _drawn() -> float:
    return 100 * engine.match(_PAGE.seed, _DRAWN, "HTT", "HHT").won / _DRAWN


CASES: tuple[Case, ...] = (
    Case(
        key="heads",
        unit="%",
        expected=lambda: 87.5,
        measured=lambda: 100 * engine.duel("HHH", "THH").chance,
        tolerance=1e-9,
        sources=(_ODDS,),
        setting={"first": "HHH", "second": "THH"},
    ),
    Case(
        key="pair",
        unit="%",
        expected=lambda: 75.0,
        measured=lambda: 100 * engine.duel("HHT", "THH").chance,
        tolerance=1e-9,
        sources=(_ODDS,),
        setting={"first": "HHT", "second": "THH"},
    ),
    Case(
        key="even",
        unit="%",
        expected=lambda: 50.0,
        measured=lambda: 100 * engine.duel("HTT", "THT").chance,
        tolerance=1e-9,
        sources=(_EVEN,),
        setting={"first": "HTT", "second": "THT"},
    ),
    Case(
        key="wait",
        unit="",
        expected=lambda: 14.0,
        measured=lambda: engine.duel("HHH", "THH").wait_first,
        tolerance=1e-9,
        sources=(_WAIT,),
        setting={"first": "HHH", "second": "THH"},
    ),
    Case(
        key="length",
        unit="",
        # The payments of the bets: three heads against themselves 8 + 4 + 2, the answer against itself 8, three heads' end
        # against the answer's beginning none, the answer's end against three heads' beginning 4 + 2.
        expected=lambda: (14 * 8 - 0 * 6) / (14 + 8 - (0 + 6)),
        measured=lambda: engine.duel("HHH", "THH").length,
        tolerance=1e-9,
        sources=(_LENGTH,),
        derived=True,
        setting={"first": "HHH", "second": "THH"},
    ),
    Case(
        key="drawn",
        unit="%",
        # Two games of three. In 4096 the share strays by √(2/3·1/3/4096) = 0.74 points, 1.1 % of itself: three times that.
        expected=lambda: 100 * 2 / 3,
        measured=_drawn,
        tolerance=0.034,
        sources=(_TWO_TO_ONE,),
        setting={"first": "HTT", "second": "HHT", "games": _DRAWN, "seed": _PAGE.seed},
    ),
)
