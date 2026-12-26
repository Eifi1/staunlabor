"""The first number pulls, checked: the pull in the two groups of the wheel of fortune of 1974, by the anchoring index; the estimate
both groups lead back to; one estimate moved halfway to its number; the mean change of 236 students over all their questions and for
numbers above their estimates, against the figures their paper prints; and the pull put into a thousand invented people, found again
from their medians.

What is measured is the engine's :func:`index`, :func:`unprompted`, :func:`own_pull`, :func:`measured` and :func:`groups`, which the
browser port (``simulate/firstnumber.ts``) is held to.
"""

from __future__ import annotations

from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import anchoring as engine

_STUDENTS = (
    "P. Teovanović et al., “Individual Differences in Anchoring Effect”, Europe’s Journal of Psychology 15 (1), 2019"
)
_STUDENTS_URL = "https://doi.org/10.5964/ejop.v15i1.1691"
_WHEEL = Source(
    cite=f"{_STUDENTS}, introduction, on A. Tversky and D. Kahneman 1974",
    url=_STUDENTS_URL,
    quote="percentage of African countries in the UN was estimated on 25 and 45 for groups that were presented with anchors 10 and "
    "65, respectively",
)
_INDEX = Source(
    cite="“Class Replication I – Anchoring”, a class’s replication of Jacowitz and Kahneman 1995",
    url="https://counterfeitbees.github.io/Jellyfish/Content/BlogPosts/Replications/Class%20Replication%20I%20-%20Anchoring.pdf",
    quote="AI = (median (high anchor) − median (low anchor)) / (high anchor − low anchor)",
)
_CHANGE = Source(
    cite=f"{_STUDENTS}, §Measure",
    url=_STUDENTS_URL,
    quote="AE = (E2 − E1) / E1 * 100. As an index of relative amendment in estimation after introducing of anchor, AE tells about "
    "the difference between initial and final estimate in the units of percentage of initial estimate’s value",
)
_ALL = Source(
    cite=f"{_STUDENTS}, §Anchoring effect",
    url=_STUDENTS_URL,
    quote="Overall, participants amended their final estimates by 21.4 percent, 95% CI [20.3, 22.5], of initial estimates’ value.",
)
_ABOVE = Source(
    cite=f"{_STUDENTS}, §Anchoring effect",
    url=_STUDENTS_URL,
    quote="Negatively directed anchors had a significantly lower impact (M = 18.44, 95% CI [17.36, 19.52]) in comparison to the "
    "positive anchors (M = 24.46, 95% CI [23.01, 25.91])",
)

_PAGE = engine.Setup()
_THOUSAND = replace(_PAGE, people=500, pull_pct=50.0)


def _half() -> float:
    pull = engine.own_pull([(50, 70, 60)])
    assert pull is not None
    return 100 * pull


def _unprompted() -> float:
    own = engine.unprompted(*engine.WHEEL)
    assert own is not None
    return own


CASES: tuple[Case, ...] = (
    Case(
        key="wheel",
        unit="%",
        # (45 − 25)/(65 − 10) = 36.4 %.
        expected=lambda: 100 * (45 - 25) / (65 - 10),
        measured=lambda: 100 * engine.index(*engine.WHEEL),
        tolerance=1e-9,
        sources=(_WHEEL, _INDEX),
        setting={"low": 10, "high": 65, "pull_pct": 36.4},
    ),
    Case(
        key="own",
        unit="%",
        # x = 10 + (25 − 10)/(1 − 4/11) = 10 + 15 · 11/7 = 33.6.
        expected=lambda: 10 + 15 * 11 / 7,
        measured=_unprompted,
        tolerance=1e-9,
        sources=(_WHEEL, _INDEX),
        setting={"low": 10, "high": 65, "pull_pct": 36.4, "people": 500},
        derived=True,
    ),
    Case(
        key="half",
        unit="%",
        # The number 40 % above 50, the change 20 % of 50: half the way.
        expected=lambda: 100 * 20 / 40,
        measured=_half,
        tolerance=1e-9,
        sources=(_CHANGE,),
        setting={"first": 50, "number": 70, "second": 60},
        derived=True,
    ),
    Case(
        key="students",
        unit="%",
        # The mean of the table's 24 rounded rows is 21.37.
        expected=lambda: 21.4,
        measured=lambda: engine.measured("both").mean,
        tolerance=0.01,
        sources=(_ALL,),
        setting={"side": "both"},
    ),
    Case(
        key="above",
        unit="%",
        # The mean of the table's twelve rounded rows is 24.31.
        expected=lambda: 24.46,
        measured=lambda: engine.measured("above").mean,
        tolerance=0.01,
        sources=(_ABOVE,),
        setting={"side": "above"},
    ),
    Case(
        key="people",
        unit="%",
        # Two medians of 500 stray: the index by 1.0 of a hundred, 2 % of the 50; three times that are allowed.
        expected=lambda: 50.0,
        measured=lambda: 100 * engine.groups(_THOUSAND).index,
        tolerance=0.06,
        sources=(_INDEX,),
        setting={"low": 10, "high": 65, "pull_pct": 50, "people": 500},
        derived=True,
    ),
)
