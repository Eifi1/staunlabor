"""The names out of a hat's checks: four guests and ten against the counted orders, seven of whom exactly two draw their own name,
ten thousand against 1/e, the average, and how many draws it takes until nobody has the own name.

The expected values are worked out here from the sources' own numbers, not by the engine's functions."""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import derangement as engine

_DERANGEMENT = "https://en.wikipedia.org/wiki/Derangement"
_RENCONTRES = "https://en.wikipedia.org/wiki/Rencontres_numbers"

_FOUR = Source(
    cite="Wikipedia, “Derangement”, section “Example”",
    url=_DERANGEMENT,
    quote="Out of 24 possible permutations (4!) for handing back the tests, … there are only 9 derangements (shown in blue "
    "italics above).",
)
_TABLE = Source(
    cite="Wikipedia, “Derangement”, section “Counting derangements”, the table’s caption and its value for n = 10",
    url=_DERANGEMENT,
    quote="The number of derangements of an n-element set (sequence A000166 in the OEIS) for small n … 1,334,961",
)
_PRESENTS = Source(
    cite="Wikipedia, “Rencontres numbers”, introduction",
    url=_RENCONTRES,
    quote="For example, if seven presents are given to seven different people, but only two are destined to get the right "
    "present, there are D₇, ₂ = 924 ways this could happen.",
)
_LIMIT = Source(
    cite="Wikipedia, “Rencontres numbers”, section “Limiting probability distribution”",
    url=_RENCONTRES,
    quote="As the size of the permuted set grows, we get lim n→∞ Dₙ,ₖ / n! = e⁻¹ / k!.",
)
_AVERAGE = Source(
    cite="Wikipedia, “Rencontres numbers”, section “Probability distribution”",
    url=_RENCONTRES,
    quote="For n ≥ 1, the expected number of fixed points is 1 (a fact that follows from linearity of expectation).",
)
_TRIALS = Source(
    cite="Wikipedia, “Geometric distribution”, section “Proof of expected value”",
    url="https://en.wikipedia.org/wiki/Geometric_distribution",
    quote="Consider the expected value E(X) of X as above, i.e. the average number of trials until a success. … E(X) = 1/p.",
)


CASES: tuple[Case, ...] = (
    Case(
        key="four",
        unit="%",
        expected=lambda: 100 * 9 / 24,
        measured=lambda: engine.figures(4).nobody_pct,
        tolerance=1e-9,
        sources=(_FOUR,),
        setting={"guests": 4},
    ),
    Case(
        key="ten",
        unit="%",
        expected=lambda: 100 * 1_334_961 / math.factorial(10),
        measured=lambda: engine.figures(10).nobody_pct,
        tolerance=1e-9,
        sources=(_TABLE,),
        setting={"guests": 10},
    ),
    Case(
        key="two",
        unit="%",
        expected=lambda: 100 * 924 / math.factorial(7),
        measured=lambda: engine.chances(7)[2],
        tolerance=1e-9,
        sources=(_PRESENTS,),
        setting={"guests": 7},
    ),
    Case(
        key="crowd",
        unit="%",
        expected=lambda: 100 / math.e,
        measured=lambda: engine.figures(10_000).nobody_pct,
        tolerance=1e-9,
        sources=(_LIMIT,),
        setting={"guests": 10_000},
    ),
    Case(
        key="average",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: engine.figures(100).average,
        tolerance=1e-9,
        sources=(_AVERAGE,),
        setting={"guests": 100},
    ),
    Case(
        key="until",
        unit="",
        # One over the chance that a single draw works, 9/24 with four guests: 2.667 draws.
        expected=lambda: 24 / 9,
        measured=lambda: engine.figures(4).draws,
        tolerance=1e-9,
        sources=(_FOUR, _TRIALS),
        derived=True,
        setting={"guests": 4},
    ),
)
