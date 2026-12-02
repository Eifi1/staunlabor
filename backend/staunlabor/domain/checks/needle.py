"""Buffon's needle, checked: the exhibit's needles against Buffon's chance
``2l/(πd)``, long needles against his long-needle formula and their crossings
against Barbier's ``2l/(πd)`` for any length, Lazzarini's 3408 needles against
the 355/113 he reported, the band the page draws against the spread of the
estimate, and runs of ten needles against the binomial distribution's scatter.

The needles are the page's: the exhibit's seed, a hundred thousand of them, the
most the page lays. The expected values are the sources' formulas worked by
hand here, never the engine's closed forms; a share counted from random needles
is allowed three of its standard errors, and the case's words say why.
"""

from __future__ import annotations

import math
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import needle as engine

_BUFFON = Source(
    cite="Wikipedia, “Buffon's needle problem”, introduction",
    url="https://en.wikipedia.org/wiki/Buffon%27s_needle_problem",
    quote="The solution for the sought probability p, in the case where the needle length l is not greater than the "
    "width t of the strips, is p=\\frac{2}{\\pi} \\cdot \\frac{l}{t}.",
)
_LONG = Source(
    cite="Wikipedia, “Buffon's needle problem”, §Solution, Case 2: Long needle (l > t)",
    url="https://en.wikipedia.org/wiki/Buffon%27s_needle_problem",
    quote="Thus, performing the above integration, we see that, when l > t, the probability that the needle will "
    "cross at least one line is P = \\frac{2l}{t\\pi} - \\frac{2}{t\\pi}\\left(\\sqrt{l^2 - t^2} + t\\arcsin "
    "\\frac{t}{l} \\right)+1 or P = \\frac{2}{\\pi} \\arccos \\frac{t}{l} + \\frac{2}{\\pi}\\cdot\\frac{l}{t} "
    "\\left(1 - \\sqrt{1 - \\left( \\frac t l \\right)^2 } \\right).",
)
_NOODLE = Source(
    cite="Wikipedia, “Buffon's noodle”, §Bending the needle (Barbier 1860)",
    url="https://en.wikipedia.org/wiki/Buffon%27s_noodle",
    quote="The formula \\tfrac{2\\ell}{\\pi D}, interpreted as the expected number of line crossings, remains valid "
    "even if the needle is bent in any way (subject to the constraint that it must lie in a plane), making it a "
    '"noodle"—an arbitrary plane curve. With this reinterpretation, we can also drop the assumption that the length '
    "of the noodle is no more than the distance between the parallel lines.",
)
_LAZZARINI = Source(
    cite="Wikipedia, “Buffon's needle problem”, §Estimating π (citing Lazzarini 1901 and Badger 1994)",
    url="https://en.wikipedia.org/wiki/Buffon%27s_needle_problem",
    quote="In 1901, Italian mathematician Mario Lazzarini performed Buffon's needle experiment. Tossing a needle "
    "3,408 times, he obtained the well-known approximation 355/113 for π, accurate to six decimal places. […] "
    "Lazzarini chose needles whose length was 5/6 of the width of the strips of wood. In this case, the probability "
    "that the needles will cross the lines is 5/(3π). Thus if one were to drop n needles and get x crossings, one "
    "would estimate π as \\pi \\approx \\frac 53 \\cdot \\frac nx […] or equivalently, x = \\frac{113 n}{213}. […] "
    "Lazzarini performed 3,408 = 213 × 16 trials, making it seem likely that this is the strategy he used to obtain "
    'his "estimate".',
)
_ESTIMATE = Source(
    cite="Wikipedia, “Buffon's needle problem”, §Estimating π",
    url="https://en.wikipedia.org/wiki/Buffon%27s_needle_problem",
    quote="Suppose we drop n needles and find that h of those needles are crossing lines, so P is approximated by "
    "the fraction h/n. This leads to the formula: \\pi \\approx \\frac{2l\\cdot n}{t h}.",
)
_CROSSINGS = Source(
    cite="K. Siegrist, Random (Probability, Mathematical Statistics, Stochastic Processes), §9.1 Buffon's "
    "Problems, The Estimate of π",
    url="https://www.randomservices.org/random/buffon/Buffon.html",
    quote="Again we idealize the physical objects by assuming that the floorboards are uniform and that each has "
    "width 1. We will also assume that the needle has length L < 1 so that the needle cannot cross more than one "
    "crack. […] The number of crack crossings in the first n runs of the experiment is N_n = \\sum_{j=1}^n I_j "
    "which has the binomial distribution with parameters n and 2 L / \\pi. The mean and variance of N_n are "
    "\\E(N_n) = n \\frac{2 L}{\\pi} \\var(N_n) = n \\frac{2 L}{\\pi} \\left(1 - \\frac{2 L}{\\pi}\\right)",
)
_SQUARE_ERROR = Source(
    cite="K. Siegrist, Random (Probability, Mathematical Statistics, Stochastic Processes), §9.1 Buffon's "
    "Problems, The Estimate of π",
    url="https://www.randomservices.org/random/buffon/Buffon.html",
    quote="The mean square error of the estimator of \\frac{1}{\\pi} is \\var \\left( \\frac{N_n}{2 L n} \\right) "
    "= \\frac{\\pi - 2 L}{2 L n \\pi^2} […] On the other hand, the estimator of \\pi is biased; it tends to "
    "overestimate \\pi",
)
_PROPAGATION = Source(
    cite="Wikipedia, “Propagation of uncertainty”, §Example formulae, the row f = aA^b",
    url="https://en.wikipedia.org/wiki/Propagation_of_uncertainty",
    quote="This table shows the variances and standard deviations of simple functions of the real variables A, B "
    "with standard deviations \\sigma_A, \\sigma_B […] f = a A^b […] \\sigma_f \\approx \\left| "
    "{a}{b}{A}^{b-1}{\\sigma_A} \\right| = \\left| \\frac{{f}{b}{\\sigma_A}}{A} \\right|",
)
_BINOMIAL = Source(
    cite="Wikipedia, “Binomial distribution”, the box of its properties",
    url="https://en.wikipedia.org/wiki/Binomial_distribution",
    quote="Variance npq = np(1-p) […] Excess kurtosis \\frac{1-6pq}{npq}",
)
_STANDARD_ERROR = Source(
    cite="Wikipedia, “Standard error”, §Standard error of the sample mean, Exact value",
    url="https://en.wikipedia.org/wiki/Standard_error",
    quote="The mean value calculated from the sample, \\bar{x}, will have an associated standard error on the mean, "
    "{\\sigma}_\\bar{x}, given by: {\\sigma}_\\bar{x} = \\frac{\\sigma}{\\sqrt{n}}.",
)
_SAMPLE_VARIANCE = Source(
    cite="Wikipedia, “Variance”, §Distribution of the sample variance (citing Mood, Graybill and Boes 1974, p. 229)",
    url="https://en.wikipedia.org/wiki/Variance",
    quote="If Y_i are independent and identically distributed, but not necessarily normally distributed, then "
    "\\operatorname{E}\\left[S^2\\right] = \\sigma^2; \\quad \\operatorname{Var}\\left[S^2\\right] = "
    "\\frac{\\sigma^4}{n} \\left(\\kappa - 1 + \\frac{2}{n - 1} \\right) = \\frac{1}{n} \\left(\\mu_4 - "
    "\\frac{n - 3}{n - 1}\\sigma^4\\right), where κ is the kurtosis of the distribution and μ_4 is the fourth "
    "central moment.",
)

