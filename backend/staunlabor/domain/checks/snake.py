"""The dice snake, checked: a path's chance to land on a die far down the row
against one over the mean step, 2/7; the card trick's failure for 52 cards
valued 1 to 10 against the exact figure Lagarias, Rains and Vanderbei
tabulate; the page's own seeded rows against the two paths' exact chance to
meet; and how fast the chance to stay apart falls with the row's length
against the paper's two bounds on that rate.

The expected values are worked here: the mean step as the source sums it, the
two paths' chance by the paper's leapfrog chain written for two pebbles (a
recursion of its own, not the engine's chain over every set of paths), the
bounds as the roots of the paper's equations by bisection. A share counted
from random rows is allowed three of its standard errors, and the case's words
say why.
"""

from __future__ import annotations

import math
from fractions import Fraction
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import snake as engine

_KRUSKAL = (
    "J. C. Lagarias, E. Rains and R. J. Vanderbei, “The Kruskal Count”, arXiv math/0110143 (2001; in The "
    "Mathematics of Preference, Choice and Order, Springer 2009)"
)
_URL = "https://arxiv.org/abs/math/0110143"

_EXPECTED = Source(
    cite="Wikipedia, “Expected value”, §Examples",
    url="https://en.wikipedia.org/wiki/Expected_value",
    quote="Let X represent the outcome of a roll of a fair six-sided die. More specifically, X will be the number "
    "of pips showing on the top face of the die after the toss. The possible values for X are 1, 2, 3, 4, 5, and "
    "6, all of which are equally likely with a probability of 1/6. The expectation of X is \\operatorname{E}[X] = "
    "1 \\cdot \\frac{1}{6} + 2 \\cdot \\frac{1}{6} + 3\\cdot\\frac{1}{6} + 4\\cdot\\frac{1}{6} + "
    "5\\cdot\\frac{1}{6} + 6\\cdot\\frac{1}{6} = 3.5.",
)
_RENEWAL = Source(
    cite="Wikipedia, “Renewal theory”, §Renewal function and §Key renewal theorem, Renewal theorem",
    url="https://en.wikipedia.org/wiki/Renewal_theory",
    quote="We define the renewal function as the expected value of the number of jumps observed up to some time t: "
    "m(t) = \\operatorname{E}[X_t]. […] Let X be a renewal process with renewal function m(t) and interrenewal "
    "mean \\mu. […] Considering g(x)=\\mathbb{I}_{[0, h]}(x) for any h>0 gives as a special case the renewal "
    "theorem: m(t+h)-m(t)\\rightarrow \\frac{h}{\\mu} as t\\rightarrow \\infty",
)
_TABLE = Source(
    cite=f"{_KRUSKAL}, §5, Table 5.2, the column “uniform”, row 1",
    url=_URL,
    quote="For the actual Kruskal count we consider a standard deck of 52 cards, and we assume that the subject "
    "draws a key card using a uniform distribution from the set of available key card values. […] For "
    "simulations of the i.i.d. uniform deck distribution, an “exact” calculation was done using an enlarged "
    "Markov chain […] The table gives failure probabilities in which the magician’s strategy is to choose as "
    "first key card the j-th card […] The final column of Table 5.2 presents the failure probabilities for the "
    "i.i.d. uniform deck distribution on {1, 2, ..., 10}. […] Table 5.2, row 1, column uniform: 0.150944",
)
_COINCIDE = Source(
    cite=f"{_KRUSKAL}, §1",
    url=_URL,
    quote="For any given deck two different secret numbers produce two different sequences of key cards, but if "
    "the two sequences ever have a key card in common, then they coincide from that point on, and arrive at the "
    "same tapped card.",
)
_LEAPFROG = Source(
    cite=f"{_KRUSKAL}, §4, the leapfrog chain, (4.1) and (4.2a)",
    url=_URL,
    quote="After this is done, the person having his pebble furthest behind in the deck moves it to his next key "
    "card. […] For i \\ne 0 the transition from i to j is determined by the value v of the key card by v = "
    "\\operatorname{sign}(i)(i - j), so that p_{ij} = \\frac{1}{B} if 1 \\le \\operatorname{sign}(i)(i - j) \\le "
    "B, 0 otherwise […] As long as their sequences of key cards remain disjoint, these key card values are "
    "independent random variables, and their relative positions of current key cards are described by "
    "transitions of the leapfrog chain. This persists until they have a key card in common, i.e. until the state "
    "0 is reached on the leapfrog chain.",
)
_RATE = Source(
    cite=f"{_KRUSKAL}, §4, Theorem 4.1, (4.13) and Theorem 4.2",
    url=_URL,
    quote="Theorem 4.1. For fixed B there is a positive constant \\alpha_B such that Prob[t > N] = "
    "\\exp(-\\alpha_B N (1 + o(1))) as N \\to \\infty. […] Lemmas 4.1 and 4.2 when combined yield the bounds "
    "P^+_{N,B} \\ge Prob[t > N] \\ge P^-_{N,B} […] Theorem 4.2. For fixed B as N \\to \\infty one has "
    "P^\\pm_{N,B} = \\exp(-\\alpha^\\pm_B N (1 + o(1))) where \\frac{1}{2}\\alpha^-_B is the unique root \\alpha of "
    "\\sum_{i=1}^{B-1} \\exp(i\\alpha) = B, and \\frac{1}{2}\\alpha^+_B is the unique root of "
    "\\sum_{i=1}^{B-1} \\exp((i + 1)\\alpha) = B.",
)
_MOMENTS = Source(
    cite="Wikipedia, “Binomial distribution”, §Properties, Expected value and variance",
    url="https://en.wikipedia.org/wiki/Binomial_distribution",
    quote="If X ~ B(n, p), that is, X is a binomially distributed random variable, n being the total number of "
    "experiments and p the probability of each experiment yielding a successful result, then the expected value "
    "of X is: \\operatorname{E}[X] = np. […] The variance is: \\operatorname{Var}(X) = npq = np(1 - p).",
)
_STANDARD_ERROR = Source(
    cite="Wikipedia, “Standard error”, §Standard error of the sample mean, Exact value",
    url="https://en.wikipedia.org/wiki/Standard_error",
    quote="The mean value calculated from the sample, \\bar{x}, will have an associated standard error on the mean, "
    "{\\sigma}_\\bar{x}, given by: {\\sigma}_\\bar{x} = \\frac{\\sigma}{\\sqrt{n}}.",
)

