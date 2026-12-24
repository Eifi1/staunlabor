"""Which machine pays more, checked: ten coins in each of two machines, the wrong pick counted as a majority of
nineteen votes; no test at all, which gives away half the coins' difference; the best test length for a hundred coins,
every length tried in fractions; Auer, Cesa-Bianchi and Fischer's bound for UCB1; Lai and Robbins' growth, as their
paper quotes it; and a hundred players of the ε-greedy rule against the coins it gives away for certain.

Read: Auer, Cesa-Bianchi and Fischer (2002) from Cesa-Bianchi's own page at Milan, its figure 1 on the page image;
Slivkins' book (arXiv 1904.07272), chapter 1; Wikipedia's article from its wikitext. Lai and Robbins (1985) was not
read: their result comes through Auer's paper.

What is measured is the engine as the page runs it (:func:`figures`, :func:`bounds`, :func:`players`); the expected
values are worked out here from the sources' formulas, never by the engine's distributions.
"""

from __future__ import annotations

import math
from fractions import Fraction
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import learning_bandit as engine

_URL_AUER = "https://homes.di.unimi.it/~cesabian/Pubblicazioni/ml-02.pdf"
_CITE_AUER = (
    "P. Auer, N. Cesa-Bianchi, P. Fischer, “Finite-time Analysis of the Multiarmed Bandit Problem”, "
    "Machine Learning 47 (2002) 235, doi:10.1023/A:1013689704352"
)
_REGRET = Source(
    cite=f"{_CITE_AUER}, §1",
    url=_URL_AUER,
    quote="Then the regret of A after n plays is defined by µ* n − Σ_{j=1}^{K} µ_j IE[T_j(n)] where µ* = max_{1≤i≤K} "
    "µ_i and IE[·] denotes expectation. Thus the regret is the expected loss due to the fact that the policy does not "
    "always play the best machine.",
)
_THEOREM = Source(
    cite=f"{_CITE_AUER}, theorem 1",
    url=_URL_AUER,
    quote="For all K > 1, if policy UCB1 is run on K machines having arbitrary reward distributions P1, …, PK with "
    "support in [0, 1], then its expected regret after any number n of plays is at most [8 Σ_{i:µ_i<µ*} (ln n/Δ_i)] + "
    "(1 + π²/3)(Σ_{j=1}^{K} Δ_j) where µ1, …, µK are the expected values of P1, …, PK.",
)
_LAI_ROBBINS = Source(
    cite=f"{_CITE_AUER}, §1, on Lai and Robbins (1985)",
    url=_URL_AUER,
    quote="Lai and Robbins also proved that this regret is the best possible. Namely, for any allocation strategy and "
    "for any suboptimal machine j, IE[T_j(n)] ≥ (ln n)/D(p_j ‖ p*) asymptotically, provided that the reward "
    "distributions satisfy some mild assumptions.",
)
_FIRST = Source(
    cite="A. Slivkins, Introduction to Multi-Armed Bandits, §1.2, algorithm 1.1, “Explore-First with parameter N”",
    url="https://arxiv.org/abs/1904.07272",
    quote="1 Exploration phase: try each arm N times; 2 Select the arm â with the highest average reward (break ties "
    "arbitrarily); 3 Exploitation phase: play arm â in all remaining rounds.",
)
_EPSILON = Source(
    cite="Wikipedia, “Multi-armed bandit”, §Semi-uniform strategies",
    url="https://en.wikipedia.org/wiki/Multi-armed_bandit",
    quote="Epsilon-greedy strategy: The best lever is selected for a proportion 1 − ε of the trials, and a lever is "
    "selected at random (with uniform probability) for a proportion ε. A typical parameter value might be ε = 0.1, "
    "but this can vary widely depending on circumstances and predilections.",
)

_BETTER = Fraction(3, 5)
_WORSE = Fraction(2, 5)
_CHANCES = (0.6, 0.4)
_COINS = 100
_TEN = 10


