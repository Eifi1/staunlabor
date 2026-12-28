"""Good odds, too much staked, checked: Thorp's coin that wins 53 of 100 tosses, with its share of fastest growth, its rate and the
share from which the money shrinks; staking everything for five tosses; and the middle and the average of three hundred tosses at a
fifth staked, as Haghani and Dewey reckon them for 25 dollars.

What is measured is the engine's :func:`figures`, which the browser port (``simulate/howmuchbet.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import kelly_criterion as engine

_THORP = "https://gwern.net/doc/statistics/decision/2006-thorp.pdf"
_CITE = "E. O. Thorp, “The Kelly Criterion in Blackjack, Sports Betting, and the Stock Market”, Handbook of Asset and Liability Management 1, 2006"
_BEST = Source(
    cite=f"{_CITE}, Example 2.1",
    url=_THORP,
    quote="f∗ = p − q = .53 − .47 = .06. Thus 6% of current capital should be wagered on each play in order to cause Xn to grow at "
    "the fastest rate possible consistent with zero probability of ever going broke.",
)
_EVEN = Source(
    cite=f"{_CITE}, Example 2.1",
    url=_THORP,
    quote="Solving the equation g(f) = .53 log(1 + f) + .47 log(1 − f) = 0 numerically on a computer yields fc = .11973−.",
)
_RATE = Source(
    cite=f"{_CITE}, Example 2.1",
    url=_THORP,
    quote="Calculation yields a growth coefficient of g(f∗) = f(.06) = .001801",
)
_RUIN = Source(
    cite=f"{_CITE}, §2",
    url=_THORP,
    quote="Thus, to maximize expected gain we should bet all of our resources at each trial. … However, the probability of ruin is "
    "given by 1 − p^n",
)
_HAGHANI = "V. Haghani, R. Dewey, “Rational Decision-Making Under Uncertainty: Observed Betting Patterns on a Biased Coin”, arXiv:1701.01427, §5"
_MIDDLE = Source(
    cite=f"{_HAGHANI}, footnote 13",
    url="https://arxiv.org/abs/1701.01427",
    quote="The median outcome of 180 heads (0.6*300) and 120 tails would produce an outcome of only $10,504 ($25*1.2^180 * 0.8^120), "
    "much below the $3,220,637 expected value.",
)
_AVERAGE = Source(
    cite=_HAGHANI,
    url="https://arxiv.org/abs/1701.01427",
    quote="The expected gain of each flip, betting the Kelly fraction, is 4% and so the expected value of 300 flips is $25 * (1 + "
    ".04)^300 = $3,220,637!",
)

_COIN = engine.Setup(chance_pct=53, share_pct=6)
_FIFTH = engine.Setup(chance_pct=60, share_pct=20, tosses=300)

CASES: tuple[Case, ...] = (
    Case(
        key="best",
        unit="%",
        expected=lambda: 6.0,
        measured=lambda: engine.figures(_COIN).best_pct,
        tolerance=1e-9,
        sources=(_BEST,),
        setting={"chance_pct": 53, "share_pct": 6},
    ),
    Case(
        key="rate",
        unit="%",
        # The source gives the logarithm's rate, to four digits; the page the growth it makes, in per cent.
        expected=lambda: 100 * math.expm1(0.001801),
        measured=lambda: engine.figures(_COIN).growth_pct,
        tolerance=3e-4,
        sources=(_RATE,),
        derived=True,
        setting={"chance_pct": 53, "share_pct": 6},
    ),
    Case(
        key="even",
        unit="%",
        # Printed ".11973−": a little under it. The page has 11.9712.
        expected=lambda: 11.973,
        measured=lambda: engine.figures(_COIN).even_pct,
        tolerance=3e-4,
        sources=(_EVEN,),
        setting={"chance_pct": 53, "share_pct": 12},
    ),
    Case(
        key="allin",
        unit="%",
        expected=lambda: 100 * (1 - 0.6**5),
        measured=lambda: engine.figures(engine.Setup(chance_pct=60, share_pct=100, tosses=5)).broke_pct,
        tolerance=1e-9,
        sources=(_RUIN,),
        setting={"chance_pct": 60, "share_pct": 100, "tosses": 5},
    ),
    Case(
        key="middle",
        unit="",
        # From 25 dollars to 100 francs: four times as much. Printed to a dollar.
        expected=lambda: 4 * 10_504.0,
        measured=lambda: engine.figures(_FIFTH).middle,
        tolerance=1e-4,
        sources=(_MIDDLE,),
        derived=True,
        setting={"chance_pct": 60, "share_pct": 20, "tosses": 300},
    ),
    Case(
        key="average",
        unit="",
        expected=lambda: 4 * 3_220_637.0,
        measured=lambda: engine.figures(_FIFTH).average,
        tolerance=1e-6,
        sources=(_AVERAGE,),
        derived=True,
        setting={"chance_pct": 60, "share_pct": 20, "tosses": 300},
    ),
)
