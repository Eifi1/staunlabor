"""How many in the jar, checked: Galton's ox against the error his paper
states; the median and the mean of the exhibit's crowd of ten thousand
against Kao et al.'s fitted lean and spread; the scatter of a thousand medians
of a hundred guesses against Laplace's standard error of a median, carried to
the log-normal; and how often such a median lands within 5 % against the
normal distribution's chance.

The expected values are the sources' formulas, worked here with the standard
library's own ``erf`` where a chance is wanted; the engine draws the guesses
and takes their middles, as the page does. A figure counted from random
guesses is allowed three of its standard errors, and the case's words say why.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import crowd_guess as engine

_GALTON = Source(
    cite="F. Galton, “Vox populi”, Nature 75, 450–451 (1907), as quoted by K. F. Wallis, “Revisiting Francis "
    "Galton's Forecasting Competition”, Statistical Science 29 (3), 420–424 (2014), §1",
    url="https://arxiv.org/abs/1410.3989",
    quote="After weeding out 13 defective or illegible cards, there were 787 entries for analysis […] He reports "
    "that “the middlemost estimate is 1207 lb., and the weight of the dressed ox proved to be 1198 lb.; so the vox "
    "populi was in this case 9 lb., or 0.8 per cent. of the whole weight too high.”",
)
_CROWD = Source(
    cite="Wikipedia, “Wisdom of the crowd”, §Examples",
    url="https://en.wikipedia.org/wiki/Wisdom_of_the_crowd",
    quote="Statistician Francis Galton observed that the median guess, 1207 pounds, was accurate within 1% of the "
    "true weight of 1198 pounds.",
)
_ARCHIVE = Source(
    cite="K. F. Wallis, “Revisiting Francis Galton's Forecasting Competition”, Statistical Science 29 (3), "
    "420–424 (2014), §2 and §3",
    url="https://arxiv.org/abs/1410.3989",
    quote="First, with respect to the median entry, among 787 observations this is the 394th in the ranked list, "
    "which is 1208 pounds. Second, the outcome, that is, the dressed weight of the ox, was reported in a letter "
    "from the organiser of the competition as 10 cwt, 2 qt and 21 lbs, that is, 1197 pounds […] So the true error "
    "in the middlemost estimate is 11 lb. […] In his reply, one week later, Galton (1907c) reports the correct mean "
    "of all the figures as 1197 pounds",
)
_KAO_FIT = Source(
    cite="A. B. Kao, A. M. Berdahl, A. T. Hartnett, M. J. Lutz, J. B. Bak-Coleman, C. C. Ioannou, X. Giam and "
    "I. D. Couzin, “Counteracting estimation bias and social influence to improve the wisdom of crowds”, "
    "J. R. Soc. Interface 15, 20180130 (2018), §2.1, §2.3 and figure 1c, d",
    url="https://doi.org/10.1098/rsif.2018.0130",
    quote="Each participant was presented with one jar containing one of the following numbers of objects: 54 "
    "(n = 36), 139 (n = 51), 659 (n = 602), 5897 (n = 69) or 27 852 (n = 54) […] For a lognormal distribution, the "
    "expected value of the mean is given by X_mean = exp(μ + σ²/2) and the expected value of the median is "
    "X_median = exp(μ), where μ and σ are the two parameters describing the distribution. Our empirical "
    "measurements of estimation bias resulted in the best-fit relationships μ = m_μ ln(J) + b_μ and "
    "σ = m_σ ln(J) + b_σ (figure 1c,d). […] [figure 1c:] μ = 0.87ln(J) + 0.68 […] [figure 1d:] "
    "σ = 0.16ln(J) – 0.30",
)
_LOG_NORMAL = Source(
    cite="Wikipedia, “Log-normal distribution”, §Arithmetic moments and §Mode, median, quantiles",
    url="https://en.wikipedia.org/wiki/Log-normal_distribution",
    quote="Specifically, the arithmetic mean, expected square, arithmetic variance, and arithmetic standard "
    "deviation of a log-normally distributed variable X are respectively given by: \\operatorname{E}[X] = "
    "e^{\\mu + \\tfrac{1}{2}\\sigma^2}, […] \\operatorname{SD}[X] = \\sqrt{\\operatorname{Var}[X]} = "
    "\\operatorname{E}[X] \\sqrt{e^{\\sigma^2} - 1} […] Specifically, the median of a log-normal distribution is "
    "equal to its multiplicative mean, \\operatorname{Med}[X] = e^\\mu = \\mu^* ~.",
)
_STANDARD_ERROR = Source(
    cite="Wikipedia, “Standard error”, §Standard error of the sample mean, Exact value",
    url="https://en.wikipedia.org/wiki/Standard_error",
    quote="The mean value calculated from the sample, \\bar{x}, will have an associated standard error on the mean, "
    "{\\sigma}_\\bar{x}, given by: {\\sigma}_\\bar{x} = \\frac{\\sigma}{\\sqrt{n}}.",
)
_MEDIAN = Source(
    cite="Wikipedia, “Median”, §Sampling distribution (Laplace; citing Rider 1960 and Williams 2001)",
    url="https://en.wikipedia.org/wiki/Median#Sampling_distribution",
    quote="The distribution of the sample median from a population with a density function f(x) is asymptotically "
    "normal with mean m and variance \\frac{ 1 }{ 4n f( m )^2 } where m is the median of f(x) and n is the sample "
    "size […] For normal samples, the density is f(m) = 1 / \\sqrt{2\\pi\\sigma^2}, thus for large samples the "
    "variance of the median equals ({\\pi}/{2}) \\cdot(\\sigma^2/n).",
)
_NORMAL = Source(
    cite="Wikipedia, “Normal distribution”, §Cumulative distribution function",
    url="https://en.wikipedia.org/wiki/Normal_distribution",
    quote="The probability that x lies between a and b with a < b is therefore \\operatorname{P}(a < x \\le b) = "
    "\\frac12 \\left[ \\operatorname{erf}\\left(\\frac{b-\\mu}{\\sigma \\sqrt{2}}\\right) - "
    "\\operatorname{erf}\\left(\\frac{a-\\mu}{\\sigma \\sqrt{2}}\\right) \\right]",
)
_CHI_SQUARED = Source(
    cite="Wikipedia, “Chi-squared distribution”, §Cochran's theorem and §Asymptotic properties (Fisher 1922)",
    url="https://en.wikipedia.org/wiki/Chi-squared_distribution",
    quote="Theorem. If Z_1,...,Z_n are independent identically distributed (i.i.d.), standard normal random "
    "variables, then \\sum_{t=1}^n \\left(Z_t - \\bar Z\\right)^2 \\sim \\chi^2_{n-1} where \\bar Z = "
    "\\frac{1}{n} \\sum_{t=1}^n Z_t. […] If X \\sim \\chi^2(k) then \\sqrt{2X} is approximately normally "
    "distributed with mean \\sqrt{2k-1} and unit variance (1922, by R. A. Fisher, see (18.23), p. 426 of Johnson).",
)
_MOMENTS = Source(
    cite="Wikipedia, “Binomial distribution”, §Properties, Expected value and variance",
    url="https://en.wikipedia.org/wiki/Binomial_distribution",
    quote="If X ~ B(n, p), that is, X is a binomially distributed random variable, n being the total number of "
    "experiments and p the probability of each experiment yielding a successful result, then the expected value "
    "of X is: \\operatorname{E}[X] = np. […] The variance is: \\operatorname{Var}(X) = npq = np(1 - p).",
)

#: The exhibit's crowd at its largest: ten thousand guesses at the jar of 659.
_PEOPLE = engine.MOST_GUESSES
#: A thousand crowds of a hundred, one stretch of the stream after another.
_SIZE = 100
_CROWDS = 1000
#: The jar whose lean is smallest, 3.9 %, for the chance to land within 5 %.
_NEAR_JAR = 139
_SHARE = 0.05


def _kao(count: int) -> tuple[float, float]:
    """Kao et al.'s μ and σ for a jar of ``count``, by their figure's line."""
    ln_j = math.log(count)
    return 0.87 * ln_j + 0.68, 0.16 * ln_j - 0.30


def _phi(x: float) -> float:
    """The normal distribution's Φ, by the standard library's erf."""
    return 0.5 * (1 + math.erf(x / math.sqrt(2)))


def _median_error(count: int, n: int) -> float:
    """The median's standard error in the logarithm: the normal density at
    the middle of ln G is 1/(σ√(2π)), so √(1/(4n·f²)) = σ·√(π/(2n))."""
    _, sigma = _kao(count)
    return math.sqrt(1 / (4 * n * (1 / (sigma * math.sqrt(2 * math.pi))) ** 2))


def _crowd() -> engine.Middles:
    return engine.middles(engine.guesses(engine.EXHIBIT_JAR, _PEOPLE, engine.EXHIBIT_SEED))


def _median_tolerance() -> float:
    """Three standard errors of the median of ten thousand guesses: e^(3s) − 1."""
    return math.exp(3 * _median_error(engine.EXHIBIT_JAR, _PEOPLE)) - 1


def _mean_tolerance() -> float:
    """Three standard errors of the mean of ten thousand guesses, SD/√n with
    SD = E[X]·√(e^(σ²) − 1), over E[X]."""
    _, sigma = _kao(engine.EXHIBIT_JAR)
    return 3 * math.sqrt(math.exp(sigma * sigma) - 1) / math.sqrt(_PEOPLE)


def _medians(count: int) -> tuple[float, ...]:
    return engine.crowds(count, _SIZE, _CROWDS, engine.EXHIBIT_SEED)


def _measured_scatter() -> float:
    """The spread of the thousand medians' logarithms, about their own mean."""
    logs = [math.log(m) for m in _medians(engine.EXHIBIT_JAR)]
    mean = sum(logs) / len(logs)
    return math.sqrt(sum((x - mean) ** 2 for x in logs) / (len(logs) - 1))


