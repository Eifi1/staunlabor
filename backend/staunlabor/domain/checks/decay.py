"""Decay with dice, checked: the half-life of the box against the
ln(2)/ln(6/5) worked out for radioactive dice, the mean count after four
throws against their (5/6)ᵗ·N₀, the curve three half-lives on against the
eighth the decay law leaves, the band after four throws against the binomial
spread of the dice still in, a thousand dice's stay against the six throws a
die lasts on average, and a die that goes on a six or a one.

Exact fractions and the sources' formulas here; the engine's stepped mean
and variance, its decay curve and its seeded dice there: the page's own
functions. A mean counted from random dice is allowed three of its standard
errors, and the case's words say why.
"""

from __future__ import annotations

import math
from fractions import Fraction
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import decay as engine

_DICE = Source(
    cite="The Institute of Mathematics and its Applications, “Radioactive Dice”, the solution sheet (2011), "
    "Method 2 and Method 1",
    url="https://cdn.ima.org.uk/wp/wp-content/uploads/2015/12/radioactive-dice-solution.pdf",
    quote="If we start with N_0 radioactive dice, after one throw we will lose (1/6) N_0 of them and be left with "
    "(5/6) N_0 of them. […] Repeating this reasoning we find that after 3 throws we are left with (5/6)^3 N_0, and "
    "so on, so that after t throws we are left with (5/6)^t N_0 radioactive dice. When (5/6)^t N_0 equals N_0/2 we "
    "can replace t by τ, the half-life. By taking logs of both sides of the equation (5/6)^τ N_0 = N_0/2 we find, "
    "after a little rearrangement, that τ = ln(2)/ln(6/5), or τ ≈ 3.80. […] (Method 1:) taking the limit as δt→0, "
    "dN/dt = -(1/6)N . […] τ = 6ln(2), or τ ≈ 4.16.",
)
_HALF_LIFE = Source(
    cite="Wikipedia, “Exponential decay”, introduction and §Measuring rates of decay, Half-life",
    url="https://en.wikipedia.org/wiki/Exponential_decay",
    quote="The solution to this equation (see derivation below) is: N(t) = N_0 e^{-\\lambda t}, where N(t) is the "
    "quantity at time t, N_0 = N(0) is the initial quantity, that is, the quantity at time t = 0. […] The half-life "
    "can be written in terms of the decay constant, or the mean lifetime, as: t_{1/2} = \\frac{\\ln (2)}{\\lambda} "
    "= \\tau \\ln (2). When this expression is inserted for \\tau in the exponential equation above, and ln 2 is "
    "absorbed into the base, this equation becomes: N(t) = N_0 2^{-t/t_{1/2}}. Thus, the amount of material left "
    "is 2^{−1} = 1/2 raised to the (whole or fractional) number of half-lives that have passed. Thus, after 3 "
    "half-lives there will be 1/2^3 = 1/8 of the original material left.",
)
_MOMENTS = Source(
    cite="Wikipedia, “Binomial distribution”, §Properties, Expected value and variance",
    url="https://en.wikipedia.org/wiki/Binomial_distribution",
    quote="If X ~ B(n, p), that is, X is a binomially distributed random variable, n being the total number of "
    "experiments and p the probability of each experiment yielding a successful result, then the expected value "
    "of X is: \\operatorname{E}[X] = np. […] The variance is: \\operatorname{Var}(X) = npq = np(1 - p).",
)
_TOTAL_VARIANCE = Source(
    cite="Wikipedia, “Law of total variance”, introduction",
    url="https://en.wikipedia.org/wiki/Law_of_total_variance",
    quote="Formally, if X and Y are random variables on the same probability space, and Y has finite variance, then: "
    "\\operatorname{Var}(Y) = \\operatorname{E}\\left[\\operatorname{Var}(Y \\mid X)\\right] + "
    "\\operatorname{Var}\\!\\left(\\operatorname{E}[Y \\mid X]\\right).",
)
_GEOMETRIC = Source(
    cite="Wikipedia, “Geometric distribution”, §Moments and cumulants",
    url="https://en.wikipedia.org/wiki/Geometric_distribution",
    quote="The expected value and variance of a geometrically distributed random variable X defined over "
    "\\mathbb{N} is \\operatorname{E}(X) = \\frac{1}{p}, \\qquad \\operatorname{var}(X) = \\frac{1-p}{p^2}. […] "
    'For example, when rolling a six-sided die until landing on a "1", the average number of rolls needed is '
    "\\frac{1}{1/6} = 6",
)
_STANDARD_ERROR = Source(
    cite="Wikipedia, “Standard error”, §Standard error of the sample mean, Exact value",
    url="https://en.wikipedia.org/wiki/Standard_error",
    quote="The mean value calculated from the sample, \\bar{x}, will have an associated standard error on the mean, "
    "{\\sigma}_\\bar{x}, given by: {\\sigma}_\\bar{x} = \\frac{\\sigma}{\\sqrt{n}}.",
)
_SIX_OR_ONE = Source(
    cite="D. M. Harrison, “Radioactive Half-Life”, a module of the First Year Physics Laboratory, University of "
    "Toronto (2005), Part One and Part Three",
    url="https://faraday.physics.utoronto.ca/IYearLab/Renewal/Modules/HalfLife/HalfLife.pdf",
    quote="Let us assume that when a die has a six facing up, that this corresponds to it having decayed since the "
    "starting point. […] Imagine that we decide that if a die comes up either six or one that corresponds to it "
    'having decayed. Question 9 : What is the probability that one of the die will have "decayed" after the first '
    "trial? Questions 10 : What is the half-life in seconds of the dice for this case?",
)

