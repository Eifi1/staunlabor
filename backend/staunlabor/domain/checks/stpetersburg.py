"""What is this game worth?, checked: what Bernoulli's logarithm lets two people pay, by Wikipedia's figures; the average payment of
a bank that has only 2048 francs, by the truncated game of Hayden and Platt; the share of games that pay a stake of five francs
back; what the shortest games bring in four thousand drawn ones; and the average of Buffon's 2048 games, from Poisson's counts.

What is measured is the engine's :func:`price`, :func:`bank_value`, :func:`covers`, :func:`run` and :func:`buffon_mean`, which the
browser port (``simulate/stpetersburg.ts``) is held to.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import st_petersburg as engine

_WIKI = "https://en.wikipedia.org/wiki/St._Petersburg_paradox"
_UTILITY = Source(
    cite="Wikipedia, “St. Petersburg paradox”, §Expected utility theory",
    url=_WIKI,
    quote="with natural log utility, a millionaire ($1,000,000) should be willing to pay up to $20.88, a person with $1,000 should "
    "pay up to $10.95",
)
_STEP = Source(
    cite="Wikipedia, “St. Petersburg paradox”, §St. Petersburg game",
    url=_WIKI,
    quote="with probability 1/2, the player wins 2 dollars; with probability 1/4 the player wins 4 dollars … E = 1/2 · 2 + 1/4 · 4 "
    "+ 1/8 · 8 + 1/16 · 16 + ⋯ = 1 + 1 + 1 + 1 + ⋯",
)
_TRUNCATED = Source(
    cite="B. Y. Hayden, M. L. Platt, “The mean, the median, and the St. Petersburg paradox”, Judgment and Decision Making 4 (4), "
    "2009, §3.3 (a pot that begins at $1)",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC3811154/",
    quote="In the truncated variant of the St. Petersburg gamble, coin-flipping stops if some predetermined maximum payout is "
    "achieved … 10 flips (maximum $1024, EV: $6)",
)
_SHARE = Source(
    cite="M. Peterson, “The St. Petersburg Paradox”, Stanford Encyclopedia of Philosophy",
    url="https://plato.stanford.edu/entries/paradox-stpetersburg/",
    quote="The probability is 1/2 that the player wins no more than $2, and 3/4 that he or she wins no more than $4.",
)
_COUNTS = Source(
    cite="S. D. Poisson, “Recherches sur la probabilité des jugements”, 1837, §50, translated by R. J. Pulskamp",
    url="https://gtfp.cs.rhul.ac.uk/pulskamp/Poisson/Petersburg.pdf",
    quote="In the experience of Buffon, the number m of the series of trials was m = 2048. … a1 = 1061, a2 = 494, a3 = 232, "
    "a4 = 137, a5 = 56, a6 = 29, a7 = 25, a8 = 8, a9 = 6.",
)
_MEAN = Source(
    cite="O. Sheynin, “Theory of Probability. An Elementary Treatise against a Historical Background”, arXiv:1802.03485",
    url="https://arxiv.org/abs/1802.03485",
    quote="Buffon (1777, § 18) reported that 2048 such games resulted in A’s mean gain of 4.9 écus and that only in 6 cases they "
    "consisted of 9 tosses, of the largest number of them.",
)

_PAGE = engine.Setup()
_DRAWN = 4096

CASES: tuple[Case, ...] = (
    Case(
        key="thousand",
        unit="",
        # Printed to a cent.
        expected=lambda: 10.95,
        measured=lambda: engine.price(1000),
        tolerance=0.0005,
        sources=(_UTILITY,),
        setting={"wealth": 1000},
    ),
    Case(
        key="million",
        unit="",
        # The page has 20.874, the source 20.88.
        expected=lambda: 20.88,
        measured=lambda: engine.price(1_000_000),
        tolerance=0.0005,
        sources=(_UTILITY,),
        setting={"wealth": 1_000_000},
    ),
    Case(
        key="bank",
        unit="",
        # Twice the pot and twice the bank: twice the six dollars. The formula with L stands in no source; it gives them.
        expected=lambda: 2 * 6.0,
        measured=lambda: engine.bank_value(2048),
        tolerance=1e-9,
        sources=(_TRUNCATED,),
        derived=True,
        setting={"bank": 2048},
    ),
    Case(
        key="covered",
        unit="%",
        # What does not pay four francs at most pays eight or more: 1 − 3/4.
        expected=lambda: 100 * (1 - 3 / 4),
        measured=lambda: 100 * engine.covers(5),
        tolerance=1e-9,
        sources=(_SHARE,),
        setting={"stake": 5},
    ),
    Case(
        key="first",
        unit="",
        # Half the games, 2 francs each. Of 4096 games the share strays by 1/√4096 = 1.6 % of itself; three times that are allowed.
        expected=lambda: 1 / 2 * 2,
        measured=lambda: 2 * engine.run(_PAGE.seed, _DRAWN).counts[0] / _DRAWN,
        tolerance=0.047,
        sources=(_STEP,),
        setting={"games": _DRAWN},
    ),
    Case(
        key="buffon",
        unit="",
        # 10 057/2048 = 4.91, printed as 4.9.
        expected=lambda: 4.9,
        measured=engine.buffon_mean,
        tolerance=0.01,
        sources=(_COUNTS, _MEAN),
        setting={"games": 2048},
    ),
)
