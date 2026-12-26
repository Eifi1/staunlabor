"""How many children until a girl?, checked: the children a family needs, by the geometric distribution, with an even chance and with
the natural one; the families' own share of girls, a series for the logarithm of two; the families that ever get more girls than
boys, by the central binomial coefficient; a boy's siblings, by the distribution's variance; and the share of girls among a hundred
thousand drawn families, by Basu and de Jong's statement that stopping leaves the ratio at birth alone.

What is measured is the engine's :func:`expected` and :func:`village`, which the browser port (``simulate/firstgirl.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stopping_rule as engine

_GEOMETRIC_URL = "https://en.wikipedia.org/wiki/Geometric_distribution"
_MEAN = Source(
    cite="Wikipedia, “Geometric distribution”, §Moments and cumulants",
    url=_GEOMETRIC_URL,
    quote="The expected value and variance of a geometrically distributed random variable X defined over ℕ is E(X) = 1/p, "
    "var(X) = (1 − p)/p².",
)
_CHANCE = Source(
    cite="Wikipedia, “Geometric distribution”, §Definition",
    url=_GEOMETRIC_URL,
    quote="If the probability of success on each trial is p, then the probability that the k-th trial is the first success is "
    "Pr(X = k) = (1 − p)^(k−1) p",
)
_LOGARITHM = Source(
    cite="Wikipedia, “Natural logarithm of 2”, §Series representations",
    url="https://en.wikipedia.org/wiki/Natural_logarithm_of_2",
    quote="ln 2 = Σ (n = 1 to ∞) 1/(2ⁿ n).",
)
_RATIO = Source(
    cite="Wikipedia, “Human sex ratio”",
    url="https://en.wikipedia.org/wiki/Human_sex_ratio",
    quote="If there are 105,000 males and 100,000 females, the ratio of males to females is 1.05 and the proportion of males is 51.2%.",
)
_WORDS = Source(
    cite="Wikipedia, “Central binomial coefficient”",
    url="https://en.wikipedia.org/wiki/Central_binomial_coefficient",
    quote="1, 2, 6, 20, 70, 252, 924, 3432, 12870, 48620, … The same central binomial coefficient is also the number of words of "
    "length 2n made up of A and B within which, as one reads from left to right, there are never more B's than A's at any point.",
)
_BIRTHS = Source(
    cite="D. Basu, R. de Jong, “Son Targeting Fertility Behavior: Some Consequences and Determinants”, Demography 47, 2010 "
    "(DSB: differential stopping behavior)",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC3000027/",
    quote="Note that DSB does not affect the sex ratio at birth (SRB), defined as male births per 100 female births.",
)

_PAGE = engine.Setup()
_LONG = {"rule": "girl", "most": engine.MOST_HIGH, "girl_pct": 50}

CASES: tuple[Case, ...] = (
    Case(
        key="children",
        unit="",
        expected=lambda: 1 / 0.5,
        # The page stops at 20 children, the source never: one part in a million.
        measured=lambda: engine.expected("girl", engine.MOST_HIGH, 50).size,
        tolerance=2e-6,
        sources=(_MEAN,),
        setting=_LONG,
    ),
    Case(
        key="own",
        unit="%",
        expected=lambda: 100 * math.log(2),
        measured=lambda: 100 * engine.expected("girl", engine.MOST_HIGH, 50).by_family,
        tolerance=1e-6,
        sources=(_CHANCE, _LOGARITHM),
        derived=True,
        setting=_LONG,
    ),
    Case(
        key="ahead",
        unit="%",
        # Of the 4096 rows of twelve children, 924 never have more girls than boys.
        expected=lambda: 100 * (1 - 924 / 2**12),
        measured=lambda: 100 * engine.expected("ahead", 12, 50).ahead,
        tolerance=1e-9,
        sources=(_WORDS,),
        derived=True,
        setting={"rule": "ahead", "most": 12, "girl_pct": 50},
    ),
    Case(
        key="natural",
        unit="",
        expected=lambda: 205 / 100,
        # The ceiling of 20 children again: 1.5 parts in a million.
        measured=lambda: engine.expected("girl", engine.MOST_HIGH, 100 * 100 / 205).size,
        tolerance=3e-6,
        sources=(_RATIO, _MEAN),
        derived=True,
        setting={"rule": "girl", "most": engine.MOST_HIGH, "girl_pct": 100 * 100 / 205},
    ),
    Case(
        key="siblings",
        unit="",
        # The boys are the children before the last: mean 1, variance 2, so 1² + 2 siblings for each on average.
        expected=lambda: (2 + 1**2) / 1,
        # The rare families cut off at 20 children count for many siblings: 19 parts in a million.
        measured=lambda: engine.expected("girl", engine.MOST_HIGH, 50).boy_siblings or 0.0,
        tolerance=3e-5,
        sources=(_MEAN,),
        derived=True,
        setting=_LONG,
    ),
    Case(
        key="drawn",
        unit="%",
        # 200 000 children: the share strays by 0.11 points, 0.22 % of itself; three times that are allowed.
        expected=lambda: 50.0,
        measured=lambda: 100 * engine.village(engine.Setup(families=engine.MOST_FAMILIES)).shares.by_child,
        tolerance=0.0067,
        sources=(_BIRTHS,),
        setting={"rule": "girl", "most": 12, "girl_pct": 50, "families": engine.MOST_FAMILIES, "seed": _PAGE.seed},
    ),
)
