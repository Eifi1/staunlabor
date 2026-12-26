"""The league of schools that is all luck, checked by hand: the binomial distribution's example and de Moivre's spread as Wikipedia and
Wainer state them, the two hospitals of Tversky and Kahneman, the three spreads of the funnel, and schools of one size.

What is measured is the engine's (``small_samples.py``), which the browser port (``simulate/smallvillages.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import small_samples as engine

_BINOMIAL = "https://en.wikipedia.org/wiki/Binomial_distribution"
_HOSPITALS = (
    Source(
        cite="A. Tversky, D. Kahneman, “Judgment under Uncertainty: Heuristics and Biases”, Science 185, 1124–1131 (1974)",
        url="https://doi.org/10.1126/science.185.4157.1124",
        quote="In contrast, sampling theory entails that the expected number of days on which more than 60 percent of the babies are "
        "boys is much greater in the small hospital than in the large one, because a large sample is less likely to stray from 50 "
        "percent.",
    ),
)
_DAYS = 365


def _ways(babies: int, boys: int) -> int:
    """In how many orders of birth there are so many boys, or more."""
    return sum(math.comb(babies, k) for k in range(boys, babies + 1))


def _two_sided(pupils: int, chance: float) -> float:
    """The chance, in per cent, of a share within the funnel."""
    first, chances = engine.odds(pupils, chance)
    wide = engine.LIMIT * engine.spread(pupils, chance)
    return 100 * sum(part for k, part in enumerate(chances, first) if abs(k / pupils - chance) <= wide)


def _smallest_among_best() -> float:
    years = 1000
    best = engine.gather(engine.Setup(smallest=engine.LARGEST), 0, years).best
    return 100 * best[0] / (engine.PICKED * years)


CASES: tuple[Case, ...] = (
    Case(
        key="coin",
        unit="%",
        expected=lambda: 5.9535,
        measured=lambda: 100 * (engine.at_least(6, 0.3, 4) - engine.at_least(6, 0.3, 5)),
        tolerance=1e-9,
        sources=(
            Source(
                cite="Wikipedia, “Binomial distribution”",
                url=_BINOMIAL,
                quote="Suppose a biased coin comes up heads with probability 0.3 when tossed. The probability of seeing exactly 4 heads "
                "in 6 tosses is f(4;6,0.3) = … = 0.059535.",
            ),
        ),
        setting={},
    ),
    Case(
        key="spread",
        unit="%",
        # √(0.5 · 0.5/100).
        expected=lambda: 5.0,
        measured=lambda: 100 * engine.spread(100, 0.5),
        tolerance=1e-9,
        sources=(
            Source(
                cite="Wikipedia, “Binomial distribution”",
                url=_BINOMIAL,
                quote="It has a variance of Var(p̂) = p(1−p)/n",
            ),
            Source(
                cite="H. Wainer, “The Most Dangerous Equation”, American Scientist 95, 249–256 (2007), p. 250",
                url="https://sites.stat.washington.edu/people/peter/498.Sp16/Equation.pdf",
                quote="where σx̄ is the standard error of the mean, σ is the standard deviation of the sample and n is the size of the "
                "sample.",
            ),
        ),
        setting={"chance": 0.5, "smallest": 100},
    ),
    Case(
        key="small",
        unit="d",
        # 10 boys or more among 15: (3003 + 1365 + 455 + 105 + 15 + 1)/2¹⁵, in whole numbers.
        expected=lambda: _DAYS * _ways(15, 10) / 2**15,
        measured=lambda: _DAYS * engine.at_least(15, 0.5, 10),
        tolerance=1e-6,
        sources=_HOSPITALS,
        setting={"chance": 0.5, "smallest": 15},
        derived=True,
    ),
    Case(
        key="large",
        unit="d",
        # 28 boys or more among 45, added up in whole numbers.
        expected=lambda: _DAYS * _ways(45, 28) / 2**45,
        measured=lambda: _DAYS * engine.at_least(45, 0.5, 28),
        tolerance=1e-6,
        sources=_HOSPITALS,
        setting={"chance": 0.5, "smallest": 45},
        derived=True,
    ),
    Case(
        key="funnel",
        unit="%",
        # The normal curve's; the schools' counts are whole numbers, hence 0.1 %.
        expected=lambda: 99.73,
        measured=lambda: _two_sided(engine.LARGEST, 0.6),
        tolerance=0.001,
        sources=(
            Source(
                cite="Wikipedia, “68–95–99.7 rule”",
                url="https://en.wikipedia.org/wiki/68%E2%80%9395%E2%80%9399.7_rule",
                quote="Pr(μ−3σ ≤ X ≤ μ+3σ) ≈ 99.73%",
            ),
        ),
        setting={"chance": 0.6, "smallest": 1000},
    ),
    Case(
        key="equal",
        unit="%",
        # Twenty of a hundred schools; 10 000 places drawn scatter by 0.4 of 20.
        expected=lambda: 20.0,
        measured=_smallest_among_best,
        tolerance=0.05,
        sources=(
            Source(
                cite="H. Wainer, “The Most Dangerous Equation”, American Scientist 95, 249–256 (2007), p. 252",
                url="https://sites.stat.washington.edu/people/peter/498.Sp16/Equation.pdf",
                quote="If size of school was unrelated to performance, we would expect 3 percent to be in this select group, yet we "
                "found 12 percent.",
            ),
        ),
        setting={"chance": 0.6, "smallest": 1000},
        derived=True,
    ),
)
