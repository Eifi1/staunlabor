"""After the best comes the middling, checked: English Wikipedia's worked example of a tenth's regression;
its class that only guesses; its fifty of a thousand at the greatest risk, whom nothing was done for (derived,
with the truncated normal distribution's mean); that mean for the best tenth; and both of Galton's slopes,
two thirds and one third, against the least-squares lines of his own table.

Read on 2026-12-24: Wikipedia's "Regression toward the mean" and "Truncated normal distribution", Galton
1886 as the scan at galton.org has it (Table I from the page's picture; its sums agree with his totals).
Bland and Altman's notes in the BMJ (1994) were not to be had and are not quoted.

There is no time loop: the page draws the browser port (``simulate/regression.ts``), held to this engine by
``engine-cases.json``. The expected values are worked from the sources' sentences, never by the engine's
closed forms; the normal distribution comes from Python's ``statistics``.
"""

from __future__ import annotations

from dataclasses import asdict
from statistics import NormalDist

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import regression_mean as engine

_WIKI = "https://en.wikipedia.org/wiki/Regression_toward_the_mean"
_TENTH = Source(
    cite="Wikipedia, “Regression toward the mean”, §Misunderstandings",
    url=_WIKI,
    quote="Suppose the tendency of extreme individuals is to regress 10% of the way toward the mean of 80, so a "
    "student who scored 100 the first day is expected to score 98 the second day, and a student who scored 70 the "
    "first day is expected to score 71 the second day.",
)
_GUESSING = Source(
    cite="Wikipedia, “Regression toward the mean”, §Simple example: students taking a test",
    url=_WIKI,
    quote="If one selects only the top scoring 10% of the students and gives them a second test on which they again "
    "choose randomly on all items, the mean score would again be expected to be close to 50.",
)
_FIFTY = Source(
    cite="Wikipedia, “Regression toward the mean”, §Importance",
    url=_WIKI,
    quote="Take a hypothetical example of 1,000 individuals of a similar age who were examined and scored on the risk "
    "of experiencing a heart attack. Statistics could be used to measure the success of an intervention on the 50 who "
    "were rated at the greatest risk, as measured by a test with a degree of uncertainty. … Even if the interventions "
    "are worthless, the test group would be expected to show an improvement on their next physical exam, because of "
    "regression toward the mean.",
)
_THEOREM = Source(
    cite="Wikipedia, “Regression toward the mean”, §Theorem",
    url=_WIKI,
    quote="Hence the conditional expected value of Y, given that X is t standard deviations above its mean (and that "
    "includes the case where it's below its mean, when t < 0), is rt standard deviations above the mean of Y.",
)
_CUT = Source(
    cite="Wikipedia, “Truncated normal distribution”, §One sided truncation (of lower tail)",
    url="https://en.wikipedia.org/wiki/Truncated_normal_distribution",
    quote="E⁡(X∣X>a)=μ+σφ(α)/Z, … where Z=1−Φ(α).",
)
_GALTON = "F. Galton, “Regression towards Mediocrity in Hereditary Stature”, J. Anthropol. Inst. 15 (1886) 246–263, "
_GALTON_URL = "https://galton.org/essays/1880-1889/galton-1886-jaigi-regression-stature.pdf"
_LAW = Source(
    cite=_GALTON + "p. 252",
    url=_GALTON_URL,
    quote="It is that the height-deviate of the offspring is, on the average, two-thirds of the height-deviate of its "
    "mid-parentage.",
)
_CONVERSE = Source(
    cite=_GALTON + "p. 254",
    url=_GALTON_URL,
    quote="the most probable mid-parentage of a man is one that deviates only one-third as much as the man does.",
)

_NORMAL = NormalDist()


def _above(share: float) -> float:
    """``φ(α)/Z`` with ``Z`` the share beyond ``α``."""
    return _NORMAL.pdf(_NORMAL.inv_cdf(1 - share)) / share


_START = engine.Crowd()
_STEADY = engine.Crowd(skill=0.9)
_LUCK = engine.Crowd(people=1000, skill=0.0)
_RISK = engine.Crowd(people=1000, share=0.05)
_CHILDREN = engine.Crowd(people=1000, skill=2 / 3)
_PARENTS = engine.Crowd(people=1000, skill=1 / 3)


def _setting(c: engine.Crowd) -> dict[str, float | str]:
    return {key: float(value) for key, value in asdict(c).items()}


CASES: tuple[Case, ...] = (
    Case(
        key="tenth_back",
        unit="",
        # 100 lies 20 over the mean of 80; a tenth of the way back is 2.
        expected=lambda: 98.0,
        measured=lambda: engine.foreseen(100.0, _STEADY.skill, 80.0),
        tolerance=1e-12,
        sources=(_TENTH,),
        setting=_setting(_STEADY),
    ),
    Case(
        key="guessing",
        unit="",
        expected=lambda: 50.0,
        measured=lambda: engine.figures(_LUCK).best.second,
        # A drawn crowd: the mean of a hundred scores that scatter by 10 scatters by 1; two and a half of those.
        tolerance=0.05,
        sources=(_GUESSING,),
        setting=_setting(_LUCK),
    ),
    Case(
        key="best_tenth",
        unit="",
        # 50 + 10·φ(1.2816)/0.1 = 67.55.
        expected=lambda: 50 + 10 * _above(0.1),
        measured=lambda: engine.MEAN + engine.figures(_START).ahead,
        tolerance=1e-9,
        sources=(_CUT,),
        setting=_setting(_START),
    ),
    Case(
        key="fifty",
        unit="",
        # Half of the way back from 10·φ(1.6449)/0.05 = 20.63 under the middle: 10.31.
        expected=lambda: 0.5 * 10 * _above(0.05),
        measured=lambda: engine.figures(_RISK).worst.change,
        # A drawn crowd: fifty changes that scatter by 8.9 have a mean that scatters by 1.25, 12 %; two and a half.
        tolerance=0.3,
        sources=(_FIFTY, _THEOREM, _CUT),
        setting=_setting(_RISK),
        derived=True,
    ),
    Case(
        key="children",
        unit="",
        expected=lambda: 2 / 3,
        measured=lambda: engine.galton().child,
        # Galton read the slope off a smoothed table, as a plain fraction.
        tolerance=0.05,
        sources=(_LAW,),
        setting=_setting(_CHILDREN),
    ),
    Case(
        key="parents",
        unit="",
        expected=lambda: 1 / 3,
        measured=lambda: engine.galton().parent,
        # As above.
        tolerance=0.05,
        sources=(_CONVERSE,),
        setting=_setting(_PARENTS),
    ),
)
