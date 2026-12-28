"""How long is a minute, checked: the scatter that grows with the time, the scatter of counted steps and the bell curve's two
thirds, as the sources state them; and derived: when the study's people would have pressed, and how often a counted minute is near.

The page draws the browser port (``simulate/oneminute.ts``), held to this engine by ``simulate/cases``. The expected values are
worked from the sources' numbers and formulas, never the engine's.
"""

from __future__ import annotations

import math
from statistics import NormalDist

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import interval_sense as engine

_POLTI = 'I. Polti, B. Martin, V. van Wassenhove, "The effect of attention and working memory on the estimation of elapsed time", '
_WAITING = Source(
    cite=_POLTI + "Sci. Rep. 8:6690 (2018), Results",
    url="https://doi.org/10.1038/s41598-018-25119-y",
    quote="During the single-task condition, 30 s intervals were overestimated on average ~7 s (SE = 2.65 s), 60 s intervals were "
    "overestimated ~6.5 s (SE = 2.66 s) and 90 s intervals were overestimated ~7 s (SE = 2.69 s).",
)
_BUSY = Source(
    cite=_POLTI + "Sci. Rep. 8:6690 (2018), Results",
    url="https://doi.org/10.1038/s41598-018-25119-y",
    quote="30 s intervals were estimated on average to be ~29 s (SE = 2.17 s), 60 s intervals were estimated as ~55 s "
    "(SE = 2.18 s) and 90 s intervals were estimated as ~77 s (SE = 2.19 s).",
)
_CELLS = 'M. Zeki, F. Balcı, "A Simplified Model of Communication Between Time Cells: Accounting for the Linearly Increasing Timing '
_SCALAR = Source(
    cite=_CELLS + 'Imprecision", Front. Comput. Neurosci. 12:111 (2019), Discussion',
    url="https://doi.org/10.3389/fncom.2018.00111",
    quote="if the standard deviation of the timed responses with a mean time of 10s is 1s, then the standard deviation of the same "
    "type of responses with a mean time of 20s should be 2s.",
)
_ADDED = Source(
    cite=_CELLS + 'Imprecision", Front. Comput. Neurosci. 12:111 (2019), Discussion',
    url="https://doi.org/10.3389/fncom.2018.00111",
    quote="if we add N normally distributed random variables with the same mean μ and the standard deviation σ, the mean of the sum "
    "is Nμ and the standard deviation of the sum is √Nσ.",
)
_BELL = Source(
    cite='Wikipedia, "68–95–99.7 rule"',
    url="https://en.wikipedia.org/wiki/68%E2%80%9395%E2%80%9399.7_rule",
    quote="approximately 68%, 95%, and 99.7% of the values lie within one, two, and three standard deviations of the mean, respectively. … "
    "Pr(μ−1σ≤X≤μ+1σ)≈68.27%",
)


def _setting(target_s: float, inner_s: float, way: str = "guess") -> dict[str, float | str]:
    return {"target_s": target_s, "inner_s": inner_s, "spread_pct": 10.0, "way": way}


def _figures(target_s: float, inner_s: float, way: str = "guess") -> engine.Figures:
    return engine.figures(engine.Setup(target_s, inner_s, 10.0, way))


def _near() -> float:
    """The share of the presses between 54 and 66 s, counted at the pace of those who only waited, %."""
    bell = NormalDist(60 * 60 / 66.5, 60 / 66.5 * 0.1 * math.sqrt(60))
    return 100 * (bell.cdf(66) - bell.cdf(54))


CASES: tuple[Case, ...] = (
    Case(
        key="scalar",
        unit="s",
        expected=lambda: 2.0,
        measured=lambda: _figures(20.0, 60.0).scatter_s,
        tolerance=1e-9,
        sources=(_SCALAR,),
        setting=_setting(20.0, 60.0),
    ),
    Case(
        key="counted",
        unit="s",
        expected=lambda: math.sqrt(60) * 0.1,
        measured=lambda: _figures(60.0, 60.0, "count").scatter_s,
        tolerance=1e-9,
        sources=(_ADDED,),
        setting=_setting(60.0, 60.0, "count"),
    ),
    Case(
        key="two_thirds",
        unit="%",
        expected=lambda: 68.27,
        measured=lambda: 100 * _figures(60.0, 60.0).near,
        # Four digits are given.
        tolerance=1e-4,
        sources=(_BELL,),
        setting=_setting(60.0, 60.0),
    ),
    Case(
        key="waiting",
        unit="s",
        expected=lambda: 60 * 60 / (60 + 6.5),
        measured=lambda: _figures(60.0, 66.5).press_s,
        tolerance=1e-9,
        sources=(_WAITING,),
        derived=True,
        setting=_setting(60.0, 66.5),
    ),
    Case(
        key="busy",
        unit="s",
        expected=lambda: 60 * 60 / 55,
        # As the triangles beside the visitor's own presses have it; the setting gives the same.
        measured=lambda: engine.studied(60).busy_s,
        tolerance=1e-9,
        sources=(_BUSY,),
        derived=True,
        setting=_setting(60.0, 55.0),
    ),
    Case(
        key="surer",
        unit="%",
        expected=_near,
        measured=lambda: 100 * _figures(60.0, 66.5, "count").near,
        tolerance=1e-9,
        sources=(_ADDED, _WAITING),
        derived=True,
        setting=_setting(60.0, 66.5, "count"),
    ),
)