#: The exhibit's die: a six goes out, one face in six.
_SIX = Fraction(1, 6)
#: Four throws: a little under one half-life.
_FOUR = 4
#: The most dice the page throws, for the stay of a die.
_MANY = engine.MOST_DICE


def _setting(
    dice: int = engine.EXHIBIT_DICE, marked: int = engine.EXHIBIT_MARKED, **more: int
) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the box's dice, the die and its faces
    taken out, and for a run its seed."""
    return {"dice": dice, "sides": engine.EXHIBIT_SIDES, "marked": marked, **more}


def _exhibit_p() -> float:
    return engine.chance(engine.EXHIBIT_SIDES, engine.EXHIBIT_MARKED)


@cache
def _many() -> engine.Run:
    """A thousand dice, the most the page throws, from the exhibit's seed."""
    return engine.throw(_MANY, engine.EXHIBIT_SIDES, engine.EXHIBIT_MARKED, engine.EXHIBIT_SEED)


def _stay() -> float:
    """The throws a die of the thousand stayed, on average, the last counted."""
    lifetimes = _many().lifetimes
    return sum(lifetimes) / len(lifetimes)


def _stay_tolerance() -> float:
    """Three standard errors of the thousand dice's mean stay, σ/√N with the
    geometric distribution's σ = √(1 − p)/p, over its expected 1/p: a run
    strays further about three times in a thousand."""
    p = float(_SIX)
    return 3 * (math.sqrt(1 - p) / p) / math.sqrt(_MANY) / (1 / p)


def _binomial_spread() -> float:
    """√(N₀·qᵏ·(1 − qᵏ)): each of the N₀ dice is still in after k throws with
    the chance qᵏ, whatever the others do, so the count is binomial."""
    left = (1 - _SIX) ** _FOUR
    return math.sqrt(float(engine.EXHIBIT_DICE * left * (1 - left)))


CASES: tuple[Case, ...] = (
    Case(
        key="half_life",
        unit="",
        expected=lambda: math.log(2) / math.log(6 / 5),
        measured=lambda: engine.figures(engine.EXHIBIT_DICE, engine.EXHIBIT_SIDES, engine.EXHIBIT_MARKED).half_life,
        # One logarithm of 6/5 here, of 1 − 1/6 there: rounding only.
        tolerance=1e-12,
        sources=(_DICE, _HALF_LIFE),
        setting=_setting(),
    ),
    Case(
        key="four_throws",
        unit="",
        expected=lambda: float(engine.EXHIBIT_DICE * (1 - _SIX) ** _FOUR),
        measured=lambda: engine.curve(engine.EXHIBIT_DICE, _exhibit_p(), _FOUR).mean[_FOUR],
        # Four products of 5/6 in floats against the exact fraction.
        tolerance=1e-12,
        sources=(_DICE,),
        setting=_setting(),
    ),
    Case(
        key="three_half_lives",
        unit="",
        expected=lambda: engine.EXHIBIT_DICE / 8,
        measured=lambda: engine.expected(
            engine.EXHIBIT_DICE,
            _exhibit_p(),
            3 * engine.figures(engine.EXHIBIT_DICE, engine.EXHIBIT_SIDES, engine.EXHIBIT_MARKED).half_life,
        ),
        # A logarithm and an exponential: rounding only.
        tolerance=1e-12,
        sources=(_HALF_LIFE,),
        setting=_setting(),
    ),
    Case(
        key="spread",
        unit="",
        expected=_binomial_spread,
        measured=lambda: engine.curve(engine.EXHIBIT_DICE, _exhibit_p(), _FOUR).spread[_FOUR],
        # Four steps of the variance in floats, then a root: rounding only.
        tolerance=1e-12,
        sources=(_MOMENTS, _TOTAL_VARIANCE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="stay",
        unit="",
        expected=lambda: float(1 / _SIX),
        measured=_stay,
        tolerance=_stay_tolerance(),
        sources=(_GEOMETRIC, _STANDARD_ERROR),
        derived=True,
        setting=_setting(_MANY, seed=engine.EXHIBIT_SEED),
    ),
    Case(
        key="six_or_one",
        unit="",
        expected=lambda: math.log(2) / math.log(3 / 2),
        measured=lambda: engine.figures(engine.EXHIBIT_DICE, engine.EXHIBIT_SIDES, 2).half_life,
        # As the half-life of the sixes: rounding only.
        tolerance=1e-12,
        sources=(_SIX_OR_ONE, _HALF_LIFE),
        derived=True,
        setting=_setting(marked=2),
    ),
)