def _wrong_by_votes(tries: int) -> Fraction:
    """The worse machine's points and the better one's blanks are ``2m`` votes of chance 0.4 each, since 1 − 0.6 = 0.4:
    the pick is wrong when they are the majority, a tie counting half, which is the majority of ``2m − 1`` votes."""
    votes = 2 * tries - 1
    if votes < 0:
        return Fraction(1, 2)
    return sum(
        (math.comb(votes, k) * _WORSE**k * (1 - _WORSE) ** (votes - k) for k in range(tries, votes + 1)), Fraction(0)
    )


def _best_by_votes() -> int:
    """Every test length for a hundred coins, in fractions: the one that gives away the least."""
    gap = _BETTER - _WORSE
    return min(range(_COINS // 2 + 1), key=lambda m: gap * (m + (_COINS - 2 * m) * _wrong_by_votes(m)))


@cache
def _explorers() -> float:
    """What the page's hundred ε-greedy players give away; kept, since a million coins take seconds."""
    return engine.players("epsilon", _CHANCES, engine.Setup().seed, engine.PLAYERS).waste[-1]


def _setting(coins: int, tries: int, players: int = 0) -> dict[str, float | str]:
    return {
        "chance_a": _CHANCES[0],
        "chance_b": _CHANCES[1],
        "coins": float(coins),
        "tries": float(tries),
        "players": float(players),
    }


CASES: tuple[Case, ...] = (
    Case(
        key="pick",
        unit="",
        # At least 10 of 19 votes of 0.4 each: 0.186092.
        expected=lambda: float(_wrong_by_votes(_TEN)),
        measured=lambda: engine.figures(engine.Setup(*_CHANCES, _COINS, _TEN)).wrong,
        # The engine's two distributions in floating point: rounding only.
        tolerance=1e-12,
        sources=(_FIRST,),
        setting=_setting(_COINS, _TEN),
        derived=True,
    ),
    Case(
        key="ends",
        unit="",
        # Half of a hundred coins, each 0.2 of a point: 10.
        expected=lambda: float((_BETTER - _WORSE) * _COINS / 2),
        measured=lambda: engine.figures(engine.Setup(*_CHANCES, _COINS, 0)).waste,
        tolerance=1e-12,
        sources=(_REGRET, _FIRST),
        setting=_setting(_COINS, 0),
        derived=True,
    ),
    Case(
        key="best",
        unit="",
        # 13 in each: 4.875763 points given away; 14 gives 4.879 and 12 gives 4.885.
        expected=lambda: float(_best_by_votes()),
        measured=lambda: float(engine.figures(engine.Setup(*_CHANCES, _COINS, 0)).best_tries),
        # A whole number either way.
        tolerance=1e-12,
        sources=(_FIRST, _REGRET),
        setting=_setting(_COINS, 13),
        derived=True,
    ),
    Case(
        key="bound",
        unit="",
        # 8·ln 10000/0.2 + (1 + π²/3)·0.2 = 369.271589.
        expected=lambda: 8 * math.log(10_000) / 0.2 + (1 + math.pi**2 / 3) * 0.2,
        measured=lambda: engine.bounds(_CHANCES, engine.LONG_RUN).ceiling,
        tolerance=1e-12,
        sources=(_THEOREM,),
        setting=_setting(_COINS, 13, engine.PLAYERS),
    ),
    Case(
        key="floor",
        unit="",
        # D = 0.4·ln(2/3) + 0.6·ln(3/2) = 0.2·ln 1.5, so 0.2·ln 10000/D = ln 10000/ln 1.5 = 22.715494.
        expected=lambda: math.log(10_000) / math.log(1.5),
        measured=lambda: engine.bounds(_CHANCES, engine.LONG_RUN).floor,
        tolerance=1e-12,
        sources=(_LAI_ROBBINS,),
        setting=_setting(_COINS, 13, engine.PLAYERS),
    ),
    Case(
        key="explorer",
        unit="",
        # One coin in ten at random, half of them into the worse machine, 0.2 of a point each: 100 of 10,000.
        expected=lambda: 0.1 / 2 * 0.2 * 10_000,
        measured=_explorers,
        # The hundred give away 106.7: on top of the sure 100 come the coins put in before the better one is found.
        tolerance=0.1,
        sources=(_EPSILON, _REGRET),
        setting=_setting(_COINS, 13, engine.PLAYERS),
        derived=True,
    ),
)