#: The long needle: twice the lines' spacing.
_LONG_RATIO = 2.0
#: Lazzarini's needle, 5/6 of the strips' width, his needles and the crossings
#: his 355/113 asks for, x = 113·n/213.
_LAZZARINI_RATIO = 5 / 6
_LAZZARINI_NEEDLES = 3408
_LAZZARINI_CROSSED = 113 * _LAZZARINI_NEEDLES // 213
#: The runs the exhibit's needles are cut into for their scatter: ten each,
#: the page's second button.
_RUN = 10


@cache
def _run(ratio: float) -> engine.Drop:
    """The exhibit's needles, as many as the page lays, at ``ratio``."""
    return engine.drop(ratio, engine.MOST_NEEDLES, engine.EXHIBIT_SEED)


def _hits_share(ratio: float) -> float:
    run = _run(ratio)
    return run.hits / len(run.crossings)


def _three_errors(p: float, needles: int) -> float:
    """Three standard errors of a share counted from ``needles``, over the
    share: √(p(1 − p)/N)/p, the binomial distribution's spread of the count."""
    return 3 * math.sqrt(p * (1 - p) / needles) / p


def _short(ratio: float) -> float:
    """Buffon's p = (2/π)·(l/t), by hand."""
    return 2 / math.pi * ratio


def _long(ratio: float) -> float:
    """The long needle's second form, with the arccos, by hand (the engine
    uses the first, with the arcsin)."""
    t_over_l = 1 / ratio
    return 2 / math.pi * math.acos(t_over_l) + 2 / math.pi * ratio * (1 - math.sqrt(1 - t_over_l**2))


def _noodle_tolerance() -> float:
    """Three standard errors of the mean crossings per needle, over their
    expected 2l/(πd). A needle twice the spacing spans at most two spacings
    across the lines, so it crosses 0, 1 or 2 of them (three only on a set of
    no size): its count's square is at most twice the count, and its variance
    at most 2μ − μ²."""
    mu = _short(_LONG_RATIO)
    return 3 * math.sqrt(2 * mu - mu * mu) / math.sqrt(engine.MOST_NEEDLES) / mu