#: The page's row: sixty six-sided dice, paths from the first die and the
#: second, the most rows the page throws, from the exhibit's seed.
_DICE = 60
_SIDES = 6
_STARTS = (1, 2)
_ROWS = 10_000
_SEED = 1975
#: The paper's deck: 52 cards valued 1 to 10 at random, the magician on the first.
_CARDS = 52
_VALUES = 10
_TABLE_MISS = 0.150944


def _mean_step(sides: int) -> Fraction:
    """The source's sum: each face times its chance."""
    return sum((Fraction(a, sides) for a in range(1, sides + 1)), Fraction(0))


def _landing() -> float:
    """The renewal theorem with h = 1: the jumps between die N − 1 and die N,
    the chance die N is landed on, tend to one over the mean step."""
    return float(1 / _mean_step(_SIDES))


@cache
def _apart(gap: int, ahead: int, sides: int) -> Fraction:
    """The leapfrog chain for two pebbles, the one behind ``gap`` dice back, the
    one in front ``ahead`` dice from the row's end: the chance they never share
    a die. The one behind moves by ``v``, each ``1/B``; ``v = gap`` is the state
    0, the paths met; ``v < gap`` leaves it behind; ``v > gap`` leapfrogs, the
    other now behind by ``v − gap``, unless that leaves the row."""
    total = Fraction(0)
    for v in range(1, sides + 1):
        if v < gap:
            total += _apart(gap - v, ahead, sides)
        elif v > gap:
            over = v - gap
            total += 1 if over > ahead else _apart(over, ahead - over, sides)
    return total / sides


def _two_paths() -> float:
    """The page's two paths in the page's row, from the chain."""
    first, second = _STARTS
    return float(1 - _apart(second - first, _DICE - second, _SIDES))


def _rows_share() -> float:
    return engine.tally(_DICE, _SIDES, _STARTS, _ROWS, _SEED) / _ROWS


def _rows_tolerance() -> float:
    """Three standard errors of the share of the rows, √(p·(1 − p)/R), over p:
    a run strays further about three times in a thousand."""
    p = _two_paths()
    return 3 * math.sqrt(p * (1 - p) / _ROWS) / p


def _root(total, target: float) -> float:
    """The root of ``total(α) = target`` by bisection, ``total`` rising from
    below the target at 0."""
    low, high = 0.0, 1.0
    for _ in range(200):
        middle = (low + high) / 2
        if total(middle) < target:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _bounds(sides: int) -> tuple[float, float]:
    """Theorem 4.2's α⁺ and α⁻ for a die of ``sides`` faces: twice the roots."""
    b = sides
    minus = 2 * _root(lambda a: sum(math.exp(i * a) for i in range(1, b)), b)
    plus = 2 * _root(lambda a: sum(math.exp((i + 1) * a) for i in range(1, b)), b)
    return plus, minus


def _rate_middle() -> float:
    plus, minus = _bounds(_SIDES)
    return (plus + minus) / 2


def _rate_tolerance() -> float:
    """Half the span between the bounds, over their middle: anywhere between
    them passes."""
    plus, minus = _bounds(_SIDES)
    return (minus - plus) / (minus + plus)


CASES: tuple[Case, ...] = (
    Case(
        key="landing",
        unit="",
        expected=_landing,
        measured=lambda: engine.landing(_DICE, _SIDES),
        # The sequence settles on 2/7 geometrically; at the sixtieth die it is
        # 5.5e-9 off: a part in ten million allows that and nothing more.
        tolerance=1e-7,
        sources=(_EXPECTED, _RENEWAL),
        derived=True,
        setting={"dice": _DICE, "sides": _SIDES},
    ),
    Case(
        key="cards",
        unit="",
        expected=lambda: _TABLE_MISS,
        measured=lambda: engine.magician_miss(_CARDS, _VALUES),
        # The table's six decimals: half a unit in the last place.
        tolerance=0.5e-6 / _TABLE_MISS,
        sources=(_TABLE,),
        setting={"dice": _CARDS, "sides": _VALUES},
    ),
    Case(
        key="rows",
        unit="",
        expected=_two_paths,
        measured=_rows_share,
        tolerance=_rows_tolerance(),
        sources=(_COINCIDE, _LEAPFROG, _MOMENTS, _STANDARD_ERROR),
        derived=True,
        setting={
            "dice": _DICE,
            "sides": _SIDES,
            "starts": " ".join(str(s) for s in _STARTS),
            "rows": _ROWS,
            "seed": _SEED,
        },
    ),
    Case(
        key="rate",
        unit="",
        expected=_rate_middle,
        measured=lambda: engine.fade(_SIDES),
        tolerance=_rate_tolerance(),
        sources=(_RATE,),
        derived=True,
        setting={"dice": _DICE, "sides": _SIDES},
    ),
)
