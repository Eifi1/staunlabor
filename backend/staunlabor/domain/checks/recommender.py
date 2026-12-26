"""Who likes what you like, checked: the worked example of the GroupLens paper of 1994, its likeness of −0.8, its likeness of 1 and
its guess of 4.56; the same reader with every star turned round, whose guess has to turn round too; a strict and a mild reader of one
taste, a star apart, their likenesses worked out by Python's own correlation; and the town without tastes and without chance, where
the plain mean of a film misses by the viewers' own strictness and the rounding alone.

What is measured is the engine's :func:`guess` and :func:`town`, which the browser port (``simulate/recommender.ts``) is held to.
"""

from __future__ import annotations

import math
import statistics

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import nearest_taste as engine

_PAPER = (
    "P. Resnick, N. Iacovou, M. Suchak, P. Bergstrom, J. Riedl, “GroupLens: An Open Architecture for Collaborative Filtering of "
    "Netnews”, CSCW 1994, §Predicting Scores"
)
_PAPER_URL = "https://presnick.people.si.umich.edu/papers/cscw94/GroupLens.htm"
_GUESS = Source(
    cite=f"{_PAPER}, figure 5 and the formula after it",
    url=_PAPER_URL,
    quote="K₆ pred = 3 + (2 r_KM − r_KL)/(|r_KM| + |r_KL|) = 3 + (2 − (−.8))/(|1| + |−.8|) = 4.56",
)
_LEE = Source(
    cite=f"{_PAPER}, figure 5 and the formula after it",
    url=_PAPER_URL,
    quote="r_KL = Cov(K, L)/(σ_K σ_L) = … = (−2 − 2 − 2 − 2)/(√10 √10) = −0.8",
)
_MEG = Source(
    cite=_PAPER,
    url=_PAPER_URL,
    quote="Similarly, Ken's correlation coefficient with Meg is +1 and with Nan is 0.",
)
_TURNED = Source(
    cite=_PAPER,
    url=_PAPER_URL,
    quote="If two users would be perfectly correlated, but the first mistakenly thinks 1 is a good score and 5 is bad, the two will "
    "be negatively correlated and a 1 score from the first will result in a prediction of 5 for the second.",
)
_STRICT = Source(
    cite=_PAPER,
    url=_PAPER_URL,
    quote="The score prediction system is robust with respect to certain differences of interpretation of the rating scale. If two "
    "users are perfectly correlated, but one user gives only scores between 3 and 5 and the other only scores between 1 and 3, a 5 "
    "score from the first user will result in a prediction of 3 for the second.",
)
_SHARES = Source(
    cite="Y. Koren, R. Bell, C. Volinsky, “Matrix Factorization Techniques for Recommender Systems”, Computer 42 (8), 2009, "
    "§Adding biases, eq. 3",
    url="https://datajobs.com/data-science-repo/Recommender-Systems-%5BNetflix%5D.pdf",
    quote="b_ui = µ + b_i + b_u … the parameters b_u and b_i indicate the observed deviations of user u and item i, respectively, "
    "from the average.",
)
_EVEN = Source(
    cite="Wikipedia, “Continuous uniform distribution”",
    url="https://en.wikipedia.org/wiki/Continuous_uniform_distribution",
    quote="the variance is … (b − a)²/12.",
)
_SUM = Source(
    cite="Wikipedia, “Variance”",
    url="https://en.wikipedia.org/wiki/Variance",
    quote="the variance of a sum of uncorrelated random variables is equal to the sum of their variances.",
)

_PAGE = engine.Setup()
_KEN = (1, 5, 0, 2, 4)
_MILD = (5, 3, 4, 4, 2)


def _by_hand(stars: tuple[int, ...]) -> float:
    """The guess for one who has rated all five films, with the standard library's correlation."""
    likeness = [statistics.correlation(stars, row[:5]) for row in engine.EIGHT]
    above = [row[5] - statistics.fmean(row[:5]) for row in engine.EIGHT]
    pushes = math.sumprod(likeness, above) / sum(map(abs, likeness))
    return statistics.fmean(stars) + pushes


def _value(stars: tuple[int, ...], table: engine.Table) -> float:
    return engine.guess(stars, table).value or math.nan


CASES: tuple[Case, ...] = (
    Case(
        key="ken",
        unit="",
        # 3 + (2 · 1 + 1 · 0.8)/(1 + 0.8) = 4.556.
        expected=lambda: 3 + (2 - (-0.8)) / (1 + 0.8),
        measured=lambda: _value(_KEN, "paper"),
        tolerance=1e-9,
        sources=(_GUESS,),
        setting={"table": "paper", "stars": "15024"},
    ),
    Case(
        key="lee",
        unit="",
        expected=lambda: (-2 - 2 - 2 - 2) / (math.sqrt(10) * math.sqrt(10)),
        measured=lambda: engine.guess(_KEN, "paper").voices[0].likeness,
        tolerance=1e-9,
        sources=(_LEE,),
        setting={"table": "paper", "stars": "15024"},
    ),
    Case(
        key="meg",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: engine.guess(_KEN, "paper").voices[1].likeness,
        tolerance=1e-9,
        sources=(_MEG,),
        setting={"table": "paper", "stars": "15024"},
    ),
    Case(
        key="turned",
        unit="",
        # Every star s becomes 6 − s, so the guess does too: 6 − 4.556 = 1.444.
        expected=lambda: 6 - (3 + (2 - (-0.8)) / (1 + 0.8)),
        measured=lambda: _value((5, 1, 0, 4, 2), "paper"),
        tolerance=1e-9,
        sources=(_TURNED, _GUESS),
        setting={"table": "paper", "stars": "51042"},
        derived=True,
    ),
    Case(
        key="strict",
        unit="",
        # The mild reader's guess by hand, 4.463, less one star.
        expected=lambda: _by_hand(_MILD) - 1,
        measured=lambda: _value((4, 2, 3, 3, 1), "eight"),
        tolerance=1e-9,
        sources=(_STRICT,),
        setting={"table": "eight", "stars": "42331"},
        derived=True,
    ),
    Case(
        key="shares",
        unit="",
        # √(0.5² + 1/12) = 0.577: the viewers' strictness and the rounding to whole stars. Ten films and a hundred newcomers
        # leave some luck in it: a tenth is allowed.
        expected=lambda: math.sqrt(0.5**2 + 1 / 12),
        measured=lambda: engine.town(_PAGE.seed, 0, 0)[0][0],
        tolerance=0.1,
        sources=(_SHARES, _EVEN, _SUM),
        setting={"seed": 1994, "taste": 0, "chance": 0},
        derived=True,
    ),
)