def _expected_within() -> float:
    """Φ((ln 1.05 − b)/s) − Φ((ln 0.95 − b)/s), b = μ − ln J, s the median's
    standard error in the logarithm."""
    mu, _ = _kao(_NEAR_JAR)
    lean, s = mu - math.log(_NEAR_JAR), _median_error(_NEAR_JAR, _SIZE)
    return _phi((math.log(1 + _SHARE) - lean) / s) - _phi((math.log(1 - _SHARE) - lean) / s)


def _measured_within() -> float:
    medians = _medians(_NEAR_JAR)
    return sum(1 for m in medians if abs(m / _NEAR_JAR - 1) < _SHARE) / len(medians)


def _within_tolerance() -> float:
    """Three standard errors of a share of a thousand crowds, √(p·(1 − p)/N), over p."""
    p = _expected_within()
    return 3 * math.sqrt(p * (1 - p) / _CROWDS) / p


def _setting(jar: int, **more: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the jar, and the people asked or the
    crowds of the trick, and the seed."""
    return {"jar": jar, **more, "seed": engine.EXHIBIT_SEED}


CASES: tuple[Case, ...] = (
    Case(
        key="galton_ox",
        unit="",
        expected=lambda: 9 / 1198,
        measured=lambda: engine.error(engine.GALTON_MEDIAN_LB, engine.GALTON_OX_LB),
        # Two whole numbers divided once: rounding only.
        tolerance=1e-12,
        sources=(_GALTON, _CROWD, _ARCHIVE),
        setting={},
    ),
    Case(
        key="kao_median",
        unit="",
        expected=lambda: math.exp(_kao(engine.EXHIBIT_JAR)[0]),
        measured=lambda: _crowd().median,
        tolerance=_median_tolerance(),
        sources=(_KAO_FIT, _LOG_NORMAL, _MEDIAN),
        derived=True,
        setting=_setting(engine.EXHIBIT_JAR, people=_PEOPLE),
    ),
    Case(
        key="kao_mean",
        unit="",
        expected=lambda: math.exp(_kao(engine.EXHIBIT_JAR)[0] + _kao(engine.EXHIBIT_JAR)[1] ** 2 / 2),
        measured=lambda: _crowd().mean,
        tolerance=_mean_tolerance(),
        sources=(_KAO_FIT, _LOG_NORMAL, _STANDARD_ERROR),
        setting=_setting(engine.EXHIBIT_JAR, people=_PEOPLE),
    ),
    Case(
        key="median_scatter",
        unit="",
        expected=lambda: _median_error(engine.EXHIBIT_JAR, _SIZE),
        measured=_measured_scatter,
        # The spread s of N normal values: (N − 1)·s²/σ² is χ² with N − 1
        # degrees of freedom, and √(2χ²) scatters by one, so s scatters by
        # σ/√(2(N − 1)): three of those, 6.7 %, for a thousand medians.
        tolerance=3 / math.sqrt(2 * (_CROWDS - 1)),
        sources=(_MEDIAN, _LOG_NORMAL, _KAO_FIT, _CHI_SQUARED),
        derived=True,
        setting=_setting(engine.EXHIBIT_JAR, size=_SIZE, crowds=_CROWDS),
    ),
    Case(
        key="within_five",
        unit="",
        expected=_expected_within,
        measured=_measured_within,
        tolerance=_within_tolerance(),
        sources=(_NORMAL, _MEDIAN, _MOMENTS, _STANDARD_ERROR),
        derived=True,
        setting=_setting(_NEAR_JAR, size=_SIZE, crowds=_CROWDS),
    ),
)
