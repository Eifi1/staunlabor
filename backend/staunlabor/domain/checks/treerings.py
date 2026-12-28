"""The calendar in the wood, checked against a table of Student's distribution and the textbook's hundred tests (sourced); by hand,
the t of two rows by the slope of a line through them, the spread of t among wrong positions, the t a known likeness must bring, and
the year of the oldest ring in a chain whose overlaps are known (derived).

Two of them average over many forests, so they agree only as closely as chance allows; their words say so. The sources in the Tree-Ring
Bulletin and of the Oxford Dendrochronology Laboratory give no worked example with its ring widths, so none is copied here.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tree_rings as engine

_PAPER_URL = "https://repository.arizona.edu/handle/10150/260029"
_PAPER = "M. G. L. Baillie and J. R. Pilcher, “A Simple Crossdating Program for Tree-Ring Research”, Tree-Ring Bulletin 33 (1973), p. 11"
_T = Source(
    cite=_PAPER,
    url=_PAPER_URL,
    quote="The calculation of Student's t provides a measure of the probability of the observed value of r having arisen by chance. The "
    "value of t is defined as t = r√(N − 2)/√(1 − r²) where N is the number of degrees of freedom, in this case the number of years "
    "overlap between the ring patterns.",
)
_FIVE = Source(
    cite=_PAPER,
    url=_PAPER_URL,
    quote="The program carries out a simple standardization where each ring width is converted to a percentage of the mean of the five "
    "ring widths of which it is the centre value. […] Normalization is achieved by taking log to base e of the percentage figures.",
)
_TABLE = Source(
    cite="Wikipedia, “Student's t-distribution”, §Table of selected values, one-sided 99.95%, 100 degrees of freedom",
    url="https://en.wikipedia.org/wiki/Student%27s_t-distribution",
    quote="3.390",
)
_HUNDRED = Source(
    cite="Wikipedia, “Multiple comparisons problem”",
    url="https://en.wikipedia.org/wiki/Multiple_comparisons_problem",
    quote="However, if 100 tests are each conducted at the 5% level […] If the tests are statistically independent from each other (i.e. "
    "are performed on independent samples), the probability of at least one incorrect rejection is approximately 99.4%.",
)
_OVERLAPPING = Source(
    cite="Wikipedia, “Dendrochronology”, §Methods",
    url="https://en.wikipedia.org/wiki/Dendrochronology",
    quote="When one can match these tree-ring patterns across successive trees in the same locale, in overlapping fashion, chronologies "
    "can be built up—both for entire geographical regions and for sub-regions.",
)

_START = engine.Setup()
_NO_WEATHER = engine.Setup(share_pct=0)
#: The forests averaged over.
_FORESTS = range(1, 61)


def _setting(s: engine.Setup, lag: int) -> dict[str, float | str]:
    return dict(asdict(s)) | {"lag": lag}


def _slope_t() -> float:
    """The best line through the two trees' values, years against years: its slope over the slope's standard error."""
    old, young = (
        [math.log(100 * row[i] / (sum(row[i - 2 : i + 3]) / 5)) for i in range(2, 118)]
        for row in engine.grow(_START)[1::-1]
    )
    xs, ys = young[60:], old[:56]
    n, x_mean, y_mean = len(xs), sum(xs) / len(xs), sum(ys) / len(ys)
    wide = sum((x - x_mean) ** 2 for x in xs)
    slope = sum((x - x_mean) * y for x, y in zip(xs, ys, strict=True)) / wide
    left = sum((y - y_mean - slope * (x - x_mean)) ** 2 for x, y in zip(xs, ys, strict=True))
    return slope / math.sqrt(left / (n - 2) / wide)


def _spread() -> float:
    """The root mean square of t over every position of trees without a common weather."""
    found = [m.t for seed in _FORESTS for m in engine.scan(engine.Setup(share_pct=0, seed=seed), (0,))]
    return math.sqrt(sum(t * t for t in found) / len(found))


def _right() -> float:
    """The mean t of the second wood at its right place."""
    return sum(engine.scan(engine.Setup(seed=seed), (0,))[60].t for seed in _FORESTS) / len(_FORESTS)


def _oldest() -> float:
    """The year of the oldest ring, each wood fixed where t is highest."""
    placed = (0,)
    while len(placed) < engine.WOODS:
        placed += (engine.figures(_START, placed, 0).best.lag,)
    return engine.LAST_YEAR - placed[-1] - _START.rings + 1


CASES: tuple[Case, ...] = (
    Case(
        key="table",
        unit="%",
        expected=lambda: 0.05,
        measured=lambda: 100 * engine.tail(3.390, 100),
        # The table's t is rounded to three decimals.
        tolerance=0.003,
        sources=(_TABLE,),
        setting=_setting(_START, 60),
    ),
    Case(
        key="hundred",
        unit="%",
        expected=lambda: 99.4,
        measured=lambda: 100 * engine.any_of(0.05, 100),
        # "Approximately": the source rounds to a tenth of a per cent.
        tolerance=5e-4,
        sources=(_HUNDRED,),
        setting=_setting(_START, 60),
    ),
    Case(
        key="slope",
        unit="",
        expected=_slope_t,
        measured=lambda: engine.figures(_START, (0,), 60).match.t,
        tolerance=1e-9,
        sources=(_FIVE, _T),
        setting=_setting(_START, 60),
        derived=True,
    ),
    Case(
        key="spread",
        unit="",
        expected=lambda: math.sqrt(1 + 2 * (0.3**2 + 0.35**2 + 0.1**2 + 0.05**2)),
        measured=_spread,
        # Chance over sixty forests; and Student's own distribution is a little wider than 1.
        tolerance=0.04,
        sources=(_FIVE, _T),
        setting=_setting(_NO_WEATHER, 60),
        derived=True,
    ),
    Case(
        key="right",
        unit="",
        expected=lambda: 0.6 * math.sqrt(54) / math.sqrt(1 - 0.6**2),
        measured=_right,
        # Chance over sixty forests: one t scatters by more than 1.
        tolerance=0.08,
        sources=(_T,),
        setting=_setting(_START, 60),
        derived=True,
    ),
    Case(
        key="oldest",
        unit="",
        expected=lambda: 2025 - 4 * (120 - 60) - 119,
        measured=_oldest,
        tolerance=1e-12,
        sources=(_OVERLAPPING,),
        setting=_setting(_START, 240) | {"fixed": 5},
        derived=True,
    ),
)
