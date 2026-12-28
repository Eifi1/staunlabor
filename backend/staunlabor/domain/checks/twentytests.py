"""Twenty tests, one hit, checked: Wikipedia's chance of a false alarm among a hundred tests, and Bonferroni's level for twenty; and derived:
the page's own twenty, where its line lies, how often a colour that works is found, and a hundred of its studies counted.

The people, their scatter and the effect are the page's own invention and held to nothing outside. The page draws the browser port
(``simulate/twentytests.ts``), held to this engine by ``simulate/cases``. The expected values are worked from the sources' numbers and
formulas, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import multiple_testing as engine

_COMPARISONS = "https://en.wikipedia.org/wiki/Multiple_comparisons_problem"
_HUNDRED = Source(
    cite='Wikipedia, "Multiple comparisons problem", Definition',
    url=_COMPARISONS,
    quote="However, if 100 tests are each conducted at the 5% level and all corresponding null hypotheses are true, the expected "
    "number of incorrect rejections (also known as false positives or Type I errors) is 5. If the tests are statistically "
    "independent from each other (i.e. are performed on independent samples), the probability of at least one incorrect rejection "
    "is approximately 99.4%.",
)
_FAMILY = Source(
    cite='Wikipedia, "Multiple comparisons problem", Multiple testing correction',
    url=_COMPARISONS,
    quote="If m independent comparisons are performed, the family-wise error rate (FWER), is given by "
    "ᾱ = 1 − (1 − α_{per comparison})^m. … Example: 0.2649 = 1 − (1 − .05)^6 ≤ .05 × 6 = 0.3",
)
_BONFERRONI = Source(
    cite='Wikipedia, "Bonferroni correction", Background',
    url="https://en.wikipedia.org/wiki/Bonferroni_correction",
    quote="For example, if a trial is testing m = 20 hypotheses with a desired overall α = 0.05, the Bonferroni-corrected alpha level "
    "would be α = 0.05/20 = 0.0025.",
)
_POINT = Source(
    cite='Wikipedia, "97.5th percentile point"',
    url="https://en.wikipedia.org/wiki/97.5th_percentile_point",
    quote="The approximate value of this number is 1.96, meaning that 95% of the area under a normal curve lies within approximately "
    "1.96 standard deviations of the mean.",
)
_MEANS = Source(
    cite='Wikipedia, "Student\'s t-test", Equal sample sizes and variance',
    url="https://en.wikipedia.org/wiki/Student%27s_t-test",
    quote="The t statistic to test whether the means are different can be calculated as follows: t = (X̄_1 − X̄_2)/(s_p √(2/n))",
)

_POWER = Source(
    cite='Wikipedia, "Power (statistics)", Analytic solution',
    url="https://en.wikipedia.org/wiki/Power_(statistics)",
    quote="Then, writing the power as a function of the effect size, B(θ), we find the probability of T_n being above t_α under H_1. … "
    "B(θ) ≈ 1 − Φ(1.64 − θ/(σ_D/√n)).",
)


def _setting(tests: int) -> dict[str, float | str]:
    return {"tests": tests, "level_pct": 5, "line": "plain", "seed": engine.Setup().seed}


def _any(tests: int) -> float:
    return engine.figures(engine.Setup(tests=tests)).any_pct


CASES: tuple[Case, ...] = (
    Case(
        key="hundred",
        unit="%",
        expected=lambda: 99.4,
        measured=lambda: _any(100),
        # Given to three digits.
        tolerance=5e-4,
        sources=(_HUNDRED,),
        setting=_setting(100),
    ),
    Case(
        key="strict",
        unit="%",
        expected=lambda: 0.25,
        measured=lambda: engine.figures(engine.Setup(corrected=True)).single_pct,
        tolerance=1e-9,
        sources=(_BONFERRONI,),
        setting={**_setting(20), "line": "strict"},
    ),
    Case(
        key="twenty",
        unit="%",
        expected=lambda: 100 * (1 - 0.95**20),
        measured=lambda: _any(20),
        tolerance=1e-9,
        sources=(_FAMILY,),
        derived=True,
        setting=_setting(20),
    ),
    Case(
        key="line",
        unit="ms",
        expected=lambda: 1.96 * 40 * math.sqrt(2 / 50),
        measured=lambda: engine.figures(engine.Setup()).line_ms,
        # 1.96 is the source's rounding of 1.959964.
        tolerance=5e-5,
        sources=(_POINT, _MEANS),
        derived=True,
        setting=_setting(20),
    ),
    Case(
        key="found",
        unit="%",
        expected=lambda: 50 * math.erfc((1.96 - 22.4 / 8) / math.sqrt(2)),
        measured=lambda: engine.figures(engine.Setup()).found_pct,
        # 1.96 is rounded, and the source leaves out hits on the wrong side, one in a million.
        tolerance=5e-5,
        sources=(_POWER, _POINT),
        derived=True,
        setting=_setting(20),
    ),
    Case(
        key="lot",
        unit="",
        expected=lambda: 100 * (1 - 0.95**20),
        measured=lambda: float(sum(engine.lot(engine.Setup()).alarmed)),
        # A count of a hundred draws: twice its spread, √(100 · 0.64 · 0.36) = 4.8.
        tolerance=0.15,
        sources=(_FAMILY,),
        derived=True,
        setting=_setting(20),
    ),
)