def _lazzarini_spread() -> float:
    """Siegrist's mean square error of N/(2Ln), the estimate of 1/π, turned
    into the estimate of π, its reciprocal: f = A⁻¹ has σ_f = |f·(−1)·σ_A/A|,
    with f = π and A = 1/π, so σ_f = π²·σ_A."""
    length, n = _LAZZARINI_RATIO, _LAZZARINI_NEEDLES
    return math.pi**2 * math.sqrt((math.pi - 2 * length) / (2 * length * n * math.pi**2))


def _scatter() -> float:
    """The exhibit's needles cut into runs of ten: the variance of their hits
    from run to run, over the runs less one."""
    hits = [
        sum(1 for c in _run(engine.EXHIBIT_RATIO).crossings[i : i + _RUN] if c > 0)
        for i in range(0, engine.MOST_NEEDLES, _RUN)
    ]
    mean = sum(hits) / len(hits)
    return sum((h - mean) ** 2 for h in hits) / (len(hits) - 1)


def _scatter_tolerance() -> float:
    """Three standard deviations of the runs' sample variance, over σ²:
    √((κ − 1 + 2/(M − 1))/M), with the binomial distribution's kurtosis
    κ = 3 + (1 − 6pq)/(npq) for n = 10 needles and M = 10 000 runs."""
    p = _short(engine.EXHIBIT_RATIO)
    q = 1 - p
    runs = engine.MOST_NEEDLES // _RUN
    kappa = 3 + (1 - 6 * p * q) / (_RUN * p * q)
    return 3 * math.sqrt((kappa - 1 + 2 / (runs - 1)) / runs)


def _setting(ratio: float, needles: int, **more: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the needles' length in spacings, how
    many lie on the floor, and the throw's seed where it matters."""
    return {"ratio": ratio, "needles": needles, **more}


_EXHIBIT_RUN = _setting(engine.EXHIBIT_RATIO, engine.MOST_NEEDLES, seed=engine.EXHIBIT_SEED)

CASES: tuple[Case, ...] = (
    Case(
        key="buffon",
        unit="",
        expected=lambda: _short(engine.EXHIBIT_RATIO),
        measured=lambda: _hits_share(engine.EXHIBIT_RATIO),
        tolerance=_three_errors(_short(engine.EXHIBIT_RATIO), engine.MOST_NEEDLES),
        sources=(_BUFFON, _CROSSINGS),
        derived=True,
        setting=_EXHIBIT_RUN,
    ),
    Case(
        key="long",
        unit="",
        expected=lambda: _long(_LONG_RATIO),
        measured=lambda: _hits_share(_LONG_RATIO),
        tolerance=_three_errors(_long(_LONG_RATIO), engine.MOST_NEEDLES),
        sources=(_LONG, _BINOMIAL),
        derived=True,
        setting=_setting(_LONG_RATIO, engine.MOST_NEEDLES, seed=engine.EXHIBIT_SEED),
    ),
    Case(
        key="noodle",
        unit="",
        expected=lambda: _short(_LONG_RATIO),
        measured=lambda: _run(_LONG_RATIO).total / engine.MOST_NEEDLES,
        tolerance=_noodle_tolerance(),
        sources=(_NOODLE, _STANDARD_ERROR),
        derived=True,
        setting=_setting(_LONG_RATIO, engine.MOST_NEEDLES, seed=engine.EXHIBIT_SEED),
    ),
    Case(
        key="lazzarini",
        unit="",
        expected=lambda: 355 / 113,
        measured=lambda: engine.estimate(_LAZZARINI_RATIO, _LAZZARINI_NEEDLES, _LAZZARINI_CROSSED),
        # 2·(5/6)·3408/1808 in floats: rounding only.
        tolerance=1e-12,
        sources=(_LAZZARINI, _ESTIMATE),
        setting=_setting(_LAZZARINI_RATIO, _LAZZARINI_NEEDLES),
    ),
    Case(
        key="spread",
        unit="",
        expected=_lazzarini_spread,
        measured=lambda: engine.spread(_LAZZARINI_RATIO, _LAZZARINI_NEEDLES),
        # A short needle's band by the engine's variance of one needle's
        # count, here by Siegrist's formula: two roads, rounding only.
        tolerance=1e-12,
        sources=(_SQUARE_ERROR, _PROPAGATION),
        derived=True,
        setting=_setting(_LAZZARINI_RATIO, _LAZZARINI_NEEDLES),
    ),
    Case(
        key="scatter",
        unit="",
        expected=lambda: _RUN * _short(engine.EXHIBIT_RATIO) * (1 - _short(engine.EXHIBIT_RATIO)),
        measured=_scatter,
        tolerance=_scatter_tolerance(),
        sources=(_CROSSINGS, _SAMPLE_VARIANCE, _BINOMIAL),
        derived=True,
        setting=_EXHIBIT_RUN,
    ),
)
